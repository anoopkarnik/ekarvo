"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  AudioLines,
  ChevronDown,
  Mic,
  Orbit,
  Pause,
  Square,
  Volume2,
  X,
} from "lucide-react";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@/trpc/routers/_app";
import { useTRPCClient } from "@/trpc/client";
import { pulseRolePages } from "@/lib/pulse/navigation";
import type { PulseRole } from "@/lib/pulse/policy";
import { LiveVoice } from "./LiveVoice";
import { Practice } from "./Practice";
import { Drive } from "./Drive";
import { microphone, pcm16 } from "./pulse-audio";

type Reply = inferRouterOutputs<AppRouter>["pulse"]["frontline"]["ask"];
type Panel = "ask" | "accent" | "drive" | "practice";
type Props = {
  scope: {
    organizationId: string;
    accountId: string;
    operatingDate: string;
    from: string;
    through: string;
  };
  role: PulseRole;
  account: string;
  timezone: string;
  go: (page: string) => void;
};
const chip =
  "inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-50";
const bright =
  "flex items-center justify-center gap-2 rounded-full bg-[#bcf6d3] px-4 py-2 text-sm font-semibold text-[#123530] disabled:opacity-50";
function Wave({ active }: { active: boolean }) {
  return (
    <span aria-hidden className="inline-flex h-7 items-center gap-[3px]">
      {[5, 11, 17, 8, 23, 28, 16, 9, 19, 13, 6].map((h, i) => (
        <i
          key={i}
          className={
            "w-[2px] rounded-full bg-[#96efbb] " +
            (active ? "motion-safe:animate-pulse" : "")
          }
          style={{
            height: h,
            animationDelay: i * 0.08 + "s",
            animationDuration: ".6s",
          }}
        />
      ))}
    </span>
  );
}

