"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowUpRight,
  Braces,
  Check,
  LockKeyhole,
  Users,
} from "lucide-react";
import {
  evaluatePlanningOption,
  operatingWeek,
  planningOptions,
  previewLeaveResponse,
  type PlanningOption,
} from "./planningExample";

const units = (value: number) => value.toLocaleString("en-US");
const money = (value: number) => `$${units(value)}`;

export function PulseDecisionLab({
  plan,
  onSelect,
}: {
  plan: ReturnType<typeof evaluatePlanningOption>;
  onSelect: (option: PlanningOption) => void;
}) {
  const reduce = Boolean(useReducedMotion());
  const [leave, setLeave] = useState<"reassign" | "overtime">("reassign");
  const leavePreview = previewLeaveResponse(leave);

  return (
    <section
      className="pulse-lab"
      id="workflow-example"
      aria-labelledby="decision-lab-heading"
    >
      <div className="ed-wrap">
        <header className="pulse-section-heading">
          <div>
            <p className="pulse-kicker">Decision laboratory</p>
            <h2 id="decision-lab-heading">Can we take on 200 more items?</h2>
          </div>
          <p>
            Compare the cost, capacity and conditions behind a Friday
            commitment.
          </p>
        </header>

        <div className="pulse-lab-board">
          <fieldset className="pulse-plan-options">
            <legend>Choose a plan</legend>
            {planningOptions.map((option) => (
              <label
                key={option.id}
                data-selected={option.id === plan.option.id}
              >
                <input
                  type="radio"
                  name="pulse-response"
                  value={option.id}
                  checked={option.id === plan.option.id}
                  onChange={() => onSelect(option.id)}
                />
                <span>{option.label}</span>
                {option.id === "current" && <small>1,000 items</small>}
                {option.id === "reallocate" && <small>+120 items</small>}
                {option.id === "combined" && (
                  <small>+120 plus 80 eligible items</small>
                )}
              </label>
            ))}
          </fieldset>
          <div className="pulse-plan-impact">
            <div className="pulse-plan-total">
              <div>
                <span>Items planned</span>
                <strong>
                  {units(plan.capacity)}
                  <small> / {units(operatingWeek.demand)}</small>
                </strong>
              </div>
              <div
                className="pulse-plan-status"
                data-complete={plan.gap === 0}
                role="status"
              >
                {plan.gap === 0 ? (
                  <Check size={17} aria-hidden="true" />
                ) : (
                  <ArrowDownRight size={17} aria-hidden="true" />
                )}
                {plan.gap
                  ? `${units(plan.gap)} items uncovered`
                  : "Coverage pending approval"}
              </div>
            </div>

            <div
              className="pulse-capacity-meter"
              role="img"
              aria-label={`${operatingWeek.regularCapacity} regular capacity, ${plan.reassigned} reassigned and ${plan.rules} covered by rules against ${operatingWeek.demand} items due`}
            >
              {[operatingWeek.regularCapacity, plan.reassigned, plan.rules].map(
                (value, index) => (
                  <motion.span
                    key={["regular", "reassigned", "rules"][index]}
                    className={`pulse-capacity-segment pulse-capacity-segment-${index}`}
                    initial={false}
                    animate={{
                      width: `${(100 * value) / operatingWeek.demand}%`,
                    }}
                    transition={
                      reduce
                        ? { duration: 0 }
                        : { type: "spring", damping: 33, stiffness: 195 }
                    }
                  />
                ),
              )}
            </div>
            <div className="pulse-plan-legend">
              <span>
                <i /> Existing team
              </span>
              <span>
                <i /> Reassigned staff
              </span>
              <span>
                <i /> Eligible rules
              </span>
            </div>

            <div className="pulse-plan-facts">
              <div>
                <Users size={17} aria-hidden="true" />
                <strong>
                  {units(plan.donorCapacity)} / {units(plan.donorFloor)}
                </strong>
                <span>Source team capacity / minimum</span>
              </div>
              <div>
                <Braces size={17} aria-hidden="true" />
                <strong>{money(plan.additionalCost)}</strong>
                <span>Added delivery cost</span>
              </div>
              <div>
                <span className="pulse-percent" aria-hidden="true">
                  %
                </span>
                <strong>{plan.margin.toFixed(1)}%</strong>
                <span>Planned contribution</span>
              </div>
            </div>
            <p className="pulse-plan-note">
              <LockKeyhole size={17} aria-hidden="true" /> {plan.option.note}
            </p>
          </div>
        </div>

        <details className="pulse-model-details">
          <summary>Review assumptions and the Pulse decision workspace</summary>
          <div className="pulse-model-content">
            <div>
              <p>
                The plan assumes {money(operatingWeek.bookedRevenue)} revenue
                and {money(operatingWeek.baseCost)} baseline delivery cost.
                Reassignment adds 24 staffed hours at $30 an hour and 5 items
                per hour. Running the rules adds{" "}
                {money(operatingWeek.ruleExecutionCost)} in modeled cost.
              </p>
              <p>
                Review certification and approvals before committing. Service
                performance and quality are measured against observed results.
              </p>
              <p>
                The Pulse workspace shown here compares a separate operating
                decision.
              </p>
            </div>
            <Image
              src="/images/public-products/pulse-decision.webp"
              width={1137}
              height={978}
              alt="Pulse decision impact workspace comparing baseline and scenario coverage, cost, contribution margin and the protected source-team commitment"
              sizes="(max-width: 780px) 90vw, 520px"
            />
          </div>
        </details>

        <div className="pulse-leave" id="leave">
          <div>
            <h3>What if someone is unexpectedly out?</h3>
            <p>
              In a separate shift, leave creates a 240-item shortfall. Compare
              two ways to recover coverage.
            </p>
          </div>
          <div
            className="pulse-leave-options"
            role="group"
            aria-label="Unexpected leave recovery options"
          >
            <button
              type="button"
              aria-pressed={leave === "reassign"}
              onClick={() => setLeave("reassign")}
            >
              Reassign qualified time
            </button>
            <button
              type="button"
              aria-pressed={leave === "overtime"}
              onClick={() => setLeave("overtime")}
            >
              Use six hours of overtime
            </button>
          </div>
          <div className="pulse-leave-result" role="status">
            <strong>
              {leavePreview.gap
                ? `${leavePreview.gap} units still uncovered`
                : `${leavePreview.coverage} units covered`}
            </strong>
            <span>
              {leave === "reassign"
                ? "48 qualified hours can cover 240 items at 5 per hour, subject to source-team coverage."
                : "Six hours of overtime for a six-person shift covers 180 items at 30 per team hour, subject to overtime approval."}
            </span>
          </div>
        </div>

        <a
          href="/landing/contact?product=operations-os"
          className="pulse-inline-link pulse-lab-link"
        >
          Request a private demo <ArrowUpRight size={17} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
