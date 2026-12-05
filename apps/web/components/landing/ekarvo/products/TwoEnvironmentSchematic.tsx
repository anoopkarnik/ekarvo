"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";

type ScenarioId = "surge" | "leave" | "exception";

const SCENARIOS: Record<
  ScenarioId,
  {
    readonly label: string;
    readonly pulseQueue: string;
    readonly pulseSignal: string;
    readonly pulseMetricA: { label: string; value: string };
    readonly pulseMetricB: { label: string; value: string };
    readonly pulseDecision: string;
    readonly bridgeLabel: string;
    readonly driveSkill: string;
    readonly driveMethod: string;
    readonly driveAuthority: string;
    readonly driveMetricA: { label: string; value: string };
    readonly driveMetricB: { label: string; value: string };
    readonly driveOutcome: string;
    readonly feedbackLoop: string;
  }
> = {
  surge: {
    label: "1. Priority intake surge",
    pulseQueue: "Claims Adjudication · Bengaluru Practice",
    pulseSignal: "+1,420 priority arrivals above weekly commitment",
    pulseMetricA: { label: "Projected Deficit", value: "-118 hrs" },
    pulseMetricB: { label: "Protected SLA Value", value: "₹31.4L at risk" },
    pulseDecision: "Approve cross-skill rebalance (+120 hrs from Tier-2 buffer)",
    bridgeLabel: "Approved Spec",
    driveSkill: "skill.claims-surge-reallocation",
    driveMethod: "Deterministic roster rules + supervisor notification",
    driveAuthority: "Practice Lead sign-off required above 80 hrs",
    driveMetricA: { label: "Allocation Ceiling", value: "120 hrs max" },
    driveMetricB: { label: "Escalation Owner", value: "Practice Lead" },
    driveOutcome: "Verified · Backlog cleared 4h ahead of client cutoff",
    feedbackLoop: "Calibrates Tier-2 buffer yield for subsequent peak windows",
  },
  leave: {
    label: "2. Overlapping leave collision",
    pulseQueue: "Prior Auth Support · Hyderabad Hub",
    pulseSignal: "14 concurrent leave requests overlap split-shift coverage",
    pulseMetricA: { label: "Deduplicated Net Leave", value: "196 true hrs" },
    pulseMetricB: { label: "Avoided Over-Hiring", value: "64 phantom hrs saved" },
    pulseDecision: "Reassign 4 multi-skilled senior associates without overtime",
    bridgeLabel: "Roster Sync",
    driveSkill: "skill.shift-continuity-sync",
    driveMethod: "API roster update + Queue Lead confirmation gate",
    driveAuthority: "Operations Manager cap · zero overtime permitted",
    driveMetricA: { label: "Overtime Budget", value: "0 hrs allowed" },
    driveMetricB: { label: "Audit Trail", value: "100% receipted" },
    driveOutcome: "Verified · Cutoff maintained at 98.4% SLA adherence",
    feedbackLoop: "Updates leave overlap resilience weights in capacity model",
  },
  exception: {
    label: "3. Unmatched evidence gate",
    pulseQueue: "Provider Enrollment · Pune Delivery Center",
    pulseSignal: "3 records missing upstream payer confirmation receipt",
    pulseMetricA: { label: "Completion Status", value: "Held at 97%" },
    pulseMetricB: { label: "Policy Violation Risk", value: "0 premature closes" },
    pulseDecision: "Hold close; route unmatched exception to Outcome Reviewer",
    bridgeLabel: "Exception Gate",
    driveSkill: "skill.payer-evidence-verification",
    driveMethod: "Document extraction check + mandatory human review",
    driveAuthority: "Independent Outcome Reviewer (requester blocked)",
    driveMetricA: { label: "Held Records", value: "3 awaiting proof" },
    driveMetricB: { label: "Dual-Control", value: "Requester blocked" },
    driveOutcome: "Held safely · Completed work != Verified closure",
    feedbackLoop: "Records exception taxonomy to harden intake validation",
  },
};

