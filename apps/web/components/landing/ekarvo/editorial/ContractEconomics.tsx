"use client";

import { useState } from "react";
import styles from "./contract-economics.module.css";

const baseline = { revenue: 100, cost: 75 };
const contracts = [
  {
    name: "Staffing-based revenue",
    assumption:
      "In this example, each unit of saved operating cost reduces staffing-based revenue by two units.",
  },
  {
    name: "Fixed revenue",
    assumption:
      "The agreed fee stays constant when the operation delivers the same outcome at lower cost.",
  },
] as const;

function revenueFor(index: number, cost: number) {
  if (index === 0) {
    // Staffing-based billing drops at 2x the effort-cost reduction as billable hours contract
    return Math.max(0, baseline.revenue - 2 * (baseline.cost - cost));
  }
  return baseline.revenue;
}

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
  const lostRevenue = Math.max(0, baseline.revenue - revenue);
  const paidCost = Math.min(revenue, cost);
  const uncoveredCost = Math.max(0, cost - revenue);
  const surplus = Math.max(0, contribution);
  const remaining = baseline.revenue - Math.max(revenue, cost);
  return (
    <div className="ed-econ-row">
      <strong>{title}</strong>
      <div className={`ed-econ-bar ${styles.bar}`} aria-hidden="true">
        <div data-segment="cost" style={{ width: `${paidCost}%` }}>
          {paidCost}
        </div>
        {surplus > 0 && (
          <div data-segment="contribution" style={{ width: `${surplus}%` }}>
            {surplus}
          </div>
        )}
        {uncoveredCost > 0 && (
          <div data-segment="uncovered" style={{ width: `${uncoveredCost}%` }}>
            {uncoveredCost}
          </div>
        )}
        {remaining > 0 && (
          <div data-segment="lost" style={{ width: `${remaining}%` }}>
            {remaining}
          </div>
        )}
      </div>
      <small>
        {revenue} revenue · {cost} cost · {contribution} contribution
        {lostRevenue > 0 ? ` · ${lostRevenue} lost revenue` : ""}
        {uncoveredCost > 0 ? ` · ${uncoveredCost} uncovered cost` : ""}
      </small>
    </div>
  );
}

export function ContractEconomics() {
  const [index, setIndex] = useState(0);
  const [cost, setCost] = useState(65);
  const contract = contracts[index]!;
  const currentRevenue = revenueFor(index, cost);
  const startingContribution = baseline.revenue - baseline.cost;
  const contribution = currentRevenue - cost;
  const change = Math.round(
    ((contribution - startingContribution) / startingContribution) * 100,
  );
  const costSavedPct = ((baseline.cost - cost) / baseline.cost) * 100;
  const roundedSavings = Math.round(costSavedPct);

  // SVG chart coordinates (X: 0% to 40% effort saved -> cost 75 down to 45)
  const chartW = 440;
  const chartH = 158;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const toX = (savedPct: number) => padL + (savedPct / 40) * innerW;
  const toY = (val: number) => padT + innerH - ((val + 10) / 70) * innerH;

  // Fixed revenue contribution: 25 at 0% saved (cost 75) -> 55 at 40% saved (cost 45)
  const fixedLine = `M ${toX(0)} ${toY(25)} L ${toX(40)} ${toY(55)}`;
  // Staffing-based contribution: 25 at 0% saved -> 15 at 13% saved (cost 65) -> -5 at 40% saved (cost 45)
  const staffingLine = `M ${toX(0)} ${toY(25)} L ${toX(40)} ${toY(-5)}`;

  const activeX = toX(costSavedPct);
  const activeY = toY(contribution);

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
        <label htmlFor="operating-cost">
          Operating cost after efficiency ({roundedSavings}% lower)
        </label>
        <input
          id="operating-cost"
          type="range"
          min={45}
          max={75}
          value={cost}
          aria-valuetext={`${cost} units of operating cost, ${roundedSavings}% lower cost`}
          onChange={(event) => setCost(event.currentTarget.valueAsNumber)}
        />
        <span aria-hidden="true">{cost}</span>
      </div>

      {/* Interactive Margin & Revenue Divergence Chart */}
      <div className={styles.chartWrap}>
        <div className={styles.chartHeader}>
          <span>Contribution trajectory (0% → 40% lower cost)</span>
          <div className={styles.chartLegend}>
            <span data-series="outcome">Outcome / Fixed</span>
            <span data-series="staffing">Staffing-based</span>
          </div>
        </div>
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          className={styles.divergenceSvg}
          role="img"
          aria-label="Margin divergence chart comparing staffing-based and outcome contracts across operating cost reductions"
        >
          {[0, 15, 25, 40, 55].map((tick) => (
            <g key={tick}>
              <line
                x1={padL}
                y1={toY(tick)}
                x2={chartW - padR}
                y2={toY(tick)}
                stroke={tick === 0 ? "#8a9990" : "#c7d1ca"}
                strokeDasharray={tick === 0 ? undefined : "3 3"}
              />
              <text
                x={padL - 6}
                y={toY(tick) + 3}
                textAnchor="end"
                fontSize="9"
                fill="#52645a"
              >
                {tick}
              </text>
            </g>
          ))}

          {/* Shaded divergence wedge */}
          <path
            d={`M ${toX(0)} ${toY(25)} L ${toX(40)} ${toY(55)} L ${toX(40)} ${toY(-5)} Z`}
            fill="#176b61"
            fillOpacity="0.09"
          />

          <path
            d={staffingLine}
            fill="none"
            stroke="#bd9254"
            strokeWidth="2.2"
            strokeDasharray="5 4"
          />
          <path d={fixedLine} fill="none" stroke="#102f29" strokeWidth="2.6" />

          {/* Current slider vertical guide & marker */}
          <line
            x1={activeX}
            y1={padT}
            x2={activeX}
            y2={chartH - padB}
            stroke="#176b61"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <circle
            cx={activeX}
            cy={activeY}
            r="5.5"
            fill={index === 1 ? "#176b61" : "#bd9254"}
            stroke="#ffffff"
            strokeWidth="2"
          />

          {/* X-axis labels */}
          {[0, 10, 20, 30, 40].map((pct) => (
            <text
              key={pct}
              x={toX(pct)}
              y={chartH - 8}
              textAnchor="middle"
              fontSize="9.5"
              fill="#52645a"
            >
              {pct}%
            </text>
          ))}
        </svg>
      </div>

      <div className="ed-econ-result" aria-live="polite" aria-atomic="true">
        <p className="ed-econ-key">
          <span data-segment="cost">Operating cost</span>
          <span data-segment="contribution">Contribution</span>
          {contribution < 0 && (
            <span data-segment="uncovered">Uncovered cost</span>
          )}
          <span data-segment="lost">Lost revenue</span>
        </p>
        <ContributionBar title="Current operation" {...baseline} />
        <ContributionBar
          title="After the change"
          revenue={currentRevenue}
          cost={cost}
        />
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
