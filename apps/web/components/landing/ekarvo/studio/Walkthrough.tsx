"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Play,
  Pause,
  ArrowRight,
  Mic,
  ChartNoAxesCombined,
  Users,
  Workflow,
  ScanSearch,
  Clapperboard,
  Volume2,
  RotateCcw,
} from "lucide-react";
import cues from "@/public/audio/studio/cues.json";
import { Current } from "./Current";
import s from "./studio.module.css";

type Listener = {
  start(): void;
  abort(): void;
  onresult: (event: { results: { transcript: string }[][] }) => void;
  onend: () => void;
  onerror: () => void;
};
const views = ["Forecast", "Skills", "Agents", "Quality", "Studio"];
const icons = [ChartNoAxesCombined, Users, Workflow, ScanSearch, Clapperboard];
const src = (file: string) => "/audio/studio/" + file + ".mp3";
const clock = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");

function Surface({ screen, time }: { screen: number; time: number }) {
  const elapsed = time - cues[8]!.time;
  return (
    <div key={screen} className={s.surface}>
      <div className={s.path}>
        Workspace / {views[screen]}{" "}
        <span>{screen < 3 ? "Next week" : "Maya R."}</span>
      </div>
      {screen === 0 ? (
        <>
          <h2>1,200 requests</h2>
          <p>200 above available capacity</p>
          <svg
            viewBox="0 0 400 120"
            className={s.chart}
            role="img"
            aria-label="Demand rises above capacity on Friday"
          >
            {Array.from({ length: 5 }, (_, i) => (
              <line
                key={i}
                x1="0"
                x2="400"
                y1={10 + i * 25}
                y2={10 + i * 25}
                stroke="#dbe1db"
              />
            ))}
            <path
              d="M2 99 C55 101 57 65 99 73 S170 102 208 73 S282 48 309 55 S361 15 395 9 L395 113 H2Z"
              fill="#caebde"
            />
            <path
              pathLength="1"
              d="M2 99 C55 101 57 65 99 73 S170 102 208 73 S282 48 309 55 S361 15 395 9"
              stroke="#10685b"
              strokeWidth="3"
              fill="none"
            />
            <path
              d="M0 43H400"
              stroke="#9b5521"
              strokeDasharray="6 4"
              strokeWidth="2"
            />
            <circle cx="395" cy="9" r="5" fill="#075446" />
          </svg>
          <div className={s.days}>
            {"Mon Tue Wed Thu Fri".split(" ").map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
        </>
      ) : screen === 1 ? (
        <>
          <h2>120 more covered</h2>
          <p>Two qualified people · 5 requests per hour</p>
          {["Maya R.", "Leo K."].map((n) => (
            <div className={s.person} key={n}>
              <b>{n}</b>
              <span>12 hours free</span>
              <strong>+60</strong>
            </div>
          ))}
        </>
      ) : screen === 2 ? (
        <>
          <h2>80 ready to route</h2>
          <p>Agent policy 4.1 · Lead approval required</p>
          {["Standard requests", "Complete records", "Within authority"].map(
            (label) => (
              <div key={label} className={s.person}>
                <b>{label}</b>
                <strong>80 / 80</strong>
              </div>
            ),
          )}
        </>
      ) : screen === 3 ? (
        <>
          <h2>One missed check</h2>
          <p>Review 018 · Confirmation timing</p>
          {[
            "09:41  Owner approved",
            "09:42  Customer notified",
            "09:46  Schedule published",
          ].map((x, i) => (
            <div key={x} className={s.person}>
              <b>{x}</b>
              <strong>{i === 1 ? "4 min early" : "✓"}</strong>
            </div>
          ))}
        </>
      ) : (
        <>
          <h2>Verify before confirming</h2>
          <p>Lesson for Maya · Procedure 3.2</p>
          <div className={s.frames}>
            {["Approval", "Publication", "Confirmation"].map((v, i) => (
              <div key={v} data-ready={elapsed >= i * 2.6}>
                <span>0{i + 1}</span>
                {v}
              </div>
            ))}
          </div>
          <a href="#studio">
            Continue to video generation <ArrowRight size={15} />
          </a>
        </>
      )}
    </div>
  );
}

export function Walkthrough() {
  const audio = useRef<HTMLAudioElement>(null),
    response = useRef<HTMLAudioElement>(null),
    mic = useRef<Listener | null>(null);
  const [time, setTime] = useState(0),
    [duration, setDuration] = useState(0),
    [playing, setPlaying] = useState(false),
    [listening, setListening] = useState(false);
  const [input, setInput] = useState(""),
    [notice, setNotice] = useState("");
  const [custom, setCustom] = useState<{
    text: string;
    screen: number;
    file: string;
  } | null>(null);
  const cue = cues.reduce(
    (prev, next) => (next.time <= time ? next : prev),
    cues[0]!,
  );
  const screen = custom?.screen ?? cue.screen;
  useEffect(() => {
    // Metadata may arrive before hydration on a cached visit.
    const length = audio.current?.duration;
    if (length && Number.isFinite(length)) setDuration(length);
    return () => mic.current?.abort();
  }, []);
  function seek(n: number) {
    response.current?.pause();
    setCustom(null);
    setTime(n);
    audio.current!.currentTime = n;
  }
  function toggle() {
    const player = audio.current!;
    if (!player.paused) {
      player.pause();
      return;
    }
    if (custom || player.ended) seek(0);
    setNotice("");
    response.current?.pause();
    if (innerWidth < 940)
      document.getElementById("tour")?.scrollIntoView({ block: "center" });
    void player
      .play()
      .catch(() => setNotice("Playback paused. Press play to retry."));
  }
  function speak(file: string) {
    const el = response.current!;
    audio.current?.pause();
    el.src = src(file);
    void el
      .play()
      .catch(() => setNotice("Audio unavailable. Read the answer here."));
  }
  function ask(raw: string, voice = false) {
    if (!raw.trim()) return;
    audio.current?.pause();
    response.current?.pause();
    setNotice("");
    setInput("");
    let destination = "",
      index = -1,
      file = "",
      text = "";
    if (/accent|mask|call|voice/i.test(raw)) {
      destination = "voice";
      file = "voice";
      text = "Here’s the same update with two different pronunciations.";
    } else if (/quiz|train(?!ing video)|coach|flash/i.test(raw)) {
      destination = "training";
      file = "coach";
      text = "Let’s practice the final check together.";
    } else if (/video|lesson|studio/i.test(raw)) {
      index = 4;
      destination = "studio";
    } else if (/skill|people|reassign|who|staff|move|reallocat/i.test(raw))
      index = 1;
    else if (/agent|automate|routing/i.test(raw)) index = 2;
    else if (/mistake|quality|review/i.test(raw)) index = 3;
    else if (/leave|absence/i.test(raw)) {
      destination = "leave";
      file = "leave";
      text = "Here are two ways to cover the absence.";
    } else if (
      /forecast|friday|plan|cover|demand|risk|capacity|workload/i.test(raw)
    ) {
      index = 0;
      if (/simulate|compare|open plan/i.test(raw))
        destination = "workflow-example";
    } else {
      file = "help";
      text =
        "Try asking about the forecast, available people, or quality reviews.";
    }
    if (index >= 0) {
      file = "answer" + index;
      text = cues[index * 2 + 1]!.text;
    }
    setCustom({ text, screen: Math.max(0, index), file });
    if (voice) speak(file);
    if (destination) {
      const el = document.getElementById(destination);
      if (el) {
        el.tabIndex = -1;
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: "start" });
      }
    }
  }
  function listen() {
    if (listening) {
      mic.current?.abort();
      return;
    }
    const w = window as Window & {
      SpeechRecognition?: new () => Listener;
      webkitSpeechRecognition?: new () => Listener;
    };
    const Constructor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    const fail = () => {
      setNotice("Voice input unavailable. Type your question instead.");
      setListening(false);
    };
    if (!Constructor) {
      fail();
      return;
    }
    audio.current?.pause();
    response.current?.pause();
    const session = new Constructor();
    mic.current = session;
    session.onresult = (e) => ask(e.results[0]?.[0]?.transcript ?? "", true);
    session.onerror = fail;
    session.onend = () => setListening(false);
    setNotice("");
    setListening(true);
    try {
      session.start();
    } catch {
      fail();
    }
  }
  return (
    <section className={s.night}>
      <Current mode="pulse" />
      <div className={s.grid}>
        <div className={s.intro}>
          <span className={s.label}>
            <Activity size={18} /> Ekarvo Pulse
          </span>
          <h1>
            Ask Pulse.
            <br /> <em>Watch it work.</em>
          </h1>
          <p>
            Manage people, AI assistants and autonomous agents in one
            conversation. Hear Jordan plan next week, review a mistake and turn
            it into a training video.
          </p>
          <button className={s.cta} onClick={toggle}>
            {playing ? (
              <Pause size={17} />
            ) : (
              <Play size={17} fill="currentColor" />
            )}
            {playing
              ? "Pause conversation"
              : time > 0 && !custom && time < duration
                ? "Resume conversation"
                : "Play conversation"}
          </button>
          <Link href="/landing/contact?product=operations-os">
            Request a private demo <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className={s.stage} id="tour">
          <div className={s.window}>
            <nav aria-label="Pulse walkthrough">
              {views.map((v, i) => {
                const Icon = icons[i]!;
                return (
                  <button
                    key={v}
                    aria-pressed={i === screen}
                    onClick={() => seek(cues[i * 2]!.time)}
                  >
                    <Icon size={17} />
                    {v}
                  </button>
                );
              })}
            </nav>
            <Surface screen={screen} time={time} />
          </div>
          <audio
            ref={audio}
            src={src("walkthrough")}
            preload="metadata"
            onPlay={(e) => {
              setPlaying(true);
              if (Number.isFinite(e.currentTarget.duration))
                setDuration(e.currentTarget.duration);
            }}
            onPause={() => setPlaying(false)}
            onDurationChange={(e) => {
              if (Number.isFinite(e.currentTarget.duration))
                setDuration(e.currentTarget.duration);
            }}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          />
          <audio ref={response} />
          <div className={s.transport}>
            <button
              aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
              onClick={toggle}
            >
              {playing ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <input
              aria-label="Seek conversation"
              type="range"
              min="0"
              max={duration || 1}
              value={time}
              step=".05"
              onChange={(e) => seek(Number(e.target.value))}
            />
            <span>
              {clock(time)} / {clock(duration)}
            </span>
            <button aria-label="Restart walkthrough" onClick={() => seek(0)}>
              <RotateCcw size={16} />
            </button>
          </div>
          <div className={s.caption} data-playing={playing}>
            <span>{custom ? "Pulse" : cue.speaker}</span>
            <div key={custom?.text ?? cue.time}>{custom?.text ?? cue.text}</div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <button
              type="button"
              aria-label="Read answer aloud"
              onClick={() => speak(custom?.file ?? "answer" + screen)}
            >
              <Volume2 size={17} />
            </button>
            <input
              value={input}
              maxLength={130}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Ask Pulse"
              placeholder={
                listening ? "Listening…" : "Try “Show me the quality review”"
              }
            />
            <button
              type="button"
              aria-label={listening ? "Stop listening" : "Speak to Pulse"}
              aria-pressed={listening}
              onClick={listen}
            >
              <Mic size={18} />
            </button>
            <button aria-label="Send question">
              <ArrowRight size={18} />
            </button>
          </form>
          <details className={s.transcript}>
            <summary>Conversation transcript</summary>
            {cues.map((line) => (
              <p key={line.time}>
                <b>{line.speaker}</b> {line.text}
              </p>
            ))}
          </details>
          {notice && <small role="status">{notice}</small>}
        </div>
      </div>
    </section>
  );
}
