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

const invoiceCount = 120;
const reviewCount = 20;
const minutesPerReview = 15;
const scenarios = [
  {
    label: "Speed up intake",
    eligibleForRule: 0,
    release: "10:00",
    releaseMinutes: 600,
    note: "Intake finishes 40% earlier, yet all 20 exceptions still queue behind one reviewer.",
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
  // Start at 17:00 (1020 mins) so initial render shows end-of-day cutoff state
  const [clockMinutes, setClockMinutes] = useState(1020);
  const [playing, setPlaying] = useState(false);
  const diagramId = useId();

  const scenario = scenarios[index] ?? scenarios[0];
  const reviewDemand = reviewCount - scenario.eligibleForRule;

  // Progress factor from release time to 17:00 cutoff (1020m)
  const windowTotal = 1020 - scenario.releaseMinutes;
  const elapsedSinceRelease = Math.max(0, clockMinutes - scenario.releaseMinutes);
  const dayProgress =
    clockMinutes >= 1020 ? 1 : Math.min(1, elapsedSinceRelease / windowTotal);

  const arrivedBatch = clockMinutes >= scenario.releaseMinutes ? invoiceCount : Math.round((clockMinutes - 480) / (scenario.releaseMinutes - 480) * 100);
  const standardCleared = clockMinutes >= scenario.releaseMinutes ? 100 : Math.min(100, arrivedBatch);
  const ruleCleared =
    clockMinutes >= scenario.releaseMinutes
      ? Math.round(scenario.eligibleForRule * Math.min(1, dayProgress * 2.2))
      : 0;

  const effectiveReviewerBudget = Math.floor(reviewerMinutes * dayProgress);
  const manuallyResolved = Math.min(
    reviewDemand,
    Math.floor(effectiveReviewerBudget / minutesPerReview),
  );
  const held =
    clockMinutes < scenario.releaseMinutes
      ? reviewCount
      : Math.max(0, reviewCount - ruleCleared - manuallyResolved);
  const ready = Math.max(0, standardCleared + ruleCleared + manuallyResolved);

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
      setClockMinutes(1020);
      setPlaying(false);
      return;
    }

    const timer = window.setInterval(() => {
      setClockMinutes((prev) => {
        if (prev >= 1020) {
          setPlaying(false);
          return 1020;
        }
        return Math.min(1020, prev + 15);
      });
    }, 180);

    return () => window.clearInterval(timer);
  }, [playing]);

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (clockMinutes >= 1020) {
      setClockMinutes(480);
    }
    setPlaying(true);
  }

  return (
    <figure
      className={styles.experiment}
      aria-label="Compare two approaches to the same invoice batch"
    >
      <figcaption className={styles.caption}>
        <ArrowDownToLine size={15} aria-hidden="true" /> Invoice cutoff experiment
      </figcaption>
      <div className={styles.scenarioHead}>
        <div>
          <h2>Where does the work actually wait?</h2>
          <p>
            120 invoices. Twenty require a decision. Try getting the batch in sooner
            or changing how the exceptions are handled.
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
            aria-label={playing ? "Pause day simulation" : "Play 08:00 to 17:00 cutoff"}
          >
            {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            <span>{playing ? "Pause" : "Simulate day"}</span>
          </button>
          <button
            type="button"
            className={styles.resetClockBtn}
            onClick={() => {
              setPlaying(false);
              setClockMinutes(1020);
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
            max={1020}
            step={15}
            value={clockMinutes}
            aria-valuetext={`${formatClock(clockMinutes)} IST`}
            onChange={(e) => {
              setPlaying(false);
              setClockMinutes(e.currentTarget.valueAsNumber);
            }}
          />
          <strong className={styles.clockReadout}>{formatClock(clockMinutes)}</strong>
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
          <rect x="8" y="28" width="128" height="72" rx="6" fill="#11362e" stroke="#629382" />
          <text x="20" y="52" fill="#b9dcce" fontSize="11" fontWeight="650">INTAKE BATCH</text>
          <text x="20" y="74" fill="#f3f1eb" fontSize="18" fontWeight="600">{arrivedBatch} / 120</text>
          <text x="20" y="90" fill="#9bc0b2" fontSize="10">Release {scenario.release}</text>

          {/* Standard path */}
          <path
            d="M 136 48 C 220 48, 250 24, 330 24 L 566 24"
            fill="none"
            stroke={`url(#${diagramId}-std)`}
            strokeWidth={Math.max(2, (standardCleared / 100) * 7)}
          />
          <rect x="260" y="8" width="150" height="30" rx="4" fill="#174238" stroke="#62c4af" />
          <text x="272" y="27" fill="#d5ebd1" fontSize="11" fontWeight="600">
            {standardCleared} standard · direct pass
          </text>

          {/* Rule triage lane (active in redesign) */}
          <path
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
            Reviewer queue · {manuallyResolved} cleared · {held} waiting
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
            {clockMinutes >= 1020 ? "AT 17:00 CUTOFF" : `AT ${formatClock(clockMinutes)}`}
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
            {held === 0 ? "Queue clear" : `${held} stalled at gate`}
          </text>
        </svg>
        <p className={styles.flowNote}>{scenario.note}</p>
      </div>

      <div className={styles.result} aria-live="polite" aria-atomic="true">
        <div className={styles.correction}>
          <div className={styles.incoming}>
            <span>Intake releases batch</span>
            <strong>{scenario.release}</strong>
            <small>100 standard · 20 exceptions</small>
          </div>
          <div className={styles.confluence} aria-hidden="true">
            <span /><span /><span />
          </div>
          <div className={styles.capacity}>
            <span>20 exceptions · each tile is one invoice</span>
            <div className={styles.batchMarks} aria-hidden="true">
              {Array.from({ length: reviewCount }, (_, marker) => (
                <span
                  key={marker}
                  data-state={
                    marker < ruleCleared
                      ? "rule"
                      : marker < reviewCount - held
                        ? "review"
                        : "held"
                  }
                />
              ))}
            </div>
            <ul className={styles.legend}>
              <li data-state="rule">{ruleCleared} by rule</li>
              <li data-state="review">{manuallyResolved} by reviewer</li>
              <li data-state="held">{held} held</li>
            </ul>
          </div>
          <div className={styles.confluence} aria-hidden="true">
            <span /><span /><span />
          </div>
          <div className={styles.finish}>
            <span>Ready at cutoff</span>
            <strong>{ready}<small> / {invoiceCount}</small></strong>
            <small>{held === 0 ? "No unresolved invoices" : `${held} invoices on hold`}</small>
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
          onChange={(event) => setReviewerMinutes(event.currentTarget.valueAsNumber)}
        />
        <span aria-hidden="true">{reviewHours} h</span>
        <small>15 minutes per invoice</small>
      </div>

      <details className={styles.assumptions}>
        <summary>See the model assumptions</summary>
        <p>
          One reviewer, no new arrivals or interruptions, and a review window
          that opens after both intake times. The redesign assumes 12 exceptions
          have matching receipts and fall within the approved tolerance. Ready
          means eligible to proceed to posting.
        </p>
      </details>
    </figure>
  );
}

const checks = [
  {
    title: "Match the receipt",
    detail: "Compare the invoiced quantity with what was received.",
    icon: FileCheck2,
    ruleCode: "GRN-MATCH-01",
    sampleInput: "PO-2181 · 240 units received = 240 invoiced",
    disposition: "Auto-verified · zero reviewer minutes",
  },
  {
    title: "Apply the tolerance",
    detail: "Use the approved freight ceiling for this purchase order.",
    icon: Check,
    ruleCode: "FREIGHT-CAP-02",
    sampleInput: "Freight ₹3,990 (2.8%) vs 2.0% ceiling",
    disposition: "Flagged +₹1,140 variance · queued with carrier audio",
  },
  {
    title: "Assign the exception",
    detail: "Send the source records to the finance controller.",
    icon: UserRound,
    ruleCode: "ESCALATE-CTRL-03",
    sampleInput: "Owner: Regional Finance Controller · SLA 17:00",
    disposition: "One-click approve or return with ledger receipt",
  },
] as const;

export function ApproachReuseVisual() {
  const [activeCheck, setActiveCheck] = useState(0);
  const current = checks[activeCheck] ?? checks[0];

  return (
    <figure
      className={styles.rulebook}
      aria-label="A reviewed purchase policy applied at the point of work"
    >
      <div className={styles.ruleSource}>
        <GitBranch size={26} strokeWidth={1.4} aria-hidden="true" />
        <div>
          <strong>Policy-in-Work Side Panel</strong>
          <p>Approved tolerance, source requirements and reviewer ownership.</p>
          <span className={styles.policyTag}>v4.1 · Controller signed</span>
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
      ["Cutoff SLA", "17:00 IST daily close"],
      ["Eligible batch", "Matched PO + tax invoice PDF"],
      ["Named owner", "AP Operations Lead"],
    ],
  },
  {
    id: "method",
    step: "02",
    title: "Choose the right method",
    summary:
      "Use software for repeatable checks, refer judgment calls to the responsible person and record why work was held.",
    specs: [
      ["Deterministic rule", "Clear <= 2.0% variance automatically"],
      ["Human judgment", "Hold > 2.0% with voice & PDF attached"],
      ["Stop condition", "Missing GRN blocks posting"],
    ],
  },
  {
    id: "verify",
    step: "03",
    title: "Verify the result",
    summary:
      "Match evidence from the destination system to the agreed result before marking it complete.",
    specs: [
      ["Destination proof", "ERP voucher receipt ID + exact amount"],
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
        role="tablist"
        aria-label="Outcome contract gate specification"
      >
        {contractGates.map((gate, idx) => (
          <button
            key={gate.id}
            type="button"
            role="tab"
            aria-selected={selected === idx}
            onClick={() => setSelected(idx)}
          >
            <span>{gate.step}</span>
            <strong>{gate.title}</strong>
          </button>
        ))}
      </div>
      <div className={styles.gateBody} role="tabpanel" aria-live="polite">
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
