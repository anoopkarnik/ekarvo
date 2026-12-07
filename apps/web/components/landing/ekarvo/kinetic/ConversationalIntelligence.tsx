"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  Layers3,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Volume2,
  VolumeX,
  Zap,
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

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function MultiWeekCapacitySvg({
  snapshot,
  reducedMotion,
}: {
  snapshot: AnalysisSnapshot;
  reducedMotion: boolean;
}) {
  const weeks = useMemo(() => {
    const reallocLift = snapshot.reallocated > 0 ? 1 : 0;
    const autoLift = snapshot.automated > 0 ? 1 : 0;
    return [
      {
        label: "Next week",
        base: 1000,
        realloc: reallocLift ? 120 : 0,
        auto: autoLift ? 80 : 0,
        demand: 1200,
      },
      {
        label: "Week 2",
        base: 1025,
        realloc: reallocLift ? 115 : 0,
        auto: autoLift ? 95 : 0,
        demand: 1235,
      },
      {
        label: "Week 3",
        base: 1035,
        realloc: reallocLift ? 120 : 0,
        auto: autoLift ? 90 : 0,
        demand: 1245,
      },
      {
        label: "Week 4",
        base: 1045,
        realloc: reallocLift ? 130 : 0,
        auto: autoLift ? 115 : 0,
        demand: 1290,
      },
    ];
  }, [snapshot.reallocated, snapshot.automated]);

  // SVG coordinate system: 460 x 210, plot area x: 46..442, y: 20..168
  const minVal = 700;
  const maxVal = 1400;
  const plotTop = 18;
  const plotBottom = 168;
  const plotHeight = plotBottom - plotTop;
  const yTicks = [1400, 1200, 1000, 800];

  function yFor(val: number) {
    const clamped = Math.max(minVal, Math.min(maxVal, val));
    return plotBottom - ((clamped - minVal) / (maxVal - minVal)) * plotHeight;
  }

  const colCenters = [105, 198, 291, 384];
  const barWidth = 48;

  const demandPoints = weeks
    .map((w, i) => `${colCenters[i]},${yFor(w.demand).toFixed(1)}`)
    .join(" ");

  return (
    <div className={styles.convoChartCard}>
      <div className={styles.convoCardHeader}>
        <strong>Demand vs. capacity (next 4 weeks)</strong>
        <span className={styles.convoCardSub}>Invoices / week</span>
      </div>

      <svg
        viewBox="0 0 460 206"
        className={styles.convoSvg}
        role="img"
        aria-label="Four-week demand versus capacity chart"
      >
        {yTicks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={44}
                x2={444}
                y1={y}
                y2={y}
                stroke="#E2EAE5"
                strokeDasharray={tick === 1200 ? "3 3" : undefined}
                strokeWidth={1}
              />
              <text
                x={38}
                y={y + 3.5}
                textAnchor="end"
                fill="#5A6E64"
                fontSize={10}
                fontWeight={550}
              >
                {tick.toLocaleString()}
              </text>
            </g>
          );
        })}

        {weeks.map((week, i) => {
          const cx = colCenters[i]!;
          const x = cx - barWidth / 2;
          const yBaseTop = yFor(week.base);
          const baseH = plotBottom - yBaseTop;

          const yReallocTop = yFor(week.base + week.realloc);
          const reallocH = Math.max(0, yBaseTop - yReallocTop);

          const yAutoTop = yFor(week.base + week.realloc + week.auto);
          const autoH = Math.max(0, yReallocTop - yAutoTop);

          const transitionStyle = reducedMotion
            ? undefined
            : { transition: "all 320ms cubic-bezier(0.22, 1, 0.36, 1)" };

          return (
            <g key={week.label}>
              {/* Existing capacity */}
              <rect
                x={x}
                y={yBaseTop}
                width={barWidth}
                height={baseH}
                rx={week.realloc === 0 && week.auto === 0 ? 4 : 0}
                fill="#0E5245"
                style={transitionStyle}
              />
              {/* Reallocated qualified capacity */}
              {week.realloc > 0 && (
                <rect
                  x={x}
                  y={yReallocTop}
                  width={barWidth}
                  height={reallocH}
                  rx={week.auto === 0 ? 4 : 0}
                  fill="#7DC9A6"
                  style={transitionStyle}
                />
              )}
              {/* Automation-eligible */}
              {week.auto > 0 && (
                <rect
                  x={x}
                  y={yAutoTop}
                  width={barWidth}
                  height={autoH}
                  rx={4}
                  fill="#E5B976"
                  stroke="#B88337"
                  strokeWidth={1}
                  strokeDasharray="3 2"
                  style={transitionStyle}
                />
              )}
              <text
                x={cx}
                y={188}
                textAnchor="middle"
                fill="#354B41"
                fontSize={10.5}
                fontWeight={i === 0 ? 700 : 550}
              >
                {week.label}
              </text>
            </g>
          );
        })}

        {/* Demand Line */}
        <polyline
          fill="none"
          stroke="#102F29"
          strokeWidth={2.2}
          points={demandPoints}
        />
        {weeks.map((week, i) => (
          <g key={`pt-${week.label}`}>
            <circle
              cx={colCenters[i]}
              cy={yFor(week.demand)}
              r={4.2}
              fill="#FFFFFF"
              stroke="#102F29"
              strokeWidth={2.2}
            />
          </g>
        ))}
      </svg>

      <div className={styles.convoChartLegend}>
        <span>
          <i style={{ background: "#0E5245" }} /> Existing capacity
        </span>
        <span>
          <i style={{ background: "#7DC9A6" }} /> Reallocated (+120)
        </span>
        <span>
          <i
            style={{
              background: "#E5B976",
              border: "1px dashed #B88337",
            }}
          />{" "}
          Automation (+80)
        </span>
        <span>
          <i
            style={{
              background: "#FFFFFF",
              border: "2px solid #102F29",
              borderRadius: "50%",
            }}
          />{" "}
          Demand
        </span>
      </div>
    </div>
  );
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
  const [analysisTab, setAnalysisTab] = useState<
    "analysis" | "queues" | "interventions" | "approval"
  >("analysis");
  const playback = useConversationRecording(forcedTimeMs);
  const {
    currentTimeMs,
    timeline,
    playing,
    loading,
    unavailable,
    playbackRate,
    cycleSpeed,
    bars,
  } = playback;
  const transcriptContainerRef = useRef<HTMLDivElement | null>(null);
  const analysisId = useId();

  const snapshot = useMemo(
    () => deriveAnalysisSnapshot(currentTimeMs, timeline.slots),
    [currentTimeMs, timeline.slots],
  );
  const activeSlot = timeline.slots[snapshot.activeTurnIndex]!;

  // Stage quick-jump targets derived directly from the real audio manifest timeline
  const stageMarkers = useMemo(() => {
    const s = timeline.slots;
    const turn3 = s[3];
    const reallocateMs = turn3
      ? Math.round(turn3.startMs + turn3.durationMs * 0.43)
      : 0;
    const automateMs = turn3
      ? Math.round(turn3.startMs + turn3.durationMs * 0.62)
      : 0;
    return [
      { label: "Ask", timeMs: s[0]?.startMs ?? 0, active: snapshot.activeTurnIndex === 0 },
      {
        label: "Constraint",
        timeMs: s[1]?.startMs ?? 0,
        active: snapshot.activeTurnIndex === 1 || snapshot.activeTurnIndex === 2,
      },
      {
        label: "Reallocate",
        timeMs: reallocateMs,
        active:
          snapshot.activeTurnIndex === 3 &&
          snapshot.reallocated > 0 &&
          snapshot.automated === 0,
      },
      {
        label: "Automate",
        timeMs: automateMs,
        active:
          (snapshot.activeTurnIndex === 3 && snapshot.automated > 0) ||
          snapshot.activeTurnIndex === 4 ||
          snapshot.activeTurnIndex === 5,
      },
      {
        label: "Combined plan",
        timeMs: s[7]?.startMs ?? timeline.totalDurationMs,
        active: snapshot.activeTurnIndex >= 6,
      },
    ];
  }, [timeline.slots, timeline.totalDurationMs, snapshot]);

  // Smooth scroll inside the transcript container only (never page scroll)
  useEffect(() => {
    const transcript = transcriptContainerRef.current;
    if (!playing || !transcript) return;
    if (typeof transcript.scrollTo === "function") {
      transcript.scrollTo({
        top: transcript.scrollHeight,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    } else {
      transcript.scrollTop = transcript.scrollHeight;
    }
  }, [
    playing,
    snapshot.activeTurnIndex,
    snapshot.isThinkingPause,
    reducedMotion,
  ]);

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

  const totalCovered =
    snapshot.baseCapacity + snapshot.reallocated + snapshot.automated;
  const jordanSpeaking =
    activeSlot.turn.speaker === "jordan" && !snapshot.isThinkingPause;
  const ekarvoSpeaking =
    activeSlot.turn.speaker === "ekarvo" && !snapshot.isThinkingPause;

  const invoiceMatchingRisk =
    snapshot.uncoveredGap > 0
      ? snapshot.highlightManualRisk
        ? "80 at risk"
        : `${snapshot.uncoveredGap} short`
      : "Approval pending";

  return (
    <div className={styles.convoShell}>
      <audio
        ref={playback.audioRef}
        src={playback.audioUrl}
        muted={muted}
        preload="none"
        onError={playback.fail}
        onWaiting={playback.onWaiting}
        onPlaying={playback.onPlaying}
        onEnded={playback.onEnded}
      />

      <div data-conversation-intro className={styles.convoIntro}>
        <div>
          <p className={styles.eyebrow}>Ekarvo products · Voice &amp; planning</p>
          <h2>Ask your operation a question.</h2>
        </div>
        <div className={styles.convoIntroRight}>
          <p>
            A real conversation with Ekarvo that understands your operation,
            analyzes constraints and recommends a clear plan.
          </p>
          <span className={styles.convoDurationPill}>
            <span className={styles.convoLiveDot} aria-hidden="true" />
            Recorded example · {formatClock(timeline.totalDurationMs)}
          </span>
        </div>
      </div>

      {/* Showpiece Voice Console & Live Operational Analysis */}
      <section
        aria-label="Conversational intelligence planning workspace"
        className={`ek-convo-layout ${styles.convoBoard}`}
      >
        {/* LEFT: Dark Forest Voice Console */}
        <div className={styles.convoLeft}>
          {/* Console Header */}
          <div className={styles.convoConsoleTop}>
            <div>
              <strong>In conversation with Ekarvo</strong>
              <span>Operations planning · Invoice processing</span>
            </div>
            <span className={styles.convoBadge}>
              <i aria-hidden="true" /> Recorded example
            </span>
          </div>

          {/* Distinct Speaker Identities */}
          <div className={styles.convoSpeakers}>
            <div
              className={styles.convoSpeakerCard}
              data-active={jordanSpeaking && playing}
              data-speaker="jordan"
            >
              <span className={styles.convoAvatar} data-speaker="jordan">
                JM
              </span>
              <div>
                <strong>Jordan</strong>
                <span>Operations Lead</span>
              </div>
            </div>

            <div
              className={styles.convoSpeakerCard}
              data-active={ekarvoSpeaking && playing}
              data-speaker="ekarvo"
            >
              <span className={styles.convoAvatar} data-speaker="ekarvo">
                <Sparkles size={15} aria-hidden="true" />
              </span>
              <div>
                <strong>Ekarvo</strong>
                <span>Operating Intelligence</span>
              </div>
            </div>
          </div>

          {/* High-Resolution Audio-Reactive Equalizer */}
          <div className={styles.convoWaveBox}>
            <div className={styles.convoWaveMeta}>
              <span
                aria-live="polite"
                style={{
                  color: snapshot.isThinkingPause ? "#F2D5A9" : "#8FE2C4",
                }}
              >
                {unavailable
                  ? "Audio unavailable · transcript below"
                  : loading && playing
                    ? "Buffering recording…"
                    : playing && snapshot.isThinkingPause
                      ? "Analyzing capacity & rules…"
                      : playing
                        ? `${activeSlot.turn.speakerName} speaking`
                        : "Conversation playback"}
              </span>
              <span className={styles.convoClock}>
                {formatClock(currentTimeMs)} /{" "}
                {formatClock(timeline.totalDurationMs)}
              </span>
            </div>

            <div aria-hidden="true" className={styles.convoBars}>
              {bars.map((amp, i) => (
                <span
                  key={i}
                  style={{
                    transform: `scaleY(${amp})`,
                    background: snapshot.isThinkingPause
                      ? "#BD9254"
                      : activeSlot.turn.speaker === "jordan"
                        ? "#E8C48B"
                        : "#8FE2C4",
                    transition: reducedMotion
                      ? undefined
                      : "transform 95ms linear, background-color 220ms ease",
                  }}
                />
              ))}
            </div>

            {/* Stage Quick-Jump Pills */}
            <div
              className={styles.convoStagePills}
              role="group"
              aria-label="Jump to conversation stage"
            >
              {stageMarkers.map((stage) => (
                <button
                  key={stage.label}
                  type="button"
                  data-active={stage.active}
                  onClick={() => playback.seek(stage.timeMs)}
                >
                  {stage.label}
                </button>
              ))}
            </div>
          </div>

          {/* Progressive Transcript Thread */}
          <div
            ref={transcriptContainerRef}
            aria-label="Conversation transcript"
            className={styles.convoTranscript}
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
                  className={styles.convoTurnBtn}
                  data-current={isCurrent}
                  data-speaker={turn.speaker}
                >
                  <div className={styles.convoTurnHead}>
                    <strong style={{ color: isEkarvo ? "#8FE2C4" : "#E8C48B" }}>
                      {turn.speakerName} · {turn.speakerRole}
                    </strong>
                    <span>{formatClock(slot.startMs)}</span>
                  </div>
                  <span className={styles.convoTurnBody}>{turn.text}</span>
                </button>
              );
            })}

            {playing && snapshot.isThinkingPause && (
              <div className={styles.convoThinkingPill} role="status">
                Analyzing capacity &amp; rules…
              </div>
            )}
          </div>

          {/* Scrubber + Transport Controls */}
          <div className={styles.convoTransport}>
            <label className={styles.convoScrubLabel}>
              <span className="sr-only">Seek conversation playback</span>
              <input
                type="range"
                min={0}
                max={timeline.totalDurationMs}
                value={Math.round(currentTimeMs)}
                onChange={(e) => playback.seek(Number(e.target.value))}
                className={styles.convoScrubber}
              />
            </label>

            <div className={styles.convoControlsRow}>
              <div className={styles.convoControlBtns}>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={
                    playing ? "Pause conversation" : "Play conversation"
                  }
                  className={styles.convoPlayBtn}
                >
                  {playing ? (
                    <Pause size={15} aria-hidden="true" />
                  ) : (
                    <Play size={15} aria-hidden="true" />
                  )}
                  <span>{playing ? "Pause" : "Play"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRestart}
                  aria-label="Restart conversation"
                  className={styles.convoIconBtn}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={cycleSpeed}
                  aria-label={`Playback speed ${playbackRate}x`}
                  className={styles.convoSpeedBtn}
                >
                  {playbackRate}×
                </button>

                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? "Unmute audio" : "Mute audio"}
                  aria-pressed={muted}
                  className={styles.convoIconBtn}
                >
                  {muted ? (
                    <VolumeX size={15} aria-hidden="true" />
                  ) : (
                    <Volume2 size={15} aria-hidden="true" />
                  )}
                </button>
              </div>
              <span className={styles.convoHint}>Click any message to jump</span>
            </div>
          </div>
        </div>

        {/* RIGHT: Light Operational Analysis Pane */}
        <div className={styles.convoRight}>
          {/* 4-Tab Header */}
          <div className={styles.convoRightHeader}>
            <div
              role="tablist"
              aria-label="Conversation analysis views"
              className={styles.convoTabList}
            >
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
                      if (
                        event.key !== "ArrowRight" &&
                        event.key !== "ArrowLeft"
                      )
                        return;
                      event.preventDefault();
                      const next =
                        (index +
                          (event.key === "ArrowRight" ? 1 : -1) +
                          analysisViews.length) %
                        analysisViews.length;
                      setAnalysisTab(analysisViews[next]![0]);
                      event.currentTarget.parentElement
                        ?.querySelectorAll("button")
                        [next]?.focus();
                    }}
                    className={styles.convoTabBtn}
                    data-active={active}
                  >
                    {active && (
                      <motion.span
                        layoutId={
                          reducedMotion ? undefined : "convo-analysis-tab-pill"
                        }
                        className={styles.convoTabIndicator}
                        transition={{ duration: 0.2 }}
                      />
                    )}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <span
              aria-live="polite"
              className={styles.convoStatusPill}
              data-ready={snapshot.uncoveredGap === 0}
            >
              {snapshot.uncoveredGap === 0
                ? "1,200 planned · Approval pending"
                : `${snapshot.uncoveredGap} invoices short`}
            </span>
          </div>

          {/* 4 KPI Summary Strip */}
          <div className={styles.analysisKPIs}>
            <div className={styles.convoKpiCard}>
              <span>Weekly demand</span>
              <strong>1,200</strong>
              <small style={{ color: "#0B6158" }}>+20% vs. 1,000</small>
            </div>
            <div className={styles.convoKpiCard}>
              <span>Available capacity</span>
              <strong>1,000</strong>
              <small>Qualified baseline</small>
            </div>
            <div className={styles.convoKpiCard}>
              <span>Added cover</span>
              <strong style={{ color: "#0B6158" }}>
                +{snapshot.reallocated + snapshot.automated}
              </strong>
              <small>
                {snapshot.reallocated > 0 ? `+${snapshot.reallocated} staff` : "Evaluating"}
                {snapshot.automated > 0 ? ` · +${snapshot.automated} Drive` : ""}
              </small>
            </div>
            <div
              className={styles.convoKpiCard}
              data-alert={snapshot.uncoveredGap > 0}
            >
              <span>At risk</span>
              <strong
                style={{
                  color: snapshot.uncoveredGap === 0 ? "#0B6158" : "#8A4F0B",
                }}
              >
                {snapshot.uncoveredGap}
              </strong>
              <small>
                {snapshot.uncoveredGap === 0
                  ? "Covered in plan"
                  : "Requires action"}
              </small>
            </div>
          </div>

          {/* Tab Panel Content */}
          <div
            role="tabpanel"
            id={`${analysisId}-panel`}
            aria-labelledby={`${analysisId}-${analysisTab}`}
          >
            {analysisTab === "analysis" && (
              <div className={styles.convoAnalysisGrid}>
                <MultiWeekCapacitySvg
                  snapshot={snapshot}
                  reducedMotion={reducedMotion}
                />

                {/* Service risk by queue */}
                <div className={styles.convoQueueCard}>
                  <div className={styles.convoCardHeader}>
                    <strong>Service risk by queue</strong>
                    <span className={styles.convoCardSub}>Next week</span>
                  </div>
                  <div className={styles.convoQueueTable}>
                    <div className={styles.convoQueueHead}>
                      <span>Work queue</span>
                      <span>Demand</span>
                      <span>Plan</span>
                      <span>Status</span>
                    </div>
                    {(
                      [
                        [
                          "Invoice matching",
                          "1,200",
                          totalCovered.toLocaleString(),
                          invoiceMatchingRisk,
                          snapshot.uncoveredGap > 0,
                        ],
                        ["Payment posting", "180", "180", "On track", false],
                        ["Vendor setup", "96", "96", "On track", false],
                        ["Exceptions review", "64", "64", "On track", false],
                      ] as const
                    ).map(([q, dem, cap, st, warn]) => (
                      <div key={q} className={styles.convoQueueRow}>
                        <strong>{q}</strong>
                        <span>{dem}</span>
                        <span>{cap}</span>
                        <em data-warn={warn}>{st}</em>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {analysisTab === "queues" && (
              <div className={styles.convoPanelCard}>
                <strong>Demand and planned capacity by queue</strong>
                <div className={styles.convoQueueList}>
                  {(
                    [
                      [
                        "Invoice matching",
                        `1,200 demand / ${totalCovered.toLocaleString()} planned`,
                        snapshot.uncoveredGap === 0
                          ? "Approval pending"
                          : `${snapshot.uncoveredGap} at risk`,
                        snapshot.uncoveredGap > 0,
                      ],
                      [
                        "Payment posting",
                        "180 demand / 180 planned",
                        "Commitments preserved",
                        false,
                      ],
                      [
                        "Vendor setup",
                        "96 demand / 96 planned",
                        "Commitments preserved",
                        false,
                      ],
                      [
                        "Exceptions review",
                        "64 demand / 64 planned",
                        "Commitments preserved",
                        false,
                      ],
                    ] as const
                  ).map(([q, cap, st, warn]) => (
                    <div key={q} className={styles.convoListRow}>
                      <strong>{q}</strong>
                      <span>{cap}</span>
                      <em data-warn={warn}>{st}</em>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {analysisTab === "interventions" && (
              <div className={styles.convoPanelCard}>
                <strong>Combined recommendation breakdown</strong>
                <div className={styles.convoInterventionGrid}>
                  <div className={styles.convoInterventionItem} data-active={snapshot.reallocated > 0}>
                    <UsersRound size={17} aria-hidden="true" />
                    <div>
                      <strong>Reallocate qualified capacity (+120 invoices)</strong>
                      <p>
                        Confirm transferring qualified AP reviewers preserves existing
                        commitments in payment posting, vendor setup, and exceptions review.
                      </p>
                    </div>
                  </div>
                  <div className={styles.convoInterventionItem} data-active={snapshot.automated > 0}>
                    <Zap size={17} aria-hidden="true" />
                    <div>
                      <strong>Automate eligible work (+80 invoices)</strong>
                      <p>
                        Route clean PO-matched invoices through Drive straight-through
                        matching; hold unlisted charges for authorized human review.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {analysisTab === "approval" && (
              <div className={styles.convoPanelCard}>
                <strong>Proposed delivery plan verification</strong>
                <div className={styles.convoApprovalSummary}>
                  <div className={styles.convoApprovalLine}>
                    <Layers3 size={16} aria-hidden="true" />
                    <span>
                      <strong>{totalCovered.toLocaleString()} of 1,200 invoices</strong>{" "}
                      covered in the current plan ({snapshot.baseCapacity.toLocaleString()} +{" "}
                      {snapshot.reallocated} + {snapshot.automated}).
                    </span>
                  </div>
                  <div className={styles.convoApprovalLine}>
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>
                      Verify donor queue commitments before authorizing capacity transfer.
                    </span>
                  </div>
                  <div className={styles.convoApprovalLine}>
                    <ShieldCheck size={16} aria-hidden="true" />
                    <span>
                      Hold posting for any unlisted freight charges until an authorized
                      controller reviews.
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Synchronized Proposed Delivery Plan + Interventions & Approval Requirements */}
          <div className={`ek-split-2 ${styles.convoBottomGrid}`}>
            <motion.div
              layout={!reducedMotion}
              className={styles.convoPlanCard}
            >
              <div className={styles.convoCardHeader}>
                <strong>Proposed delivery plan</strong>
                <span className={styles.convoPlanTotal}>
                  {totalCovered.toLocaleString()} invoices
                </span>
              </div>
              <div className={styles.convoStackedBar} aria-hidden="true">
                <i style={{ width: `${(100 * snapshot.baseCapacity) / 1200}%`, background: "#0E5245" }} />
                <i style={{ width: `${(100 * snapshot.reallocated) / 1200}%`, background: "#7DC9A6" }} />
                <i style={{ width: `${(100 * snapshot.automated) / 1200}%`, background: "#E5B976" }} />
              </div>
              <div className={styles.convoPlanRows}>
                <div>
                  <span>
                    <i style={{ background: "#0E5245" }} /> Existing capacity
                  </span>
                  <strong>{snapshot.baseCapacity.toLocaleString()}</strong>
                </div>
                <div>
                  <span>
                    <i style={{ background: "#7DC9A6" }} /> Reallocation
                  </span>
                  <strong>{snapshot.reallocated}</strong>
                </div>
                <div>
                  <span>
                    <i style={{ background: "#E5B976" }} /> Automation (eligible)
                  </span>
                  <strong>{snapshot.automated}</strong>
                </div>
              </div>
              <p className={styles.convoConstraintNote} data-warn={snapshot.highlightManualRisk}>
                {snapshot.constraintCopy}
              </p>
            </motion.div>

            <motion.div
              layout={!reducedMotion}
              className={styles.convoInterventionCard}
              data-combined={snapshot.showCombinedPlan}
            >
              <strong>Interventions &amp; Approval Requirements</strong>
              <div className={styles.convoEquationRows}>
                <div>
                  <span>1. Move qualified staff capacity</span>
                  <strong style={{ color: "#0B5E54" }}>
                    {snapshot.reallocated > 0 ? "+120 inv." : "Available"}
                  </strong>
                </div>
                <div>
                  <span>2. Drive automated PO matching</span>
                  <strong
                    style={{
                      color: snapshot.automated > 0 ? "#0B5E54" : "#7B5624",
                    }}
                  >
                    {snapshot.automated > 0
                      ? "+80 inv."
                      : snapshot.highlightManualRisk
                        ? "Omitted (−80)"
                        : "80 eligible"}
                  </strong>
                </div>
                <div className={styles.convoEquationTotal}>
                  <span>Plan equation</span>
                  <span>
                    {snapshot.baseCapacity.toLocaleString()} +{" "}
                    {snapshot.reallocated} + {snapshot.automated} ={" "}
                    {totalCovered.toLocaleString()}
                  </span>
                </div>
              </div>
              <ul className={styles.convoOutcomeChecks}>
                <li>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Source queue commitments preserved
                </li>
                <li>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  80 automated matches conditional on eligibility
                </li>
                <li>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Exceptions held within approved parameters
                </li>
              </ul>
            </motion.div>
          </div>

          {/* Approval Boundary Bar */}
          <div className={styles.convoBoundaryBar}>
            <div className={styles.convoBoundaryText}>
              {snapshot.reviewReady ? (
                <CheckCircle2 size={17} color="#0E796E" aria-hidden="true" />
              ) : (
                <ShieldCheck size={17} color="#176B61" aria-hidden="true" />
              )}
              <span>
                <strong>Approval boundary:</strong> Confirm source queue
                commitments, purchase order match and exception review before
                approving the plan.
              </span>
            </div>

            <button
              type="button"
              onClick={() => setAssumptionsOpen((o) => !o)}
              aria-expanded={assumptionsOpen}
              className={styles.convoAssumptionsBtn}
              data-ready={snapshot.reviewReady}
            >
              Review assumptions
            </button>
          </div>

          {assumptionsOpen && (
            <div className={styles.convoChecklistDrawer}>
              <div>
                <strong>Assumptions &amp; Approval Checklist Before Commit</strong>
                <span>1,000 + 120 + 80 = 1,200</span>
              </div>
              <div>
                • Qualified transfer (+120): Source queues retain the staffing
                needed to meet their commitments.
              </div>
              <div>
                • Drive automation (+80): Only eligible invoices with matching
                purchase orders enter the matching workflow.
              </div>
              <div>
                • Exception hold: Unlisted charges stay on hold for authorized
                review before posting.
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
