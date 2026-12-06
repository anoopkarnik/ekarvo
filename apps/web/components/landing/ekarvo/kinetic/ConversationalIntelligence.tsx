"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  CONVERSATION_TURNS,
  buildConversationTimeline,
  deriveAnalysisSnapshot,
  type ConversationAudioManifest,
} from "./conversationScript";

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function ConversationalIntelligence({
  forcedTimeMs,
  forcedReducedMotion,
}: {
  forcedTimeMs?: number;
  forcedReducedMotion?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const reducedMotion = Boolean(forcedReducedMotion || prefersReduced);

  const [manifest, setManifest] = useState<ConversationAudioManifest | null>(null);
  const [audioStatus, setAudioStatus] = useState<"checking" | "ready" | "timeline-only">("checking");
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);

  const timeline = useMemo(() => buildConversationTimeline(manifest), [manifest]);
  // Default to full settled state on first paint for reduced-motion, or T=0 waiting for user play (with interactive scrub/turn selection).
  // Wait: if someone lands and inspects visually without clicking Play first, showing Turn 1-2 or allowing instant play + scrubbed final preview?
  // Let's default initial preview position to end if reducedMotion, otherwise start at full Turn 8 preview OR 0ms?
  // Check prompt: "On user-initiated playback: 1. Load audio... 2. Play Jordan's question... 8. End with Review assumptions".
  // Starting at Turn 2 baseline preview (or initial settled Turn 8 / clickable Turn 1..8) before pressing Play makes initial visual screenshot rich like Ref Image 2, while hitting Play restarts/runs cleanly from 0ms through all 8 turns!
  const [currentTimeMs, setCurrentTimeMs] = useState<number>(
    forcedTimeMs ?? (reducedMotion ? timeline.totalDurationMs : 12800),
  );
  const [liveBars, setLiveBars] = useState<number[]>(() => Array.from({ length: 28 }, (_, i) => 0.2 + ((i * 7) % 5) * 0.12));

  const currentTimeRef = useRef(currentTimeMs);
  currentTimeRef.current = currentTimeMs;

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const loadedTurnRef = useRef<string | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  // Discover pre-generated Gemini audio manifest without fabricating audio if absent
  useEffect(() => {
    const controller = new AbortController();
    fetch("/audio/products-conversation/manifest.json", { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ConversationAudioManifest | null) => {
        if (controller.signal.aborted) return;
        if (data && Array.isArray(data.turns) && data.turns.length > 0) {
          setManifest(data);
          setAudioStatus("ready");
        } else {
          setAudioStatus("timeline-only");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setAudioStatus("timeline-only");
      });
    return () => {
      controller.abort();
    };
  }, []);

  const snapshot = useMemo(
    () => deriveAnalysisSnapshot(currentTimeMs, timeline.slots),
    [currentTimeMs, timeline.slots],
  );
  const activeSlot = timeline.slots[snapshot.activeTurnIndex] ?? timeline.slots[0]!;

  // Sync Web Audio AnalyserNode or manifest waveform envelope
  const updateWaveformFrame = useCallback(
    (timeMs: number, slotIdx: number, isPlayingAudio: boolean) => {
      const slot = timeline.slots[slotIdx] ?? timeline.slots[0]!;
      const inPause = timeMs > slot.audioEndMs;
      if (inPause) {
        setLiveBars(Array.from({ length: 28 }, () => 0.14));
        return;
      }

      if (isPlayingAudio && analyserRef.current) {
        const freq = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(freq);
        const sampled = Array.from({ length: 28 }, (_, i) => {
          const val = freq[i % freq.length] ?? 0;
          return Math.max(0.14, Math.min(1, val / 195));
        });
        setLiveBars(sampled);
        return;
      }

      // Sample manifest RMS envelope or speech cadence curve aligned to exact currentTimeMs
      const asset = manifest?.turns.find((t) => t.id === slot.turn.id);
      const ratio = Math.max(0, Math.min(1, (timeMs - slot.startMs) / Math.max(1, slot.durationMs)));
      const head = Math.floor(ratio * 28);
      setLiveBars(
        Array.from({ length: 28 }, (_, i) => {
          if (asset?.waveform?.[i] !== undefined) {
            return Math.max(0.16, asset.waveform[i]!);
          }
          const dist = Math.abs(i - head);
          const cadence = 0.25 + 0.58 * Math.exp(-(dist * dist) / 14) * (0.65 + 0.35 * Math.sin(i * 1.9 + timeMs / 180));
          return Math.max(0.16, Math.min(0.95, cadence));
        }),
      );
    },
    [manifest, timeline.slots],
  );

  // Stop & clean up audio playback
  const pauseAudioElement = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
  }, []);

  // Load & play specific turn when generated Gemini MP3 files exist
  const playRealAudioForTime = useCallback(
    async (timeMs: number) => {
      if (audioStatus !== "ready" || !manifest) return false;
      const slot = timeline.slots.find((s) => timeMs >= s.startMs && timeMs <= s.slotEndMs) ?? timeline.slots[0]!;
      if (timeMs > slot.audioEndMs) {
        pauseAudioElement();
        return false;
      }
      const asset = manifest.turns.find((t) => t.id === slot.turn.id);
      if (!asset) return false;

      if (!audioElRef.current) {
        const el = new Audio();
        el.preload = "auto";
        audioElRef.current = el;
      }
      const el = audioElRef.current;
      el.muted = muted;

      if (loadedTurnRef.current !== slot.turn.id) {
        setLoadingAudio(true);
        loadedTurnRef.current = slot.turn.id;
        el.src = asset.audioUrl;
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          el.addEventListener("canplay", done, { once: true });
          el.addEventListener("error", done, { once: true });
          el.load();
        });
        setLoadingAudio(false);
      }

      if (!analyserRef.current && typeof window !== "undefined" && "AudioContext" in window) {
        try {
          const ctx = audioCtxRef.current ?? new AudioContext();
          audioCtxRef.current = ctx;
          if (ctx.state === "suspended") await ctx.resume();
          const src = ctx.createMediaElementSource(el);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          src.connect(analyser);
          analyser.connect(ctx.destination);
          analyserRef.current = analyser;
        } catch {
          // MediaElementAudioSource may only attach once or in restricted environments
        }
      }

      const targetSec = Math.max(0, (timeMs - slot.startMs) / 1000);
      if (Math.abs(el.currentTime - targetSec) > 0.35) {
        el.currentTime = targetSec;
      }
      try {
        await el.play();
        return true;
      } catch {
        return false;
      }
    },
    [audioStatus, manifest, muted, pauseAudioElement, timeline.slots],
  );

  // Master synchronized playback clock loop
  useEffect(() => {
    if (!playing) {
      pauseAudioElement();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
      return;
    }

    let isMounted = true;
    void playRealAudioForTime(currentTimeRef.current);

    const tick = (now: number) => {
      if (!isMounted) return;
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(80, now - lastFrameRef.current);
      lastFrameRef.current = now;

      let next = currentTimeRef.current + dt;
      // If playing real audio track during active turn (before pause), synchronize clock cleanly with element.currentTime
      const curSlot = timeline.slots.find((s) => next >= s.startMs && next <= s.slotEndMs);
      if (audioStatus === "ready" && curSlot && audioElRef.current && !audioElRef.current.paused && next <= curSlot.audioEndMs) {
        next = curSlot.startMs + audioElRef.current.currentTime * 1000;
      }

      if (next >= timeline.totalDurationMs) {
        setCurrentTimeMs(timeline.totalDurationMs);
        setPlaying(false);
        pauseAudioElement();
        updateWaveformFrame(timeline.totalDurationMs, timeline.slots.length - 1, false);
        return;
      }

      const slotIndex = timeline.slots.findIndex((s) => next >= s.startMs && next <= s.slotEndMs);
      const resolvedIdx = slotIndex >= 0 ? slotIndex : 0;
      const slot = timeline.slots[resolvedIdx]!;

      // Switch audio track cleanly when entering a new turn
      if (audioStatus === "ready" && next <= slot.audioEndMs && loadedTurnRef.current !== slot.turn.id) {
        void playRealAudioForTime(next);
      } else if (audioStatus === "ready" && next > slot.audioEndMs) {
        pauseAudioElement();
      }

      setCurrentTimeMs(next);
      updateWaveformFrame(next, resolvedIdx, Boolean(audioElRef.current && !audioElRef.current.paused));
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      isMounted = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [audioStatus, pauseAudioElement, playRealAudioForTime, playing, timeline.slots, timeline.totalDurationMs, updateWaveformFrame]);

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.muted = muted;
    }
  }, [muted]);

  const handleTogglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (currentTimeMs >= timeline.totalDurationMs - 200 || currentTimeMs === 12800) {
      // User-initiated start begins cleanly from Jordan's first question at T = 0
      setCurrentTimeMs(0);
      setAssumptionsOpen(false);
      loadedTurnRef.current = null;
    }
    setPlaying(true);
  };

  const handleRestart = () => {
    setAssumptionsOpen(false);
    loadedTurnRef.current = null;
    setCurrentTimeMs(0);
    setPlaying(true);
  };

  const seekToTime = (ms: number) => {
    const clamped = Math.max(0, Math.min(timeline.totalDurationMs, ms));
    loadedTurnRef.current = null;
    setCurrentTimeMs(clamped);
    const idx = Math.max(0, timeline.slots.findIndex((s) => clamped >= s.startMs && clamped <= s.slotEndMs));
    updateWaveformFrame(clamped, idx, false);
    if (playing) {
      void playRealAudioForTime(clamped);
    }
  };

  const visibleTurns = useMemo(() => {
    const upto = Math.max(1, snapshot.activeTurnIndex + 1);
    return CONVERSATION_TURNS.slice(0, upto);
  }, [snapshot.activeTurnIndex]);

  const totalCovered = snapshot.baseCapacity + snapshot.reallocated + snapshot.automated;

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ marginBottom: "0.45rem" }}>Ask your operation a question.</h2>
          <p style={{ margin: 0, color: "#495B51", maxWidth: "48ch" }}>
            Follow an example planning conversation between Operations and Ekarvo to see how assumptions and live analysis move together.
          </p>
        </div>
        <span style={{ fontSize: "0.8125rem", color: "#495B51", fontWeight: 600 }}>
          {audioStatus === "ready"
            ? "Synchronized conversation audio · Jordan & Ekarvo"
            : "Synchronized conversation timeline · Example planning session"}
        </span>
      </div>

      {/* Centerpiece ~1280 x 650 Software Workspace (35% Dark Forest Conversation / 65% Light Analysis) */}
      <section
        aria-label="Conversational intelligence planning workspace"
        className="ek-convo-layout"
        style={{
          maxWidth: 1280,
          width: "100%",
          minHeight: 635,
          marginInline: "auto",
          borderRadius: 12,
          border: "1px solid #C6D4CC",
          boxShadow: "0 26px 68px rgba(13, 38, 34, 0.14)",
          overflow: "hidden",
          display: "grid",
          gridTemplateColumns: "minmax(330px, 35%) minmax(0, 65%)",
        }}
      >
        {/* LEFT 35%: Dark Forest Conversation Region */}
        <div
          style={{
            background: "#0D2622",
            color: "#F3F1EB",
            padding: "1.15rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.9rem",
            justifyContent: "space-between",
          }}
        >
          {/* Speaker Identities & Processing Status */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", borderBottom: "1px solid rgba(185,220,206,0.16)", paddingBottom: "0.7rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
              <span
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  background: "#20493F",
                  border: "1px solid #8FE2C4",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: "#FFFFFF",
                }}
              >
                JM
              </span>
              <span
                style={{
                  width: 30,
                  height: 30,
                  marginLeft: -10,
                  borderRadius: 999,
                  background: "#176B61",
                  border: "1px solid #B9DCCE",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#FFFFFF",
                }}
              >
                <Sparkles size={13} aria-hidden="true" />
              </span>
              <div style={{ fontSize: "0.78rem", lineHeight: 1.2 }}>
                <strong style={{ display: "block", color: "#FFFFFF" }}>Jordan &amp; Ekarvo</strong>
                <span style={{ color: "#B9DCCE" }}>
                  {loadingAudio
                    ? "Loading audio…"
                    : playing && snapshot.isThinkingPause
                      ? "Evaluating response…"
                      : `Turn ${activeSlot.turn.index + 1} of ${CONVERSATION_TURNS.length}`}
                </span>
              </div>
            </div>

            <span
              aria-live="polite"
              style={{
                fontSize: "0.72rem",
                fontWeight: 650,
                padding: "0.22rem 0.55rem",
                borderRadius: 999,
                background: playing && snapshot.isThinkingPause ? "#2D2516" : "rgba(185,220,206,0.12)",
                border: `1px solid ${playing && snapshot.isThinkingPause ? "#BD9254" : "rgba(185,220,206,0.28)"}`,
                color: playing && snapshot.isThinkingPause ? "#F2D5A9" : "#B9DCCE",
              }}
            >
              {loadingAudio
                ? "Buffering"
                : playing && snapshot.isThinkingPause
                  ? "Thinking"
                  : playing
                    ? `${activeSlot.turn.speakerName} speaking`
                    : "Example conversation"}
            </span>
          </div>

          {/* Progressively Revealed Transcript */}
          <div
            aria-label="Conversation transcript"
            style={{
              display: "grid",
              gap: "0.55rem",
              maxHeight: 365,
              overflowY: "auto",
              paddingRight: "0.2rem",
              alignContent: "start",
            }}
          >
            {visibleTurns.map((turn, i) => {
              const isCurrent = i === snapshot.activeTurnIndex;
              const isEkarvo = turn.speaker === "ekarvo";
              const slot = timeline.slots[i]!;
              return (
                <button
                  key={turn.id}
                  type="button"
                  onClick={() => seekToTime(slot.startMs)}
                  aria-current={isCurrent ? "step" : undefined}
                  style={{
                    minHeight: 44,
                    textAlign: "left",
                    border: `1px solid ${isCurrent ? "#8FE2C4" : "rgba(185,220,206,0.16)"}`,
                    borderRadius: 9,
                    padding: "0.58rem 0.75rem",
                    background: isEkarvo
                      ? isCurrent ? "#174239" : "#12342E"
                      : isCurrent ? "#1B3B34" : "#0A1E1B",
                    color: "#FFFFFF",
                    cursor: "pointer",
                    display: "grid",
                    gap: "0.22rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.72rem", width: "100%" }}>
                    <strong style={{ color: isEkarvo ? "#8FE2C4" : "#F3F1EB" }}>
                      {turn.speakerName} · <span style={{ fontWeight: 500, color: "#B9DCCE" }}>{turn.speakerRole}</span>
                    </strong>
                    <span style={{ color: "#9CC2B3", fontVariantNumeric: "tabular-nums" }}>{formatClock(slot.startMs)}</span>
                  </div>
                  <span style={{ fontSize: "0.8125rem", lineHeight: 1.42, color: isCurrent ? "#FFFFFF" : "#D6E6DF" }}>
                    {turn.text}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Live Audio Waveform + Player Controls (Play/Pause, Restart, Mute, Scrubber) */}
          <div
            style={{
              background: "#081A17",
              border: "1px solid #264B43",
              borderRadius: 10,
              padding: "0.75rem 0.85rem",
              display: "grid",
              gap: "0.6rem",
            }}
          >
            {/* Audio-driven Waveform + Scrubber */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              <div
                aria-hidden="true"
                style={{
                  flex: 1,
                  height: 30,
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                }}
              >
                {liveBars.map((amp, i) => (
                  <span
                    key={i}
                    style={{
                      flex: 1,
                      height: `${Math.round(Math.max(16, amp * 100))}%`,
                      borderRadius: 999,
                      background: snapshot.isThinkingPause ? "#BD9254" : "#8FE2C4",
                      transition: "height 110ms linear",
                    }}
                  />
                ))}
              </div>
              <span style={{ fontSize: "0.75rem", color: "#B9DCCE", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                {formatClock(currentTimeMs)} / {formatClock(timeline.totalDurationMs)}
              </span>
            </div>

            <label style={{ display: "grid", gap: "0.2rem" }}>
              <span className="sr-only">Seek conversation playback</span>
              <input
                type="range"
                min={0}
                max={timeline.totalDurationMs}
                value={Math.round(currentTimeMs)}
                onChange={(e) => seekToTime(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#8FE2C4", cursor: "pointer", minHeight: 24 }}
              />
            </label>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={playing ? "Pause conversation" : "Play conversation"}
                  style={{
                    minWidth: 108,
                    minHeight: 44,
                    padding: "0.45rem 0.9rem",
                    borderRadius: 7,
                    border: 0,
                    background: "#B9DCCE",
                    color: "#0D2622",
                    fontSize: "0.84rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.4rem",
                  }}
                >
                  {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
                  <span>{playing ? "Pause" : "Play"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRestart}
                  aria-label="Restart conversation"
                  style={{
                    minWidth: 44,
                    minHeight: 44,
                    borderRadius: 7,
                    border: "1px solid #355C53",
                    background: "#12342E",
                    color: "#FFFFFF",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? "Unmute audio" : "Mute audio"}
                  aria-pressed={muted}
                  style={{
                    minWidth: 44,
                    minHeight: 44,
                    borderRadius: 7,
                    border: "1px solid #355C53",
                    background: "#12342E",
                    color: "#FFFFFF",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
                </button>
              </div>
              <span style={{ fontSize: "0.72rem", color: "#B9DCCE" }}>
                {audioStatus === "ready" ? "Gemini Voice" : "Click any turn"}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT 65%: Light Operational-Analysis Region */}
        <div
          style={{
            background: "#F9FBFA",
            color: "#102F29",
            padding: "1.3rem 1.45rem",
            display: "grid",
            gridTemplateRows: "auto auto 1fr auto",
            gap: "1rem",
            alignContent: "start",
          }}
        >
          {/* Analysis Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem", borderBottom: "1px solid #E1E9E3", paddingBottom: "0.75rem" }}>
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#176B61", display: "block" }}>
                Next Week Plan · Accounts Payable Operations
              </span>
              <strong aria-live="polite" style={{ fontSize: "1.0625rem", color: "#102F29" }}>
                {snapshot.statusHeadline}
              </strong>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span
                style={{
                  padding: "0.26rem 0.65rem",
                  borderRadius: 6,
                  background: snapshot.uncoveredGap === 0 ? "#E3F2EC" : "#FDF6E9",
                  border: `1px solid ${snapshot.uncoveredGap === 0 ? "#176B61" : "#D9B982"}`,
                  color: snapshot.uncoveredGap === 0 ? "#0E796E" : "#7B5624",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                }}
              >
                {snapshot.uncoveredGap === 0 ? "1,200 / 1,200 covered" : `−${snapshot.uncoveredGap} invoice gap`}
              </span>
            </div>
          </div>

          {/* Stable-Geometry SVG Demand vs. Capacity Chart (1,000 + 120 + 80 = 1,200) */}
          <div style={{ background: "#FFFFFF", border: "1px solid #DAE3DD", borderRadius: 9, padding: "0.9rem 1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.55rem", fontSize: "0.8125rem" }}>
              <strong style={{ color: "#102F29" }}>Weekly Demand vs. Capacity Plan (invoices)</strong>
              <div style={{ display: "flex", gap: "0.85rem", fontSize: "0.75rem", color: "#495B51" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                  <i style={{ width: 9, height: 9, borderRadius: 2, background: "#102F29", display: "inline-block" }} /> Base 1,000
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                  <i style={{ width: 9, height: 9, borderRadius: 2, background: "#176B61", display: "inline-block" }} /> Reallocated +120
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                  <i style={{ width: 9, height: 9, borderRadius: 2, background: "#4D9E8B", display: "inline-block" }} /> Drive Auto +80
                </span>
              </div>
            </div>

            <svg viewBox="0 0 760 170" width="100%" role="img" aria-label="Demand of 1,200 invoices compared with 1,000 base capacity, 120 reallocated capacity, and 80 automated matching">
              {[0, 400, 800, 1200].map((tick) => {
                const y = 136 - (tick / 1280) * 112;
                return (
                  <g key={tick}>
                    <line x1={52} x2={740} y1={y} y2={y} stroke={tick === 1200 ? "#BD9254" : "#E5ECE7"} strokeDasharray={tick === 1200 ? "4 3" : undefined} />
                    <text x={44} y={y + 4} textAnchor="end" fill="#495B51" fontSize={11.5}>
                      {tick.toLocaleString()}
                    </text>
                  </g>
                );
              })}

              {/* Column 1: Demand (1,000 base + 200 added) */}
              <g>
                <rect x={96} y={136 - (1000 / 1280) * 112} width={112} height={(1000 / 1280) * 112} rx={4} fill="#364C45" />
                <rect x={96} y={136 - (1200 / 1280) * 112} width={112} height={(200 / 1280) * 112} rx={4} fill="#BD9254" />
                <text x={152} y={156} textAnchor="middle" fill="#102F29" fontSize={12.5} fontWeight={650}>
                  Forecast Demand (1,200)
                </text>
              </g>

              {/* Column 2: Manual-only counterfactual / Existing Capacity */}
              <g>
                <rect x={324} y={136 - (1000 / 1280) * 112} width={112} height={(1000 / 1280) * 112} rx={4} fill="#102F29" />
                {snapshot.reallocated > 0 && snapshot.highlightManualRisk && (
                  <rect x={324} y={136 - (1120 / 1280) * 112} width={112} height={(120 / 1280) * 112} rx={3} fill="#176B61" />
                )}
                <text x={380} y={156} textAnchor="middle" fill="#102F29" fontSize={12.5} fontWeight={650}>
                  {snapshot.highlightManualRisk ? "Manual Realloc (1,120)" : "Manual Capacity (1,000)"}
                </text>
              </g>

              {/* Column 3: Proposed Delivery Plan */}
              <g>
                <rect x={552} y={136 - (snapshot.baseCapacity / 1280) * 112} width={112} height={(snapshot.baseCapacity / 1280) * 112} rx={4} fill="#102F29" />
                {snapshot.reallocated > 0 && (
                  <rect
                    x={552}
                    y={136 - ((snapshot.baseCapacity + snapshot.reallocated) / 1280) * 112}
                    width={112}
                    height={(snapshot.reallocated / 1280) * 112}
                    fill="#176B61"
                  />
                )}
                {snapshot.automated > 0 && (
                  <rect
                    x={552}
                    y={136 - ((snapshot.baseCapacity + snapshot.reallocated + snapshot.automated) / 1280) * 112}
                    width={112}
                    height={(snapshot.automated / 1280) * 112}
                    rx={4}
                    fill="#4D9E8B"
                  />
                )}
                <text x={608} y={156} textAnchor="middle" fill="#102F29" fontSize={12.5} fontWeight={700}>
                  Proposed Plan ({totalCovered.toLocaleString()})
                </text>
              </g>
            </svg>
          </div>

          {/* Dynamic Analysis Breakdown Cards (Commitments, Constraint, Interventions, Combined Math) */}
          <div className="ek-split-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem", alignItems: "stretch" }}>
            <motion.div
              layout
              style={{
                background: "#FFFFFF",
                border: "1px solid #DAE3DD",
                borderRadius: 9,
                padding: "0.85rem 1rem",
                display: "grid",
                gap: "0.45rem",
                alignContent: "start",
              }}
            >
              <strong style={{ fontSize: "0.84rem", color: "#176B61" }}>Existing Commitments &amp; Constraint</strong>
              <div style={{ display: "grid", gap: "0.35rem", fontSize: "0.8125rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Existing invoice baseline</span>
                  <strong>1,000 inv.</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Additional request</span>
                  <strong>+200 inv.</strong>
                </div>
                <p style={{ margin: "0.2rem 0 0", color: snapshot.highlightManualRisk ? "#7B5624" : "#495B51", fontWeight: snapshot.highlightManualRisk ? 650 : 500 }}>
                  {snapshot.constraintCopy}
                </p>
              </div>
            </motion.div>

            <motion.div
              layout
              style={{
                background: snapshot.showCombinedPlan ? "#EAF4EF" : "#FFFFFF",
                border: `1.5px solid ${snapshot.showCombinedPlan ? "#176B61" : "#DAE3DD"}`,
                borderRadius: 9,
                padding: "0.85rem 1rem",
                display: "grid",
                gap: "0.45rem",
                alignContent: "start",
              }}
            >
              <strong style={{ fontSize: "0.84rem", color: "#102F29" }}>Interventions &amp; Approval Requirements</strong>
              <div style={{ display: "grid", gap: "0.35rem", fontSize: "0.8125rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", color: snapshot.reallocated > 0 ? "#102F29" : "#3E5047" }}>
                  <span>1. Move qualified staff capacity</span>
                  <strong style={{ color: "#0B5E54" }}>{snapshot.reallocated > 0 ? "+120 inv." : "Available"}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: snapshot.automated > 0 ? "#102F29" : "#3E5047" }}>
                  <span>2. Drive automated PO matching</span>
                  <strong style={{ color: snapshot.automated > 0 ? "#0B5E54" : "#7B5624" }}>
                    {snapshot.automated > 0 ? "+80 inv." : snapshot.highlightManualRisk ? "Omitted (−80)" : "80 eligible"}
                  </strong>
                </div>
                <div style={{ borderTop: "1px solid #C9DCD2", paddingTop: "0.35rem", display: "flex", justifyContent: "space-between", fontWeight: 700, color: "#102F29" }}>
                  <span>Plan equation</span>
                  <span>
                    {snapshot.baseCapacity.toLocaleString()} + {snapshot.reallocated} + {snapshot.automated} = {totalCovered.toLocaleString()}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Closing Action Bar: Review assumptions */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.75rem",
              padding: "0.75rem 0.95rem",
              borderRadius: 9,
              background: "#FFFFFF",
              border: "1px solid #C6D4CC",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.84rem" }}>
              {snapshot.reviewReady ? <CheckCircle2 size={17} color="#0E796E" aria-hidden="true" /> : <ShieldCheck size={17} color="#176B61" aria-hidden="true" />}
              <span>
                <strong>Approval boundary:</strong> Donor SLA ≥ 102%, PO quantity match and 2% freight variance review remain enforced.
              </span>
            </div>

            <button
              type="button"
              onClick={() => setAssumptionsOpen((o) => !o)}
              aria-expanded={assumptionsOpen}
              style={{
                minHeight: 44,
                padding: "0.55rem 1.05rem",
                borderRadius: 7,
                border: 0,
                background: snapshot.reviewReady ? "#102F29" : "#E5EEEA",
                color: snapshot.reviewReady ? "#FFFFFF" : "#102F29",
                fontSize: "0.875rem",
                fontWeight: 650,
                cursor: "pointer",
              }}
            >
              Review assumptions
            </button>
          </div>

          <AnimatePresence>
            {assumptionsOpen && (
              <motion.div
                initial={reducedMotion ? false : { y: -6 }}
                animate={{ y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                style={{
                  background: "#0D2622",
                  color: "#FFFFFF",
                  borderRadius: 9,
                  padding: "0.95rem 1.1rem",
                  display: "grid",
                  gap: "0.45rem",
                  fontSize: "0.8125rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ color: "#8FE2C4" }}>Assumptions &amp; Approval Checklist Before Commit</strong>
                  <span style={{ color: "#B9DCCE" }}>1,000 + 120 + 80 = 1,200</span>
                </div>
                <div>• Qualified transfer (+120): Donor accounts keep ≥ 102% minimum SLA staffing headroom.</div>
                <div>• Drive automation (+80): Limited to PO-backed invoices matching price and ≤ 2% freight tolerance.</div>
                <div>• Exception hold: Any variance above 2% pauses automatically for Financial Controller sign-off.</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
