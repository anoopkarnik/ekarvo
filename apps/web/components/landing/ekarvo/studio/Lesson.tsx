"use client";
import { useRef, useState, useEffect } from "react";
import { Play, Download, ArrowDown } from "lucide-react";
import s from "./studio.module.css";

const scenes = [
  [
    "Read the approval",
    "The owner approved a change.",
    "Permission to update",
    "09:41",
    "Owner approved",
    "Schedule unchanged",
  ],
  [
    "Check publication",
    "Compare the live record.",
    "Hours and date must match",
    "09:46",
    "08:00 – 20:00",
    "12 January",
  ],
  [
    "Confirm the change",
    "Now tell the customer.",
    "The published record is proof",
    "09:47",
    "Hours verified",
    "Date verified",
  ],
] as const;
const captions = [
  "Maya, the owner approved the change. That gives you permission to update the schedule.",
  "Now open the published record. Check both the hours and the start date against the request.",
  "They match. Now you can tell the customer. Approval gives permission. The published record gives you proof.",
];
function frame(c: CanvasRenderingContext2D, n: number, t: number) {
  const scene = scenes[n]!,
    mint = "#a9f3d5",
    white = "#f6f6ec",
    gold = "#ffd091";
  const gradient = c.createLinearGradient(0, 0, 1280, 720);
  gradient.addColorStop(0, "#0c302e");
  gradient.addColorStop(1, "#031514");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 1280, 720);
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color = white,
  ) {
    c.font = "500 " + size + "px Arial";
    c.fillStyle = color;
    c.fillText(value, x, y);
  }
  text("P U L S E    /    M A Y A ’ S   L E S S O N", 66, 72, 20, mint);
  text("0" + (n + 1) + "   /   03", 1100, 72, 22);
  for (let i = 0; i < 38; i++) {
    c.beginPath();
    c.moveTo(-10, 605 + i * 2);
    c.bezierCurveTo(
      485,
      780 - i * 6,
      680,
      260 + Math.sin(t * 4 + i * 0.02) * 130 + i * 9,
      1300,
      370 + 100 * Math.sin(i * 0.08 + t * 3),
    );
    c.strokeStyle = "rgba(125,237,195,.15)";
    c.stroke();
  }
  const ease = (start: number) =>
    1 - Math.pow(1 - Math.min(1, Math.max(0, (t - start) * 5)), 3);
  c.globalAlpha = 0.25 + 0.75 * ease(0);
  text(scene[1], 66, 189 + 26 * (1 - ease(0)), 69);
  text(scene[2], 69, 250, 33, mint);
  c.globalAlpha = 1;
  const x = 115 + Math.min(1, (n + t) / 3) * 1040;
  c.fillStyle = "#466761";
  c.fillRect(115, 505, 1040, 3);
  c.fillStyle = mint;
  c.fillRect(115, 505, x - 115, 4);
  for (let i = 0; i < 3; i++) {
    const left = 68 + 388 * i;
    c.fillStyle = i === n ? white : "#133733";
    c.beginPath();
    c.roundRect(left, 347, 367, 124, 12);
    c.fill();
    text(scenes[i]![3], left + 24, 391, 22, i === n ? "#086956" : mint);
    text(scenes[i]![0], left + 24, 439, 27, i === n ? "#0a2621" : white);
  }
  c.beginPath();
  c.arc(x, 506, 10, 0, Math.PI * 2);
  c.fillStyle = gold;
  c.fill();
  [scene[4], scene[5]].forEach((label, i) => {
    c.globalAlpha = ease(0.15 + i * 0.32);
    text(
      label,
      68 + i * 560,
      607 + 24 * (1 - c.globalAlpha),
      36,
      i === 1 && !n ? gold : mint,
    );
  });
  c.globalAlpha = 1;
}
export function Lesson() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stop = useRef<() => void>(() => {});
  const [format, setFormat] = useState("webm");
  const [url, setUrl] = useState(""),
    [scene, setScene] = useState(-1),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) frame(ctx, 0, 0.56);
    return () => {
      stop.current();
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);
  useEffect(() => {
    if (!busy) return;
    const interrupt = () => {
      stop.current();
      setScene(-1);
      setBusy(false);
      setStatus("Rendering stopped for audio playback.");
    };
    document.addEventListener("play", interrupt, true);
    return () => document.removeEventListener("play", interrupt, true);
  }, [busy]);
  async function generate() {
    if (busy) return;
    setBusy(true);
    setStatus("Loading narration and procedure 3.2…");
    let cancelled = false;
    try {
      const context = new AudioContext();
      stop.current = () => {
        cancelled = true;
        void context.close();
      };
      const screen = canvas.current!;
      let animation = 0;
      const mix = context.createMediaStreamDestination();
      const stream = screen.captureStream?.(25);
      stream?.addTrack(mix.stream.getAudioTracks()[0]!);
      const recorder =
        stream && typeof MediaRecorder !== "undefined"
          ? new MediaRecorder(stream)
          : null;
      const chunks: Blob[] = [];
      function close() {
        cancelled = true;
        cancelAnimationFrame(animation);
        if (recorder?.state === "recording") recorder.stop();
        stream?.getTracks().forEach((track) => track.stop());
        if (context.state !== "closed") void context.close();
      }
      stop.current = close;
      await context.resume();
      const tracks = await Promise.all(
        scenes.map(async (_, i) => {
          const data = await fetch("/audio/studio/lesson" + i + ".mp3");
          return context.decodeAudioData(await data.arrayBuffer());
        }),
      );
      if (cancelled) return;
      if (recorder) {
        recorder.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        recorder.onstop = () => {
          if (cancelled) return;
          setFormat(recorder.mimeType.includes("mp4") ? "mp4" : "webm");
          if (chunks.length)
            setUrl(
              URL.createObjectURL(
                new Blob(chunks, { type: recorder.mimeType }),
              ),
            );
          setBusy(false);
          setStatus("Your lesson is ready.");
          close();
        };
        recorder.start();
      }
      const start = context.currentTime + 0.12;
      let end = start;
      const starts = tracks.map((track) => {
        const node = context.createBufferSource();
        node.buffer = track;
        node.connect(mix);
        node.connect(context.destination);
        const when = end;
        node.start(when);
        end += track.duration + 0.35;
        return when;
      });
      function render() {
        if (cancelled) return;
        const now = context.currentTime;
        const n = starts.reduce(
          (current, at, i) => (at <= now ? i : current),
          0,
        );
        const fraction = Math.max(
          0,
          Math.min(1, (now - starts[n]!) / tracks[n]!.duration),
        );
        setScene(n);
        setStatus(
          "Rendering scene " +
            (n + 1) +
            " of 3 · " +
            Math.round(((n + fraction) / 3) * 100) +
            "%",
        );
        frame(screen.getContext("2d")!, n, fraction);
        if (now < end) animation = requestAnimationFrame(render);
        else if (recorder) recorder.stop();
        else {
          close();
          setBusy(false);
          setStatus("Lesson complete. Replay by generating again.");
        }
      }
      render();
    } catch {
      if (cancelled) return;
      stop.current();
      setBusy(false);
      setStatus("Video unavailable. Read the lesson transcript below.");
    }
  }
  return (
    <section id="studio" className={s.studio}>
      <div className={s.bound}>
        <span className={s.label}>Pulse / Personal training</span>
        <h2>
          From a missed check
          <br /> to a video made for Maya.
        </h2>
        <div className={s.edit}>
          <div>
            <p>
              At 9:42 Maya told a customer their change was live. The schedule
              updated four minutes later. Pulse turns that gap into a lesson
              using the approved procedure.
            </p>
            <ol>
              {scenes.map(([name], i) => (
                <li key={name} data-lit={i === scene || !!url}>
                  <span>0{i + 1}</span>
                  {name}
                </li>
              ))}
            </ol>
            {url ? (
              <a
                className={s.cta}
                href={url}
                download={"Maya-lesson." + format}
              >
                <Download size={17} />
                Save video
              </a>
            ) : (
              <button
                className={s.cta}
                onClick={
                  busy
                    ? () => {
                        stop.current();
                        setBusy(false);
                        setScene(-1);
                        setStatus("");
                      }
                    : generate
                }
              >
                {busy ? (
                  "Stop rendering"
                ) : (
                  <>
                    <Play size={16} />
                    Generate video
                  </>
                )}
              </button>
            )}
            <small role="status">{status}</small>
          </div>
          <div>
            <canvas
              ref={canvas}
              width="1280"
              height="720"
              hidden={!!url}
              aria-label="Video storyboard for Maya"
            />
            {url && (
              <video
                controls
                playsInline
                src={url}
                aria-label="Maya’s completed lesson"
              />
            )}
            <div className={s.sub}>
              {busy && scene >= 0 ? (
                captions[scene]
              ) : (
                <a href="#training">
                  Practice the last check <ArrowDown size={16} />
                </a>
              )}
            </div>
            <details>
              <summary>Lesson transcript</summary>
              {captions.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}
