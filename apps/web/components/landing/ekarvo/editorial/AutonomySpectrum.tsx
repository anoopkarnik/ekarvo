"use client";

import { ClipboardCheck, KeyRound, ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import styles from "./trust.module.css";

const modes = {
  Understand: {
    authority: "Read the permitted records.",
    action:
      "Show the invoice and purchase order values alongside the source variance.",
  },
  Recommend: {
    authority: "Compare and recommend.",
    action:
      "Use the variance limit to recommend whether this invoice should proceed or go for review.",
  },
  Assist: {
    authority: "Prepare for a person to act.",
    action: "Draft review notes. The operator still decides what to submit.",
  },
  Execute: {
    authority: "Only approved actions",
    action:
      "Submit within the allowed tolerance or after a controller’s one-time approval.",
  },
  Optimize: {
    authority: "Propose changes for a separate review.",
    action:
      "Use reviewed outcomes to suggest a check or procedure change. The approval ceiling stays in force.",
  },
} as const;

type Mode = keyof typeof modes;

const cases = {
  routine: {
    name: "Standard match",
    invoice: "INV-4081",
    variance: "0.8%",
    needsApproval: false,
    receipt: "RCPT-4081",
  },
  exception: {
    name: "Above tolerance",
    invoice: "INV-4082",
    variance: "2.8%",
    needsApproval: true,
    receipt: "RCPT-4082",
  },
  missing: {
    name: "Missing receipt",
    invoice: "INV-4083",
    variance: "0.8%",
    needsApproval: false,
    receipt: null,
  },
} as const;

type Case = keyof typeof cases;
type Progress = "ready" | "submitted" | "verified" | "unresolved";

export function AutonomySpectrum() {
  const [mode, setMode] = useState<Mode>("Understand");
  const [selectedCase, setSelectedCase] = useState<Case>("exception");
  const [progress, setProgress] = useState<Progress>("ready");
  const [rationale, setRationale] = useState("");
  const [approval, setApproval] = useState("");
  const [prepared, setPrepared] = useState(false);
  const example = cases[selectedCase];
  const outsideTolerance = example.needsApproval;
  const canSubmit = !outsideTolerance || !!approval;
  const suggested = outsideTolerance
    ? "Refer the variance to the financial controller."
    : "The variance is within the standing approval.";
  const decision = {
    ready: canSubmit ? "Eligible to submit" : "Controller approval required",
    submitted: "Submission attempted",
    verified: "Accepted and verified",
    unresolved: "Open for reconciliation",
  }[progress];
  const evidence = {
    ready: "Awaiting submission.",
    submitted: example.receipt
      ? `Receipt ${example.receipt} is available for review.`
      : "The destination sent no confirmation.",
    verified: `Receipt ${example.receipt} matches ${example.invoice} and the approved action.`,
    unresolved:
      "The destination has no matching receipt. Keep the item open and block a retry until the original result is reconciled.",
  }[progress];

  function reset() {
    setProgress("ready");
    setRationale("");
    setApproval("");
    setPrepared(false);
  }

  function approve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "Execute" && outsideTolerance && rationale.trim()) {
      setApproval(rationale.trim());
    }
  }

  return (
    <section className={styles.spectrum} aria-labelledby="autonomy-title">
      <div className="ed-wrap ed-section">
        <div className={styles.workbenchHeading}>
          <h2 id="autonomy-title" className={styles.spectrumTitle}>
            Your enterprise sets the boundaries.
          </h2>
          <p className={styles.intro}>
            Set the highest level a workflow can use. This invoice example shows
            what the system can do at each level and what a reviewer must
            verify.
          </p>
        </div>

        <fieldset className={styles.levels}>
          <legend>Select control mode</legend>
          <div>
            {(Object.keys(modes) as Mode[]).map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name="autonomy-level"
                  checked={mode === option}
                  onChange={() => {
                    setMode(option);
                    reset();
                  }}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={styles.workbench}>
          <div className={styles.scope}>
            <div className={styles.workbenchHeader}>
              <p>Illustrative workflow · Invoice matching</p>
              <div className={styles.variant}>
                <label htmlFor="trust-example">Example</label>
                <select
                  id="trust-example"
                  value={selectedCase}
                  onChange={(event) => {
                    setSelectedCase(event.target.value as Case);
                    reset();
                  }}
                >
                  {(
                    Object.entries(cases) as [Case, (typeof cases)[Case]][]
                  ).map(([id, item]) => (
                    <option key={id} value={id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <dl className={styles.sourceFacts}>
              <div>
                <dt>Invoice</dt>
                <dd>{example.invoice}</dd>
              </div>
              <div>
                <dt>Observed variance</dt>
                <dd>{example.variance}</dd>
              </div>
              <div>
                <dt>Approved tolerance</dt>
                <dd>≤ 2.0%</dd>
              </div>
            </dl>

            <div className={styles.authority} aria-live="polite">
              <KeyRound size={20} aria-hidden="true" />
              <div>
                <strong>{modes[mode].authority}</strong>
                <p>{modes[mode].action}</p>
              </div>
            </div>

            {mode === "Recommend" && (
              <p className={styles.recommendation}>{suggested}</p>
            )}

            {(mode === "Assist" || mode === "Optimize") && (
              <div className={styles.actions}>
                <button
                  type="button"
                  onClick={() => setPrepared(true)}
                  disabled={prepared}
                >
                  {mode === "Assist"
                    ? "Prepare a review note"
                    : "Draft an evaluation change"}
                </button>
                {prepared && (
                  <p role="status">
                    {mode === "Assist"
                      ? `Draft for the operator: ${example.invoice} shows a ${example.variance} variance. ${suggested}`
                      : "Draft for the reviewer: add a test for amounts just above and below the threshold. Existing approval limits remain in force."}
                  </p>
                )}
              </div>
            )}

            {mode === "Execute" && (
              <div className={styles.actions}>
                {outsideTolerance && !approval && (
                  <form className={styles.approval} onSubmit={approve}>
                    <label htmlFor="trust-rationale">
                      Why should this invoice be approved?
                    </label>
                    <input
                      id="trust-rationale"
                      value={rationale}
                      maxLength={160}
                      onChange={(event) => setRationale(event.target.value)}
                      placeholder="e.g. Reviewed against the amended purchase order"
                      required
                    />
                    <button type="submit" disabled={!rationale.trim()}>
                      Record simulated approval
                    </button>
                  </form>
                )}
                {canSubmit && progress === "ready" && (
                  <button
                    type="button"
                    onClick={() => setProgress("submitted")}
                  >
                    Simulate submission
                  </button>
                )}
                {progress === "submitted" && (
                  <button
                    type="button"
                    onClick={() =>
                      setProgress(example.receipt ? "verified" : "unresolved")
                    }
                  >
                    {example.receipt
                      ? "Verify the receipt"
                      : "Check the destination"}
                  </button>
                )}
              </div>
            )}
          </div>

          <aside
            className={styles.evidence}
            aria-label="Evidence review"
            aria-live="polite"
          >
            <header>
              <ClipboardCheck size={20} aria-hidden="true" />
              <strong>Evidence review</strong>
            </header>
            <dl>
              <div>
                <dt>Approval basis</dt>
                <dd>
                  {approval ||
                    (outsideTolerance
                      ? "Outside standing approval"
                      : "Within standing tolerance")}
                </dd>
              </div>
              <div>
                <dt>Disposition</dt>
                <dd>
                  {mode === "Execute" ? decision : "No action in this mode"}
                </dd>
              </div>
              <div>
                <dt>Source evidence</dt>
                <dd>
                  {mode === "Execute" ? evidence : "No submission receipt."}
                </dd>
              </div>
            </dl>
            <p className={styles.boundary}>
              <ShieldAlert size={18} aria-hidden="true" />
              <span>
                {progress === "unresolved"
                  ? "Retry remains blocked"
                  : "Approval alone cannot close the item."}
              </span>
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
