"use client";

import { useEffect, useState } from "react";

const examples = [
  {
    id: "engagement",
    title: "Assess a new engagement",
    premise:
      "800 units are due this week. A new client asks for 240 more. Qualified capacity is 960 units.",
    label: "This week’s demand",
    maximum: 1_040,
    choices: [
      {
        name: "Start all work now",
        units: 1_040,
        figure: "80 units uncovered",
        consequence:
          "The commitment exceeds qualified capacity. Confirm another source of cover before accepting the start date.",
      },
      {
        name: "Phase the start",
        units: 960,
        figure: "All 960 units covered",
        consequence:
          "Accept 160 new units now. Agree a later start for the remaining 80 before committing to the additional volume.",
      },
    ],
  },
  {
    id: "leave",
    title: "Respond to unexpected leave",
    premise:
      "An absence leaves 240 units uncovered. The donor team has 300 spare units, with eligible staff in both queues.",
    label: "Units covered by the response",
    maximum: 240,
    choices: [
      {
        name: "Reassign qualified staff",
        units: 240,
        figure: "240 units covered",
        consequence:
          "The receiving queue has cover. The donor team keeps 60 spare units for additional arrivals.",
      },
      {
        name: "Use six hours of overtime",
        units: 180,
        figure: "60 units still uncovered",
        consequence:
          "Overtime covers 180 units and adds ₹3,600 in this example. The donor team keeps its original capacity.",
      },
    ],
  },
  {
    id: "hybrid",
    title: "Evaluate hybrid delivery economics",
    premise:
      "The contract pays ₹120 per accepted unit. Both options assume 1,000 accepted units and the same quality threshold.",
    label: "Delivery cost on ₹120,000 revenue",
    maximum: 120_000,
    choices: [
      {
        name: "Current operating plan",
        units: 92_000,
        figure: "₹28,000 modeled contribution",
        consequence:
          "Delivery costs ₹92,000. Use this as the comparison point when reviewing the proposed change.",
      },
      {
        name: "Test a hybrid plan",
        units: 78_000,
        figure: "₹42,000 modeled contribution",
        consequence:
          "Delivery costs ₹78,000 in the model. Recheck accepted units and review cost before crediting any gain.",
      },
    ],
  },
] as const;

function Comparison({ example }: { example: (typeof examples)[number] }) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const selected = example.choices[index]!;

  return (
    <article className="ed-pulse-example" id={example.id}>
      <div>
        <h3>{example.title}</h3>
        <p>{example.premise}</p>
        <div className="ed-choice" role="group" aria-label={example.title}>
          {example.choices.map(({ name }, option) => (
            <button
              key={name}
              type="button"
              disabled={!ready}
              aria-pressed={index === option}
              onClick={() => setIndex(option)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="ed-pulse-result" aria-live="polite" aria-atomic="true">
        <span>{example.label}</span>
        <div aria-hidden="true" className="ed-pulse-meter">
          <i
            style={{ width: `${(selected.units / example.maximum) * 100}%` }}
          />
        </div>
        <strong>{selected.figure}</strong>
        <p>{selected.consequence}</p>
        <noscript>
          <p>
            <strong>{example.choices[1].name}.</strong>{" "}
            {example.choices[1].consequence}
          </p>
        </noscript>
      </div>
    </article>
  );
}

export function PulseExamples() {
  return (
    <div className="ed-pulse-examples">
      {examples.map((example) => (
        <Comparison key={example.id} example={example} />
      ))}
    </div>
  );
}
