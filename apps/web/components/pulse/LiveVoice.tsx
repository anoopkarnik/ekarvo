"use client";
import { useState, useEffect, useRef } from "react";
import { Mic, ShieldCheck, Headphones, Square } from "lucide-react";
import { LiveSpeech, type Meter, type Controls } from "./live-speech";

const chip =
  "inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm disabled:opacity-50 hover:bg-white/10";
const idle: Meter = { active: false, peak: 0, probability: 0 };
export function LiveVoice() {
  const live = useRef<LiveSpeech | null>(null);
  const [running, setRunning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [meter, setMeter] = useState(idle);
  const [error, setError] = useState("");
  const [controls, setControls] = useState<Controls>({
    noise: true,
    clarity: true,
    bypass: false,
    soften: 0.6,
  });
  const [monitor, setMonitor] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [echo, setEcho] = useState<boolean>();
  const [sink, setSink] = useState("");
  const [transcribe, setTranscribe] = useState(false);
  const [asr, setAsr] = useState<"off" | "loading" | "on" | "unavailable">(
    "off",
  );
  const [words, setWords] = useState("");
  const [partial, setPartial] = useState("");
  const transcript = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = transcript.current;
    if (el && !window.getSelection()?.toString())
      el.scrollTop = el.scrollHeight;
  }, [words, partial]);
  function clear() {
    setWords("");
    setPartial("");
  }
  function stop(finishText = false) {
    const session = live.current;
    if (session && finishText) {
      void session.finish().then(() => {
        if (live.current === session) live.current = null;
      });
    } else {
      session?.stop();
      live.current = null;
    }
    setStarting(false);
    setRunning(false);
    setMonitor(false);
    setMeter(idle);
    setSwitching(false);
    setDevices([]);
    setSink("");
    setEcho(undefined);
    setAsr("off");
  }
  useEffect(() => {
    const leave = () => {
      live.current?.stop();
      live.current = null;
    };
    const pageHide = () => {
      stop();
      clear();
    };
    window.addEventListener("pagehide", pageHide);
    return () => {
      window.removeEventListener("pagehide", pageHide);
      leave();
    };
  }, []);
  async function start() {
    if (running || starting) return;
    live.current?.stop();
    live.current = null;
    setStarting(true);
    setError("");
    clear();
    let session: LiveSpeech | undefined;
    try {
      session = new LiveSpeech(
        {
          meter: setMeter,
          error: () => {
            stop();
            setError(
              "Audio processing stopped. Check your input device and start again.",
            );
          },
          ready: setAsr,
          caption: (text, final) => {
            if (final) {
              if (text.trim())
                setWords((old) =>
                  (old + " " + text.trim()).trim().slice(-32000),
                );
              setPartial("");
            } else setPartial(text);
          },
        },
        controls,
      );
      live.current = session;
      const available = await session.start();
      if (!available || session !== live.current) return;
      setDevices(available.outputs);
      setEcho(available.echo);
      setStarting(false);
      setRunning(true);
      if (transcribe) void session.transcribe(true);
    } catch (e) {
      if (session && session !== live.current) return;
      stop();
      setError(
        e instanceof Error && e.name === "NotAllowedError"
          ? "Allow microphone access in your browser, then try again."
          : "Could not start live audio. Check the microphone and use a browser with AudioWorklet support.",
      );
    }
  }
  function update(change: Partial<Controls>) {
    const next = { ...controls, ...change };
    setControls(next);
    live.current?.configure(next);
  }
  async function route(enable: boolean) {
    const session = live.current;
    if (!session) return;
    setError("");
    setSwitching(true);
    try {
      await session.listen(enable, sink);
      if (session === live.current) setMonitor(enable);
    } catch {
      if (session === live.current) {
        setError("Could not use this output. Try the default device.");
        setMonitor(false);
      }
    } finally {
      if (session === live.current) setSwitching(false);
    }
  }
  return (
    <div className="space-y-4 py-4 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h3 className="text-xl font-medium">{"Live voice"}</h3>
          <p className="mt-1 flex items-center gap-2 text-xs text-[#c5ded5]">
            <ShieldCheck className="size-4" />
            {"On this device · No audio saved or uploaded"}
          </p>
        </div>
        {starting || running ? (
          <button
            className={chip + " bg-red-900/60"}
            onClick={() => stop(running && transcribe)}
          >
            <Square className="size-4" />
            {starting ? "Cancel" : "Stop mic"}
          </button>
        ) : (
          <button
            className="inline-flex items-center gap-2 rounded-full bg-[#bcf6d3] px-4 py-2 font-semibold text-[#123530]"
            onClick={() => void start()}
          >
            <Mic className="size-4" />
            {"Start live mic"}
          </button>
        )}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl bg-black/20 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium" role="status">
              {starting
                ? "Starting microphone…"
                : !running
                  ? "Microphone off"
                  : meter.active
                    ? "Voice detected"
                    : "Listening for speech"}
            </span>
            {running && (
              <span className="text-xs text-[#c5ded5]">
                {controls.bypass ? "Original" : "Enhanced"}
                {" · 10 ms frames"}
              </span>
            )}
          </div>
          <div className="flex h-6 items-stretch gap-1" aria-hidden="true">
            {Array.from({ length: 36 }, (_, i) => (
              <span
                key={i}
                className={
                  "flex-1 rounded-sm " +
                  (i / 36 < Math.sqrt(meter.peak)
                    ? i > 31
                      ? "bg-amber-300"
                      : "bg-emerald-300"
                    : "bg-white/15")
                }
              />
            ))}
          </div>
          <label
            className="flex items-center justify-between gap-3"
            htmlFor="soften"
          >
            {"Accent softening"}
            <span className="tabular-nums text-[#bdf6d1]">
              {Math.round(100 * controls.soften)}
              {"%"}
            </span>
          </label>
          <input
            className="w-full accent-[#bcf6d3]"
            type="range"
            min={0}
            max={100}
            id="soften"
            disabled={starting || controls.bypass}
            value={Math.round(100 * controls.soften)}
            onChange={(e) => update({ soften: Number(e.target.value) / 100 })}
          />
          <p className="text-xs leading-relaxed text-[#c5ded5]">
            {
              "Gently adjusts vowel resonance while keeping your pitch and timing. Use a low setting for a subtle change."
            }
          </p>
          <div className="flex flex-wrap gap-4">
            <label>
              <input
                className="mr-2 accent-emerald-300"
                type="checkbox"
                checked={controls.noise}
                disabled={starting || controls.bypass}
                onChange={(e) => update({ noise: e.target.checked })}
              />
              {"Noise reduction"}
            </label>
            <label>
              <input
                className="mr-2 accent-emerald-300"
                type="checkbox"
                checked={controls.clarity}
                disabled={starting || controls.bypass}
                onChange={(e) => update({ clarity: e.target.checked })}
              />
              {"Voice clarity"}
            </label>
          </div>
          <p className="text-xs text-[#c5ded5]">
            {echo === false
              ? "Echo cancellation unavailable on this input."
              : echo
                ? "Echo cancellation active."
                : "Uses device echo cancellation when available."}
          </p>
        </div>
        <div className="space-y-4 rounded-xl border border-white/20 p-4">
          <h4 className="flex items-center gap-2 font-medium">
            <Headphones className="size-4" />
            {"Live output"}
          </h4>
          <p className="text-sm leading-relaxed text-[#c5ded5]">
            {
              "Use headphones to avoid feedback. Turn on output to hear the result. For a call, route output to a virtual audio device and select that device as your call microphone."
            }
          </p>
          {!!devices.length && (
            <select
              aria-label="Output device"
              className="w-full rounded-lg bg-[#264b43] p-2"
              value={sink}
              disabled={monitor || switching}
              onChange={(e) => setSink(e.target.value)}
            >
              <option value="">{"System default output"}</option>
              {devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || "Audio device"}
                </option>
              ))}
            </select>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              className={chip}
              disabled={!running || switching}
              aria-pressed={monitor}
              onClick={() => void route(!monitor)}
            >
              {monitor ? "Mute output" : "Enable output"}
            </button>
            <button
              className={chip}
              disabled={!running}
              aria-pressed={controls.bypass}
              onClick={() => update({ bypass: !controls.bypass })}
            >
              {controls.bypass ? "Use enhanced" : "Compare original"}
            </button>
          </div>
          <p className="text-xs text-[#c5ded5]">
            {monitor
              ? "Output on. Stop the mic before disconnecting headphones."
              : "Output muted. No sound is sent to other apps."}
          </p>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-amber-200">
          {error}
        </p>
      )}
      <div className="space-y-3 border-t border-white/15 pt-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="font-medium">
            <input
              type="checkbox"
              className="mr-2 accent-emerald-300"
              checked={transcribe}
              disabled={starting}
              onChange={(e) => {
                const on = e.target.checked;
                setTranscribe(on);
                clear();
                if (running) void live.current?.transcribe(on);
                else live.current?.stop();
              }}
            />
            {"Transcribe"}
          </label>
          <span className="text-xs text-[#c5ded5]">
            {
              "English · Shows the latest 32,000 characters. Text clears when you close this panel, turn transcription off or start again."
            }
          </span>
          {transcribe && (
            <button
              className="ml-auto underline"
              onClick={() => {
                clear();
                if (running) live.current?.resetTranscript();
                else live.current?.stop();
              }}
            >
              {"Clear text"}
            </button>
          )}
        </div>
        {transcribe && (
          <div
            ref={transcript}
            data-private="true"
            className="ph-no-capture fs-exclude max-h-52 select-text overflow-auto whitespace-pre-wrap break-words rounded-xl bg-black/20 p-3 leading-relaxed"
          >
            {asr === "loading" ? (
              "Loading speech recognition on this device…"
            ) : asr === "unavailable" ? (
              "Local recognition unavailable. Voice processing is still active."
            ) : words || partial ? (
              <>
                {words} <span className="text-[#c5ded5]">{partial}</span>
              </>
            ) : running ? (
              "Ready for speech…"
            ) : (
              "Start the microphone to transcribe."
            )}
          </div>
        )}
      </div>
    </div>
  );
}
