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
    action: "Show the request and the receiving queue’s coverage.",
    limit: "Read-only access",
  },
  Recommend: {
    authority: "Compare and recommend.",
    action:
      "Use the routing rules to recommend the correct queue or refer the request for approval.",
    limit: "Advisory access",
  },
  Assist: {
    authority: "Prepare for a person to act.",
    action: "Draft the review note. The operator decides what to submit.",
    limit: "Human submission required",
  },
  Execute: {
    authority: "Only approved actions",
    action:
      "Submit a normal transfer within the standing approval. A priority transfer requires the operations lead’s signature.",
    limit: "One named request and queue",
  },
  Optimize: {
    authority: "Propose changes for a separate review.",
    action:
      "Use reviewed outcomes to suggest a procedure change. The approval ceiling stays in force.",
    limit: "Evaluation access only",
  },
} as const;

type Mode = keyof typeof modes;

const expectedAction = "Transfer request";

const cases = {
  routine: {
    name: "Standard transfer",
    requestId: "SR-2041",
    destination: "General support",
    needsApproval: false,
    receipt: {
      id: "Q-0401",
      requestId: "SR-2041",
      destination: "General support",
      action: expectedAction,
    },
  },
  exception: {
    name: "Priority transfer",
    requestId: "SR-2058",
    destination: "Priority support",
    needsApproval: true,
    receipt: {
      id: "Q-0416",
      requestId: "SR-2058",
      destination: "Priority support",
      action: expectedAction,
    },
  },
  mismatch: {
    name: "Receipt for another request",
    requestId: "SR-2044",
    destination: "General support",
    needsApproval: false,
    receipt: {
      id: "Q-0408",
      requestId: "SR-2048",
      destination: "General support",
      action: expectedAction,
    },
  },
  missing: {
    name: "Missing receipt",
    requestId: "SR-2043",
    destination: "General support",
    needsApproval: false,
    receipt: null,
  },
} as const;

type Case = keyof typeof cases;
type Progress = "ready" | "submitted" | "verified" | "unresolved" | "declined";

function GateCircuit({
  authority,
  submission,
  evidence,
}: {
  authority: string;
  submission: string;
  evidence: string;
}) {
  const visualState =
    evidence === "pass"
      ? "verified"
      : evidence === "blocked" || authority === "blocked"
        ? "held"
        : submission === "pass"
          ? "sent"
          : authority === "pass"
            ? "approved"
            : "waiting";
  return (
    <div className={styles.circuit} data-state={visualState} aria-hidden="true">
      <svg viewBox="0 0 800 166" preserveAspectRatio="xMidYMid meet">
        {[152, 400, 648].map((x, index) => (
          <g key={x} data-gate={[authority, submission, evidence][index]}>
            <path
              d={`M ${x - 39} 137 V 36 L ${x - 24} 20 H ${x + 24} L ${x + 39} 36 V 137`}
            />
            <path
              d={`M ${x - 30} 126 V 41 L ${x - 19} 30 H ${x + 19} L ${x + 30} 41 V 126`}
            />
            <path
              d={`M ${x - 22} 115 V 47 L ${x - 13} 39 H ${x + 13} L ${x + 22} 47 V 115`}
            />
            <path d={`M ${x - 54} 137 H ${x + 54}`} />
            <circle cx={x} cy="69" r="9" />
          </g>
        ))}
        <path className={styles.circuitTrack} d="M 20 102 H 780" />
        <path
          className={styles.circuitPulse}
          key={visualState}
          d="M 20 102 H 780"
          pathLength="100"
        />
      </svg>
    </div>
  );
}

