"use client";

import {
  memo,
  useCallback,
  useId,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import Image from "next/image";
import {
  ArrowDownRight,
  ArrowRight,
  ChevronDown,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  decisions,
  deriveAnalysisSnapshot,
  findConversationSlot,
  speakers,
  type DecisionStage,
  type SpeakerId,
} from "./conversationScript";
import { EkarvoVoiceMark } from "./EkarvoVoiceMark";
import { useConversationRecording } from "./useConversationRecording";
import styles from "./conversation.module.css";

const stageKeys = Object.keys(decisions) as DecisionStage[];
const number = new Intl.NumberFormat("en-US");

function formatClock(ms: number) {
  const sec = Math.floor(ms / 1000);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

const Speaker = memo(function Speaker({
  identity,
  active,
}: {
  identity: SpeakerId;
  active: boolean;
}) {
  const person = speakers[identity];
  return (
    <div
      className={styles.speaker}
      data-speaker={identity}
      data-active={active}
    >
      <div className={styles.avatar}>
        {identity === "jordan" ? (
          <Image
            alt=""
            src="/images/marketing/jordan-malik.webp"
            width={96}
            height={96}
            sizes="(max-width: 550px) 46px, 62px"
          />
        ) : (
          <EkarvoVoiceMark />
        )}
      </div>
      <div className={styles.speakerIdentity}>
        <strong>{person.name}</strong>
        <span>{person.role}</span>
      </div>
    </div>
  );
});

function RecordedWaveform({
  peaks,
  progress,
}: {
  peaks: number[];
  progress: number;
}) {
  const clip = useId();
  const path = useMemo(
    () =>
      peaks
        .map((peak, index) => {
          const height = Math.max(1.2, 20 * Math.sqrt(peak));
          return `M ${index * 3 + 1.5} ${24 - height} v ${height * 2}`;
        })
        .join(" "),
    [peaks],
  );
  const width = peaks.length * 3;
  return (
    <svg
      className={styles.wave}
      aria-hidden="true"
      viewBox={`0 0 ${width} 48`}
      preserveAspectRatio="none"
    >
      <defs>
        <clipPath id={clip}>
          <rect width={width * progress} height="48" />
        </clipPath>
      </defs>
      <path d={path} stroke="#46685C" strokeWidth="1.6" />
      <path
        d={path}
        stroke="#A5E2C4"
        strokeWidth="1.6"
        clipPath={`url(#${clip})`}
      />
      <line
        x1={width * progress}
        x2={width * progress}
        y1="0"
        y2="48"
        stroke="#D6E9D2"
        strokeWidth="1"
      />
    </svg>
  );
}

const PlanningBoard = memo(function PlanningBoard({
  stage,
  assumptionsOpen,
  onToggleAssumptions,
}: {
  stage: DecisionStage;
  assumptionsOpen: boolean;
  onToggleAssumptions: () => void;
}) {
  const snapshot = deriveAnalysisSnapshot(stage);
  const decision = decisions[stage];
  const assumptionsId = useId();
  const segments = [
    { label: "Current team", value: snapshot.base, tone: "base" },
    {
      label: "Qualified transfer",
      value: snapshot.reallocated,
      tone: "reallocation",
    },
    {
      label: "Eligible routing",
      value: snapshot.automated,
      tone: "automation",
    },
    { label: "Uncovered requests", value: snapshot.remaining, tone: "gap" },
  ];

  return (
    <section
      className={styles.planning}
      aria-label="Capacity decision board"
      data-stage={stage}
    >
      <div className={styles.boardTop}>
        <span>
          <i aria-hidden="true" /> Capacity plan
        </span>
        <span>Next week</span>
      </div>
      <div className={styles.boardBody}>
        <h3>{decision.headline}</h3>
        <p className={styles.boardDetail}>{decision.detail}</p>
        <div className={styles.meterLabel}>
          <span>
            <b>{number.format(snapshot.covered)}</b> covered
          </span>
          <span>
            <b>{number.format(snapshot.demand)}</b> requested
          </span>
        </div>
        <div className={styles.meter} aria-hidden="true">
          {segments.map(({ tone, value }) => (
            <span
              key={tone}
              data-tone={tone}
              style={
                {
                  "--segment-width": value / snapshot.demand,
                  "--segment-start":
                    segments
                      .slice(
                        0,
                        segments.findIndex((item) => item.tone === tone),
                      )
                      .reduce((total, item) => total + item.value, 0) /
                    snapshot.demand,
                } as CSSProperties
              }
            />
          ))}
        </div>
        <svg
          className={styles.conduits}
          aria-hidden="true"
          viewBox="0 0 600 28"
          preserveAspectRatio="none"
        >
          <path
            data-tone="base"
            data-linked="true"
            pathLength="1"
            d="M100 28 V24 Q100 13 115 13 H235 Q250 13 250 3 V0"
          />
          <path
            data-tone="reallocation"
            data-linked={snapshot.reallocated > 0}
            pathLength="1"
            d="M300 28 V25 Q300 15 315 15 H515 Q530 15 530 4 V0"
          />
          <path
            data-tone="automation"
            data-linked={snapshot.automated > 0}
            pathLength="1"
            d="M500 28 V25 Q500 20 512 20 H569 Q580 20 580 7 V0"
          />
        </svg>
        <div className={styles.planSources}>
          <div className={styles.source} data-tone="base" data-lifted="true">
            <span>
              <i aria-hidden="true" /> Current team
            </span>
            <b>{number.format(snapshot.base)}</b>
            <small>Existing commitments</small>
          </div>
          <div
            className={styles.source}
            data-tone="reallocation"
            data-lifted={snapshot.reallocated > 0}
          >
            <span>
              <i aria-hidden="true" /> Qualified transfer
            </span>
            <b>{snapshot.reallocated ? `+${snapshot.reallocated}` : "—"}</b>
            <small>
              {snapshot.reallocated
                ? "Source queue protected"
                : "Staffing availability"}
            </small>
          </div>
          <div
            className={styles.source}
            data-tone="automation"
            data-lifted={snapshot.automated > 0}
          >
            <span>
              <i aria-hidden="true" /> Eligible routing
            </span>
            <b>{snapshot.automated ? `+${snapshot.automated}` : "—"}</b>
            <small>
              {snapshot.automated ? "Approval required" : "Check eligibility"}
            </small>
          </div>
        </div>
        <div className={styles.approval}>
          <div>
            <ArrowDownRight size={17} aria-hidden="true" />
            <span>
              {snapshot.remaining
                ? `${snapshot.remaining} requests still uncovered`
                : "Proposed plan · approval pending"}
            </span>
          </div>
          <button
            type="button"
            aria-expanded={assumptionsOpen}
            aria-controls={assumptionsId}
            onClick={onToggleAssumptions}
          >
            Review assumptions <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
        <div
          id={assumptionsId}
          hidden={!assumptionsOpen}
          className={styles.assumptions}
        >
          <strong>Before you approve</strong>
          <ul>
            <li>
              Confirm the transfer leaves enough qualified time in the source
              queue.
            </li>
            <li>
              Confirm that only the 80 eligible requests go through automated
              routing.
            </li>
            <li>Have the operations lead approve the revised plan.</li>
          </ul>
        </div>
      </div>
    </section>
  );
});

export function ConversationalIntelligence({
  forcedTimeMs,
  forcedReducedMotion,
}: {
  forcedTimeMs?: number;
  forcedReducedMotion?: boolean;
}) {
  const playback = useConversationRecording(forcedTimeMs);
  const [muted, setMuted] = useState(false);
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const toggleAssumptions = useCallback(
    () => setAssumptionsOpen((value) => !value),
    [],
  );
  const { currentTimeMs, timeline, playing, loading, unavailable } = playback;
  const active = findConversationSlot(currentTimeMs, timeline.slots);
  const gap = currentTimeMs >= active.audioEndMs;
  const timeLabel = formatClock(currentTimeMs);
  const durationLabel = formatClock(timeline.totalDurationMs);
  const status = unavailable
    ? "Recording unavailable. Read the transcript below."
    : loading && playing
      ? "Buffering recording…"
      : playing && gap
        ? active.turn.speaker === "jordan"
          ? "Checking the plan in this recording"
          : "Brief pause"
        : playing
          ? `${speakers[active.turn.speaker].name} speaking`
          : "Recorded conversation";
  const activeSpeaker =
    playing && !loading && !gap ? active.turn.speaker : undefined;

  const stageMarkers = useMemo(
    () =>
      stageKeys.map((key) => ({
        key,
        timeMs: timeline.slots.find(({ turn }) => turn.stage === key)!.startMs,
      })),
    [timeline.slots],
  );

  return (
    <div
      className={styles.exhibit}
      data-reduced={forcedReducedMotion || undefined}
    >
      <header data-conversation-intro className={styles.intro}>
        <h2>
          Ask your operation
          <br className={styles.introBreak} /> a question.
        </h2>
        <p>
          Listen as an operations lead checks whether his team can take on more
          work. Follow the plan as the conversation changes it.
        </p>
      </header>
      <section
        aria-label="Conversational intelligence planning workspace"
        className={styles.workspace}
      >
        <div className={styles.studio}>
          <audio
            ref={playback.audioRef}
            src={playback.audioUrl}
            preload="none"
            muted={muted}
            onError={playback.fail}
            onWaiting={playback.onWaiting}
            onPlaying={playback.onPlaying}
            onPause={playback.onPause}
            onEnded={playback.onEnded}
          />
          <noscript>
            <audio
              aria-label="Recorded conversation"
              src={playback.audioUrl}
              preload="none"
              controls
            />
          </noscript>
          <div className={styles.playerStatus}>
            <span role="status">{status}</span>
            <span className={styles.time} aria-hidden="true">
              {timeLabel} / {durationLabel}
            </span>
          </div>
          <div className={styles.speakers}>
            <Speaker identity="jordan" active={activeSpeaker === "jordan"} />
            <Speaker identity="ekarvo" active={activeSpeaker === "ekarvo"} />
          </div>
          <div className={styles.caption} data-speaker={active.turn.speaker}>
            <span>{speakers[active.turn.speaker].name}</span>
            <p>{active.turn.text}</p>
          </div>
          <div className={styles.transport}>
            <div className={styles.scrubber}>
              <RecordedWaveform
                peaks={playback.peaks}
                progress={currentTimeMs / timeline.totalDurationMs}
              />
              <label>
                <span className="sr-only">Seek conversation playback</span>
                <input
                  type="range"
                  min="0"
                  max={timeline.totalDurationMs}
                  step="1"
                  value={Math.round(currentTimeMs)}
                  aria-valuetext={`${timeLabel} of ${durationLabel}`}
                  onChange={(event) =>
                    playback.seek(Number(event.target.value))
                  }
                />
              </label>
            </div>
            <div className={styles.controls}>
              <button
                type="button"
                className={styles.play}
                aria-label={
                  playing ? "Pause conversation" : "Play conversation"
                }
                onClick={() => (playing ? playback.pause() : playback.play())}
              >
                {playing ? (
                  <Pause size={17} aria-hidden="true" />
                ) : (
                  <Play size={17} aria-hidden="true" />
                )}
                {playing ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                aria-label="Restart conversation"
                onClick={() => playback.play(true)}
              >
                <RotateCcw size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Playback speed ${playback.playbackRate} times. Change speed`}
                onClick={playback.cycleSpeed}
              >
                {playback.playbackRate}×
              </button>
              <button
                type="button"
                aria-label={muted ? "Unmute conversation" : "Mute conversation"}
                onClick={() => setMuted((value) => !value)}
              >
                {muted ? (
                  <VolumeX size={17} aria-hidden="true" />
                ) : (
                  <Volume2 size={17} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
          <details className={styles.transcript}>
            <summary>
              Full transcript <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <ol>
              {timeline.slots.map((slot) => (
                <li key={slot.turn.id} data-current={slot === active}>
                  <button
                    type="button"
                    onClick={() => playback.seek(slot.startMs)}
                    aria-current={slot === active ? "step" : undefined}
                  >
                    <span className={styles.time}>
                      {formatClock(slot.startMs)}
                    </span>
                    <span>
                      <b>{speakers[slot.turn.speaker].name}</b>
                      <span>{slot.turn.text}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </details>
        </div>
        <nav className={styles.chapters} aria-label="Conversation chapters">
          {stageMarkers.map(({ key, timeMs }) => (
            <button
              key={key}
              type="button"
              aria-current={active.turn.stage === key ? "step" : undefined}
              onClick={() => playback.seek(timeMs)}
            >
              <i aria-hidden="true" /> {decisions[key].label}
            </button>
          ))}
        </nav>
        <PlanningBoard
          stage={active.turn.stage}
          assumptionsOpen={assumptionsOpen}
          onToggleAssumptions={toggleAssumptions}
        />
      </section>
    </div>
  );
}