export function TwoEnvironmentSchematic() {
  const [activeId, setActiveId] = useState<ScenarioId>("surge");
  const s = SCENARIOS[activeId];

  return (
    <div
      className="ek-panel"
      style={{ padding: "1.5rem", background: "#ffffff" }}
      aria-label="Connected Pulse and Drive operating diagram"
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          borderBottom: "1px solid var(--ek-rule)",
          paddingBottom: "1rem",
          marginBottom: "1.25rem",
        }}
        role="group"
        aria-label="Operational scenario selector"
      >
        {(Object.keys(SCENARIOS) as ScenarioId[]).map((key) => (
          <button
            key={key}
            type="button"
            className="ek-tab-btn"
            aria-pressed={activeId === key}
            onClick={() => setActiveId(key)}
          >
            {SCENARIOS[key].label}
          </button>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
          gap: "1rem",
          alignItems: "stretch",
        }}
        className="ek-schematic-split"
      >
        {/* Environment 1: Ekarvo Pulse */}
        <div
          style={{
            border: "1px solid #d7d4cb",
            borderRadius: "6px",
            padding: "1.15rem",
            background: "#f7f6f2",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
            <span className="ek-spec-label">Ekarvo Pulse · Intelligence</span>
            <span style={{ fontSize: "0.75rem", color: "#444c54" }}>Detect &amp; Model</span>
          </div>
          <p style={{ margin: 0, fontSize: "0.9rem", fontWeight: 600, color: "#121619" }}>
            {s.pulseQueue}
          </p>
          <p style={{ margin: 0, fontSize: "0.875rem", color: "#444c54" }}>
            {s.pulseSignal}
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "0.65rem",
              borderTop: "1px solid #d7d4cb",
              paddingTop: "0.75rem",
            }}
          >
            <div>
              <div style={{ fontSize: "0.72rem", color: "#444c54" }}>{s.pulseMetricA.label}</div>
              <div className="ek-tabular" style={{ fontSize: "1.05rem", fontWeight: 600, color: "#121619" }}>
                {s.pulseMetricA.value}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "0.72rem", color: "#444c54" }}>{s.pulseMetricB.label}</div>
              <div className="ek-tabular" style={{ fontSize: "1.05rem", fontWeight: 600, color: "#0f5c57" }}>
                {s.pulseMetricB.value}
              </div>
            </div>
          </div>
          <div
            style={{
              marginTop: "auto",
              padding: "0.65rem 0.75rem",
              background: "#ffffff",
              border: "1px solid #d7d4cb",
              borderRadius: "4px",
              fontSize: "0.825rem",
              color: "#121619",
            }}
          >
            <strong>Recommended Response:</strong> {s.pulseDecision}
          </div>
        </div>

        {/* Center Connection */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            gap: "0.45rem",
            paddingInline: "0.25rem",
            minWidth: "96px",
            textAlign: "center",
          }}
          className="ek-schematic-bridge"
          aria-hidden="true"
        >
          <span
            style={{
              fontSize: "0.68rem",
              fontWeight: 600,
              color: "#0f5c57",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              lineHeight: 1.25,
            }}
          >
            {s.bridgeLabel}
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "32px",
              height: "32px",
              borderRadius: "999px",
              background: "#e3f0eb",
              color: "#0f5c57",
            }}
          >
            <ArrowRight size={16} />
          </span>
        </div>

        {/* Environment 2: Ekarvo Drive */}
        <div
          style={{
            border: "1px solid #283339",
            borderRadius: "6px",
            padding: "1.15rem",
            background: "#0f1518",
            color: "#f3f5f4",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
            <span className="ek-spec-label" style={{ color: "#7ed3b2" }}>
              Ekarvo Drive · Execution
            </span>
            <span style={{ fontSize: "0.75rem", color: "#b7c4c2" }}>Governed Action</span>
          </div>
          <div style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.82rem", color: "#7ed3b2" }}>
            {s.driveSkill}
          </div>
          <div style={{ fontSize: "0.85rem", color: "#d4dedc" }}>
            <strong style={{ color: "#ffffff" }}>Method:</strong> {s.driveMethod}
          </div>
          <div style={{ fontSize: "0.85rem", color: "#d4dedc", display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <ShieldCheck size={15} color="#7ed3b2" aria-hidden="true" />
            <span>{s.driveAuthority}</span>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "0.65rem",
              borderTop: "1px solid #283339",
              paddingTop: "0.75rem",
            }}
          >
            <div>
              <div style={{ fontSize: "0.72rem", color: "#b7c4c2" }}>{s.driveMetricA.label}</div>
              <div className="ek-tabular" style={{ fontSize: "1.02rem", fontWeight: 600, color: "#ffffff" }}>
                {s.driveMetricA.value}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "0.72rem", color: "#b7c4c2" }}>{s.driveMetricB.label}</div>
              <div className="ek-tabular" style={{ fontSize: "1.02rem", fontWeight: 600, color: "#7ed3b2" }}>
                {s.driveMetricB.value}
              </div>
            </div>
          </div>
          <div
            style={{
              marginTop: "auto",
              padding: "0.65rem 0.75rem",
              background: "#161e22",
              border: "1px solid #283339",
              borderRadius: "4px",
              fontSize: "0.825rem",
              color: "#f3f5f4",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            {activeId === "exception" ? (
              <AlertTriangle size={15} color="#f59e0b" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={15} color="#7ed3b2" aria-hidden="true" />
            )}
            <span>{s.driveOutcome}</span>
          </div>
        </div>
      </div>

      {/* Closed Verification Feedback Strip */}
      <div
        style={{
          marginTop: "1rem",
          padding: "0.7rem 1rem",
          background: "#e3f0eb",
          borderRadius: "6px",
          fontSize: "0.85rem",
          color: "#0b3b36",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: "0.5rem",
        }}
      >
        <span>
          <strong>Outcome feedback loop:</strong> {s.feedbackLoop}
        </span>
        <span style={{ fontWeight: 600 }}>Illustrative sanitized workflow</span>
      </div>

      <style>{`
        @media (max-width: 820px) {
          .ek-schematic-split { grid-template-columns: 1fr !important; }
          .ek-schematic-bridge { flex-direction: row !important; justify-content: flex-start !important; padding: 0.25rem 0 !important; }
          .ek-schematic-bridge span { writing-mode: horizontal-tb !important; transform: none !important; }
        }
      `}</style>
    </div>
  );
}
