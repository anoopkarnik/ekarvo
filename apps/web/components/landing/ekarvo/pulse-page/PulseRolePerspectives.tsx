"use client";

import { useId, useState, type CSSProperties } from "react";
import { LayoutGroup, AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BriefcaseBusiness,
  ClipboardCheck,
  ScanLine,
  Users,
} from "lucide-react";
import { movePulseTab } from "./PulseSuiteExplorer";

const perspectives = [
  {
    role: "Leadership",
    icon: BriefcaseBusiness,
    title: "Make the commitment.",
    summary:
      "Check delivery exposure and contribution before promising capacity.",
    workspace: "Portfolio commitments",
    label: "Decision",
    metric: "Review required",
    rows: [
      ["Service commitment", "1,200 items by Friday"],
      ["Existing plan", "1,000 items"],
      ["Current contribution", "30%"],
    ],
  },
  {
    role: "Operations Lead",
    icon: Users,
    title: "Build the coverage plan.",
    summary: "Find qualified capacity and protect the team that lends it.",
    workspace: "Operations command center",
    label: "Planned coverage gap",
    metric: "200 items",
    rows: [
      ["Qualified capacity to reassign", "120 items"],
      ["Source team capacity after move", "360 items"],
      ["Source team minimum", "360 items"],
    ],
  },
  {
    role: "Senior Operator",
    icon: ClipboardCheck,
    title: "Keep the shift on track.",
    summary: "Route urgent work and handle exceptions before the handover.",
    workspace: "Team delivery",
    label: "Items due this shift",
    metric: "80 items",
    rows: [
      ["Routine checks", "56 ready"],
      ["Priority review", "20 awaiting assignment"],
      ["Escalated exceptions", "4 for review"],
    ],
  },
  {
    role: "Operator",
    icon: ScanLine,
    title: "Focus on the next item.",
    summary: "See assigned work, the checks it requires and where to escalate.",
    workspace: "My work",
    label: "Next item",
    metric: "Review 1042",
    rows: [
      ["Assignment", "Source record review"],
      ["Due by", "15:00"],
      ["Evidence needed", "Verification note"],
    ],
  },
] as const;

export function PulseRolePerspectives() {
  const [index, setIndex] = useState(1);
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const perspective = perspectives[index] ?? perspectives[1];

  return (
    <section
      className="pulse-roles"
      aria-labelledby="pulse-roles-heading"
      id="roles"
    >
      <div className="ed-wrap">
        <header className="pulse-section-heading">
          <div>
            <p className="pulse-kicker">Role workspaces</p>
            <h2 id="pulse-roles-heading">
              One commitment, four views of the work.
            </h2>
          </div>
          <p>
            Follow the same Friday commitment from the portfolio decision to the
            next task on someone’s desk.
          </p>
        </header>
        <LayoutGroup id={uid}>
          <div
            className="pulse-role-tabs"
            role="tablist"
            aria-label="Pulse role workspaces"
          >
            {perspectives.map(({ role, icon: Icon }, tab) => (
              <button
                type="button"
                role="tab"
                key={role}
                id={`${uid}-role-${tab}`}
                aria-controls={`${uid}-role-panel`}
                aria-selected={tab === index}
                tabIndex={tab === index ? 0 : -1}
                onClick={() => setIndex(tab)}
                onKeyDown={(event) =>
                  movePulseTab(event, tab, perspectives.length)
                }
              >
                {tab === index && (
                  <motion.span
                    className="pulse-role-selection"
                    layoutId={reduce ? undefined : "role-selection"}
                    transition={{ type: "spring", stiffness: 430, damping: 38 }}
                  />
                )}
                <Icon size={19} aria-hidden="true" />
                <span>{role}</span>
              </button>
            ))}
          </div>
          <div
            className="pulse-role-exhibit"
            role="tabpanel"
            id={`${uid}-role-panel`}
            aria-labelledby={`${uid}-role-${index}`}
          >
            <div className="pulse-role-copy">
              <h3>{perspective.title}</h3>
              <p>{perspective.summary}</p>
              {index === 1 && (
                <a href="#workflow-example">
                  Test the coverage plan{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              )}
            </div>
            <div className="pulse-role-stack" aria-hidden="true">
              {perspectives.map(({ role }, tab) => (
                <span
                  key={role}
                  className="pulse-role-layer"
                  style={
                    {
                      "--panel-offset": (tab - index) * 13,
                      "--panel-level": 4 - Math.abs(index - tab),
                    } as CSSProperties
                  }
                />
              ))}
            </div>
            <AnimatePresence initial={false}>
              <motion.div
                key={perspective.role}
                className="pulse-role-workspace"
                initial={reduce ? false : { y: 8, opacity: 0.6 }}
                animate={{ y: 0, opacity: 1 }}
                transition={
                  reduce
                    ? { duration: 0 }
                    : { duration: 0.32, ease: [0.2, 0.8, 0.3, 1] }
                }
              >
                <header>
                  {perspective.workspace}
                  <span>{perspective.role}</span>
                </header>
                <div className="pulse-role-measure">
                  <span>{perspective.label}</span>
                  <strong>{perspective.metric}</strong>
                </div>
                <dl>
                  {perspective.rows.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </motion.div>
            </AnimatePresence>
          </div>
        </LayoutGroup>
      </div>
    </section>
  );
}
