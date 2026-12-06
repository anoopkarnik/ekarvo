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
  // Initial settled state fills the console cleanly with all 8 progressive turns + 1,000 + 120 + 80 = 1,200 build;
  // pressing Play resets to T = 0 to choreograph Jordan -> pause -> constraint -> Ekarvo -> combined plan live.
  const [currentTimeMs, setCurrentTimeMs] = useState<number>(
    forcedTimeMs ?? timeline.totalDurationMs,
  );
  const [liveBars, setLiveBars] = useState<number[]>(() =>
    Array.from({ length: 36 }, (_, i) => 0.22 + ((i * 5) % 6) * 0.11),
  );

  const currentTimeRef = useRef(currentTimeMs);
  currentTimeRef.current = currentTimeMs;

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const loadedTurnRef = useRef<string | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const transcriptContainerRef = useRef<HTMLDivElement | null>(null);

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

  const updateWaveformFrame = useCallback(
    (timeMs: number, slotIdx: number, isPlayingAudio: boolean) => {
      const slot = timeline.slots[slotIdx] ?? timeline.slots[0]!;
      const inPause = timeMs > slot.audioEndMs;
      if (inPause) {
        setLiveBars(Array.from({ length: 36 }, (_, i) => 0.14 + Math.sin(i * 0.6 + timeMs / 150) * 0.04));
        return;
      }

      if (isPlayingAudio && analyserRef.current) {
        const freq = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(freq);
        const sampled = Array.from({ length: 36 }, (_, i) => {
          const val = freq[i % freq.length] ?? 0;
          return Math.max(0.14, Math.min(1, val / 185));
        });
        setLiveBars(sampled);
        return;
      }

      const asset = manifest?.turns.find((t) => t.id === slot.turn.id);
      const ratio = Math.max(0, Math.min(1, (timeMs - slot.startMs) / Math.max(1, slot.durationMs)));
      const head = ratio * 35;
      setLiveBars(
        Array.from({ length: 36 }, (_, i) => {
          const base =
            asset?.waveform && asset.waveform.length > 0
              ? asset.waveform[Math.min(asset.waveform.length - 1, Math.floor((i / 36) * asset.waveform.length))] ?? 0.25
              : 0.28 + 0.35 * Math.abs(Math.sin(i * 0.7));
          if (!playing && timeMs <= slot.startMs + 20) {
            return Math.max(0.16, base);
          }
          const dist = Math.abs(i - head);
          const spotlight = Math.exp(-(dist * dist) / 28);
          const dynamicVal = base * (0.48 + 0.68 * spotlight) + (playing ? 0.08 * Math.sin(timeMs / 95 + i * 0.9) : 0);
          return Math.max(0.15, Math.min(0.98, dynamicVal));
        }),
      );
    },
    [manifest, timeline.slots],
  );

  const pauseAudioElement = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
  }, []);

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
          analyser.fftSize = 128;
          src.connect(analyser);
          analyser.connect(ctx.destination);
          analyserRef.current = analyser;
        } catch {
          // Ignore single-source attachment restriction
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

  // Keep newest revealed turn scrolled cleanly into view inside the voice console
  useEffect(() => {
    if (!playing) return;
    const el = transcriptContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [playing, snapshot.activeTurnIndex, snapshot.isThinkingPause]);

  const handleTogglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (currentTimeMs >= timeline.totalDurationMs - 250) {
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
  const jordanSpeaking = activeSlot.turn.speaker === "jordan" && !snapshot.isThinkingPause;
  const ekarvoSpeaking = activeSlot.turn.speaker === "ekarvo" && !snapshot.isThinkingPause;

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ marginBottom: "0.45rem" }}>Ask your operation a question.</h2>
          <p style={{ margin: 0, color: "#495B51", maxWidth: "50ch" }}>
            Listen to an example planning conversation between Operations and Ekarvo as capacity constraints and delivery options update alongside each response.
          </p>
        </div>
        <span style={{ fontSize: "0.8125rem", color: "#495B51", fontWeight: 600 }}>
          {audioStatus === "ready"
            ? "Voice console · Jordan & Ekarvo (neural voice audio)"
            : "Synchronized conversation timeline"}
        </span>
      </div>

      {/* Showpiece ~1280 x 655 Voice Console & Live Operational Analysis */}
      <section
        aria-label="Conversational intelligence planning workspace"
        className="ek-convo-layout"
        style={{
          maxWidth: 1280,
          width: "100%",
          minHeight: 655,
          marginInline: "auto",
          borderRadius: 14,
          border: "1px solid #C2D2C9",
          boxShadow: "0 30px 76px -14px rgba(13, 38, 34, 0.18)",
          overflow: "hidden",
          display: "grid",
          gridTemplateColumns: "minmax(345px, 36%) minmax(0, 64%)",
        }}
      >
        {/* LEFT 36%: Dark Forest Voice Console */}
        <div
          style={{
            background: "linear-gradient(180deg, #0D2622 0%, #091B18 100%)",
            color: "#F3F1EB",
            padding: "1.15rem",
            display: "grid",
            gridTemplateRows: "auto auto 1fr auto",
            gap: "0.85rem",
          }}
        >
          {/* Distinct Speaker Identities */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.55rem" }}>
            <div
              style={{
                padding: "0.55rem 0.68rem",
                borderRadius: 9,
                background: jordanSpeaking && playing ? "rgba(232, 196, 139, 0.14)" : "rgba(255, 255, 255, 0.04)",
                border: `1.5px solid ${jordanSpeaking && playing ? "#E8C48B" : "rgba(185,220,206,0.16)"}`,
                display: "flex",
                alignItems: "center",
                gap: "0.55rem",
              }}
            >
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 999,
                  background: "#263B35",
                  border: `1.5px solid ${jordanSpeaking ? "#E8C48B" : "#5F8378"}`,
                  color: "#FFFFFF",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                JM
              </span>
              <div style={{ minWidth: 0, fontSize: "0.75rem", lineHeight: 1.2 }}>
                <strong style={{ display: "block", color: "#FFFFFF" }}>Jordan</strong>
                <span style={{ color: "#C8DCD3" }}>Operations Lead</span>
              </div>
            </div>

            <div
              style={{
                padding: "0.55rem 0.68rem",
                borderRadius: 9,
                background: ekarvoSpeaking && playing ? "rgba(143, 226, 196, 0.15)" : "rgba(255, 255, 255, 0.04)",
                border: `1.5px solid ${ekarvoSpeaking && playing ? "#8FE2C4" : "rgba(185,220,206,0.16)"}`,
                display: "flex",
                alignItems: "center",
                gap: "0.55rem",
              }}
            >
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 999,
                  background: "#176B61",
                  border: `1.5px solid ${ekarvoSpeaking ? "#8FE2C4" : "#6DA99B"}`,
                  color: "#FFFFFF",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Sparkles size={15} aria-hidden="true" />
              </span>
              <div style={{ minWidth: 0, fontSize: "0.75rem", lineHeight: 1.2 }}>
                <strong style={{ display: "block", color: "#FFFFFF" }}>Ekarvo</strong>
                <span style={{ color: "#C8DCD3" }}>Intelligence</span>
              </div>
            </div>
          </div>

          {/* Large Audio-Reactive Voice Waveform Console */}
          <div
            style={{
              background: "#061512",
              border: "1px solid #20453D",
              borderRadius: 11,
              padding: "0.85rem 0.95rem",
              display: "grid",
              gap: "0.55rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.75rem" }}>
              <span aria-live="polite" style={{ color: snapshot.isThinkingPause ? "#F2D5A9" : "#8FE2C4", fontWeight: 650 }}>
                {loadingAudio
                  ? "Loading speaker track…"
                  : playing && snapshot.isThinkingPause
                    ? "Processing constraints…"
                    : playing
                      ? `${activeSlot.turn.speakerName} speaking · Turn ${activeSlot.turn.index + 1}/8`
                      : `Turn ${activeSlot.turn.index + 1} of ${CONVERSATION_TURNS.length} · Ready`}
              </span>
              <span style={{ color: "#B9DCCE", fontVariantNumeric: "tabular-nums" }}>
                {formatClock(currentTimeMs)} / {formatClock(timeline.totalDurationMs)}
              </span>
            </div>

            {/* 78px High-Resolution Reactive Spectral Bars */}
            <div
              aria-hidden="true"
              style={{
                height: 76,
                display: "flex",
                alignItems: "center",
                gap: 3.5,
                paddingBlock: 4,
              }}
            >
              {liveBars.map((amp, i) => (
                <span
                  key={i}
                  style={{
                    flex: 1,
                    height: `${Math.round(Math.max(12, amp * 100))}%`,
                    borderRadius: 999,
                    background: snapshot.isThinkingPause
                      ? "#BD9254"
                      : activeSlot.turn.speaker === "jordan"
                        ? "#E8C48B"
                        : "#8FE2C4",
                    transition: "height 95ms linear, background-color 220ms ease",
                  }}
                />
              ))}
            </div>
          </div>

          {/* Readable Progressive Transcript Thread */}
          <div
            ref={transcriptContainerRef}
            aria-label="Conversation transcript"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.55rem",
              maxHeight: 275,
              overflowY: "auto",
              paddingRight: "0.3rem",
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
                    flexShrink: 0,
                    width: "100%",
                    minHeight: 44,
                    height: "auto",
                    textAlign: "left",
                    border: `1px solid ${isCurrent ? (isEkarvo ? "#8FE2C4" : "#E8C48B") : "rgba(185,220,206,0.16)"}`,
                    borderRadius: 9,
                    padding: "0.62rem 0.78rem",
                    background: isEkarvo
                      ? isCurrent ? "#164239" : "#10312A"
                      : isCurrent ? "#1C3B34" : "#0A1E1B",
                    color: "#FFFFFF",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.24rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.74rem", width: "100%" }}>
                    <strong style={{ color: isEkarvo ? "#8FE2C4" : "#E8C48B" }}>
                      {turn.speakerName}
                    </strong>
                    <span style={{ color: "#B9DCCE", fontVariantNumeric: "tabular-nums" }}>{formatClock(slot.startMs)}</span>
                  </div>
                  <span style={{ fontSize: "0.84rem", lineHeight: 1.46, color: "#FFFFFF" }}>
                    {turn.text}
                  </span>
                </button>
              );
            })}

            {playing && snapshot.isThinkingPause && (
              <div
                style={{
                  padding: "0.5rem 0.75rem",
                  borderRadius: 8,
                  background: "#1B2E29",
                  border: "1px dashed #BD9254",
                  color: "#F2D5A9",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                }}
              >
                Checking donor staffing floor &amp; automation eligibility…
              </div>
            )}
          </div>

          {/* Unified Scrubber + Transport Controls */}
          <div style={{ display: "grid", gap: "0.5rem", borderTop: "1px solid rgba(185,220,206,0.14)", paddingTop: "0.65rem" }}>
            <label style={{ display: "grid" }}>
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

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.45rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={playing ? "Pause conversation" : "Play conversation"}
                  style={{
                    minWidth: 112,
                    minHeight: 44,
                    padding: "0.45rem 0.95rem",
                    borderRadius: 8,
                    border: 0,
                    background: "#B9DCCE",
                    color: "#0D2622",
                    fontSize: "0.85rem",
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
                    borderRadius: 8,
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
                    borderRadius: 8,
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
              <span style={{ fontSize: "0.74rem", color: "#B9DCCE" }}>
                Click any message to jump
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT 64%: Light Operational-Analysis Region */}
        <div
          style={{
            background: "#F9FBFA",
            color: "#102F29",
            padding: "1.35rem 1.5rem",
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
              <strong aria-live="polite" style={{ fontSize: "1.1rem", color: "#102F29" }}>
                {snapshot.statusHeadline}
              </strong>
            </div>
            <span
              style={{
                padding: "0.28rem 0.68rem",
                borderRadius: 6,
                background: snapshot.uncoveredGap === 0 ? "#E3F2EC" : "#FDF6E9",
                border: `1px solid ${snapshot.uncoveredGap === 0 ? "#176B61" : "#D9B982"}`,
                color: snapshot.uncoveredGap === 0 ? "#0B5E54" : "#7B5624",
                fontSize: "0.78rem",
                fontWeight: 700,
              }}
            >
              {snapshot.uncoveredGap === 0 ? "1,200 / 1,200 covered" : `−${snapshot.uncoveredGap} invoice gap`}
            </span>
          </div>

          {/* Stable-Axis SVG Chart Visibly Building 1,000 -> +120 -> +80 = 1,200 */}
          <div style={{ background: "#FFFFFF", border: "1px solid #DAE3DD", borderRadius: 10, padding: "0.95rem 1.05rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.55rem", fontSize: "0.8125rem" }}>
              <strong style={{ color: "#102F29" }}>Weekly Demand vs. Capacity Plan (invoices)</strong>
              <div style={{ display: "flex", gap: "0.85rem", fontSize: "0.75rem", color: "#495B51", flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                  <i style={{ width: 9, height: 9, borderRadius: 2, background: "#102F29", display: "inline-block" }} /> Existing 1,000
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                  <i style={{ width: 9, height: 9, borderRadius: 2, background: "#176B61", display: "inline-block" }} /> Reallocated +120
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                  <i style={{ width: 9, height: 9, borderRadius: 2, background: "#4D9E8B", display: "inline-block" }} /> Automated +80
                </span>
              </div>
            </div>

            <svg viewBox="0 0 760 175" width="100%" role="img" aria-label="Demand of 1,200 invoices compared with 1,000 base capacity, 120 reallocated capacity, and 80 automated matching">
              {[0, 400, 800, 1200].map((tick) => {
                const y = 140 - (tick / 1280) * 116;
                return (
                  <g key={tick}>
                    <line x1={52} x2={740} y1={y} y2={y} stroke={tick === 1200 ? "#BD9254" : "#E5ECE7"} strokeDasharray={tick === 1200 ? "4 3" : undefined} />
                    <text x={44} y={y + 4} textAnchor="end" fill="#495B51" fontSize={11.5}>
                      {tick.toLocaleString()}
                    </text>
                  </g>
                );
              })}

              {/* Demand Bar */}
              <g>
                <rect x={96} y={140 - (1000 / 1280) * 116} width={114} height={(1000 / 1280) * 116} rx={4} fill="#364C45" />
                <rect x={96} y={140 - (1200 / 1280) * 116} width={114} height={(200 / 1280) * 116} rx={4} fill="#BD9254" />
                <text x={153} y={160} textAnchor="middle" fill="#102F29" fontSize={12.5} fontWeight={650}>
                  Forecast Demand (1,200)
                </text>
              </g>

              {/* Manual Counterfactual / Baseline */}
              <g>
                <rect x={324} y={140 - (1000 / 1280) * 116} width={114} height={(1000 / 1280) * 116} rx={4} fill="#102F29" />
                {snapshot.reallocated > 0 && snapshot.highlightManualRisk && (
                  <rect x={324} y={140 - (1120 / 1280) * 116} width={114} height={(120 / 1280) * 116} rx={3} fill="#176B61" />
                )}
                <text x={381} y={160} textAnchor="middle" fill="#102F29" fontSize={12.5} fontWeight={650}>
                  {snapshot.highlightManualRisk ? "Manual Realloc (1,120)" : "Manual Capacity (1,000)"}
                </text>
              </g>

              {/* Animated Proposed Coverage Build (1,000 -> +120 -> +80) */}
              <g>
                <rect x={552} y={140 - (snapshot.baseCapacity / 1280) * 116} width={114} height={(snapshot.baseCapacity / 1280) * 116} rx={4} fill="#102F29" />
                {snapshot.reallocated > 0 && (
                  <rect
                    x={552}
                    y={140 - ((snapshot.baseCapacity + snapshot.reallocated) / 1280) * 116}
                    width={114}
                    height={(snapshot.reallocated / 1280) * 116}
                    fill="#176B61"
                  />
                )}
                {snapshot.automated > 0 && (
                  <rect
                    x={552}
                    y={140 - ((snapshot.baseCapacity + snapshot.reallocated + snapshot.automated) / 1280) * 116}
                    width={114}
                    height={(snapshot.automated / 1280) * 116}
                    rx={4}
                    fill="#4D9E8B"
                  />
                )}
                <text x={609} y={160} textAnchor="middle" fill="#102F29" fontSize={12.5} fontWeight={700}>
                  Proposed Plan ({totalCovered.toLocaleString()})
                </text>
              </g>
            </svg>
          </div>

          {/* Synchronized Operational Cards */}
          <div className="ek-split-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.9rem", alignItems: "stretch" }}>
            <motion.div
              layout
              style={{
                background: "#FFFFFF",
                border: "1px solid #DAE3DD",
                borderRadius: 9,
                padding: "0.9rem 1.05rem",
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
                padding: "0.9rem 1.05rem",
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

          {/* Final Approval & Review Action */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.75rem",
              padding: "0.8rem 1rem",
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
