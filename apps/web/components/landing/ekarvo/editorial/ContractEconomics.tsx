"use client";

import { useState } from "react";
import styles from "./contract-economics.module.css";

const baseline = { revenue: 100, cost: 75 };
const contracts = [
  {
    name: "Staffing-based revenue",
    revenue: 80,
    assumption: "Billable staffing falls. The invoice falls with it.",
  },
  {
    name: "Fixed revenue",
    revenue: 100,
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
      <div className={`ed-econ-bar ${styles.bar}`} aria-hidden="true">
        <div style={{ width: `${cost}%` }}>{cost}</div>
        <div style={{ width: `${contribution}%` }}>{contribution}</div>
        {lostRevenue > 0 && (
          <div
            style={{
              width: `${lostRevenue}%`,
              background: "#F5EDE0",
              color: "#7B5624",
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
  const [cost, setCost] = useState(65);
  const contract = contracts[index]!;
  const startingContribution = baseline.revenue - baseline.cost;
  const contribution = contract.revenue - cost;
  const change =
    ((contribution - startingContribution) / startingContribution) * 100;

  return (
    <div className={`ed-exhibit ed-econ ${styles.exhibit}`}>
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
      <div className={styles.costControl}>
        <label htmlFor="operating-cost">Operating cost after the change</label>
        <input
          id="operating-cost"
          type="range"
          min={55}
          max={75}
          value={cost}
          aria-valuetext={`${cost} units of operating cost`}
          onChange={(event) => setCost(event.currentTarget.valueAsNumber)}
        />
        <span aria-hidden="true">{cost}</span>
      </div>
      <div className="ed-econ-result" aria-live="polite" aria-atomic="true">
        <p className="ed-econ-key">
          <span>Operating cost</span>
          <span>Contribution</span>
          <span>Lost revenue</span>
        </p>
        <ContributionBar title="Current operation" {...baseline} />
        <ContributionBar title="After the change" revenue={contract.revenue} cost={cost} />
        <p className="ed-econ-change">
          <strong className={styles.change} data-decline={change < 0}>
            {change > 0 ? "+" : change < 0 ? "−" : ""}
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
