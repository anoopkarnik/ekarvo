#!/usr/bin/env node
/**
 * Generate, trim, loudness-normalize (-16 LUFS), and compress cached spoken audio
 * tracks for /landing/products Conversational Intelligence.
 *
 * Supports:
 *   1. Open Neural Speech via `edge-tts` (`--provider edge`, default when GEMINI_API_KEY is absent)
 *   2. Gemini Speech Generation (`GEMINI_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY`)
 *   3. Pre-rendered PCM clips (`--input-dir /path/to/turn-wavs`)
 *
 * Requires `ffmpeg` and `ffprobe`. Offline clips are named turn-01.wav, etc.
 */

import { Buffer } from "node:buffer";
import process from "node:process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";

const IS_DRIVE = process.argv.includes("--target=drive");
const ROOT = path.resolve(import.meta.dirname, "..");
const AUDIO_SUBDIR = IS_DRIVE ? "drive-voice" : "products-conversation";
const OUT_DIR = path.join(ROOT, "public", "audio", AUDIO_SUBDIR);
const INPUT_FLAG = process.argv.indexOf("--input-dir");
const INPUT_DIR = INPUT_FLAG >= 0 ? process.argv[INPUT_FLAG + 1] : undefined;
const GEMINI_MODEL =
  process.env.GEMINI_TTS_MODEL || "gemini-2.5-pro-preview-tts";
const PRODUCTS_TURNS = JSON.parse(
  fs.readFileSync(
    path.join(
      ROOT,
      "components/landing/ekarvo/kinetic/conversationNarration.json",
    ),
    "utf8",
  ),
);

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
    direction:
      "Speak in a natural, collaborative Indian English male voice asking about an invoice close status.",
  },
  maya: {
    voiceName: "Aoede",
    direction:
      "Speak in a calm, clear female voice as a finance operations analyst explaining a purchase order match.",
  },
};

const EDGE_VOICES = {
  jordan: { voice: "en-IN-PrabhatNeural", rate: "+2%", pitch: "-4Hz" },
  ekarvo: { voice: "en-US-AvaMultilingualNeural", rate: "-2%", pitch: "+2Hz" },
  rohan: { voice: "en-IN-PrabhatNeural", rate: "+1%", pitch: "-4Hz" },
  maya: { voice: "en-US-AvaMultilingualNeural", rate: "-2%", pitch: "+2Hz" },
};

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

function pcmToWavBuffer(
  pcmBuf,
  sampleRate = 24000,
  channels = 1,
  bitsPerSample = 16,
) {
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
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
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
  const inline = json?.candidates?.[0]?.content?.parts?.find(
    (p) => p?.inlineData,
  )?.inlineData;
  if (!inline?.data) throw new Error(`No audio data returned for ${turn.id}`);
  const raw = Buffer.from(inline.data, "base64");
  const rateMatch = (inline.mimeType || "").match(/rate=(\d+)/);
  const wav = (inline.mimeType || "").includes("wav")
    ? raw
    : pcmToWavBuffer(raw, rateMatch ? Number(rateMatch[1]) : 24000);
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
  execFileSync(
    "ffmpeg",
    [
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
    ],
    { stdio: "ignore" },
  );
  execFileSync(
    "ffmpeg",
    ["-y", "-i", normWav, "-codec:a", "libmp3lame", "-b:a", "96k", outMp3Path],
    { stdio: "ignore" },
  );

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

  // Read the per-turn amplitude envelope from normalized PCM.
  const buf = fs.readFileSync(normWav);
  const dataIdx = buf.indexOf("data");
  const pcmOffset = dataIdx >= 0 ? dataIdx + 8 : 44;
  const pcm = buf.subarray(pcmOffset);
  const totalSamples = Math.floor(pcm.length / 2);
  const bins = Math.max(32, Math.round(durationMs / 40));
  const waveform = [];
  for (let b = 0; b < bins; b++) {
    let sumSq = 0;
    const start = Math.floor((b * totalSamples) / bins);
    const end = Math.floor(((b + 1) * totalSamples) / bins);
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
const PRODUCT_PAUSES_MS = PRODUCTS_TURNS.map((turn) => turn.pauseAfterMs);
const DRIVE_PAUSES_MS = [450, 420, 520, 450, 540, 0];
const PAUSES_MS = IS_DRIVE ? DRIVE_PAUSES_MS : PRODUCT_PAUSES_MS;

function stitchConversation(assets, directory = OUT_DIR) {
  const inputs = assets.flatMap(({ id }) => [
    "-i",
    path.join(directory, `${id}.mp3`),
  ]);
  const clips = assets.map(({ durationMs }, index) => {
    const clipSeconds = (durationMs + (PAUSES_MS[index] ?? 0)) / 1000;
    return `[${index}:a]asetpts=N/SR/TB,apad=whole_dur=${clipSeconds},atrim=duration=${clipSeconds}[clip${index}]`;
  });
  const chain = assets.map((_, index) => `[clip${index}]`).join("");
  const filters = [
    ...clips,
    `${chain}concat=n=${assets.length}:v=0:a=1[conversation]`,
  ].join(";");
  execFileSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      ...inputs,
      "-filter_complex",
      filters,
      "-map",
      "[conversation]",
      "-ar",
      "24000",
      "-ac",
      "1",
      "-codec:a",
      "libmp3lame",
      "-b:a",
      "64k",
      path.join(directory, "conversation.mp3"),
    ],
    { stdio: "inherit" },
  );
  return `/audio/${AUDIO_SUBDIR}/conversation.mp3`;
}

