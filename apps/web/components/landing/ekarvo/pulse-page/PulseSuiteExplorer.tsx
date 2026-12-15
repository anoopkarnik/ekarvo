"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  CircleDollarSign,
  GitBranch,
  GraduationCap,
  Layers3,
  ShieldCheck,
} from "lucide-react";
import type { PulseSuiteId } from "./PulseHeroScene";
import { evaluatePlanningOption, operatingWeek } from "./planningExample";

const suites = [
  {
    id: "plan",
    title: "Plan",
    icon: CalendarDays,
    heading: "Find the capacity gap before Friday.",
    description:
      "Compare incoming work to the people who are available and qualified to do it.",
    action: "Show absence impact",
    result: "Show published plan",
  },
  {
    id: "deliver",
    title: "Deliver",
    icon: Layers3,
    heading: "Send work to the right team.",
    description:
      "Dispatch by due time and qualification so urgent work gets an owner.",
    action: "Preview dispatch",
    result: "Reset dispatch",
  },
  {
    id: "perform",
    title: "Perform",
    icon: ChartNoAxesCombined,
    heading: "See where throughput changed.",
    description:
      "Read completions alongside the plan and isolate the day that needs attention.",
    action: "Inspect Thursday",
    result: "View the week",
  },
  {
    id: "assure",
    title: "Assure",
    icon: ShieldCheck,
    heading: "Turn a finding into a follow-up.",
    description:
      "Review the sample and link a quality finding to a specific coaching action.",
    action: "Inspect the finding",
    result: "Show sample summary",
  },
  {
    id: "develop",
    title: "Develop",
    icon: GraduationCap,
    heading: "Build coverage before you need it.",
    description:
      "See who can cover specialized work and where supervised practice would help.",
    action: "Show training path",
    result: "Show current coverage",
  },
  {
    id: "economics",
    title: "Economics",
    icon: CircleDollarSign,
    heading: "See the cost of an operating decision.",
    description:
      "Compare contribution with the same revenue and a new delivery plan.",
    action: "Include reallocation",
    result: "Show current plan",
  },
  {
    id: "transform",
    title: "Transform",
    icon: GitBranch,
    heading: "Redesign the step slowing work down.",
    description:
      "Separate repeatable checks from decisions that still require human review.",
    action: "Preview redesigned flow",
    result: "Show current flow",
  },
] as const;

export function movePulseTab(
  event: KeyboardEvent<HTMLButtonElement>,
  index: number,
  count: number,
  vertical = false,
) {
  const previous = vertical ? "ArrowUp" : "ArrowLeft";
  const next = vertical ? "ArrowDown" : "ArrowRight";
  const target = {
    [previous]: (index + count - 1) % count,
    [next]: (index + 1) % count,
    Home: 0,
    End: count - 1,
  }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  const button =
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]',
    )[target];
  button?.click();
  button?.focus();
}

const flowStep = (name: string, detail: string) => (
  <div key={name}>
    <span>{name}</span>
    <strong>{detail}</strong>
  </div>
);

