"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { Walkthrough } from "../studio/Walkthrough";
import { Lesson } from "../studio/Lesson";
import { PulseDecisionLab } from "./PulseDecisionLab";
import { evaluatePlanningOption, type PlanningOption } from "./planningExample";
import s from "./live.module.css";

function Call() {
  const audio = useRef<HTMLAudioElement>(null);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState("");
  const [failed, setFailed] = useState(false);
  async function play(voice: string) {
    const player = audio.current!;

    player.pause();
    setProgress(0);
    if (voice === playing) {
      setPlaying("");
      return;
    }
    setFailed(false);
    player.src = "/audio/studio/" + voice + ".mp3";
    setPlaying(voice);
    try {
      await player.play();
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        setFailed(true);
        setPlaying("");
      }
    }
  }
  return (
    <section id="voice" className={s.paper}>
      <div className={s.split}>
        <div>
          <p className={s.kicker}>Live calls · Accent masking</p>
          <h2>Her voice. A different pronunciation.</h2>
          <p>
            Maya’s assistant checks the schedule while she speaks. She can turn
            on accent masking to adapt how her words sound to the caller.
          </p>
        </div>
        <div className={s.sound}>
          <p className={s.kicker}>Maya · Customer support</p>
          <blockquote>
            “I’ve just checked the schedule. We can start on Thursday, and I’ll
            send the updated plan straight after our call.”
          </blockquote>
          <audio
            ref={audio}
            onPause={(e) => {
              if (e.currentTarget.paused) setPlaying("");
            }}
            onTimeUpdate={(e) => {
              const el = e.currentTarget;
              if (el.duration) setProgress(el.currentTime / el.duration);
            }}
            onEnded={() => {
              setPlaying("");
              setProgress(0);
            }}
          />
          <div className={s.track} aria-hidden="true">
            {Array.from({ length: 72 }, (_, i) => (
              <i
                key={i}
                style={{
                  height:
                    Math.round(
                      4 + Math.abs(32 * Math.sin(i * 0.22) * Math.cos(i * 1.8)),
                    ) + "px",
                  opacity: i / 72 < progress ? 1 : 0.29,
                }}
              />
            ))}
          </div>
          <div className={s.controls}>
            {["original", "adapted"].map((v, i) => (
              <button
                key={v}
                aria-pressed={playing === v}
                onClick={() => play(v)}
              >
                {playing === v ? <Pause size={16} /> : <Play size={16} />}
                {i ? "Masking on" : "Original"}
              </button>
            ))}
          </div>
          <small>
            {failed
              ? "Audio unavailable. Try again."
              : "One synthetic voice profile · Two pronunciations"}
          </small>
        </div>
      </div>
    </section>
  );
}

function Coaching() {
  const [flip, setFlip] = useState(false);
  const [answer, setAnswer] = useState("");
  const [practiced, setPracticed] = useState(false);
  return (
    <section className={s.coach} id="training">
      <div className={s.split}>
        <div>
          <p className={s.kicker}>Quality · Skills · Personal coaching</p>
          <h2>One missed check becomes Maya’s next lesson.</h2>
          <p>
            In a call review, Pulse finds that Maya promised new hours before
            the schedule went live. It creates a short lesson, flashcards and a
            quiz from that mistake. Her coach can track the same skill on later
            calls.
          </p>
          <Link href="/landing/products/autonomous-execution">
            See how Drive verifies the change <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className={s.lesson}>
          <button onClick={() => setFlip(!flip)} aria-pressed={flip}>
            <span className={s.kicker}>
              Flashcard · {flip ? "Back" : "Front"}
            </span>
            <strong>
              {flip
                ? "Approval gives permission. A matching schedule proves the hours are live."
                : "Is owner approval enough to promise extended hours?"}
            </strong>
            <span>Flip card ↻</span>
          </button>
          <p>
            {practiced
              ? "Skill practice · 1 of 1 correct. Next up, a live call review."
              : "Quick quiz · The owner approved. What comes next?"}
          </p>
          <div className={s.controls}>
            {practiced ? (
              <button
                onClick={() => {
                  setPracticed(false);
                  setFlip(false);
                  setAnswer("");
                }}
              >
                Practice again
              </button>
            ) : (
              ["Confirm with the caller", "Check the schedule"].map(
                (option, i) => (
                  <button
                    key={option}
                    onClick={() => {
                      setPracticed(i === 1);
                      setAnswer(
                        i
                          ? "Correct. Match the hours and start date before calling back."
                          : "The change could still be waiting to publish. Try again.",
                      );
                    }}
                  >
                    {option}
                  </button>
                ),
              )
            )}
          </div>
          <p role="status">{answer}</p>
        </div>
      </div>
    </section>
  );
}

export function PulsePageClient() {
  const [selected, setSelected] = useState<PlanningOption>("current");
  const plan = evaluatePlanningOption(selected);
  useEffect(() => {
    const media = (event: Event) => {
      if (
        event.target instanceof HTMLMediaElement ||
        (event.target instanceof Element &&
          event.target.closest("#studio button"))
      ) {
        document
          .querySelectorAll<HTMLMediaElement>("main audio,main video")
          .forEach((el) => {
            if (el !== event.target) el.pause();
          });
      }
    };
    document.addEventListener("play", media, true);
    document.addEventListener("click", media, true);
    return () => {
      document.removeEventListener("play", media, true);
      document.removeEventListener("click", media, true);
    };
  }, []);
  return (
    <div className="pulse-edit">
      <Walkthrough />
      <Lesson />
      <Coaching />
      <Call />
      <PulseDecisionLab plan={plan} onSelect={setSelected} />
    </div>
  );
}
