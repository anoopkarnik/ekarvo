"use client";

import { ArrowRight, AudioLines, CalendarClock, ClipboardCheck, FileSpreadsheet, Files, Route, SquareActivity, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import styles from "./industry-landscape.module.css";

const scenarios = [
  {
    id: "healthcare",
    name: "Healthcare RCM",
    title: "Protect the denial follow-up deadline.",
    challenge:
      "A surge in expiring denials creates more eligible work than the queue can clear before cutoff.",
    stages: [
      [
        "Triage by filing deadline",
        "Separate work due today from the rest of the backlog. Confirm which items have enough evidence for follow-up.",
      ],
      [
        "Compare staffing responses",
        "Use Pulse to compare a time-bound transfer with overtime. Keep qualification, QA time and the donor queue’s service commitment in the decision.",
      ],
      [
        "Verify the disposition",
        "The supervisor reviews what was accepted before cutoff, what still needs evidence and whether the donor queue stayed on plan.",
      ],
    ],
    measure:
      "Work accepted before cutoff, repeat defects and incremental recovery cost.",
    inputs:
      "Queue volumes and due dates, shift and qualification records, reviewed work rules and disposition evidence.",
    product: "operations-os",
  },
  {
    id: "managed",
    name: "Managed Services and BPM",
    title: "Price the next client commitment.",
    challenge:
      "A client wants to expand scope. Available staff also cover other accounts with their own service and margin commitments.",
    stages: [
      [
        "Build a volume range",
        "Define the work unit, arrival pattern, required qualifications and service window.",
      ],
      [
        "Compare two delivery plans",
        "Use Pulse to compare dedicated coverage with a shared team. Check remaining capacity and contribution against the rate card.",
      ],
      [
        "Review the first cycle",
        "Reconcile accepted work, staffing cost and the service impact across the accounts that shared capacity.",
      ],
    ],
    measure:
      "Service attainment, cost per accepted unit and variance to planned contribution.",
    inputs:
      "Demand assumptions, existing workloads, account boundaries, effective rates and an owner for the decision.",
    product: "operations-os",
  },
  {
    id: "bpm",
    name: "BPM contact operations",
    title: "Resolve the repeat call.",
    challenge:
      "A caller has already shared the same information twice. The next agent needs the previous conversation and the applicable procedure in one place.",
    stages: [
      ["Find the prior contact", "Open the case history and identify the reason the customer called back."],
      ["Give the agent a usable answer", "Bring the approved procedure and the relevant conversation excerpt into the agent’s workspace."],
      ["Record the disposition", "Have the agent confirm the case outcome and carry the reason forward to the next shift."],
    ],
    measure: "Repeat contact by reason and agreement between reviewer and agent disposition.",
    inputs: "Approved contact history, routing disposition and current procedure.",
    product: "platform",
  },
  {
    id: "gcc",
    name: "Global Capability Centres",
    title: "Extend expert coverage across hubs.",
    challenge:
      "A finance review depends on a few specialists. Another hub has capacity but needs the approved procedure and escalation criteria.",
    stages: [
      [
        "Identify transferable work",
        "Separate documented checks from exceptions that still require specialist judgment.",
      ],
      [
        "Evaluate a guided handoff",
        "Use a scoped Drive walkthrough to see how approved instructions could guide a second hub. Add supervised time and qualification checks to the staffing plan.",
      ],
      [
        "Review comparable samples",
        "Check edge cases, reviewer agreement and unresolved work before expanding the queue or granting additional permissions.",
      ],
    ],
    measure: "Time to qualify the second hub and agreement on sampled cases.",
    inputs:
      "Approved procedure, trained reviewer, de-identified evaluation cases and role definitions for both hubs.",
    product: "platform",
  },
  {
    id: "shared",
    name: "Enterprise Shared Services",
    title: "Protect the close window.",
    challenge:
      "Invoice and reconciliation volumes rise before close. Exceptions draw the same reviewers needed to resolve standard cases.",
    stages: [
      [
        "Map the close calendar",
        "Use due dates and arrival history to see which queues draw on the same reviewers.",
      ],
      [
        "Protect exception capacity",
        "Compare staffing scenarios in Pulse. In a Drive walkthrough, evaluate a bounded match step and define which variances must go to a person.",
      ],
      [
        "Confirm accepted work",
        "Reconcile posted items and unresolved exceptions against the close checklist and the receiving system.",
      ],
    ],
    measure:
      "Items accepted before close, unresolved exceptions and rework time.",
    inputs:
      "Cutoff calendar, transaction history, documented variance limits and agreed source evidence.",
    product: "platform",
  },
] as const;

type Scenario = (typeof scenarios)[number];
type Scene = {
  icon: LucideIcon;
  application: string;
  documents: string;
  rows: readonly (readonly [string, string])[];
  responses: readonly (readonly [string, string])[];
};

const scenes: Record<Scenario["id"], Scene> = {
  healthcare: {
    icon: SquareActivity,
    application: "Denials work queue",
    documents: "Appeal deadline register",
    rows: [["CLM-2017 · Documentation", "Due today"], ["CLM-2051 · Eligibility", "Due tomorrow"], ["CLM-2062 · Authorization", "Evidence missing"]],
    responses: [["Sort ready claims", "Group by filing deadline"], ["Compare staffing", "Transfer vs. overtime"], ["Review dispositions", "Check payer acknowledgements"]],
  },
  managed: {
    icon: FileSpreadsheet,
    application: "Account intake & rate card",
    documents: "Proposed statement of work",
    rows: [["New queue", "Order adjustments"], ["Coverage", "Weekday operations"], ["Billing basis", "Per accepted adjustment"]],
    responses: [["Build the intake range", "Review expected arrivals"], ["Compare coverage", "Dedicated vs. pooled"], ["Review the first cycle", "Match accepted work to the rate card"]],
  },
  bpm: {
    icon: AudioLines,
    application: "Agent conversation",
    documents: "Prior-contact summary",
    rows: [["Customer", "“I’ve already sent the form.”"], ["Prior contact", "Identity confirmed"], ["Procedure", "Check receipt before another request"]],
    responses: [["Open the earlier case", "Match the contact history"], ["Bring context into the call", "Show procedure and prior notes"], ["Close the contact", "Agent confirms the disposition"]],
  },
  gcc: {
    icon: Files,
    application: "Procedure & evidence review",
    documents: "Treasury reconciliation guide",
    rows: [["Source records", "Bank export and ledger"], ["Delegated check", "Match by reference"], ["Retained judgment", "Unexplained difference"]],
    responses: [["Map expert judgment", "Separate matching from escalation"], ["Compare a guided handoff", "Run a supervised sample"], ["Assess transfer readiness", "Compare reviewer agreement"]],
  },
  shared: {
    icon: CalendarClock,
    application: "Month-end close calendar",
    documents: "Accounts payable close checklist",
    rows: [["16:00 · Match eligible invoices", "Payables"], ["17:00 · Review variances", "Controller"], ["18:00 · Reconcile postings", "Close lead"]],
    responses: [["Protect the close window", "Compare shared review demand"], ["Reserve specialist time", "Send variance to named reviewer"], ["Confirm accepted postings", "Reconcile with receiving ledger"]],
  },
};

function WorkArtifact({ scenario, stage }: { scenario: Scenario; stage: number }) {
  const { icon: Icon, application, documents, rows, responses } = scenes[scenario.id];
  const [response, action] = responses[stage] ?? responses[0]!;
  return (
    <div className={styles.artifact} data-environment={scenario.id}>
      <header><Icon size={19} aria-hidden="true" /> <span>{application}</span></header>
      <div className={styles.applicationBody}>
        <p className={styles.sourceLabel}>{documents}</p>
        <dl className={styles.record}>
          {rows.map(([field, value], index) => (
            <div key={field} data-active={index === stage}>
              <dt>{field}</dt><dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className={styles.nextWork} key={response}>
          <ArrowRight size={19} aria-hidden="true" />
          <div><strong>{response}</strong><span>{action}</span></div>
        </div>
      </div>
    </div>
  );
}

const stageIcons = [CalendarClock, Route, ClipboardCheck] as const;

export function IndustryLandscape() {
  const [scenario, select] = useState<Scenario>(scenarios[0]);
  const [stage, setStage] = useState(0);

  return (
    <div className={styles.layout}>
      <fieldset className={styles.options}>
        <legend>Select a delivery environment</legend>
        {scenarios.map((option) => (
          <label key={option.id}>
            <input
              type="radio"
              name="industry-example"
              checked={option === scenario}
              onChange={() => {
                select(option);
                setStage(0);
              }}
            />
            <span>
              {option.name}
              <ArrowRight size={17} aria-hidden="true" />
            </span>
          </label>
        ))}
      </fieldset>

      <article
        className={styles.workspace}
        aria-labelledby="industry-example-title"
      >
        <header className={styles.workspaceHeader}>
          <p className={styles.context}>
            Illustrative workflow · {scenario.name}
          </p>
          <h3 id="industry-example-title" aria-live="polite">
            {scenario.title}
          </h3>
          <p>{scenario.challenge}</p>
        </header>

        <WorkArtifact key={scenario.id} scenario={scenario} stage={stage} />

        <ol className={styles.steps} aria-label="Explore the workflow">
          {scenario.stages.map(([title], index) => {
            const Icon = stageIcons[index]!;
            return (
              <li key={title}>
                <button type="button" aria-pressed={stage === index} onClick={() => setStage(index)}>
                  <Icon size={17} aria-hidden="true" />
                  <span>{title}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className={styles.stageDetail} aria-live="polite">{scenario.stages[stage]?.[1]}</p>

        <dl className={styles.requirements}>
          <div>
            <dt>What to measure</dt>
            <dd>{scenario.measure}</dd>
          </div>
          <div>
            <dt>What to bring</dt>
            <dd>{scenario.inputs}</dd>
          </div>
        </dl>

        <Link
          className="ed-link"
          href={`/landing/contact?product=${scenario.product}`}
        >
          Discuss this workflow <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </article>
    </div>
  );
}
