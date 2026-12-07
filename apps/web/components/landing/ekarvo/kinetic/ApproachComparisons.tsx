"use client";

import { useEffect, useId, useState } from "react";
import {
  ArrowRight,
  ArrowDownToLine,
  SlidersHorizontal,
  Check,
  Clock3,
  FileCheck2,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import styles from "./ApproachComparisons.module.css";

const requestCount = 120;
const standardCount = 100;
const reviewOpens = 660;
const cutoff = 1020;
const reviewCount = 20;
const minutesPerReview = 15;
const scenarios = [
  {
    label: "Speed up intake",
    eligibleForRule: 0,
    release: "10:00",
    releaseMinutes: 600,
    note: "Intake releases the batch an hour earlier. All 20 exceptions still need the same reviewer.",
  },
  {
    label: "Redesign the handoff",
    eligibleForRule: 12,
    release: "11:00",
    releaseMinutes: 660,
    note: "12 policy-eligible items clear in parallel; the reviewer handles only genuine exceptions.",
  },
] as const;

function formatClock(totalMinutes: number) {
  const clamped = Math.max(480, Math.min(1020, Math.round(totalMinutes)));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function ApproachSystemFlowComparison() {
  const [index, setIndex] = useState(0);
  const [reviewerMinutes, setReviewerMinutes] = useState(270);
  const [clockMinutes, setClockMinutes] = useState(cutoff);
  const [playing, setPlaying] = useState(false);
  const diagramId = useId();

  const scenario = scenarios[index] ?? scenarios[0];
  const reviewDemand = reviewCount - scenario.eligibleForRule;

  const released = clockMinutes >= scenario.releaseMinutes;
  const standardCleared = released ? standardCount : 0;
  const ruleCleared =
    clockMinutes >= scenario.releaseMinutes + 15 ? scenario.eligibleForRule : 0;
  const reviewStart = Math.max(reviewOpens, scenario.releaseMinutes);
  const effectiveReviewerBudget = Math.min(
    reviewerMinutes,
    Math.max(0, clockMinutes - reviewStart),
  );
  const manuallyResolved = Math.min(
    reviewDemand,
    Math.floor(effectiveReviewerBudget / minutesPerReview),
  );
  const held = released ? reviewCount - ruleCleared - manuallyResolved : 0;
  const ready = standardCleared + ruleCleared + manuallyResolved;

  const reviewHours = new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  }).format(reviewerMinutes / 60);

  useEffect(() => {
    if (!playing) return;
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setClockMinutes(cutoff);
      setPlaying(false);
      return;
    }

    const next = Math.min(cutoff, clockMinutes + 15);
    const timer = window.setTimeout(() => {
      setClockMinutes(next);
      if (next === cutoff) setPlaying(false);
    }, 180);

    return () => window.clearTimeout(timer);
  }, [clockMinutes, playing]);

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (clockMinutes >= cutoff) {
      setClockMinutes(480);
    }
    setPlaying(true);
  }

  return (
    <figure
      data-redesign={scenario.eligibleForRule > 0}
      className={styles.experiment}
      aria-label="Compare two approaches to the same service request batch"
    >
      <figcaption className={styles.caption}>
        <ArrowDownToLine size={15} aria-hidden="true" /> Service cutoff
        experiment
      </figcaption>
      <div className={styles.scenarioHead}>
        <div>
          <h2>Where does the work actually wait?</h2>
          <p>
            120 requests. Twenty require a decision. Try getting the batch in
            sooner or changing how the exceptions are handled.
          </p>
        </div>
        <div
          className={styles.controls}
          role="group"
          aria-label="Compare operating approaches"
        >
          {scenarios.map(({ label }, scenarioIndex) => (
            <button
              key={label}
              type="button"
              aria-pressed={index === scenarioIndex}
              onClick={() => setIndex(scenarioIndex)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Live 08:00 -> 17:00 timeline playback & queue topology */}
      <div className={styles.timelineBar}>
        <div className={styles.timelineControls}>
          <button
            type="button"
            className={styles.playBtn}
            onClick={togglePlay}
            aria-label={
              playing ? "Pause day simulation" : "Play 08:00 to 17:00 cutoff"
            }
          >
            {playing ? (
              <Pause size={15} aria-hidden="true" />
            ) : (
              <Play size={15} aria-hidden="true" />
            )}
            <span>{playing ? "Pause" : "Simulate day"}</span>
          </button>
          <button
            type="button"
            className={styles.resetClockBtn}
            onClick={() => {
              setPlaying(false);
              setClockMinutes(cutoff);
            }}
            aria-label="Jump to 17:00 cutoff"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>17:00 cutoff</span>
          </button>
        </div>

        <div className={styles.clockScrub}>
          <label htmlFor={`${diagramId}-clock`}>
            <Clock3 size={14} aria-hidden="true" /> Clock
          </label>
          <input
            id={`${diagramId}-clock`}
            type="range"
            min={480}
            max={cutoff}
            step={15}
            value={clockMinutes}
            aria-valuetext={`${formatClock(clockMinutes)} IST`}
            onChange={(e) => {
              setPlaying(false);
              setClockMinutes(e.currentTarget.valueAsNumber);
            }}
          />
          <strong className={styles.clockReadout}>
            {formatClock(clockMinutes)}
          </strong>
        </div>
      </div>

      <div className={styles.flowDiagram} aria-hidden="true">
        <svg viewBox="0 0 720 128" className={styles.flowSvg}>
          <defs>
            <linearGradient id={`${diagramId}-std`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#62c4af" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#cde5bb" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          {/* Intake node */}
          <rect
            x="8"
            y="28"
            width="128"
            height="72"
            rx="6"
            fill="#11362e"
            stroke="#629382"
          />
          <text x="20" y="52" fill="#b9dcce" fontSize="11" fontWeight="650">
            INTAKE BATCH
          </text>
          <text x="20" y="74" fill="#f3f1eb" fontSize="18" fontWeight="600">
            {released ? requestCount : 0} / {requestCount}
          </text>
          <text x="20" y="90" fill="#9bc0b2" fontSize="10">
            Release {scenario.release}
          </text>

          {/* Standard path */}
          <path
            d="M 136 48 C 220 48, 250 24, 330 24 L 566 24"
            fill="none"
            stroke={`url(#${diagramId}-std)`}
            strokeWidth={Math.max(2, (standardCleared / 100) * 7)}
          />
          <rect
            x="260"
            y="8"
            width="150"
            height="30"
            rx="4"
            fill="#174238"
            stroke="#62c4af"
          />
          <text x="272" y="27" fill="#d5ebd1" fontSize="11" fontWeight="600">
            {standardCleared} standard · direct pass
          </text>

          {/* Rule triage lane (active in redesign) */}
          <path
            className={styles.policyRoute}
            d="M 136 64 C 210 64, 240 64, 330 64 L 566 64"
            fill="none"
            stroke={scenario.eligibleForRule > 0 ? "#62c4af" : "#37594e"}
            strokeWidth={scenario.eligibleForRule > 0 ? 4 : 1.5}
            strokeDasharray={scenario.eligibleForRule > 0 ? undefined : "4 4"}
          />
          <rect
            x="260"
            y="49"
            width="210"
            height="30"
            rx="4"
            fill={scenario.eligibleForRule > 0 ? "#164d42" : "#102b25"}
            stroke={scenario.eligibleForRule > 0 ? "#62c4af" : "#44685d"}
          />
          <text
            x="272"
            y="68"
            fill={scenario.eligibleForRule > 0 ? "#b9dcce" : "#78988c"}
            fontSize="11"
            fontWeight="600"
          >
            {scenario.eligibleForRule > 0
              ? `Parallel rule triage · ${ruleCleared}/12 cleared`
              : "No rule triage · 0 bypassed"}
          </text>

          {/* Exception reviewer queue */}
          <path
            d="M 136 84 C 210 84, 230 104, 310 104 L 566 104"
            fill="none"
            stroke={held > 0 ? "#f6b97d" : "#cde5bb"}
            strokeWidth="3"
          />
          <rect
            x="260"
            y="89"
            width="232"
            height="30"
            rx="4"
            fill="#142d26"
            stroke={held > 0 ? "#f6b97d" : "#89b79f"}
          />
          <text x="272" y="108" fill="#f3f1eb" fontSize="11" fontWeight="600">
            Reviewer queue · {manuallyResolved} cleared
          </text>

          {/* Cutoff output gate */}
          <rect
            x="570"
            y="22"
            width="142"
            height="84"
            rx="6"
            fill={held === 0 ? "#d5ebd1" : "#1a3c33"}
            stroke={held === 0 ? "#d5ebd1" : "#bd9254"}
          />
          <text
            x="584"
            y="45"
            fill={held === 0 ? "#122f26" : "#b9dcce"}
            fontSize="10"
            fontWeight="650"
          >
            {clockMinutes >= cutoff
              ? "AT 17:00 CUTOFF"
              : `AT ${formatClock(clockMinutes)}`}
          </text>
          <text
            x="584"
            y="73"
            fill={held === 0 ? "#102f29" : "#f3f1eb"}
            fontSize="22"
            fontWeight="650"
          >
            {ready} / 120
          </text>
          <text
            x="584"
            y="92"
            fill={held === 0 ? "#245744" : "#f6b97d"}
            fontSize="11"
            fontWeight="600"
          >
            {!released
              ? "Awaiting intake"
              : held === 0
                ? "Queue clear"
                : `${held} stalled at gate`}
          </text>
        </svg>
        <p className={styles.flowNote}>{scenario.note}</p>
      </div>

      <div
        className={styles.result}
        aria-live={playing ? "off" : "polite"}
        aria-atomic="true"
      >
        <div className={styles.correction}>
          <div className={styles.incoming}>
            <span>Intake releases batch</span>
            <strong>{scenario.release}</strong>
            <small>100 standard · 20 exceptions</small>
          </div>
          <div className={styles.confluence} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className={styles.capacity}>
            <span>20 exceptions · one tile per request</span>
            <div className={styles.batchMarks} aria-hidden="true">
              {Array.from({ length: reviewCount }, (_, marker) => (
                <span
                  key={marker}
                  data-state={
                    marker < ruleCleared
                      ? "rule"
                      : marker < reviewCount - held
                        ? "review"
                        : released
                          ? "held"
                          : "pending"
                  }
                />
              ))}
            </div>
            <ul className={styles.legend}>
              <li data-state="rule">{ruleCleared} by rule</li>
              <li data-state="review">{manuallyResolved} by reviewer</li>
              <li data-state="held">
                {released ? `${held} held` : "Awaiting batch"}
              </li>
            </ul>
          </div>
          <div className={styles.confluence} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className={styles.finish}>
            <span>
              {clockMinutes === cutoff ? "Ready at cutoff" : "Ready so far"}
            </span>
            <strong>
              {ready}
              <small> / {requestCount}</small>
            </strong>
            <small>
              {!released
                ? "Awaiting intake"
                : held === 0
                  ? "No unresolved requests"
                  : `${held} requests on hold`}
            </small>
          </div>
        </div>
      </div>

      <div className={styles.reviewControl}>
        <SlidersHorizontal size={17} aria-hidden="true" />
        <label htmlFor="review-block">Reviewer time</label>
        <input
          id="review-block"
          type="range"
          min={0}
          max={300}
          step={15}
          value={reviewerMinutes}
          aria-valuetext={`${reviewHours} hours`}
          onChange={(event) =>
            setReviewerMinutes(event.currentTarget.valueAsNumber)
          }
        />
        <span aria-hidden="true">{reviewHours} h</span>
        <small>15 minutes per review</small>
      </div>

      <details className={styles.assumptions}>
        <summary>See the model assumptions</summary>
        <p>
          Each batch is released together. The reviewer starts at 11:00 and
          clears one exception per 15 minutes of allotted time. In the redesign,
          12 policy-eligible requests clear together 15 minutes after release.
          Ready means the case can move to the receiving team.
        </p>
      </details>
    </figure>
  );
}

const checks = [
  {
    title: "Confirm the source",
    detail: "Match the case reference to the requester’s confirmation.",
    icon: FileCheck2,
    ruleCode: "SOURCE-MATCH",
    sampleInput: "SR-2058 · Case reference matches the source form",
    disposition: "Source verified · no reviewer needed",
  },
  {
    title: "Look up eligibility",
    detail: "Check which team has coverage through the new deadline.",
    icon: Check,
    ruleCode: "QUEUE-COVERAGE",
    sampleInput: "Priority support · coverage through 18:00",
    disposition: "Coverage confirmed · priority transfer needs approval",
  },
  {
    title: "Assign the exception",
    detail: "Give the operations lead the request and its evidence.",
    icon: UserRound,
    ruleCode: "TRANSFER-REVIEW",
    sampleInput: "Decision owner · Operations lead",
    disposition: "Approve the transfer or return it with a reason",
  },
] as const;

export function ApproachReuseVisual() {
  const [activeCheck, setActiveCheck] = useState(0);
  const current = checks[activeCheck] ?? checks[0];

  return (
    <figure
      className={styles.rulebook}
      aria-label="An approved routing procedure applied at the point of work"
    >
      <div className={styles.ruleSource}>
        <GitBranch size={26} strokeWidth={1.4} aria-hidden="true" />
        <div>
          <strong>Approved routing procedure</strong>
          <p>Required sources, eligible queues and escalation owner.</p>
          <span className={styles.policyTag}>
            Version 3 · Operations approved
          </span>
        </div>
      </div>
      <ArrowRight className={styles.ruleArrow} size={22} aria-hidden="true" />
      <div className={styles.rulePanelWrap}>
        <ol className={styles.ruleSteps}>
          {checks.map(({ title, detail, icon: Icon }, idx) => (
            <li key={title}>
              <button
                type="button"
                className={styles.ruleStepBtn}
                aria-pressed={activeCheck === idx}
                onClick={() => setActiveCheck(idx)}
              >
                <Icon size={17} aria-hidden="true" />
                <div>
                  <strong>{title}</strong>
                  <p>{detail}</p>
                </div>
              </button>
            </li>
          ))}
        </ol>
        <div className={styles.rulePreview} aria-live="polite">
          <span>{current.ruleCode}</span>
          <strong>{current.sampleInput}</strong>
          <p>{current.disposition}</p>
        </div>
      </div>
      <figcaption>
        <Clock3 size={17} aria-hidden="true" />
        Review a rule change before it is used for the next batch.
      </figcaption>
    </figure>
  );
}

const contractGates = [
  {
    id: "outcome",
    step: "01",
    title: "Define the outcome",
    summary:
      "Agree the cutoff, accepted result, eligible inputs and approval owner.",
    specs: [
      ["Cutoff SLA", "17:00 service cutoff"],
      ["Eligible batch", "Service request and confirmed deadline"],
      ["Named owner", "Operations lead"],
    ],
  },
  {
    id: "method",
    step: "02",
    title: "Choose the right method",
    summary:
      "Use software for repeatable checks, refer judgment calls to the responsible person and record why work was held.",
    specs: [
      ["Deterministic rule", "Route requests to an eligible queue"],
      ["Human judgment", "Approve priority transfers individually"],
      ["Stop condition", "Missing source reference blocks transfer"],
    ],
  },
  {
    id: "verify",
    step: "03",
    title: "Verify the result",
    summary:
      "Match evidence from the destination system to the agreed result before marking it complete.",
    specs: [
      ["Destination proof", "Receiving queue acknowledgment and matching case"],
      ["Audit retention", "Approval rationale + source lineage"],
      ["Commercial credit", "Counted only after receipt matches"],
    ],
  },
] as const;

export function OutcomeGateSpec() {
  const [selected, setSelected] = useState(0);
  const activeGate = contractGates[selected] ?? contractGates[0];

  return (
    <div className={styles.gateSpec}>
      <div
        className={styles.gateTabs}
        role="group"
        aria-label="Outcome contract gates"
      >
        {contractGates.map((gate, idx) => (
          <button
            key={gate.id}
            type="button"
            aria-pressed={selected === idx}
            onClick={() => setSelected(idx)}
          >
            <span>{gate.step}</span>
            <strong>{gate.title}</strong>
          </button>
        ))}
      </div>
      <div className={styles.gateBody} aria-live="polite">
        <div className={styles.gateHead}>
          <ShieldCheck size={18} aria-hidden="true" />
          <strong>
            Gate {activeGate.step} · {activeGate.title}
          </strong>
        </div>
        <p>{activeGate.summary}</p>
        <dl className={styles.gateFields}>
          {activeGate.specs.map(([label, val]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{val}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