export function AutonomySpectrum() {
  const [mode, setMode] = useState<Mode>("Understand");
  const [selectedCase, setSelectedCase] = useState<Case>("exception");
  const [progress, setProgress] = useState<Progress>("ready");
  const [rationale, setRationale] = useState("");
  const [approval, setApproval] = useState("");
  const [prepared, setPrepared] = useState(false);
  const [queuePaused, setQueuePaused] = useState(false);

  const example = cases[selectedCase];
  const needsApproval = example.needsApproval;
  const canSubmit = !needsApproval || !!approval;
  const receipt = example.receipt;
  const matchesReceipt =
    receipt?.requestId === example.requestId &&
    receipt.destination === example.destination &&
    receipt.action === expectedAction;
  const didSubmit =
    progress === "submitted" ||
    progress === "verified" ||
    progress === "unresolved";

  const trail = [
    {
      label: "Authority",
      icon: KeyRound,
      state: queuePaused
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

  const suggested = needsApproval
    ? "Refer the priority transfer to the operations lead."
    : "This queue is covered by the standing approval.";
  const decision = {
    ready: canSubmit
      ? "Eligible to submit"
      : "Operations lead approval required",
    submitted: "Submission attempted",
    verified: "Accepted and verified",
    unresolved: "Open for reconciliation",
    declined: "Held by operations lead",
  }[progress];
  const evidence = {
    ready: "Awaiting submission.",
    submitted: receipt
      ? `Receipt ${receipt.id} is available for review.`
      : "The destination sent no confirmation.",
    verified: `Receipt ${receipt?.id} matches ${example.requestId}, the action and the receiving queue.`,
    unresolved: receipt
      ? `Receipt ${receipt.id} belongs to ${receipt.requestId}. Keep ${example.requestId} open and reconcile the original result before retrying.`
      : "The destination has no matching receipt. Keep the item open and block a retry until the original result is reconciled.",
    declined: "No action sent to the destination.",
  }[progress];

  const verificationLog = [
    {
      code: "GATE-01",
      entry: `Mode: ${mode} · ${modes[mode].limit}`,
      status: queuePaused ? "PAUSED" : "ACTIVE",
    },
    {
      code: "GATE-02",
      entry:
        progress === "declined"
          ? "Operations lead held the request"
          : approval
            ? `Operations lead signed: "${approval}"`
            : needsApproval
              ? "Waiting for operations lead sign-off"
              : "Within standing transfer approval",
      status:
        progress === "declined" ? "HELD" : canSubmit ? "CLEARED" : "LOCKED",
    },
    {
      code: "GATE-03",
      entry:
        progress === "verified"
          ? `${receipt?.id} verified for ${example.requestId}`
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
    if (mode === "Execute" && needsApproval && rationale.trim()) {
      setApproval(rationale.trim());
    }
  }

  return (
    <section
      id="authority-workbench"
      className={styles.spectrum}
      aria-labelledby="autonomy-title"
    >
      <div className="ed-wrap ed-section">
        <div className={styles.consoleTop}>
          <div className={styles.workbenchHeading}>
            <p className={styles.consoleTag}>
              <ShieldCheck size={14} aria-hidden="true" /> Service request
              authorization
            </p>
            <h2 id="autonomy-title" className={styles.spectrumTitle}>
              Your enterprise sets the boundaries.
            </h2>
            <p className={styles.intro}>
              Choose a mode to see who can act, where the permission ends and
              what evidence closes the request.
            </p>
          </div>
          <div
            className={styles.blastLimits}
            aria-label="Configured boundary limits"
          >
            <div>
              <span>Standing scope</span>
              <strong>General support transfers</strong>
            </div>
            <div>
              <span>Exception owner</span>
              <strong>Operations lead</strong>
            </div>
            <div>
              <span>Closure</span>
              <strong>Matching acknowledgment</strong>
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
          <GateCircuit
            authority={trail[0].state}
            submission={trail[1].state}
            evidence={trail[2].state}
          />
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
              <p>Authority gate · {example.requestId}</p>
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
                      <PauseCircle size={15} aria-hidden="true" /> Emergency
                      pause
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
                <dt>Request</dt>
                <dd>{example.requestId}</dd>
              </div>
              <div>
                <dt>Destination</dt>
                <dd>{example.destination}</dd>
              </div>
              <div>
                <dt>Authority</dt>
                <dd>
                  {needsApproval ? "Named approval" : "Standing approval"}
                </dd>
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
                      ? `Draft for the operator: ${example.requestId} requests transfer to ${example.destination}. ${suggested}`
                      : "Draft for the reviewer: test the routing guard for both general and priority requests. Existing approval limits remain in force."}
                  </p>
                )}
              </div>
            )}

            {mode === "Execute" && (
              <div className={styles.actions}>
                {needsApproval && !approval && progress === "ready" && (
                  <form className={styles.approval} onSubmit={approve}>
                    <label htmlFor="trust-rationale">
                      Why should this transfer be approved?
                    </label>
                    <input
                      id="trust-rationale"
                      value={rationale}
                      maxLength={160}
                      onChange={(event) => setRationale(event.target.value)}
                      placeholder="e.g. Confirmed deadline and receiving team coverage"
                      required
                    />
                    <div className={styles.approvalActions}>
                      <button
                        type="submit"
                        disabled={!rationale.trim() || queuePaused}
                      >
                        Record simulated approval
                      </button>
                      <button
                        type="button"
                        onClick={() => setProgress("declined")}
                      >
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
                        {example.requestId} · {expectedAction} ·{" "}
                        {example.destination}
                      </strong>
                    </div>
                    <div data-mismatch={progress === "unresolved"}>
                      <span>Receipt {receipt.id}</span>
                      <strong>
                        {receipt.requestId} · {receipt.action} ·{" "}
                        {receipt.destination}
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

          <section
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
                    ? "Operations lead declined"
                    : approval ||
                      (needsApproval
                        ? "Named approval required"
                        : "Within standing approval")}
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

            <details className={styles.ledgerLog}>
              <summary className={styles.logTitle}>
                Inspect verification events
              </summary>
              <ul>
                {verificationLog.map((item) => (
                  <li key={item.code}>
                    <span>{item.code}</span>
                    <p>{item.entry}</p>
                    <small data-status={item.status}>{item.status}</small>
                  </li>
                ))}
              </ul>
            </details>

            <p className={styles.boundary}>
              <ShieldAlert size={18} aria-hidden="true" />
              <span>
                {progress === "unresolved"
                  ? "Retry remains blocked"
                  : "Approval alone cannot close the item."}
              </span>
            </p>
          </section>
        </div>
      </div>
    </section>
  );
}
