"use client";

import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  FileText,
  GitBranch,
  Headset,
  Network,
  ShieldCheck,
  SquareActivity,
  Timer,
} from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import styles from "./industry-landscape.module.css";

const scenarios = [
  {
    id: "healthcare",
    name: "Healthcare RCM",
    icon: SquareActivity,
    title: "Protect the denial follow-up deadline.",
    challenge:
      "The appeals queue has more cases due today than its certified team can clear.",
    stages: [
      [
        "Find cases due today",
        "Confirm which appeals have the evidence needed to submit before cutoff.",
      ],
      [
        "Assign qualified capacity",
        "Move coverage to the priority cases only after checking the donor queue’s deadline.",
      ],
      [
        "Confirm payer receipt",
        "Keep an appeal open until acknowledgement confirms the payer received it.",
      ],
    ],
    scope: "One payer’s appeal queue and its filing deadlines.",
    measure:
      "Appeals acknowledged before cutoff and incremental staffing cost.",
    product: "operations-os",
  },
  {
    id: "managed",
    name: "Managed Services and BPM",
    icon: Network,
    title: "Price the next client commitment.",
    challenge:
      "A new account needs 24-hour incident coverage. Two existing accounts already share the on-call team.",
    stages: [
      [
        "Check the coverage gap",
        "Compare the new account’s required hours against qualified coverage in each shift.",
      ],
      [
        "Compare staffing plans",
        "Test a dedicated pod against pooled coverage while protecting each account’s response targets.",
      ],
      [
        "Review the commitment",
        "Check active coverage and the estimated cost with the account lead before quoting.",
      ],
    ],
    scope: "One incident queue, a service window and the account rate card.",
    measure: "Qualified hours, response time and planned contribution margin.",
    product: "operations-os",
  },
  {
    id: "bpm",
    name: "BPM contact operations",
    icon: Headset,
    title: "Resolve the repeat call.",
    challenge:
      "A caller already submitted the requested document. The case still asks for an upload.",
    stages: [
      [
        "Find the prior contact",
        "With contact history available, find the upload receipt alongside the call transcript.",
      ],
      [
        "Bring policy into the call",
        "Show the applicable procedure so the agent can avoid a duplicate request.",
      ],
      [
        "Record what remains",
        "Log why the case is still open so the customer and next agent know what happens next.",
      ],
    ],
    scope: "One support queue with repeat calls for the same issue.",
    measure:
      "Repeat contacts within seven days and agreement on case disposition.",
    product: "platform",
  },
  {
    id: "gcc",
    name: "Global Capability Centres",
    icon: Building2,
    title: "Extend expert coverage across hubs.",
    challenge:
      "One delivery hub holds the specialist knowledge for urgent supplier onboarding reviews.",
    stages: [
      [
        "Identify the specialist check",
        "Separate checks a second hub can learn from exceptions that need the original specialist.",
      ],
      [
        "Share a reviewed procedure",
        "Give the second hub a versioned procedure and explicit escalation thresholds.",
      ],
      [
        "Check the same decision",
        "Compare both hubs’ results on the same case before expanding the second hub’s remit.",
      ],
    ],
    scope: "One specialist review, two delivery hubs and a known set of cases.",
    measure: "Time to qualification, turnaround and reviewer agreement.",
    product: "platform",
  },
  {
    id: "shared",
    name: "Enterprise Shared Services",
    icon: GitBranch,
    title: "Protect the close window.",
    challenge:
      "Invoice exceptions pull senior reviewers away from the work needed to close on time.",
    stages: [
      [
        "Find the exception",
        "Compare the purchase order, goods receipt and invoice to find the unmatched charge.",
      ],
      [
        "Route the difference",
        "Hold the exception and give the reviewer the source line and policy threshold.",
      ],
      [
        "Verify the ledger entry",
        "Mark the work complete when the posting receipt matches the approved amount.",
      ],
    ],
    scope: "One payables category with a documented tolerance.",
    measure: "Invoices cleared by cutoff, exception age and rework hours.",
    product: "platform",
  },
] as const;

type Scenario = (typeof scenarios)[number];

function HealthcareSurface({ stage }: { stage: number }) {
  return (
    <div className={styles.deadline}>
      <div className={styles.clock} aria-hidden="true">
        <Timer size={35} />
        <span style={{ transform: `rotate(${[-62, -20, 40][stage]}deg)` }} />
      </div>
      <div>
        <span>Appeal A-2017</span>
        <strong>
          {
            [
              "Due by 17:00",
              "Assigned to appeals specialist",
              "Acknowledged at 16:42",
            ][stage]
          }
        </strong>
        <p>
          {
            [
              "Prior authorization attached",
              "Donor queue coverage checked",
              "Payer receipt ACK-8841",
            ][stage]
          }
        </p>
      </div>
    </div>
  );
}

function ManagedSurface({ stage }: { stage: number }) {
  const shifts = [
    { name: "Day", status: "Covered" },
    { name: "Evening", status: "Covered" },
    {
      name: "Overnight",
      status: ["Coverage gap", "Pooled option", "Ready for review"][stage],
    },
  ];
  return (
    <div className={styles.coverage}>
      <p>
        <Clock size={18} aria-hidden="true" /> Coverage for a 24-hour incident
        queue
      </p>
      <div>
        {shifts.map(({ name, status }) => (
          <div
            key={name}
            className={styles.shift}
            data-gap={name === "Overnight" && stage === 0}
          >
            <span>{name}</span>
            <strong>{status}</strong>
          </div>
        ))}
      </div>
      <small>
        {
          [
            "Identify the gap before pricing.",
            "Compare dedicated and pooled overnight staffing.",
            "Account lead reviews the option before quoting.",
          ][stage]
        }
      </small>
    </div>
  );
}

