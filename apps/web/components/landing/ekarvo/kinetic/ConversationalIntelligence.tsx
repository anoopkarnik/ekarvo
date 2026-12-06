"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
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
  deriveAnalysisSnapshot,
  type AnalysisSnapshot,
} from "./conversationScript";
import { useConversationRecording } from "./useConversationRecording";
import styles from "./products-story.module.css";

const analysisViews = [
  ["analysis", "Operational analysis"],
  ["queues", "Queue view"],
  ["interventions", "Interventions"],
  ["approval", "Plan & approval"],
] as const;

function CapacityChart({ snapshot }: { snapshot: AnalysisSnapshot }) {
  const scenarios = [
    { name: "Demand", base: snapshot.baseCapacity, add: snapshot.demand - snapshot.baseCapacity, automation: 0, kind: "demand" },
    { name: "Manual capacity", base: snapshot.baseCapacity, add: snapshot.reallocated, automation: 0, kind: "manual" },
    { name: "Proposed plan", base: snapshot.baseCapacity, add: snapshot.reallocated, automation: snapshot.automated, kind: "plan" },
  ];

  return (
    <div className={styles.analysisChart}>
      <div><strong>Weekly invoice capacity</strong><span>Scale: 0–{snapshot.demand.toLocaleString()}</span></div>
      <dl>
        {scenarios.map(({ name, base, add, automation, kind }) => (
          <div key={kind} data-kind={kind}>
            <dt>{name}</dt>
            <dd>
              <span className={styles.analysisTrack} aria-hidden="true">
                <i style={{ width: `${100 * base / snapshot.demand}%` }} />
                <i style={{ width: `${100 * add / snapshot.demand}%` }} />
                <i style={{ width: `${100 * automation / snapshot.demand}%` }} />
              </span>
              <b>{(base + add + automation).toLocaleString()}</b>
            </dd>
          </div>
        ))}
      </dl>
      <p>{snapshot.statusHeadline}</p>
    </div>
  );
}

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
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

  const [muted, setMuted] = useState(false);
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const [analysisTab, setAnalysisTab] = useState<"analysis" | "queues" | "interventions" | "approval">("analysis");
  const playback = useConversationRecording(forcedTimeMs);
  const { currentTimeMs, timeline, playing, loading, unavailable, bars } = playback;
  const transcriptContainerRef = useRef<HTMLDivElement | null>(null);
  const analysisId = useId();

  const snapshot = useMemo(
    () => deriveAnalysisSnapshot(currentTimeMs, timeline.slots),
    [currentTimeMs, timeline.slots],
  );
  const activeSlot = timeline.slots[snapshot.activeTurnIndex]!;

  useEffect(() => {
    const transcript = transcriptContainerRef.current;
    if (playing && transcript) transcript.scrollTop = transcript.scrollHeight;
  }, [playing, snapshot.activeTurnIndex, snapshot.isThinkingPause]);

  function handleTogglePlay() {
    if (playing) {
      playback.pause();
      return;
    }
    setAssumptionsOpen(false);
    playback.play();
  }

  function handleRestart() {
    setAssumptionsOpen(false);
    playback.play(true);
  }

  const visibleTurns = useMemo(() => {
    const upto = Math.max(1, snapshot.activeTurnIndex + 1);
    return CONVERSATION_TURNS.slice(0, upto);
  }, [snapshot.activeTurnIndex]);

  const totalCovered = snapshot.baseCapacity + snapshot.reallocated + snapshot.automated;
  const jordanSpeaking = activeSlot.turn.speaker === "jordan" && !snapshot.isThinkingPause;
  const ekarvoSpeaking = activeSlot.turn.speaker === "ekarvo" && !snapshot.isThinkingPause;

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      <audio ref={playback.audioRef} src={playback.audioUrl} muted={muted} preload="none" onError={playback.fail} onWaiting={playback.onWaiting} onPlaying={playback.onPlaying} onEnded={playback.onEnded} />
      <div data-conversation-intro style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ marginBottom: "0.45rem" }}>Ask your operation a question.</h2>
          <p style={{ margin: 0, color: "#495B51", maxWidth: "50ch" }}>
            Can we take 200 more invoices next week? Hear how Jordan and Ekarvo work through the capacity gap and review a plan.
          </p>
        </div>
        <span style={{ fontSize: "0.8125rem", color: "#495B51", fontWeight: 600 }}>
          Recorded example · {formatClock(timeline.totalDurationMs)}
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
                {unavailable ? "Audio unavailable · transcript below"
                  : loading && playing ? "Buffering recording…"
                  : playing && snapshot.isThinkingPause ? "Between turns"
                  : playing ? `${activeSlot.turn.speakerName} speaking`
                  : "Conversation playback"}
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
              {bars.map((amp, i) => (
                <span
                  key={i}
                  style={{
                    flex: 1,
                    height: "100%",
                    transform: `scaleY(${amp})`,
                    borderRadius: 999,
                    background: snapshot.isThinkingPause
                      ? "#BD9254"
                      : activeSlot.turn.speaker === "jordan"
                        ? "#E8C48B"
                        : "#8FE2C4",
                    transition: reducedMotion ? undefined : "transform 95ms linear, background-color 220ms ease",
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
                  onClick={() => playback.seek(slot.startMs)}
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
                Reviewing the question…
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
                onChange={(e) => playback.seek(Number(e.target.value))}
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
            padding: "1.25rem 1.4rem",
            display: "grid",
            gridTemplateRows: "auto auto auto 1fr auto",
            gap: "0.85rem",
            alignContent: "start",
          }}
        >
          {/* 4-Tab Analysis Navigation Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.55rem", borderBottom: "1px solid #DCE4DE", paddingBottom: "0.6rem" }}>
            <div role="tablist" aria-label="Conversation analysis views" style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              {analysisViews.map(([id, label], index) => {
                const active = analysisTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    id={`${analysisId}-${id}`}
                    aria-controls={`${analysisId}-panel`}
                    aria-selected={active}
                    tabIndex={active ? 0 : -1}
                    onClick={() => setAnalysisTab(id)}
                    onKeyDown={(event) => {
                      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                      event.preventDefault();
                      const next = (index + (event.key === "ArrowRight" ? 1 : -1) + analysisViews.length) % analysisViews.length;
                      setAnalysisTab(analysisViews[next]![0]);
                      event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
                    }}
                    style={{
                      position: "relative",
                      padding: "0.42rem 0.72rem",
                      borderRadius: 7,
                      border: "none",
                      background: active ? "#ECF5F1" : "transparent",
                      color: active ? "#0D2622" : "#45584F",
                      fontSize: "0.8125rem",
                      fontWeight: active ? 680 : 540,
                      cursor: "pointer",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <span
              aria-live="polite"
              style={{
                padding: "0.24rem 0.65rem",
                borderRadius: 6,
                background: snapshot.uncoveredGap === 0 ? "#E3F2EC" : "#FDF4E4",
                border: `1px solid ${snapshot.uncoveredGap === 0 ? "#0B6158" : "#D9B982"}`,
                color: snapshot.uncoveredGap === 0 ? "#0B6158" : "#7D4B10",
                fontSize: "0.75rem",
                fontWeight: 700,
              }}
            >
              {snapshot.uncoveredGap === 0 ? "1,200 planned · Approval pending" : `${snapshot.uncoveredGap} invoices short`}
            </span>
          </div>

          {/* 4 KPI Summary Strip for 5-Second Comprehension */}
          <div className={styles.analysisKPIs}>
            <div style={{ padding: "0.6rem 0.75rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
              <span style={{ fontSize: "0.72rem", color: "#45584F" }}>Weekly demand</span>
              <strong style={{ display: "block", fontSize: "1.22rem", color: "#0D2622" }}>1,200</strong>
            </div>
            <div style={{ padding: "0.6rem 0.75rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
              <span style={{ fontSize: "0.72rem", color: "#45584F" }}>Base capacity</span>
              <strong style={{ display: "block", fontSize: "1.22rem", color: "#0D2622" }}>1,000</strong>
            </div>
            <div style={{ padding: "0.6rem 0.75rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
              <span style={{ fontSize: "0.72rem", color: "#45584F" }}>Added cover</span>
              <strong style={{ display: "block", fontSize: "1.22rem", color: "#0B6158" }}>+{snapshot.reallocated + snapshot.automated}</strong>
            </div>
            <div style={{ padding: "0.6rem 0.75rem", borderRadius: 8, background: snapshot.uncoveredGap === 0 ? "#ECF5F1" : "#FFF8EE", border: `1px solid ${snapshot.uncoveredGap === 0 ? "#0B6158" : "#D99B4E"}` }}>
              <span style={{ fontSize: "0.72rem", color: snapshot.uncoveredGap === 0 ? "#0B6158" : "#7D4B10" }}>Uncovered</span>
              <strong style={{ display: "block", fontSize: "1.22rem", color: snapshot.uncoveredGap === 0 ? "#0B6158" : "#7D4B10" }}>{snapshot.uncoveredGap}</strong>
            </div>
          </div>

          <div role="tabpanel" id={`${analysisId}-panel`} aria-labelledby={`${analysisId}-${analysisTab}`}>
          {analysisTab === "analysis" && <CapacityChart snapshot={snapshot} />}

          {analysisTab === "queues" && (
            <div style={{ background: "#FFFFFF", border: "1px solid #DAE3DD", borderRadius: 10, padding: "1rem", display: "grid", gap: "0.55rem" }}>
              <strong style={{ fontSize: "0.9rem", color: "#0D2622" }}>Demand and planned capacity by queue</strong>
              {([
                ["Invoice matching", `1,200 / ${totalCovered.toLocaleString()}`, snapshot.uncoveredGap === 0 ? "Approval pending" : `${snapshot.uncoveredGap} at risk`],
                ["Payment posting", "180 / 180", "Existing plan"],
                ["Exceptions review", "64 / 64", "Existing plan"],
              ] as const).map(([q, cap, st]) => (
                <div key={q} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", padding: "0.55rem 0.7rem", borderRadius: 7, background: "#FAFBF9", border: "1px solid #E2EAE5" }}>
                  <strong>{q}</strong>
                  <span style={{ color: "#45584F" }}>{cap}</span>
                  <strong style={{ color: st.includes("risk") ? "#7D4B10" : "#0B6158" }}>{st}</strong>
                </div>
              ))}
            </div>
          )}

          {analysisTab === "interventions" && (
            <div style={{ background: "#FFFFFF", border: "1px solid #DAE3DD", borderRadius: 10, padding: "1rem", display: "grid", gap: "0.6rem" }}>
              <strong style={{ fontSize: "0.9rem", color: "#0D2622" }}>Combined Recommendation Breakdown</strong>
              <div style={{ padding: "0.7rem", borderRadius: 8, background: "#ECF5F1", border: "1px solid #0B6158", fontSize: "0.84rem" }}>
                <strong>Reassign capacity for 120 invoices</strong> — Confirm that transferring qualified AP reviewers preserves commitments in the source queues.
              </div>
              <div style={{ padding: "0.7rem", borderRadius: 8, background: "#FAFBF9", border: "1px solid #DCE4DE", fontSize: "0.84rem" }}>
                <strong>Match up to 80 routine invoices</strong> — Confirm invoice eligibility and route unlisted charges to an authorized reviewer.
              </div>
            </div>
          )}

          {analysisTab === "approval" && (
            <div style={{ background: "#FFFFFF", border: "1px solid #DAE3DD", borderRadius: 10, padding: "1rem", display: "grid", gap: "0.5rem" }}>
              <strong style={{ fontSize: "0.9rem", color: "#0D2622" }}>Proposed Delivery Plan Verification</strong>
              <div style={{ fontSize: "0.84rem", color: "#0B6158", fontWeight: 650 }}>{totalCovered.toLocaleString()} of 1,200 invoices in the current plan</div>
              <div style={{ fontSize: "0.84rem", color: "#0D2622" }}>Verify existing queue commitments before authorizing a transfer.</div>
              <div style={{ fontSize: "0.84rem", color: "#0D2622" }}>Hold posting for any unlisted freight until authorized review.</div>
            </div>
          )}

          </div>

          {/* Synchronized operational constraints and interventions */}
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
                <strong>Approval boundary:</strong> Confirm source queue commitments, purchase order match and exception review before approving the plan.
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
                <div>• Qualified transfer (+120): Source queues retain the staffing needed to meet their commitments.</div>
                <div>• Drive automation (+80): Only eligible invoices with matching purchase orders enter the matching workflow.</div>
                <div>• Exception hold: Unlisted charges stay on hold for authorized review before posting.</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
