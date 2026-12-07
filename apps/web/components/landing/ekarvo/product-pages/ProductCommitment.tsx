"use client";

import Link from "next/link";
import { ArrowUpRight, FileCheck2, Gauge, ShieldCheck } from "lucide-react";
import { useState } from "react";

const steps = [
  {
    label: "Plan",
    team: "Delivery leads in Pulse",
    title: "Find the gap before taking on the work.",
    summary: "The close has 120 invoices due by 17:00. The team can cover 96. The lead identifies 24 eligible checks for a governed workflow.",
    values: [["Due by 17:00", "120"], ["Qualified team capacity", "96"], ["Checks to cover", "24"]],
    split: [96, 24],
    legend: ["Team capacity", "Gap to cover"],
    Icon: Gauge,
  },
  {
    label: "Authorize",
    team: "Process owner",
    title: "Approve the checks and the limits.",
    summary: "The owner authorizes the comparison of 24 invoices. Freight above the 2% tolerance still goes to a person for a decision.",
    values: [["Keep with the team", "96"], ["Checks in scope", "24"], ["Freight tolerance", "2%"]],
    split: [96, 24],
    legend: ["Team review", "Authorized checks"],
    Icon: ShieldCheck,
  },
  {
    label: "Verify",
    team: "Outcome reviewer",
    title: "Close the work supported by evidence.",
    summary: "The team completes its 96 reviews. The proposed Drive workflow clears 22 more and holds two freight exceptions for the controller.",
    values: [["Invoices due", "120"], ["Matched", "118"], ["Held for review", "2"]],
    split: [118, 2],
    legend: ["Matched invoices", "Held exceptions"],
    Icon: FileCheck2,
  },
] as const;

export function ProductCommitment() {
  const [current, setCurrent] = useState(0);
  const step = steps[current]!;

  return (
    <section
      className="ed-wrap ek-hero-stage pd-commitment"
      id="commitment"
      aria-labelledby="product-commitment-heading"
    >
      <div className="pd-commitment-top">
        <div>
          <h2 id="product-commitment-heading">One deadline. Two products.</h2>
          <p>Illustrative month-end close</p>
        </div>
        <div className="pd-commitment-actions">
          <Link href="/landing/products/operations-os">Explore Ekarvo Pulse <ArrowUpRight size={16} aria-hidden="true" /></Link>
          <Link href="/landing/products/autonomous-execution">Explore Ekarvo Drive <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
      <div className="pd-commitment-work">
        <div className="pd-commitment-stages" role="group" aria-label="Explore what happens to the invoice commitment">
          {steps.map(({ label, Icon }, index) => (
            <button key={label} type="button" aria-pressed={current === index} onClick={() => setCurrent(index)}>
              <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <div className="pd-commitment-story" aria-live="polite" aria-atomic="true">
          <p className="pd-context-label">{step.team}</p>
          <h3>{step.title}</h3>
          <p>{step.summary}</p>
        </div>
        <div className="pd-commitment-score">
          <dl aria-live="polite">
            {step.values.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          <div className="pd-capacity-bar" aria-hidden="true">
            <span style={{ flexGrow: step.split[0] }} />
            <span style={{ flexGrow: step.split[1] }} />
          </div>
          <ul aria-label="Bar key">
            {step.legend.map((label) => <li key={label}>{label}</li>)}
          </ul>
        </div>
      </div>
      <noscript>
        <ol className="pd-commitment-static">
          {steps.slice(1).map(({ title, summary }) => <li key={title}><strong>{title}</strong> {summary}</li>)}
        </ol>
      </noscript>
    </section>
  );
}
