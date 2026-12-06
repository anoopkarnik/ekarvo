#!/usr/bin/env node
/**
 * Generate, trim, loudness-normalize (-16 LUFS), and compress cached spoken audio
 * tracks for /landing/products Conversational Intelligence.
 *
 * Supports:
 *   1. Open Neural Speech via `edge-tts` (`--provider edge`, default when GEMINI_API_KEY is absent)
 *   2. Gemini Speech Generation (`GEMINI_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY`)
 *
 * Requires: `ffmpeg`, `ffprobe`, and either Gemini API key or `edge-tts` binary.
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const IS_DRIVE = process.argv.includes("--target=drive");
const ROOT = path.resolve(import.meta.dirname, "..");
const AUDIO_SUBDIR = IS_DRIVE ? "drive-voice" : "products-conversation";
const OUT_DIR = path.join(ROOT, "public", "audio", AUDIO_SUBDIR);
const TMP_DIR = path.join(ROOT, ".tmp-tts");

const MODEL_PRIORITY = [
  "gemini-2.5-pro-preview-tts",
  "gemini-3.8-flash-tts",
  "gemini-2.5-flash-preview-tts",
  "gemini-3.8-flash-lite-tts",
];

const GEMINI_VOICES = {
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
  rohan: {
    voiceName: "Charon",
    direction: "Speak in a natural, collaborative Indian English male voice asking about an invoice close status.",
  },
  maya: {
    voiceName: "Aoede",
    direction: "Speak in a calm, clear female voice as a finance operations analyst explaining a purchase order match.",
  },
};

const EDGE_VOICES = {
  jordan: { voice: "en-IN-PrabhatNeural", rate: "+2%", pitch: "-4Hz" },
  ekarvo: { voice: "en-US-AvaMultilingualNeural", rate: "-2%", pitch: "+2Hz" },
  rohan: { voice: "en-IN-PrabhatNeural", rate: "+1%", pitch: "-4Hz" },
  maya: { voice: "en-US-AvaMultilingualNeural", rate: "-2%", pitch: "+2Hz" },
};

const PRODUCTS_TURNS = [
  {
    id: "turn-01",
    speaker: "jordan",
    text: "Hey — can we take on another two hundred invoices next week without pushing our existing work back?",
  },
  {
    id: "turn-02",
    speaker: "ekarvo",
    text: "We're a little tight. We've got capacity for one thousand invoices, and that would take us to twelve hundred... but there is a way to make it work.",
  },
  {
    id: "turn-03",
    speaker: "jordan",
    text: "Okay. What would you change?",
  },
  {
    id: "turn-04",
    speaker: "ekarvo",
    text: "We could move qualified capacity across to cover another one hundred and twenty. That leaves eighty invoices — which are suitable for automated matching, subject to the usual approval checks.",
  },
  {
    id: "turn-05",
    speaker: "jordan",
    text: "And if we keep everything manual?",
  },
  {
    id: "turn-06",
    speaker: "ekarvo",
    text: "Then we'd still be eighty short. We'd need extra capacity, or we'd have to revisit the delivery date.",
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

const DRIVE_TURNS = [
  {
    id: "turn-01",
    speaker: "rohan",
    text: "Hi Maya, calling about invoice I N V 4082 for Northstar Logistics. Did it clear purchase order matching for Friday's close?",
  },
  {
    id: "turn-02",
    speaker: "maya",
    text: "Almost everything matched. P O 8841 confirms the base quantity, and the forty-eight thousand rupee subtotal verified with zero variance.",
  },
  {
    id: "turn-03",
    speaker: "rohan",
    text: "Got it — is there still a hold on the freight line?",
  },
  {
    id: "turn-04",
    speaker: "maya",
    text: "Yes. There's a five hundred rupee freight surcharge that isn't on the purchase order. Under Invoice matching version 3.2, freight variances require approval before posting to the ledger.",
  },
  {
    id: "turn-05",
    speaker: "rohan",
    text: "Understood. We uploaded the signed carrier receipt G R N 408 this morning — can I route that into the controller queue?",
  },
  {
    id: "turn-06",
    speaker: "maya",
    text: "Already queued with G R N 408 attached. The ERP journal update holds safely until sign-off is recorded.",
  },
];

const TURNS = IS_DRIVE ? DRIVE_TURNS : PRODUCTS_TURNS;

function findEdgeTtsBin() {
  for (const candidate of ["/tmp/venv-tts/bin/edge-tts", "edge-tts"]) {
    try {
      execFileSync(candidate, ["--version"], { stdio: "ignore" });
      return candidate;
    } catch {
      // try next
    }
  }
  return null;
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

async function generateWithGemini(apiKey, model, turn, rawPath) {
  const persona = GEMINI_VOICES[turn.speaker];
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
  if (!res.ok) throw new Error(`Gemini TTS ${model} HTTP ${res.status}`);
  const json = await res.json();
  const inline = json?.candidates?.[0]?.content?.parts?.find((p) => p?.inlineData)?.inlineData;
  if (!inline?.data) throw new Error(`No audio data returned for ${turn.id}`);
  const raw = Buffer.from(inline.data, "base64");
  const rateMatch = (inline.mimeType || "").match(/rate=(\d+)/);
  const wav = (inline.mimeType || "").includes("wav") ? raw : pcmToWavBuffer(raw, rateMatch ? Number(rateMatch[1]) : 24000);
  fs.writeFileSync(rawPath, wav);
}

function generateWithEdge(edgeBin, turn, rawMp3Path) {
  const cfg = EDGE_VOICES[turn.speaker];
  execFileSync(edgeBin, [
    "--voice",
    cfg.voice,
    "--rate",
    cfg.rate,
    "--pitch",
    cfg.pitch,
    "--text",
    turn.text,
    "--write-media",
    rawMp3Path,
  ]);
}

function processAndMeasure(rawInputPath, outMp3Path) {
  const normWav = rawInputPath.replace(/\.(wav|mp3)$/, ".norm.wav");
  execFileSync("ffmpeg", [
    "-y",
    "-i",
    rawInputPath,
    "-af",
    [
      "silenceremove=start_periods=1:start_silence=0.03:start_threshold=-45dB",
      "areverse",
      "silenceremove=start_periods=1:start_silence=0.06:start_threshold=-45dB",
      "areverse",
      "loudnorm=I=-16:TP=-1.5:LRA=9",
    ].join(","),
    "-ar",
    "24000",
    "-ac",
    "1",
    normWav,
  ], { stdio: "ignore" });
  execFileSync("ffmpeg", [
    "-y",
    "-i",
    normWav,
    "-codec:a",
    "libmp3lame",
    "-b:a",
    "96k",
    outMp3Path,
  ], { stdio: "ignore" });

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

  // Extract 32 RMS speech amplitude bins directly from normalized WAV samples
  const buf = fs.readFileSync(normWav);
  const dataIdx = buf.indexOf("data");
  const pcmOffset = dataIdx >= 0 ? dataIdx + 8 : 44;
  const pcm = buf.subarray(pcmOffset);
  const totalSamples = Math.floor(pcm.length / 2);
  const bins = 32;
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
    waveform.push(Number(Math.min(1, rms * 3.8).toFixed(3)));
  }
  return { durationMs, waveform };
}

// Match the inter-turn beats in conversationScript.ts. The durations shipped in
// the manifest remain the source for the transcript and analysis cue points.
const PRODUCT_PAUSES_MS = [750, 450, 720, 480, 750, 480, 720, 0];
const DRIVE_PAUSES_MS = [450, 420, 520, 450, 540, 0];
const PAUSES_MS = IS_DRIVE ? DRIVE_PAUSES_MS : PRODUCT_PAUSES_MS;

function stitchConversation(assets) {
  const inputs = assets.flatMap(({ id }) => ["-i", path.join(OUT_DIR, `${id}.mp3`)]);
  const clips = assets.map(({ durationMs }, index) => {
    const clipSeconds = (durationMs + (PAUSES_MS[index] ?? 0)) / 1000;
    return `[${index}:a]asetpts=N/SR/TB,apad=whole_dur=${clipSeconds},atrim=duration=${clipSeconds}[clip${index}]`;
  });
  const chain = assets.map((_, index) => `[clip${index}]`).join("");
  const filters = [...clips, `${chain}concat=n=${assets.length}:v=0:a=1[conversation]`].join(";");
  execFileSync("ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-y", ...inputs,
    "-filter_complex", filters, "-map", "[conversation]", "-ar", "24000", "-ac", "1",
    "-codec:a", "libmp3lame", "-b:a", "64k", path.join(OUT_DIR, "conversation.mp3"),
  ], { stdio: "inherit" });
  return `/audio/${AUDIO_SUBDIR}/conversation.mp3`;
}

async function main() {
  if (process.argv.includes("--stitch-cached")) {
    const manifestPath = path.join(OUT_DIR, "manifest.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    manifest.audioUrl = stitchConversation(manifest.turns);
    if (IS_DRIVE) manifest.pausesMs = DRIVE_PAUSES_MS;
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const edgeBin = findEdgeTtsBin();
  const forceEdge = process.argv.includes("--provider=edge") || !apiKey;

  if (!apiKey && !edgeBin) {
    console.error("Neither GEMINI_API_KEY nor edge-tts is available.");
    process.exit(2);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });

  const assets = [];
  const providerLabel = forceEdge ? "neural-speech-edge-tts" : MODEL_PRIORITY[0];

  for (const turn of TURNS) {
    const outMp3 = path.join(OUT_DIR, `${turn.id}.mp3`);
    if (forceEdge && edgeBin) {
      const rawMp3 = path.join(TMP_DIR, `${turn.id}.raw.mp3`);
      generateWithEdge(edgeBin, turn, rawMp3);
      const { durationMs, waveform } = processAndMeasure(rawMp3, outMp3);
      assets.push({ id: turn.id, audioUrl: `/audio/${AUDIO_SUBDIR}/${turn.id}.mp3`, durationMs, waveform });
      console.log(`Generated ${turn.id} (${EDGE_VOICES[turn.speaker].voice}): ${durationMs}ms`);
    } else {
      const rawWav = path.join(TMP_DIR, `${turn.id}.wav`);
      await generateWithGemini(apiKey, MODEL_PRIORITY[0], turn, rawWav);
      const { durationMs, waveform } = processAndMeasure(rawWav, outMp3);
      assets.push({ id: turn.id, audioUrl: `/audio/${AUDIO_SUBDIR}/${turn.id}.mp3`, durationMs, waveform });
      console.log(`Generated ${turn.id} (Gemini ${GEMINI_VOICES[turn.speaker].voiceName}): ${durationMs}ms`);
    }
  }

  fs.writeFileSync(
    path.join(OUT_DIR, "manifest.json"),
    JSON.stringify(
      {
        status: "ready",
        model: providerLabel,
        voices: IS_DRIVE
          ? forceEdge
            ? { rohan: EDGE_VOICES.rohan.voice, maya: EDGE_VOICES.maya.voice }
            : { rohan: GEMINI_VOICES.rohan.voiceName, maya: GEMINI_VOICES.maya.voiceName }
          : forceEdge
            ? { jordan: EDGE_VOICES.jordan.voice, ekarvo: EDGE_VOICES.ekarvo.voice }
            : { jordan: GEMINI_VOICES.jordan.voiceName, ekarvo: GEMINI_VOICES.ekarvo.voiceName },
        generatedAt: new Date().toISOString(),
        audioUrl: stitchConversation(assets),
        ...(IS_DRIVE ? { pausesMs: DRIVE_PAUSES_MS } : {}),
        turns: assets,
      },
      null,
      2,
    ),
  );
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  console.log("manifest.json updated with measured turn durations and RMS waveforms.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