async function main() {
  if (process.argv.includes("--stitch-cached")) {
    const manifestPath = path.join(OUT_DIR, "manifest.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    manifest.audioUrl = stitchConversation(manifest.turns);
    manifest.pausesMs = PAUSES_MS;
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    return;
  }

  if (INPUT_FLAG >= 0 && !INPUT_DIR) {
    throw new Error(
      "--input-dir requires a directory with rendered WAV clips.",
    );
  }

  const apiKey =
    process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const useEdge =
    !INPUT_DIR && (process.argv.includes("--provider=edge") || !apiKey);
  const edgeBin = useEdge ? findEdgeTtsBin() : null;
  if (useEdge && !edgeBin) throw new Error("No speech provider is configured.");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ekarvo-tts-"));
  const model = INPUT_DIR
    ? "offline-rendered"
    : useEdge
      ? "neural-speech-edge-tts"
      : GEMINI_MODEL;
  const voices = {};
  const assets = [];

  try {
    for (const turn of TURNS) {
      const rawPath = path.join(
        tmpDir,
        `${turn.id}.${useEdge ? "mp3" : "wav"}`,
      );
      if (INPUT_DIR) {
        fs.copyFileSync(path.join(INPUT_DIR, `${turn.id}.wav`), rawPath);
      } else if (useEdge) {
        generateWithEdge(edgeBin, turn, rawPath);
      } else {
        await generateWithGemini(apiKey, GEMINI_MODEL, turn, rawPath);
      }
      voices[turn.speaker] = INPUT_DIR
        ? "Offline recording"
        : useEdge
          ? EDGE_VOICES[turn.speaker].voice
          : GEMINI_VOICES[turn.speaker].voiceName;

      const outMp3 = path.join(tmpDir, `${turn.id}.mp3`);
      // Keep source and processed paths distinct when Edge returns an MP3.
      const processedPath = path.join(tmpDir, `processed-${turn.id}.mp3`);
      const { durationMs, waveform } = processAndMeasure(
        rawPath,
        processedPath,
      );
      if (!durationMs || waveform.every((value) => value === 0)) {
        throw new Error(`Silent or invalid clip for ${turn.id}.`);
      }
      fs.renameSync(processedPath, outMp3);
      assets.push({
        id: turn.id,
        audioUrl: `/audio/${AUDIO_SUBDIR}/${turn.id}.mp3`,
        durationMs,
        waveform,
      });
      console.log(`Prepared ${turn.id}: ${durationMs}ms`);
    }

    const audioUrl = stitchConversation(assets, tmpDir);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    for (const asset of [...assets, { id: "conversation" }]) {
      const filename = `${asset.id}.mp3`;
      fs.copyFileSync(
        path.join(tmpDir, filename),
        path.join(OUT_DIR, filename),
      );
    }
    fs.writeFileSync(
      path.join(OUT_DIR, "manifest.json"),
      `${JSON.stringify({ status: "ready", model, voices, audioUrl, pausesMs: PAUSES_MS, turns: assets }, null, 2)}\n`,
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