function BpmSurface({ stage }: { stage: number }) {
  return (
    <div className={styles.call}>
      <div>
        <Headset size={16} aria-hidden="true" />
        <p>
          <strong>Caller</strong> “I uploaded the form on Tuesday.”
        </p>
      </div>
      <div>
        <AudioLines size={16} aria-hidden="true" />
        <p>
          <strong>Agent workspace</strong>{" "}
          {
            [
              "Tuesday upload receipt found.",
              "Policy says to confirm the receipt and avoid a repeat upload.",
              "Case note saved. Specialist review is still pending.",
            ][stage]
          }
        </p>
      </div>
    </div>
  );
}

function GccSurface({ stage }: { stage: number }) {
  return (
    <div className={styles.hubs}>
      <div>
        <Building2 size={23} aria-hidden="true" />
        <strong>Origin hub</strong>
        <span>Supplier review specialist</span>
      </div>
      <div className={styles.linkTrack} data-stage={stage}>
        <div />
        <ArrowRight size={18} aria-hidden="true" />
      </div>
      <div>
        <BookStatus stage={stage} />
        <strong>Second hub</strong>
        <span>
          {
            [
              "Awaiting procedure",
              "Procedure v2.1 received",
              "Decision matched",
            ][stage]
          }
        </span>
      </div>
    </div>
  );
}

function BookStatus({ stage }: { stage: number }) {
  return stage === 2 ? (
    <CheckCircle2 size={23} aria-hidden="true" />
  ) : (
    <ClipboardCheck size={23} aria-hidden="true" />
  );
}

function SharedSurface({ stage }: { stage: number }) {
  return (
    <div className={styles.documents}>
      <div
        className={styles.docStack}
        aria-label="Matched transaction documents"
      >
        {[
          ["Purchase order", "PO-8910"],
          ["Goods receipt", "GRN-3302"],
          ["Supplier invoice", "INV-7034"],
        ].map(([name, reference]) => (
          <div key={reference}>
            <FileText size={18} aria-hidden="true" />
            <span>{name}</span>
            <strong>{reference}</strong>
          </div>
        ))}
      </div>
      <div className={styles.variance} data-stage={stage}>
        {stage === 2 ? (
          <FileCheck2 size={23} aria-hidden="true" />
        ) : (
          <ShieldCheck size={23} aria-hidden="true" />
        )}
        <strong>
          {
            [
              "₹1,450 freight variance",
              "Controller approved freight",
              "Posting receipt matched",
            ][stage]
          }
        </strong>
        <span>
          {
            [
              "Invoice line 4",
              "Review record AP-204",
              "Ledger voucher AP-9014",
            ][stage]
          }
        </span>
      </div>
    </div>
  );
}

function WorkArtifact({
  scenario,
  stage,
}: {
  scenario: Scenario;
  stage: number;
}) {
  const Icon = scenario.icon;
  return (
    <div className={styles.artifact} data-environment={scenario.id}>
      <div className={styles.artifactTop}>
        <Icon size={17} aria-hidden="true" />
        {scenario.name} <span>Workflow example</span>
      </div>
      <div className={styles.artifactScene} key={stage}>
        {scenario.id === "healthcare" && <HealthcareSurface stage={stage} />}
        {scenario.id === "managed" && <ManagedSurface stage={stage} />}
        {scenario.id === "bpm" && <BpmSurface stage={stage} />}
        {scenario.id === "gcc" && <GccSurface stage={stage} />}
        {scenario.id === "shared" && <SharedSurface stage={stage} />}
      </div>
    </div>
  );
}

export function IndustryLandscape() {
  const [scenario, select] = useState<Scenario>(scenarios[0]);
  const [stage, setStage] = useState(0);
  const radioName = useId();

  return (
    <div className={styles.layout}>
      <fieldset className={styles.options}>
        <legend>Select a delivery environment</legend>
        {scenarios.map((option) => {
          const Icon = option.icon;
          return (
            <label key={option.id}>
              <input
                type="radio"
                name={radioName}
                checked={option === scenario}
                onChange={() => {
                  select(option);
                  setStage(0);
                }}
              />
              <span>
                <Icon size={18} aria-hidden="true" />
                {option.name}
                <ArrowRight size={16} aria-hidden="true" />
              </span>
            </label>
          );
        })}
      </fieldset>

      <article
        className={styles.workspace}
        aria-labelledby="industry-example-title"
      >
        <header className={styles.workspaceHeader}>
          <h2 id="industry-example-title" aria-live="polite">
            {scenario.title}
          </h2>
          <p>{scenario.challenge}</p>
        </header>

        <ol className={styles.steps} aria-label="Explore the workflow">
          {scenario.stages.map(([title], index) => (
            <li key={title}>
              <button
                type="button"
                aria-pressed={stage === index}
                onClick={() => setStage(index)}
              >
                <span aria-hidden="true">{index + 1}</span>
                {title}
              </button>
            </li>
          ))}
        </ol>

        <div aria-live="polite">
          <WorkArtifact key={scenario.id} scenario={scenario} stage={stage} />
          <p className={styles.stageDetail}>{scenario.stages[stage]?.[1]}</p>
        </div>
        <details className={styles.requirements}>
          <summary>Design a pilot</summary>
          <dl>
            <div>
              <dt>Scope</dt>
              <dd>{scenario.scope}</dd>
            </div>
            <div>
              <dt>Measure</dt>
              <dd>{scenario.measure}</dd>
            </div>
          </dl>
        </details>
        <Link
          className="ed-link"
          href={`/landing/contact?product=${scenario.product}`}
        >
          Discuss this workflow <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </article>
    </div>
  );
}