function SuiteVisual({
  id,
  alternate,
}: {
  id: PulseSuiteId;
  alternate: boolean;
}) {
  switch (id) {
    case "plan":
      return (
        <div className="pulse-suite-visual pulse-suite-bars">
          {(
            [
              ["Work due Friday", operatingWeek.demand],
              [
                "Qualified capacity",
                operatingWeek.regularCapacity - (alternate ? 60 : 0),
              ],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{value.toLocaleString("en-US")}</strong>
              <progress
                max={operatingWeek.demand}
                value={Number(value)}
                aria-label={String(label)}
              />
            </div>
          ))}
          <p>
            {alternate
              ? "One 12-hour absence adds 60 items to the gap."
              : "200 items exceed the published plan."}
          </p>
        </div>
      );
    case "deliver":
      return (
        <div className="pulse-suite-visual pulse-suite-rows">
          <div>
            <span>Work due today</span>
            <span>Queue owner</span>
          </div>
          {flowStep(
            "Priority review · 20 items",
            alternate ? "Qualified review team" : "Unassigned",
          )}
          {flowStep("Routine checks · 56 items", "Dispatch team")}
          {flowStep("Escalated exceptions · 4 items", "Senior operator")}
          <p>
            {alternate
              ? "Preview assigns the 20 reviews to an eligible team."
              : "One group of work is still waiting for an owner."}
          </p>
        </div>
      );
    case "perform":
      return (
        <div className="pulse-suite-visual pulse-suite-throughput">
          <div
            className="pulse-suite-columns"
            aria-label="Daily completions against a target of 200"
          >
            {[
              ["Mon", 190],
              ["Tue", 208],
              ["Wed", 201],
              ["Thu", 154],
              ["Fri", 205],
            ].map(([day, count]) => (
              <div key={day} data-focus={alternate && day === "Thu"}>
                <strong>{count}</strong>
                <div>
                  <progress
                    value={Number(count)}
                    max={220}
                    aria-label={`Completions on ${day}`}
                  />
                </div>
                <span>{day}</span>
              </div>
            ))}
          </div>
          <p>
            {alternate
              ? "Thursday finished 46 items below the 200-item target."
              : "Daily completions against a target of 200."}
          </p>
        </div>
      );
    case "assure":
      return (
        <div className="pulse-suite-visual pulse-suite-quality">
          <span className="pulse-stat">{alternate ? "1" : "23 / 24"}</span>
          <strong>
            {alternate
              ? "Missing verification step"
              : "Passed the quality sample"}
          </strong>
          <p>
            {alternate
              ? "Coaching focus: verify the source record before completing the review."
              : "One reviewed item needs follow-up. The sample is reported independently of overall throughput."}
          </p>
        </div>
      );
    case "develop":
      return (
        <div className="pulse-suite-visual pulse-suite-rows">
          <div>
            <span>Skill</span>
            <span>Qualified coverage</span>
          </div>
          {flowStep("Standard reviews", "6 people")}
          {flowStep(
            "Complex exceptions",
            alternate ? "1 qualified · 1 in practice" : "1 person",
          )}
          {flowStep("Quality sampling", "3 people")}
          <p>
            {alternate
              ? "Pair a learner with the qualified reviewer for supervised practice."
              : "Only one person can independently handle complex exceptions."}
          </p>
        </div>
      );
    case "economics": {
      const evaluation = evaluatePlanningOption(
        alternate ? "reallocate" : "current",
      );
      const usd = (amount: number) => `$${amount.toLocaleString("en-US")}`;
      return (
        <div className="pulse-suite-visual pulse-suite-economics">
          <div>
            <span>Revenue</span>
            <strong>{usd(operatingWeek.bookedRevenue)}</strong>
          </div>
          <div>
            <span>Delivery cost</span>
            <strong>
              {usd(operatingWeek.baseCost + evaluation.additionalCost)}
            </strong>
          </div>
          <div>
            <span>Contribution</span>
            <strong>{Math.round(evaluation.margin)}%</strong>
          </div>
          <p>
            {alternate
              ? `Includes ${usd(evaluation.additionalCost)} of labour allocated to this queue.`
              : "Fixed revenue and the current allocation."}
          </p>
        </div>
      );
    }
    case "transform":
      return (
        <div className="pulse-suite-visual pulse-suite-flow">
          <div>
            {flowStep("01 · Intake", "Receive the request")}
            <ArrowRight aria-hidden="true" />
            {flowStep(
              "02 · Check",
              alternate ? "Apply approved rules" : "Review every item",
            )}
            <ArrowRight aria-hidden="true" />
            {flowStep(
              "03 · Resolve",
              alternate ? "Route exceptions to people" : "Complete the review",
            )}
          </div>
          <p>
            {alternate
              ? "Rule-eligible items bypass repetitive manual checks. Exceptions still go to review."
              : "People perform both the routine checks and exception review."}
          </p>
        </div>
      );
  }
}

export function PulseSuiteExplorer() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [alternate, setAlternate] = useState(false);
  const reduce = Boolean(useReducedMotion());
  const instance = useId();
  const active = suites[activeIndex] ?? suites[0];

  function activate(index: number) {
    setActiveIndex(index);
    setAlternate(false);
  }

  return (
    <section
      className="pulse-suites"
      id="capabilities-carousel"
      aria-labelledby="pulse-suites-heading"
    >
      <div className="ed-wrap" id="capabilities">
        <header className="pulse-section-heading">
          <div>
            <p className="pulse-kicker">The Pulse suites</p>
            <h2 id="pulse-suites-heading">
              Seven suites. One operating environment.
            </h2>
          </div>
          <p>
            Make each decision with the same view of demand, people, quality and
            cost.
          </p>
        </header>
        <div className="pulse-suite-exhibit">
          <div
            className="pulse-suite-tabs"
            role="tablist"
            aria-label="Pulse suites"
            aria-orientation="vertical"
          >
            {suites.map(({ id, title, icon: Icon }, index) => (
              <button
                key={id}
                type="button"
                id={`${instance}-${id}`}
                role="tab"
                aria-selected={activeIndex === index}
                aria-controls={`${instance}-panel`}
                tabIndex={activeIndex === index ? 0 : -1}
                onClick={() => activate(index)}
                onKeyDown={(event) =>
                  movePulseTab(event, index, suites.length, true)
                }
              >
                <Icon size={17} aria-hidden="true" />
                <span>{title}</span>
                {activeIndex === index && (
                  <ArrowRight
                    className="pulse-tab-arrow"
                    size={15}
                    aria-hidden="true"
                  />
                )}
              </button>
            ))}
          </div>
          <div
            className="pulse-suite-workspace"
            role="tabpanel"
            id={`${instance}-panel`}
            aria-labelledby={`${instance}-${active.id}`}
          >
            <AnimatePresence initial={false}>
              <motion.div
                key={active.id}
                initial={reduce ? false : { opacity: 0.55, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduce
                    ? { duration: 0 }
                    : { duration: 0.27, ease: [0.2, 0.8, 0.3, 1] }
                }
              >
                <div className="pulse-suite-intro">
                  <h3>{active.heading}</h3>
                  <p>{active.description}</p>
                </div>
                <div aria-live="polite">
                  <SuiteVisual id={active.id} alternate={alternate} />
                </div>
                <button
                  type="button"
                  className="pulse-workspace-action"
                  aria-pressed={alternate}
                  onClick={() => setAlternate(!alternate)}
                >
                  {alternate ? active.result : active.action}
                  {alternate ? (
                    <Check size={16} aria-hidden="true" />
                  ) : (
                    <ArrowRight size={16} aria-hidden="true" />
                  )}
                </button>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
