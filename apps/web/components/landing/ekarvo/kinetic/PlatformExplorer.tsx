"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  AudioLines,
  ClipboardCheck,
  FileText,
  Landmark,
  LockKeyhole,
  MessageSquare,
  ScanLine,
  Waypoints,
} from "lucide-react";
import styles from "./PlatformExplorer.module.css";

const lanes = [
  { label: "Workspace and conversation", icon: MessageSquare },
  { label: "Voice AI", icon: AudioLines },
  { label: "Operations planning · Pulse", icon: Waypoints },
  { label: "Document intelligence", icon: ScanLine },
  { label: "Work record", icon: FileText },
  { label: "Execution · Drive concept", icon: ClipboardCheck },
  { label: "Application and API access", icon: Landmark },
  { label: "System receipt", icon: LockKeyhole },
  { label: "Human handoff", icon: ArrowUpRight },
] as const;

const modes = [
  {
    label: "Operations",
    active: [0, 2, 4, 8],
    title: "See what is holding the close.",
    summary:
      "A lead can find the two outstanding invoices in the close queue and see who can resolve them.",
  },
  {
    label: "Execution",
    active: [1, 3, 4, 5, 6, 7],
    title: "Carry the source context into the check.",
    summary:
      "The designed workflow links the vendor’s explanation and invoice to an authorized read of purchase and receipt records.",
  },
  {
    label: "Governance",
    active: [2, 3, 4, 5, 6, 8],
    title: "Route the variance to the right approver.",
    summary:
      "Explicit policy ceilings keep posting on hold. The controller receives the reason, source references and decision needed.",
  },
] as const;

function OperationsScene() {
  return (
    <>
      <blockquote className={styles.question}>
        “What is holding invoice INV-4082?”
      </blockquote>
      <p className={styles.answer}>
        Freight is 2.8% of the invoice base. The purchase order permits 2.0%.
        The finance controller owns the exception.
      </p>
      <dl className={styles.facts}>
        <div>
          <dt>Close queue</dt>
          <dd>120 invoices</dd>
        </div>
        <div>
          <dt>Ready for posting review</dt>
          <dd>118</dd>
        </div>
        <div>
          <dt>Held for review</dt>
          <dd>2</dd>
        </div>
      </dl>
    </>
  );
}

function ExecutionScene() {
  const [adaptation, setAdaptation] = useState(false);

  return (
    <>
      <div className={styles.call}>
        <AudioLines size={24} aria-hidden="true" />
        <div>
          <strong>Vendor call · Example transcript</strong>
          <p>“The invoice includes ₹3,990 in freight for the reroute.”</p>
        </div>
      </div>
      <label className={styles.consent}>
        <input
          type="checkbox"
          checked={adaptation}
          onChange={(event) => setAdaptation(event.currentTarget.checked)}
        />
        <span>Illustrate speaker opt-in to accent adaptation</span>
      </label>
      <p className={styles.voiceStatus} role="status">
        {adaptation
          ? "Opted in for this example. The speaker can turn adaptation off at any time. This preview uses a transcript."
          : "Adaptation is off. The source words and their link to the work record are preserved."}
      </p>
      <dl className={styles.facts}>
        <div>
          <dt>Extracted freight · Invoice PDF</dt>
          <dd>₹3,990 / 2.8%</dd>
        </div>
        <div>
          <dt>Read from purchase order · Scoped application or API</dt>
          <dd>2.0% ceiling</dd>
        </div>
        <div>
          <dt>Posting status</dt>
          <dd>Held for approval</dd>
        </div>
      </dl>
    </>
  );
}

function GovernanceScene() {
  return (
    <>
      <div className={styles.hold}>
        <LockKeyhole size={22} aria-hidden="true" />
        <div>
          <strong>Posting held</strong>
          <p>
            The freight charge exceeds the purchase order tolerance by ₹1,140.
          </p>
        </div>
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>Finance controller</dt>
          <dd>Approve exact variance or return for correction</dd>
        </div>
        <div>
          <dt>Evidence attached</dt>
          <dd>Invoice, purchase order and vendor explanation</dd>
        </div>
        <div>
          <dt>Completion check</dt>
          <dd>Authorized action and matching system receipt</dd>
        </div>
      </dl>
    </>
  );
}

export function PlatformExplorer({
  forcedStage,
}: {
  forcedReducedMotion?: boolean;
  forcedStage?: number;
}) {
  const [index, setIndex] = useState(0);
  const selected =
    forcedStage === undefined ? index : Math.max(0, forcedStage) % modes.length;
  const mode = modes[selected] ?? modes[0];

  return (
    <figure
      className={styles.explorer}
      aria-label="Ekarvo three-region platform work surface"
    >
      <figcaption className={styles.caption}>
        <span>One invoice through close</span>
        <span>Illustrative workflow</span>
      </figcaption>
      <div
        role="group"
        aria-label="Explore platform mode"
        className={styles.controls}
      >
        {modes.map(({ label }, modeIndex) => (
          <button
            key={label}
            type="button"
            aria-pressed={selected === modeIndex}
            onClick={() => setIndex(modeIndex)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={styles.workbench}>
        <ol
          className={styles.lanes}
          aria-label="Platform services in this example"
        >
          {lanes.map(({ label, icon: Icon }, laneIndex) => {
            const active = (mode.active as readonly number[]).includes(
              laneIndex,
            );
            return (
              <li key={label} data-highlight={active}>
                <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
                <span>
                  {label}
                  {active && <span className="sr-only"> (in focus)</span>}
                </span>
              </li>
            );
          })}
        </ol>
        <div className={styles.record}>
          <div className={styles.recordHeader}>
            <span>INV-4082</span>
            <span>Accounts payable</span>
          </div>
          <div className={styles.scene}>
            <h3>{mode.title}</h3>
            <p className={styles.modeSummary} aria-live="polite">
              {mode.summary}
            </p>
            {selected === 0 && <OperationsScene />}
            {selected === 1 && <ExecutionScene />}
            {selected === 2 && <GovernanceScene />}
          </div>
        </div>
      </div>
      <div className={styles.outcome}>
        <ArrowDown size={18} aria-hidden="true" />
        <p>
          Each handoff carries the same invoice reference, the current authority
          and the evidence required to close it.
        </p>
      </div>
    </figure>
  );
}
