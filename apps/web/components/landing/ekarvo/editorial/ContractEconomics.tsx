"use client";

import { useState } from "react";

const baseline = { revenue: 100, cost: 75 };
const contracts = [
  {
    name: "Staffing-based revenue",
    revenue: 80,
    cost: 65,
    assumption: "Billable staffing falls. The invoice falls with it.",
  },
  {
    name: "Fixed revenue",
    revenue: 100,
    cost: 65,
    assumption:
      "The agreed fee stays the same when the operation costs less to run.",
  },
] as const;

function ContributionBar({
  title,
  revenue,
  cost,
}: {
  title: string;
  revenue: number;
  cost: number;
}) {
  const contribution = revenue - cost;
  const lostRevenue = Math.max(0, 100 - revenue);
  return (
    <div className="ed-econ-row">
      <strong>{title}</strong>
      <div className="ed-econ-bar" aria-hidden="true" style={{ width: "100%", height: 34 }}>
        <div style={{ width: `${cost}%`, transition: "width 450ms ease" }}>{cost}</div>
        <div style={{ width: `${contribution}%`, transition: "width 450ms ease" }}>{contribution}</div>
        {lostRevenue > 0 && (
          <div
            style={{
              width: `${lostRevenue}%`,
              background: "#F5EDE0",
              color: "#7B5624",
              transition: "width 450ms ease",
              borderLeft: "1px dashed #BD9254",
            }}
          >
            −{lostRevenue}
          </div>
        )}
      </div>
      <small>
        {revenue} revenue · {cost} cost · {contribution} contribution
        {lostRevenue > 0 ? ` · ${lostRevenue} lost revenue` : ""}
      </small>
    </div>
  );
}

export function ContractEconomics() {
  const [index, setIndex] = useState(0);
  const contract = contracts[index]!;
  const startingContribution = baseline.revenue - baseline.cost;
  const contribution = contract.revenue - contract.cost;
  const change =
    ((contribution - startingContribution) / startingContribution) * 100;

  return (
    <div className="ed-exhibit ed-econ" style={{ display: "grid", gap: "1rem" }}>
      <fieldset>
        <legend>Compare contract terms on an example engagement</legend>
        <div className="ed-choice">
          {contracts.map(({ name }, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            >
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="ed-econ-result" aria-live="polite" aria-atomic="true">
        <p className="ed-econ-key">
          <span>Operating cost</span>
          <span>Contribution</span>
          <span>Lost revenue</span>
        </p>
        <ContributionBar title="Current operation" {...baseline} />
        <ContributionBar title="After transformation (cost reduced 75 -> 65)" {...contract} />
        <p className="ed-econ-change">
          <strong style={{ fontSize: "2.35rem", letterSpacing: "-0.04em", color: "#102F29" }}>
            {change > 0 ? "+" : "−"}
            {Math.abs(change)}%
          </strong>{" "}
          contribution <span>{contract.assumption}</span>
        </p>
      </div>
      <noscript>
        <p>
          Under fixed revenue, contribution rises from 25 to 35, a 40% increase.
        </p>
      </noscript>
    </div>
  );
}
