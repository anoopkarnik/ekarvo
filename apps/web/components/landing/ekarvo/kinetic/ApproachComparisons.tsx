"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  Clock3,
  FileCheck2,
  GitBranch,
  UserRound,
} from "lucide-react";
import styles from "./ApproachComparisons.module.css";

const invoiceCount = 120;
const reviewCount = 20;
const reviewerMinutes = 270;
const minutesPerReview = 15;
const scenarios = [
  {
    label: "Speed up intake",
    explanation:
      "Intake releases the batch sooner. With the review window fixed, the reviewer can resolve 18 of the 20 exceptions.",
    eligibleForRule: 0,
  },
  {
    label: "Redesign the handoff",
    explanation:
      "An approved rule resolves 12 exceptions that already have matching receipts and fall within the tolerance. The reviewer can spend the remaining window on the 8 that need judgment.",
    eligibleForRule: 12,
  },
] as const;

export function ApproachSystemFlowComparison() {
  const [index, setIndex] = useState(0);
  const scenario = scenarios[index] ?? scenarios[0];
  const reviewDemand = reviewCount - scenario.eligibleForRule;
  const manuallyResolved = Math.min(
    reviewDemand,
    Math.floor(reviewerMinutes / minutesPerReview),
  );
  const held = reviewDemand - manuallyResolved;
  const ready = invoiceCount - held;

  return (
    <figure
      className={styles.experiment}
      aria-label="Compare two approaches to the same invoice batch"
    >
      <figcaption className={styles.caption}>
        Illustrative invoice batch · 120 invoices
      </figcaption>
      <div className={styles.scenarioHead}>
        <div>
          <h2>Find the step that governs the cutoff.</h2>
          <p>
            Twenty invoices need a decision. A reviewer has 4½ hours at 15
            minutes per invoice.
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
        <ol className={styles.flow}>
          <li>
            <span>Batch intake</span>
            <strong>{invoiceCount}</strong>
            <small>Invoices entered</small>
          </li>
          <li>
            <span>Exception screening</span>
            <strong>{scenario.eligibleForRule}</strong>
            <small>Resolved by approved rule</small>
          </li>
          <li>
            <span>Human review</span>
            <strong>
              {manuallyResolved} <small>of {reviewDemand}</small>
            </strong>
            <small>Resolved within the window</small>
          </li>
          <li>
            <span>Ready at cutoff</span>
            <strong>
              {ready} <small>of {invoiceCount}</small>
            </strong>
            <small>
              {held === 0
                ? "No unresolved invoices"
                : `${held} invoices on hold`}
            </small>
          </li>
        </ol>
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
        <p className={styles.summary}>{scenario.explanation}</p>
      </div>
      <details className={styles.assumptions}>
        <summary>See the model assumptions</summary>
        <p>
          One reviewer, no new arrivals or interruptions, and a fixed review
          window. The redesign assumes the eligible cases already have the
          source evidence needed to apply the rule. Ready means eligible to
          proceed to posting.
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
