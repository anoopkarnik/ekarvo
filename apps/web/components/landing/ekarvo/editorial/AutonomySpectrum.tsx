"use client";

import {
  Check,
  ClipboardCheck,
  FileCheck2,
  KeyRound,
  PauseCircle,
  PlayCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import styles from "./trust.module.css";

const modes = {
  Understand: {
    authority: "Read the permitted records.",
    action:
      "Show the invoice and purchase order values alongside the source variance.",
    limit: "Read-only · Zero write tokens",
  },
  Recommend: {
    authority: "Compare and recommend.",
    action:
      "Use the variance limit to recommend whether this invoice should proceed or go for review.",
    limit: "Advisory only · Zero write tokens",
  },
  Assist: {
    authority: "Prepare for a person to act.",
    action: "Draft review notes. The operator still decides what to submit.",
    limit: "Draft buffer · Human submit required",
  },
  Execute: {
    authority: "Only approved actions",
    action:
      "Submit within the allowed tolerance or after a controller’s one-time approval.",
    limit: "≤ 2.0% standing cap · Idempotent write",
  },
  Optimize: {
    authority: "Propose changes for a separate review.",
    action:
      "Use reviewed outcomes to suggest a check or procedure change. The approval ceiling stays in force.",
    limit: "Eval sandbox · Ceiling locked",
  },
} as const;

type Mode = keyof typeof modes;

const cases = {
  routine: {
    name: "Standard match",
    invoice: "INV-4081",
    variance: "0.8%",
    amount: "₹1,18,400",
    needsApproval: false,
    receipt: { id: "RCPT-4081", invoice: "INV-4081", action: "Post invoice" },
  },
  exception: {
    name: "Above tolerance",
    invoice: "INV-5182",
    variance: "2.8%",
    amount: "₹1,46,490",
    needsApproval: true,
    receipt: { id: "RCPT-5182", invoice: "INV-5182", action: "Post invoice" },
  },
  mismatch: {
    name: "Receipt for a different invoice",
    invoice: "INV-4084",
    variance: "0.8%",
    amount: "₹94,200",
    needsApproval: false,
    receipt: { id: "RCPT-4088", invoice: "INV-4088", action: "Post invoice" },
  },
  missing: {
    name: "Missing receipt",
    invoice: "INV-4083",
    variance: "0.8%",
    amount: "₹1,02,600",
    needsApproval: false,
    receipt: null,
  },
} as const;

type Case = keyof typeof cases;
type Progress = "ready" | "submitted" | "verified" | "unresolved" | "declined";
const expectedAction = "Post invoice";

export function AutonomySpectrum() {
  const [mode, setMode] = useState<Mode>("Understand");
  const [selectedCase, setSelectedCase] = useState<Case>("exception");
  const [progress, setProgress] = useState<Progress>("ready");
  const [rationale, setRationale] = useState("");
  const [approval, setApproval] = useState("");
  const [prepared, setPrepared] = useState(false);
  const [queuePaused, setQueuePaused] = useState(false);

  const example = cases[selectedCase];
  const outsideTolerance = example.needsApproval;
  const canSubmit = !outsideTolerance || !!approval;
  const receipt = example.receipt;
  const matchesReceipt =
    receipt?.invoice === example.invoice && receipt.action === expectedAction;
  const didSubmit =
    progress === "submitted" ||
    progress === "verified" ||
    progress === "unresolved";

  const trail = [
    {
      label: "Authority",
      icon: KeyRound,
      state:
        queuePaused
          ? "blocked"
          : mode !== "Execute"
            ? "waiting"
            : progress === "declined"
              ? "blocked"
              : canSubmit
                ? "pass"
                : "current",
    },
    {
      label: "Submission",
      icon: Send,
      state: didSubmit ? "pass" : queuePaused ? "blocked" : "waiting",
    },
    {
      label: "Evidence",
      icon: FileCheck2,
      state:
        progress === "verified"
          ? "pass"
          : progress === "unresolved"
            ? "blocked"
            : didSubmit
              ? "current"
              : "waiting",
    },
  ] as const;

  const suggested = outsideTolerance
    ? "Refer the variance to the financial controller."
    : "The variance is within the standing approval.";
  const decision = {
    ready: canSubmit ? "Eligible to submit" : "Controller approval required",
    submitted: "Submission attempted",
    verified: "Accepted and verified",
    unresolved: "Open for reconciliation",
    declined: "Held by controller",
  }[progress];
  const evidence = {
    ready: "Awaiting submission.",
    submitted: receipt
      ? `Receipt ${receipt.id} is available for review.`
      : "The destination sent no confirmation.",
    verified: `Receipt ${receipt?.id} matches ${example.invoice} and the approved action.`,
    unresolved: receipt
      ? `Receipt ${receipt.id} belongs to ${receipt.invoice}. Keep ${example.invoice} open and reconcile the original result before retrying.`
      : "The destination has no matching receipt. Keep the item open and block a retry until the original result is reconciled.",
    declined: "No action sent to the destination.",
  }[progress];

  const ledgerLog = [
    {
      code: "GATE-01",
      entry: `Mode: ${mode} · ${modes[mode].limit}`,
      status: queuePaused ? "PAUSED" : "ACTIVE",
    },
    {
      code: "GATE-02",
      entry:
        progress === "declined"
          ? "Controller held item — no payload emitted"
          : approval
            ? `Controller signed: "${approval}"`
            : outsideTolerance
              ? "Waiting for Finance Controller sign-off"
              : "Within ≤ 2.0% standing tolerance",
      status:
        progress === "declined"
          ? "HELD"
          : canSubmit
            ? "CLEARED"
            : "LOCKED",
    },
    {
      code: "GATE-03",
      entry:
        progress === "verified"
          ? `${receipt?.id} verified for ${example.invoice}`
          : progress === "unresolved"
            ? "Mismatch/missing receipt — retry blocked"
            : didSubmit
              ? "Receipt awaiting verification"
              : "No destination write recorded",
      status:
        progress === "verified"
          ? "VERIFIED"
          : progress === "unresolved"
            ? "BLOCKED"
            : "IDLE",
    },
  ];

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
        <div className={styles.consoleTop}>
          <div className={styles.workbenchHeading}>
            <p className={styles.consoleTag}>
              <ShieldCheck size={14} aria-hidden="true" /> Enterprise Authority Gate Console
            </p>
            <h2 id="autonomy-title" className={styles.spectrumTitle}>
              Your enterprise sets the boundaries.
            </h2>
            <p className={styles.intro}>
              Choose a mode to see who can act, blast-radius limits, and what
              evidence closes the invoice.
            </p>
          </div>
          <div className={styles.blastLimits} aria-label="Configured boundary limits">
            <div>
              <span>Standing cap</span>
              <strong>≤ 2.0% variance</strong>
            </div>
            <div>
              <span>Daily ceiling</span>
              <strong>₹5,00,000 / queue</strong>
            </div>
            <div>
              <span>Sign-off chain</span>
              <strong>Operator → Controller → ERP</strong>
            </div>
          </div>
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
          <ol
            className={styles.proofTrail}
            aria-label="Authority, submission and evidence sequence"
          >
            {trail.map(({ label, icon: Icon, state }) => (
              <li key={label} data-state={state}>
                {state === "pass" ? (
                  <Check size={19} aria-hidden="true" />
                ) : state === "blocked" ? (
                  <X size={19} aria-hidden="true" />
                ) : (
                  <Icon size={19} aria-hidden="true" />
                )}
                <span>{label}</span>
                <small>
                  {
                    {
                      waiting: "Pending",
                      pass: "Recorded",
                      current: "Review",
                      blocked: "Held",
                    }[state]
                  }
                </small>
              </li>
            ))}
          </ol>

          <div className={styles.scope}>
            <div className={styles.workbenchHeader}>
              <p>Authority gate · Invoice matching ({example.amount})</p>
              <div className={styles.headerControls}>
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
                <button
                  type="button"
                  className={styles.killSwitch}
                  aria-pressed={queuePaused}
                  onClick={() => setQueuePaused((p) => !p)}
                >
                  {queuePaused ? (
                    <>
                      <PlayCircle size={15} aria-hidden="true" /> Resume queue
                    </>
                  ) : (
                    <>
                      <PauseCircle size={15} aria-hidden="true" /> Emergency pause
                    </>
                  )}
                </button>
              </div>
            </div>

            {queuePaused && (
              <p className={styles.pauseBanner} role="alert">
                <ShieldAlert size={16} aria-hidden="true" />
                <span>
                  Emergency pause active: new outbound writes are halted. Any
                  submitted item remains locked for reconciliation before retry.
                </span>
              </p>
            )}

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
                {outsideTolerance && !approval && progress === "ready" && (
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
                    <div className={styles.approvalActions}>
                      <button type="submit" disabled={!rationale.trim() || queuePaused}>
                        Record simulated approval
                      </button>
                      <button type="button" onClick={() => setProgress("declined")}>
                        Decline approval
                      </button>
                    </div>
                  </form>
                )}
                {canSubmit && progress === "ready" && (
                  <button
                    type="button"
                    disabled={queuePaused}
                    onClick={() => setProgress("submitted")}
                  >
                    Simulate submission
                  </button>
                )}
                {didSubmit && receipt && (
                  <div
                    className={styles.confirmation}
                    aria-label="Destination receipt"
                  >
                    <div>
                      <span>Expected action</span>
                      <strong>
                        {example.invoice} · {expectedAction}
                      </strong>
                    </div>
                    <div data-mismatch={progress === "unresolved"}>
                      <span>Receipt {receipt.id}</span>
                      <strong>
                        {receipt.invoice} · {receipt.action}
                      </strong>
                    </div>
                  </div>
                )}
                {progress === "submitted" && (
                  <button
                    type="button"
                    onClick={() =>
                      setProgress(matchesReceipt ? "verified" : "unresolved")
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
                  {progress === "declined"
                    ? "Controller declined"
                    : approval ||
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

            <div className={styles.ledgerLog} aria-label="Ledger receipt verification log">
              <span className={styles.logTitle}>Ledger verification log</span>
              <ul>
                {ledgerLog.map((item) => (
                  <li key={item.code}>
                    <span>{item.code}</span>
                    <p>{item.entry}</p>
                    <small data-status={item.status}>{item.status}</small>
                  </li>
                ))}
              </ul>
            </div>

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
