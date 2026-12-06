"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";

type SuiteId =
  | "plan"
  | "deliver"
  | "perform"
  | "assure"
  | "develop"
  | "economics"
  | "transform";

const SUITES: Record<
  SuiteId,
  {
    readonly name: string;
    readonly focus: string;
    readonly businessQuestion: string;
    readonly couplesWith: readonly string[];
    readonly scenarioDelta: Record<"steady" | "surge" | "leave", string>;
  }
> = {
  plan: {
    name: "Plan",
    focus: "Forecast demand, accredited capacity & launch intake",
    businessQuestion:
      "Will committed staffing cover next week's intake after leave and rework?",
    couplesWith: ["Deliver", "Economics"],
    scenarioDelta: {
      steady: "Net capacity covers 101.4% of baseline arrival demand",
      surge: "Deficit opens (-118 hrs) 9 days prior to SLA breach window",
      leave: "Union-interval deduction recovers +64 phantom leave hrs",
    },
  },
  deliver: {
    name: "Deliver",
    focus: "Live queue balancing, shift allocation & SLA protection",
    businessQuestion:
      "Which qualified operators can rebalance across queues without breaking donor cutoffs?",
    couplesWith: ["Plan", "Develop"],
    scenarioDelta: {
      steady: "All queues running inside normal batch dispatch thresholds",
      surge: "6 accredited senior associates flagged as eligible donor capacity",
      leave: "Split shifts automatically backfill afternoon cutoff peak",
    },
  },
  perform: {
    name: "Perform",
    focus: "Throughput, utilization & work-mix diagnostics",
    businessQuestion:
      "Is unit-rate slippage caused by associate pace or higher complexity mix?",
    couplesWith: ["Develop", "Economics"],
    scenarioDelta: {
      steady: "Calibrated handling speed 11.2 units/hr across Tier-1 queues",
      surge: "Mix shift (+14% clinical escalations) isolated before coaching trigger",
      leave: "Sustained 87.4% productive utilization without overtime fatigue",
    },
  },
  assure: {
    name: "Assure",
    focus: "QA, compliance controls & independent verification",
    businessQuestion:
      "Can recovered cases close with verified quality and separation of duties?",
    couplesWith: ["Economics", "Transform"],
    scenarioDelta: {
      steady: "100% sampled audits verified by independent Outcome Reviewers",
      surge: "Self-verification blocked; supervisor & reviewer roles separated",
      leave: "Mandatory pre-close checklist active during temporary rotation",
    },
  },
  develop: {
    name: "Develop",
    focus: "Skill coverage gaps, coaching & ramp readiness",
    businessQuestion:
      "Where does cross-skilling or targeted coaching unlock immediate supply?",
    couplesWith: ["Deliver", "Perform"],
    scenarioDelta: {
      steady: "92% queue skill redundancy across core client accounts",
      surge: "Identifies 4 specialists one badge short of Tier-2 clearance",
      leave: "Targets backup cross-training prior to planned holiday block",
    },
  },
  economics: {
    name: "Economics",
    focus: "Cost-to-serve, margin floor & SLA penalty modeling",
    businessQuestion:
      "What does each intervention cost versus missed SLA penalty credits?",
    couplesWith: ["Plan", "Assure"],
    scenarioDelta: {
      steady: "Gross margin pacing +40 bps ahead of quarterly target",
      surge: "Hybrid rebalance costs ₹1.6L vs ₹31.4L contractual penalty risk",
      leave: "Avoids ₹4.2L unnecessary temporary overtime commitments",
    },
  },
  transform: {
    name: "Transform",
    focus: "Automation suitability & verified baseline compounding",
    businessQuestion:
      "Which high-variance steps should move into governed Drive skills next?",
    couplesWith: ["Assure", "Plan"],
    scenarioDelta: {
      steady: "Verified intervention history calibrates next-cycle baseline norms",
      surge: "Marks repetitive payer-status checks for Drive contract evaluation",
      leave: "Captures validated roster heuristic into reusable planning playbook",
    },
  },
};

