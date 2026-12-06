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
  return (
    <div className="ed-econ-row">
      <strong>{title}</strong>
      <div className="ed-econ-bar" aria-hidden="true">
        <div style={{ width: `${cost}%` }}>{cost}</div>
        <div style={{ width: `${contribution}%` }}>{contribution}</div>
      </div>
      <small>
        {revenue} revenue · {cost} cost · {contribution} contribution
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
    <div className="ed-exhibit ed-econ">
      <fieldset>
        <legend>Compare contract terms</legend>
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
        </p>
        <ContributionBar title="Current operation" {...baseline} />
        <ContributionBar title="After the same cost reduction" {...contract} />
        <p className="ed-econ-change">
          <strong>
            {change > 0 ? "+" : "−"}
            {Math.abs(change)}%
          </strong>{" "}
          contribution <span>{contract.assumption}</span>
        </p>
      </div>
      <p className="ed-caption">Illustrative example in normalized units.</p>
      <noscript>
        <p>
          Under fixed revenue, contribution rises from 25 to 35, a 40% increase.
        </p>
      </noscript>
    </div>
  );
}