export function PulseConsole({ scope, account, role, timezone, go }: Props) {
  const api = useTRPCClient().pulse.frontline;
  const manager = role === "OPS_MANAGER" || role === "TEAM_LEAD";
  const [panel, setPanel] = useState<Panel | null>(null);
  const [draft, setDraft] = useState("");
  const [history, setHistory] = useState<(Reply & { question: string })[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [turns, setTurns] = useState(0);
  const [resume, setResume] = useState(false);
  const [error, setError] = useState("");
  const stopMic = useRef<((cancel?: boolean) => void) | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const outputContext = useRef<AudioContext | null>(null);
  const currentClip = useRef<AudioBufferSourceNode | null>(null);
  // Start the device from the button gesture. Safari can reject a new player
  // created only after transcription, navigation and synthesis have finished.
  function preparePlayback() {
    if (!window.AudioContext) return;
    const context = (outputContext.current ??= new AudioContext());
    if (context.state !== "running") void context.resume().catch(() => {});
  }
  const epoch = useRef(0);
  const last = history.at(-1);
  const stopAudio = () => {
    if (currentClip.current) {
      currentClip.current.onended = null;
      currentClip.current.stop();
      currentClip.current = null;
    }
    audio.current?.pause();
    audio.current = null;
    setPlaying(false);
  };
  const reset = () => {
    setTurns(0);
    setResume(false);
    epoch.current++;
    stopMic.current?.(true);
    stopMic.current = null;
    stopAudio();
    setListening(false);
    setBusy(false);
    setStatus("");
    setError("");
  };
  useEffect(
    () => () => {
      epoch.current++;
      stopMic.current?.(true);
      audio.current?.pause();
      currentClip.current?.stop();
      void outputContext.current?.close();
      outputContext.current = null;
    },
    [],
  );
  const open = (next: Panel | null) => {
    reset();
    setPanel(next);
  };
  const play = async (url: string) => {
    stopAudio();
    const context = outputContext.current;
    if (
      context?.state === "running" &&
      url.startsWith("data:audio/wav;base64,")
    ) {
      const token = epoch.current;
      const bytes = Uint8Array.from(
        atob(url.slice(url.indexOf(",") + 1)),
        (c) => c.charCodeAt(0),
      );
      const buffer = await context.decodeAudioData(bytes.buffer);
      if (token !== epoch.current) return;
      stopAudio();
      const clip = context.createBufferSource();
      currentClip.current = clip;
      clip.buffer = buffer;
      clip.connect(context.destination);
      clip.onended = () => {
        if (currentClip.current !== clip) return;
        currentClip.current = null;
        setPlaying(false);
        if (!document.hidden) setResume(true);
      };
      clip.start();
      setPlaying(true);
      return;
    }
    const player = new Audio(url);
    audio.current = player;
    player.onended = () => {
      if (audio.current === player) {
        stopAudio();
        if (!document.hidden) setResume(true);
      }
    };
    try {
      if (audio.current !== player) return;
      await player.play();
      if (audio.current === player) setPlaying(true);
    } catch {
      if (audio.current === player) setTurns(0);
      if (audio.current === player)
        setError(
          "Playback was blocked. Check your output device, then press play.",
        );
    }
  };
  async function say(text: string, token: number) {
    setStatus("Preparing audio…");
    const res = await api.voice.mutate({
      ...scope,
      request: { kind: "say", text: text.slice(0, 500), profile: "pulse" },
    });
    if (epoch.current === token && "wav" in res)
      await play("data:audio/wav;base64," + res.wav);
  }
  async function run(task: (token: number) => Promise<void>) {
    const token = ++epoch.current;
    setBusy(true);
    setError("");
    stopAudio();
    try {
      await task(token);
    } catch (e) {
      if (token === epoch.current) setTurns(0);
      if (token === epoch.current)
        setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      if (token === epoch.current) {
        setBusy(false);
        setStatus("");
      }
    }
  }
  async function answer(question: string, spoken: boolean, token: number) {
    if (!question.trim()) return;
    if (
      spoken &&
      /^(stop|end session|stop listening|cancel)[.!?]?$/i.test(question.trim())
    ) {
      reset();
      return;
    }
    setPanel("ask");
    setDraft("");
    setStatus("Checking Pulse…");
    const result = await api.ask.mutate({
      ...scope,
      question,
      previous: last?.topic,
    });
    if (epoch.current !== token) return;
    setHistory((h) => [...h, { ...result, question }].slice(-6));
    if (result.panel) {
      setTurns(0);
      setPanel(result.panel);
    } else if (
      role === "OPERATOR" &&
      result.topic === "lessons" &&
      /practice|quiz|flash ?card/i.test(question)
    ) {
      setTurns(0);
      setPanel("practice");
    }
    if (
      result.page &&
      (pulseRolePages[role] as readonly string[]).includes(result.page)
    )
      go(result.page);
    if (spoken) await say(result.answer, token);
  }
  function ask(q: string) {
    void run((token) => answer(q, false, token));
  }
  async function listen(automatic = false) {
    if (listening) {
      stopMic.current?.();
      return;
    }
    if (!automatic) preparePlayback();
    if (!automatic) reset();
    else stopAudio();
    setPanel("ask");
    setBusy(true);
    setStatus("Waiting for microphone…");
    const token = epoch.current;
    const fail = () => {
      if (epoch.current !== token) return;
      setBusy(false);
      setListening(false);
      setStatus("");
      setTurns(0);
      setError("Microphone unavailable. Allow access or type instead.");
    };
    try {
      const stop = await microphone((blob) => {
        if (epoch.current !== token) return;
        stopMic.current = null;
        setListening(false);
        void run(async (current) => {
          setStatus("Transcribing…");
          const pcm = await pcm16(blob);
          if (current !== epoch.current) return;
          const res = await api.voice.mutate({
            ...scope,
            request: { kind: "listen", pcm },
          });
          if (current !== epoch.current) return;
          if (!("transcript" in res) || !res.transcript)
            throw new Error(
              "No clear speech detected. Try speaking closer to the microphone.",
            );
          await answer(res.transcript, true, current);
        });
      }, fail);
      if (epoch.current !== token) {
        stop(true);
        return;
      }
      stopMic.current = stop;
      setListening(true);
      setStatus("Listening · pause to finish");
    } catch {
      fail();
    }
  }
  useEffect(() => {
    if (!resume) return;
    setResume(false);
    if (turns <= 1 || error || document.hidden) {
      setTurns(0);
      return;
    }
    setTurns(turns - 1);
    void listen(true);
    // Resume only at the end of a playback, using the current topic and profile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume]);
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) reset();
    };
    document.addEventListener("visibilitychange", hidden);
    return () => document.removeEventListener("visibilitychange", hidden);
    // Cancel capture and speech even if the browser suspends timers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const handsFree = () =>
    turns ? (
      <button className={chip + " bg-red-700"} onClick={reset}>
        {"End session · " + turns + " left"}
      </button>
    ) : (
      <button
        disabled={busy || playing}
        className={chip}
        onClick={() => {
          reset();
          preparePlayback();
          setTurns(4);
          void listen(true);
        }}
      >
        {"Hands-free · 4 questions"}
      </button>
    );
  const mic = () => (
    <button
      type="button"
      disabled={(busy && !listening) || (!!turns && !listening)}
      onClick={() => void listen()}
      className={listening ? chip + " bg-red-700" : bright}
    >
      {listening ? <Square className="size-4" /> : <Mic className="size-4" />}
      {listening ? "Stop" : "Talk"}
    </button>
  );
  const suggestions =
    role === "OPERATOR"
      ? [
          "What’s my next assignment?",
          "How is my quality?",
          "Open my development",
        ]
      : [
          "Where is work piling up?",
          "Forecast next week",
          "What’s affecting quality?",
          manager ? "Open Drive" : "Open decision lab",
        ];
  return (
    <section
      aria-label="Pulse assistant"
      className="mb-4 min-w-0 overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_top_left,#245e52,#102f2d_68%)] px-4 py-3 text-white shadow-sm md:px-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          className="mr-auto flex items-center gap-3 py-1 pr-3 text-left"
          aria-expanded={panel === "ask"}
          onClick={() => open(panel === "ask" ? null : "ask")}
        >
          <Wave active={listening || playing} />
          <span className="text-base font-medium">{"Ask Pulse"}</span>
          <ChevronDown className="size-4" />
        </button>
        {!panel && (
          <span className="mr-auto hidden text-sm text-[#c2dbd0] xl:block">
            {"Ask a question or open a page by voice."}
          </span>
        )}
        <button
          className={chip + (panel === "accent" ? " bg-white/15" : "")}
          aria-pressed={panel === "accent"}
          onClick={() => open(panel === "accent" ? null : "accent")}
        >
          <AudioLines className="size-4" />
          {"Accent masking"}
        </button>
        {role === "OPERATOR" && (
          <button
            className={chip}
            aria-pressed={panel === "practice"}
            onClick={() => open(panel === "practice" ? null : "practice")}
          >
            {"Practice"}
          </button>
        )}
        {manager && (
          <button
            className={chip + (panel === "drive" ? " bg-white/15" : "")}
            aria-pressed={panel === "drive"}
            onClick={() => open(panel === "drive" ? null : "drive")}
          >
            <Orbit className="size-4 text-amber-200" />
            {"Drive"}
          </button>
        )}
        {!panel && mic()}
        {panel && (
          <button
            aria-label="Close panel"
            className="rounded-full p-2 hover:bg-white/10"
            onClick={() => open(null)}
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      {panel && (
        <div className="mt-3 border-t border-white/15 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#c5ded5]">
            <span>
              {account}
              {" ·"}{" "}
              {panel === "ask"
                ? scope.from + " – " + scope.through
                : scope.operatingDate}
            </span>
            {panel === "ask" && (
              <span>{"English · local voice · 18 sec per recording"}</span>
            )}
          </div>
          {panel === "ask" && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#c5ded5]">
              {handsFree()}
              <span>{"Hands-free listens again after each spoken reply."}</span>
            </div>
          )}
          {panel === "practice" && role === "OPERATOR" && (
            <Practice
              scope={scope}
              go={() => {
                open(null);
                go("my-development");
              }}
            />
          )}
          {panel === "drive" && manager && (
            <Drive
              scope={{
                organizationId: scope.organizationId,
                accountId: scope.accountId,
                operatingDate: scope.operatingDate,
              }}
              timezone={timezone}
              go={() => {
                open(null);
                go("work-coaching");
              }}
            />
          )}
          {panel === "ask" && (
            <div className="space-y-3 pt-4">
              {history.length > 1 && (
                <details className="text-sm text-[#c5ded5]">
                  <summary className="cursor-pointer">
                    {"Earlier questions"}
                  </summary>
                  {history.slice(0, -1).map((h, i) => (
                    <div className="mt-3 break-words" key={i}>
                      <strong>{h.question}</strong>
                      <p>{h.answer}</p>
                    </div>
                  ))}
                </details>
              )}
              {last && (
                <div className="flex flex-wrap items-start gap-3">
                  <div
                    aria-live="polite"
                    className="min-w-0 basis-full break-words sm:max-w-3xl sm:flex-1"
                  >
                    <p className="text-sm text-[#bcf6d3]">{last.question}</p>
                    <p className="mt-1 text-lg leading-relaxed">
                      {last.answer}
                    </p>
                  </div>
                  <button
                    className={chip}
                    aria-label="Read answer aloud"
                    disabled={busy || !!turns}
                    onClick={() => {
                      preparePlayback();
                      void run((token) => say(last.answer, token));
                    }}
                  >
                    <Volume2 className="size-4" />
                  </button>
                  <button
                    className={chip}
                    disabled={busy || !!turns}
                    onClick={() => {
                      reset();
                      setHistory([]);
                    }}
                  >
                    {"Clear"}
                  </button>
                </div>
              )}
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!busy && !turns) ask(draft);
                }}
              >
                <div className="flex min-w-0 flex-1 items-center rounded-2xl bg-white p-1 text-[#103530]">
                  <input
                    aria-label="Ask Pulse"
                    disabled={busy || !!turns}
                    maxLength={500}
                    className="min-w-0 flex-1 rounded-xl bg-transparent px-3 py-2 text-sm"
                    placeholder="Ask about work or say “Open…”"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button
                    className="rounded-xl bg-[#143c34] p-2 text-white disabled:opacity-50"
                    disabled={!draft.trim() || busy || !!turns}
                    aria-label="Send question"
                  >
                    <ArrowUp className="size-4" />
                  </button>
                </div>
                {mic()}
              </form>
              <div className="flex flex-wrap gap-x-5 gap-y-2 pb-1 text-sm text-[#c5ded5]">
                {suggestions.map((s) => (
                  <button
                    className="hover:underline"
                    key={s}
                    disabled={busy || !!turns}
                    onClick={() => ask(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {panel === "accent" && <LiveVoice />}
          <div className="flex items-center gap-3 text-sm" role="status">
            {status}
            {error && <span className="text-amber-200">{error}</span>}
            {playing && !turns && (
              <button className={chip} onClick={stopAudio}>
                <Pause className="size-4" />
                {"Stop audio"}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
