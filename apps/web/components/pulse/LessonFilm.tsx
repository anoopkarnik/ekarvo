"use client";
import { useEffect, useRef, useState } from "react";
import { useTRPCClient } from "@/trpc/client";

type Shot = { title: string; words: string; audio: AudioBuffer; start: number };
function frame(
  ctx: CanvasRenderingContext2D,
  shot: Shot,
  index: number,
  time: number,
  duration: number,
) {
  const bg = ctx.createRadialGradient(
    1100 + 60 * Math.cos(time),
    240,
    0,
    1040,
    280,
    950,
  );
  bg.addColorStop(0, "#267965");
  bg.addColorStop(1, "#092e2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);
  const mint = "#bef8ce";
  ctx.fillStyle = mint;
  ctx.font = "bold 23px system-ui";
  ctx.fillText("PULSE    /    PRACTICE", 72, 80);
  ctx.font = "24px monospace";
  ctx.fillText("0" + (index + 1) + "   /   03", 1035, 80);
  for (let i = 0; i < 22; i++) {
    ctx.beginPath();
    const r = 105 + i * 5;
    for (let j = 0; j <= 160; j++) {
      const theta = (j / 160) * Math.PI * 2;
      const radius =
        r +
        14 * Math.sin(4 * theta + time + i * 0.12) +
        12 * Math.cos(3 * theta - time * 0.55);
      const x = 1085 + Math.cos(theta) * radius,
        y = 365 + Math.sin(theta) * radius;
      if (j === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(174,255,211," + (0.16 + i * 0.018) + ")";
    ctx.stroke();
  }
  ctx.fillStyle = mint;
  ctx.font = "bold 26px system-ui";
  ctx.fillText(shot.title.toUpperCase(), 72, 196);
  ctx.fillStyle = "white";
  let font = 48;
  const wrap = () => {
    ctx.font = "500 " + font + "px system-ui";
    const lines: string[] = [];
    for (const word of shot.words.split(/\s+/)) {
      const last = lines.at(-1);
      if (last && ctx.measureText(last + " " + word).width < 780)
        lines[lines.length - 1] = last + " " + word;
      else lines.push(word);
    }
    return lines;
  };
  let lines = wrap();
  while (lines.length * font * 1.25 > 370 && font > 24) {
    font -= 2;
    lines = wrap();
  }
  const lift = 12 * Math.exp(-6 * Math.max(0, time - shot.start));
  lines.forEach((line, i) =>
    ctx.fillText(line, 72, 268 + i * font * 1.25 + lift, 780),
  );
  ctx.fillStyle = "#ffffff38";
  ctx.fillRect(72, 646, 1136, 5);
  ctx.fillStyle = mint;
  ctx.fillRect(72, 646, 1136 * Math.min(1, time / duration), 5);
}

export function LessonFilm({
  scope,
  script,
}: {
  scope: { organizationId: string; accountId: string };
  script: string[];
}) {
  const voice = useTRPCClient().pulse.frontline.voice;
  const canvas = useRef<HTMLCanvasElement>(null);
  const job = useRef<AbortController | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [film, setFilm] = useState("");
  useEffect(
    () => () => {
      job.current?.abort();
      if (film) URL.revokeObjectURL(film);
    },
    [film],
  );
  async function make() {
    const target = canvas.current;
    if (!target || job.current) return;
    if (
      !window.MediaRecorder ||
      !target.captureStream ||
      !MediaRecorder.isTypeSupported("video/webm")
    ) {
      setError("Use a browser with WebM recording, such as Chrome.");
      return;
    }
    const abort = new AbortController();
    job.current = abort;
    const context = new AudioContext();
    const tracks: MediaStreamTrack[] = [];
    let timer: ReturnType<typeof setInterval> | undefined;
    const hidden = () => {
      if (document.hidden) abort.abort();
    };
    document.addEventListener("visibilitychange", hidden);
    try {
      setError("");
      setStatus("Preparing narration…");
      await context.resume();
      const ctx = target.getContext("2d")!;
      const shots: Shot[] = [];
      let duration = 0;
      for (const [i, text] of script.entries()) {
        abort.signal.throwIfAborted();
        setStatus("Recording narration · " + (i + 1) + " / 3");
        const res = await voice.mutate(
          {
            organizationId: scope.organizationId,
            accountId: scope.accountId,
            request: { kind: "say", text, profile: "pulse" },
          },
          { signal: abort.signal },
        );
        if (!("wav" in res)) throw new Error();
        const bytes = Uint8Array.from(atob(res.wav), (c) => c.charCodeAt(0));
        const audio = await context.decodeAudioData(bytes.buffer);
        shots.push({
          start: duration,
          audio,
          words: text,
          title: ["The finding", "The check", "Your next item"][i]!,
        });
        duration += audio.duration + 0.55;
      }
      abort.signal.throwIfAborted();
      const output = context.createMediaStreamDestination();
      frame(ctx, shots[0]!, 0, 0, duration);
      tracks.push(
        ...target.captureStream(24).getVideoTracks(),
        ...output.stream.getAudioTracks(),
      );
      const recorder = new MediaRecorder(new MediaStream(tracks), {
        mimeType: "video/webm",
        videoBitsPerSecond: 2200000,
      });
      const chunks: Blob[] = [];
      const movie = await new Promise<Blob>((resolve, reject) => {
        recorder.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        recorder.onerror = () => reject(new Error());
        recorder.onstop = () =>
          resolve(new Blob(chunks, { type: "video/webm" }));
        abort.signal.addEventListener(
          "abort",
          () => {
            if (recorder.state !== "inactive") recorder.stop();
            reject(new Error());
          },
          { once: true },
        );
        recorder.start();
        const start = context.currentTime + 0.2;
        for (const shot of shots) {
          const clip = context.createBufferSource();
          clip.buffer = shot.audio;
          clip.connect(output);
          clip.start(start + shot.start);
        }
        let index = 0;
        timer = setInterval(() => {
          const time = Math.max(context.currentTime - start, 0);
          if (time >= duration) {
            clearInterval(timer);
            recorder.stop();
            return;
          }
          if (shots[index + 1] && time >= shots[index + 1]!.start) index++;
          frame(ctx, shots[index]!, index, time, duration);
          setStatus(
            "Rendering lesson · " + Math.floor((time * 100) / duration) + "%",
          );
        }, 1000 / 24);
      });
      abort.signal.throwIfAborted();
      setFilm(URL.createObjectURL(movie));
    } catch {
      setError(
        abort.signal.aborted
          ? "Recording cancelled."
          : "Could not render the lesson. Check local voice availability.",
      );
    } finally {
      clearInterval(timer);
      tracks.forEach((t) => t.stop());
      void context.close();
      job.current = null;
      document.removeEventListener("visibilitychange", hidden);
      setStatus("");
    }
  }
  return (
    <div className="space-y-2">
      <canvas
        ref={canvas}
        className={
          status.startsWith("Rendering") ? "w-full rounded-xl" : "hidden"
        }
        width={1280}
        height={720}
        aria-label="Lesson preview"
      />
      {film ? (
        <>
          <video
            controls
            playsInline
            className="w-full rounded-xl"
            aria-label="Narrated lesson with on-screen transcript"
            src={film}
          />
          <a
            className="inline-block underline"
            href={film}
            download="pulse-practice.webm"
          >
            {"Save narrated lesson"}
          </a>
        </>
      ) : (
        <button
          className="rounded-full bg-[#bcf6d3] px-4 py-2 font-semibold text-[#103832]"
          onClick={() => (status ? job.current?.abort() : void make())}
        >
          {status ? "Cancel" : "Generate lesson video"}
        </button>
      )}
      <span className="ml-2" role="status">
        {error || status}
      </span>
    </div>
  );
}
