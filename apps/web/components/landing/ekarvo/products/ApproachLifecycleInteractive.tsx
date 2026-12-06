"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";

const LIFECYCLE_STAGES = [
  {
    id: "detect",
    stage: "01 · Detect",
    mode: "Deterministic Signal + Intake Telemetry",
    headline: "Spot operational drift before service commitments break.",
    explanation:
      "Pulse tracks live case intake, accredited shift supply, leave overlaps, and queue ageing without relying on subjective end-of-week spreadsheet reporting.",
    allocation: "Deterministic thresholds + continuous ledger ingestion",
  },
  {
    id: "understand",
    stage: "02 · Understand",
    mode: "Contextual Root-Cause Analysis",
    headline: "Separate true skill bottlenecks from noise or data artifacts.",
    explanation:
      "Distinguish arrival mix shifts, double-counted leave collisions, and onboarding ramp lag so planners never prescribe overtime when cross-skilling suffices.",
    allocation: "Relational capacity math + work-mix decomposition",
  },
  {
    id: "decide",
    stage: "03 · Decide",
    mode: "Human Authority + Margin Simulation",
    headline: "Evaluate options and hold accountable sign-off where risk sits.",
    explanation:
      "Predict SLA adherence and financial exposure across recovery paths, routing consequential scope or spend decisions into an accountable leader's inbox.",
    allocation: "Humans retain authority over commercial & operational risk",
  },
  {
    id: "execute",
    stage: "04 · Execute",
    mode: "Reliable Mechanism Selection",
    headline: "Carry out approved instructions using the right execution path.",
    explanation:
      "Predictable mutations run over deterministic rules and APIs; unstructured packets use bounded AI reasoning; unclear edge cases escalate directly to named people.",
    allocation: "Deterministic for repeatable steps · AI where ambiguity exists",
  },
  {
    id: "verify",
    stage: "05 · Verify",
    mode: "Empirical Completion Check",
    headline: "Separate attempted activity from confirmed business results.",
    explanation:
      "Work closes only when expected source receipts reconcile cleanly—and independent Outcome Reviewers validate recovery rather than action owners self-signing off.",
    allocation: "Duty-separated review against explicit requirements",
  },
  {
    id: "learn",
    stage: "06 · Learn",
    mode: "Compounding Institutional Memory",
    headline: "Recalibrate planning norms and execution skills from evidence.",
    explanation:
      "Every verified intervention updates effective throughput expectations, skill readiness assumptions, and reusable execution skills for future volatility.",
    allocation: "Validated deltas strengthen future operating baselines",
  },
] as const;

export function ApproachLifecycleInteractive() {
  const [idx, setIdx] = useState(0);
  const active = LIFECYCLE_STAGES[idx] ?? LIFECYCLE_STAGES[0]!;

  return (
    <div className="ek-panel">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "0.5rem",
          marginBottom: "1.75rem",
        }}
        role="group"
        aria-label="Operating lifecycle stages"
      >
        {LIFECYCLE_STAGES.map((item, i) => (
          <button
            key={item.id}
            type="button"
            className="ek-tab-btn"
            aria-pressed={i === idx}
            onClick={() => setIdx(i)}
            style={{ padding: "0.75rem 0.9rem" }}
          >
            <span>{item.stage}</span>
          </button>
        ))}
      </div>

      <div
        className="ek-grid-12"
        style={{
          borderTop: "1px solid var(--ek-obsidian-rule)",
          paddingTop: "1.5rem",
          alignItems: "center",
        }}
      >
        <div className="ek-span-7">
          <div className="ek-spec-label" style={{ marginBottom: "0.45rem" }}>
            {active.stage} · {active.mode}
          </div>
          <h3 style={{ fontSize: "1.5rem", marginBottom: "0.75rem" }}>{active.headline}</h3>
          <p style={{ margin: 0 }}>{active.explanation}</p>
        </div>
        <div className="ek-span-5">
          <div
            style={{
              background: "#0f1518",
              border: "1px solid var(--ek-obsidian-rule)",
              borderRadius: "6px",
              padding: "1.15rem",
            }}
          >
            <div style={{ fontSize: "0.74rem", textTransform: "uppercase", color: "#7ed3b2", fontWeight: 600 }}>
              Mechanism &amp; Control Discipline
            </div>
            <p style={{ margin: "0.4rem 0 0", color: "#f3f5f4", fontSize: "0.95rem" }}>
              {active.allocation}
            </p>
            <div style={{ marginTop: "0.9rem", fontSize: "0.82rem", color: "#b7c4c2", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <ArrowRight size={14} color="#7ed3b2" aria-hidden="true" />
              <span>Continuous loop: outputs tighten future planning accuracy</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
