"use client";

import { useState } from "react";
import {
  ArrowRight,
  ArrowDownToLine,
  SlidersHorizontal,
  Check,
  Clock3,
  FileCheck2,
  GitBranch,
  UserRound,
} from "lucide-react";
import styles from "./ApproachComparisons.module.css";

const invoiceCount = 120;
const reviewCount = 20;
const minutesPerReview = 15;
const scenarios = [
  { label: "Speed up intake", eligibleForRule: 0, release: "10:00" },
  { label: "Redesign the handoff", eligibleForRule: 12, release: "11:00" },
] as const;

export function ApproachSystemFlowComparison() {
  const [index, setIndex] = useState(0);
  const [reviewerMinutes, setReviewerMinutes] = useState(270);
  const scenario = scenarios[index] ?? scenarios[0];
  const reviewDemand = reviewCount - scenario.eligibleForRule;
  const manuallyResolved = Math.min(
    reviewDemand,
    Math.floor(reviewerMinutes / minutesPerReview),
  );
  const held = reviewDemand - manuallyResolved;
  const ready = invoiceCount - held;
  const reviewHours = new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(reviewerMinutes / 60);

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
                    marker < scenario.eligibleForRule
                      ? "rule"
                      : marker < reviewCount - held
                        ? "review"
                        : "held"
                  }
                />
              ))}
            </div>
            <ul className={styles.legend}>
              <li data-state="rule">{scenario.eligibleForRule} by rule</li>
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
  },
  {
    title: "Apply the tolerance",
    detail: "Use the approved freight ceiling for this purchase order.",
    icon: Check,
  },
  {
    title: "Assign the exception",
    detail: "Send the source records to the finance controller.",
    icon: UserRound,
  },
] as const;

export function ApproachReuseVisual() {
  return (
    <figure
      className={styles.rulebook}
      aria-label="A reviewed purchase policy applied at the point of work"
    >
      <div className={styles.ruleSource}>
        <GitBranch size={26} strokeWidth={1.4} aria-hidden="true" />
        <div>
          <strong>Purchase policy</strong>
          <p>Approved tolerance, source requirements and reviewer ownership.</p>
        </div>
      </div>
      <ArrowRight className={styles.ruleArrow} size={22} aria-hidden="true" />
      <ol className={styles.ruleSteps}>
        {checks.map(({ title, detail, icon: Icon }) => (
          <li key={title}>
            <Icon size={17} aria-hidden="true" />
            <div>
              <strong>{title}</strong>
              <p>{detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <figcaption>
        <Clock3 size={17} aria-hidden="true" />
        Review a rule change before it is used for the next batch.
      </figcaption>
    </figure>
  );
}
