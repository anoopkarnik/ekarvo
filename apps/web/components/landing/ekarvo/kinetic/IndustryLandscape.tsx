"use client";

import { ArrowRight, CalendarClock, ClipboardCheck, Route } from "lucide-react";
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

const stageIcons = [CalendarClock, Route, ClipboardCheck] as const;

export function IndustryLandscape() {
  const [scenario, select] = useState<(typeof scenarios)[number]>(scenarios[0]);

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
              onChange={() => select(option)}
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

        <ol className={styles.steps}>
          {scenario.stages.map(([title, detail], index) => {
            const Icon = stageIcons[index]!;
            return (
              <li key={title}>
                <Icon size={21} aria-hidden="true" />
                <div>
                  <strong>{title}</strong>
                  <p>{detail}</p>
                </div>
              </li>
            );
          })}
        </ol>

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
