#!/usr/bin/env node
/**
 * Generate, trim, loudness-normalize (-16 LUFS), and compress cached Gemini TTS
 * speech tracks for the /landing/products conversational intelligence demo.
 *
 * Requires:
 *   - GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY in environment (never exposed to browser)
 *   - ffmpeg and ffprobe on PATH
 *
 * Usage:
 *   GEMINI_API_KEY=... node apps/web/scripts/generate-conversation-audio.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_DIR = path.join(ROOT, "public", "audio", "products-conversation");
const TMP_DIR = path.join(ROOT, ".tmp-tts");

const MODEL_PRIORITY = [
  "gemini-2.5-pro-preview-tts",
  "gemini-3.8-flash-tts",
  "gemini-2.5-flash-preview-tts",
  "gemini-3.8-flash-lite-tts",
];

// Auditioned distinct personas matching prompt voice casting:
// Jordan: warm conversational Indian English male
// Ekarvo: calm, articulate confident female operational advisor
const VOICES = {
  jordan: {
    voiceName: "Charon",
    direction:
      "Speak in a natural, conversational, relaxed professional Indian English male voice as an operations lead asking a colleague a practical scheduling question. Natural pacing, zero dramatic flair.",
  },
  ekarvo: {
    voiceName: "Aoede",
    direction:
      "Speak in a calm, clear, articulate female voice, naturally paced and confident like an experienced operational advisor—warm and precise, never robotic or like a narrator.",
  },
};

const TURNS = [
  {
    id: "turn-01",
    speaker: "jordan",
    text: "Hey, can we take on another two hundred invoices next week without pushing our existing work back?",
  },
  {
    id: "turn-02",
    speaker: "ekarvo",
    text: "We're a little tight. We've got capacity for a thousand invoices, and that would take us to twelve hundred. But there is a way to make it work.",
  },
  {
    id: "turn-03",
    speaker: "jordan",
    text: "Okay, what would you change?",
  },
  {
    id: "turn-04",
    speaker: "ekarvo",
    text: "We could move qualified capacity across to cover another hundred and twenty. That leaves eighty invoices. Those are suitable for automated matching, subject to the usual approval checks.",
  },
  {
    id: "turn-05",
    speaker: "jordan",
    text: "And if we keep everything manual?",
  },
  {
    id: "turn-06",
    speaker: "ekarvo",
    text: "Then we'd still be eighty short. We'd need additional capacity or we'd have to revisit the delivery date.",
  },
  {
    id: "turn-07",
    speaker: "jordan",
    text: "Right. Show me the combined option.",
  },
  {
    id: "turn-08",
    speaker: "ekarvo",
    text: "Here it is. Existing capacity, the proposed reallocation, and the eighty invoices eligible for automation. You can review the assumptions before approving anything.",
  },
];

function loadEnvFallback() {
  for (const candidate of [path.join(ROOT, ".env"), path.join(ROOT, ".env.local")]) {
    if (!fs.existsSync(candidate)) continue;
    for (const line of fs.readFileSync(candidate, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
      }
    }
  }
}

function pcmToWavBuffer(pcmBuf, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const header = Buffer.alloc(44);
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuf.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmBuf.length, 40);
  return Buffer.concat([header, pcmBuf]);
}

async function generateTurnAudio(apiKey, model, turn) {
  const persona = VOICES[turn.speaker];
  const promptText = `[Style direction: ${persona.direction}]\n\n${turn.text}`;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: persona.voiceName },
            },
          },
        },
      }),
    },
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini TTS ${model} HTTP ${res.status}: ${body.slice(0, 300)}`);
  }
  const json = await res.json();
  const inline = json?.candidates?.[0]?.content?.parts?.find((p) => p?.inlineData)?.inlineData;
  if (!inline?.data) {
    throw new Error(`Gemini TTS ${model} returned no inlineData audio for ${turn.id}`);
  }
  const raw = Buffer.from(inline.data, "base64");
  const mime = inline.mimeType || "audio/L16;codec=pcm;rate=24000";
  if (mime.includes("wav")) return raw;
  const rateMatch = mime.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  return pcmToWavBuffer(raw, sampleRate, 1, 16);
}

function processAndMeasure(rawWavPath, outMp3Path) {
  const normWav = rawWavPath.replace(/\.wav$/, ".norm.wav");
  // Trim leading/trailing silence and normalize integrated loudness across Jordan & Ekarvo
  execFileSync("ffmpeg", [
    "-y",
    "-i",
    rawWavPath,
    "-af",
    [
      "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB",
      "areverse",
      "silenceremove=start_periods=1:start_silence=0.08:start_threshold=-45dB",
      "areverse",
      "loudnorm=I=-16:TP=-1.5:LRA=9",
    ].join(","),
    "-ar",
    "24000",
    "-ac",
    "1",
    normWav,
  ]);
  execFileSync("ffmpeg", [
    "-y",
    "-i",
    normWav,
    "-codec:a",
    "libmp3lame",
    "-b:a",
    "96k",
    outMp3Path,
  ]);
  const probe = execFileSync("ffprobe", [
    "-v",
    "quiet",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    outMp3Path,
  ])
    .toString()
    .trim();
  const durationMs = Math.round(Number(probe) * 1000);

  // Extract 28 RMS bins directly from normalized WAV samples
  const buf = fs.readFileSync(normWav);
  const pcm = buf.subarray(44);
  const totalSamples = Math.floor(pcm.length / 2);
  const bins = 28;
  const step = Math.max(1, Math.floor(totalSamples / bins));
  const waveform = [];
  for (let b = 0; b < bins; b++) {
    let sumSq = 0;
    const start = b * step;
    const end = Math.min(totalSamples, start + step);
    for (let s = start; s < end; s++) {
      const sample = pcm.readInt16LE(s * 2) / 32768;
      sumSq += sample * sample;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - start));
    waveform.push(Number(Math.min(1, rms * 3.6).toFixed(3)));
  }
  return { durationMs, waveform };
}

async function main() {
  loadEnvFallback();
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    console.error(
      "Missing credential: set GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY before running generate-conversation-audio.mjs.",
    );
    process.exit(2);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });

  let selectedModel = null;
  for (const m of MODEL_PRIORITY) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${m}?key=${encodeURIComponent(apiKey)}`,
      );
      if (res.ok) {
        selectedModel = m;
        break;
      }
    } catch {
      // try next model
    }
  }
  selectedModel ||= MODEL_PRIORITY[0];

  const assets = [];
  for (const turn of TURNS) {
    const rawWav = path.join(TMP_DIR, `${turn.id}.wav`);
    const outMp3 = path.join(OUT_DIR, `${turn.id}.mp3`);
    const wavBuf = await generateTurnAudio(apiKey, selectedModel, turn);
    fs.writeFileSync(rawWav, wavBuf);
    const { durationMs, waveform } = processAndMeasure(rawWav, outMp3);
    assets.push({
      id: turn.id,
      audioUrl: `/audio/products-conversation/${turn.id}.mp3`,
      durationMs,
      waveform,
    });
    console.log(`Generated ${turn.id} (${turn.speaker}): ${durationMs}ms -> ${outMp3}`);
  }

  fs.writeFileSync(
    path.join(OUT_DIR, "manifest.json"),
    JSON.stringify(
      {
        model: selectedModel,
        voices: {
          jordan: VOICES.jordan.voiceName,
          ekarvo: VOICES.ekarvo.voiceName,
        },
        generatedAt: new Date().toISOString(),
        turns: assets,
      },
      null,
      2,
    ),
  );
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  console.log("Wrote manifest.json cleanly.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