export function PulseSuiteExplorer() {
  const [activeSuite, setActiveSuite] = useState<SuiteId>("plan");
  const [scenario, setScenario] = useState<"steady" | "surge" | "leave">("surge");

  const suite = SUITES[activeSuite];

  return (
    <div className="ek-grid-12" style={{ alignItems: "start" }}>
      <div className="ek-span-5" style={{ display: "grid", gap: "0.45rem" }}>
        {(Object.keys(SUITES) as SuiteId[]).map((id, idx) => {
          const item = SUITES[id];
          const active = id === activeSuite;
          return (
            <button
              key={id}
              type="button"
              className="ek-tab-btn"
              aria-pressed={active}
              onClick={() => setActiveSuite(id)}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>
                <span style={{ fontFamily: "ui-monospace, monospace", opacity: 0.72, marginRight: "0.65rem" }}>
                  0{idx + 1}
                </span>
                {item.name}
              </span>
              <span style={{ fontSize: "0.78rem", opacity: 0.85 }}>{item.focus.split(",")[0]}</span>
            </button>
          );
        })}
      </div>

      <div className="ek-span-7">
        <div className="ek-panel">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "0.75rem",
              borderBottom: "1px solid var(--ek-rule)",
              paddingBottom: "1rem",
              marginBottom: "1.25rem",
            }}
          >
            <div>
              <div className="ek-spec-label">SUITE · {suite.name}</div>
              <h3 style={{ fontSize: "1.45rem", marginTop: "0.25rem" }}>{suite.focus}</h3>
            </div>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }} role="group" aria-label="Operating condition">
              {(
                [
                  ["steady", "Baseline"],
                  ["surge", "+18% Surge"],
                  ["leave", "Leave Overlap"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className="ek-tab-btn"
                  aria-pressed={scenario === key}
                  onClick={() => setScenario(key)}
                  style={{ minHeight: "44px", padding: "0.45rem 0.85rem", fontSize: "0.84rem" }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <p style={{ fontWeight: 500, color: "#121619", marginBottom: "1rem" }}>
            {suite.businessQuestion}
          </p>

          <div
            style={{
              padding: "1rem 1.15rem",
              background: "#e3f0eb",
              borderRadius: "6px",
              color: "#0b3b36",
              marginBottom: "1.25rem",
              fontSize: "0.95rem",
            }}
          >
            <strong>Simulated suite effect:</strong> {suite.scenarioDelta[scenario]}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "1rem",
              alignItems: "center",
              paddingTop: "1rem",
              borderTop: "1px solid var(--ek-rule)",
            }}
          >
            <div style={{ fontSize: "0.86rem", color: "#444c54" }}>
              Directly coupled with:{" "}
              <strong style={{ color: "#121619" }}>{suite.couplesWith.join(" · ")}</strong>
            </div>
            <Link className="product-link" href="/landing/contact?product=operations-os&intent=demo">
              See full suite in Experience Studio <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

const DECISION_STEPS = [
  {
    key: "understand",
    label: "1. Understand",
    title: "Isolate net supply after overlap deductions",
    summary:
      "Pulse reconciles 14 overlapping leave bookings so planners act on 196 true absent hours rather than 260 double-counted hours.",
    gate: "Data quality validated prior to alert escalation",
  },
  {
    key: "compare",
    label: "2. Compare",
    title: "Evaluate donor queue risk alongside margin impact",
    summary:
      "Side-by-side comparison weighs temporary overtime against transferring 4 accredited specialists from a lower-pressure account.",
    gate: "Margin impact & donor SLA exposure shown pre-approval",
  },
  {
    key: "approve",
    label: "3. Approve",
    title: "Route sign-off to authorized operational owner",
    summary:
      "Operations Director approves the bounded shift move inside policy ceiling; Finance Controller duty attests cost allocation.",
    gate: "Role grant verified server-side",
  },
  {
    key: "verify",
    label: "4. Verify",
    title: "Independent Outcome Reviewer confirms closure",
    summary:
      "Self-verification by the action owner is blocked. Only empirical queue completion allows status transition to Verified.",
    gate: "Immutable decision-to-outcome ledger recorded",
  },
] as const;

export function PulseDecisionPreview() {
  const [stepIdx, setStepIdx] = useState(0);
  const current = DECISION_STEPS[stepIdx] ?? DECISION_STEPS[0]!;

  return (
    <div className="ek-panel">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          paddingBottom: "1.25rem",
          borderBottom: "1px solid var(--ek-obsidian-rule)",
          marginBottom: "1.5rem",
        }}
        role="group"
        aria-label="Decision workflow stages"
      >
        {DECISION_STEPS.map((item, idx) => (
          <button
            key={item.key}
            type="button"
            className="ek-tab-btn"
            aria-pressed={stepIdx === idx}
            onClick={() => setStepIdx(idx)}
          >
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="ek-grid-12" style={{ alignItems: "center" }}>
        <div className="ek-span-7">
          <div className="ek-spec-label" style={{ marginBottom: "0.5rem" }}>
            GOVERNED DECISION STEP · {current.label}
          </div>
          <h3 style={{ fontSize: "1.45rem", marginBottom: "0.75rem" }}>{current.title}</h3>
          <p style={{ margin: 0 }}>{current.summary}</p>
        </div>
        <div className="ek-span-5">
          <div
            style={{
              background: "#0f1518",
              border: "1px solid var(--ek-obsidian-rule)",
              borderRadius: "6px",
              padding: "1.15rem",
              display: "grid",
              gap: "0.75rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#7ed3b2", fontSize: "0.85rem", fontWeight: 600 }}>
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Control Guarantee</span>
            </div>
            <p style={{ margin: 0, fontSize: "0.92rem", color: "#f3f5f4" }}>{current.gate}</p>
            <div style={{ fontSize: "0.8rem", color: "#b7c4c2", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Check size={14} color="#7ed3b2" aria-hidden="true" />
              <span>Sanitized preview · Full workflows shown in Studio</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
