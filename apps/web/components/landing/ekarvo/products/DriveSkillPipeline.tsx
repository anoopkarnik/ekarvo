"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";

const PIPELINE_STEPS = [
  {
    id: "knowledge",
    step: "01",
    label: "Enterprise Knowledge & SOPs",
    input: "Client handbooks, escalation rules, payer exception matrices",
    output: "Structured policy constraints & acceptance checks",
    mechanism: "Authoring & Policy Extraction",
    note: "Capture operating procedures once rather than duplicating scripts across teams.",
  },
  {
    id: "skill",
    step: "02",
    label: "Reusable Expertise",
    input: "Versioned operational skill definition (`skill.prior-auth-triage`)",
    output: "Portability across queues, centers & client contracts",
    mechanism: "Skill Registry",
    note: "Expertise stays inspectable and maintainable as client SLAs evolve.",
  },
  {
    id: "context",
    step: "03",
    label: "Relevant Business Context",
    input: "Live ticket payload, cutoff urgency, worker accreditation & customer tier",
    output: "Grounded execution plan inside active tenant bounds",
    mechanism: "Context Engineering Engine",
    note: "Selects context needed for the step while hiding out-of-scope records.",
  },
  {
    id: "method",
    step: "04",
    label: "Execution Mechanism",
    input: "Task determinism score, target system reliability & authority cap",
    output: "Deterministic API call, browser/desktop runner, or human decision",
    mechanism: "Deterministic + AI + Human Routing",
    note: "AI reasons only where ambiguity requires it; settled math & lookups stay deterministic.",
  },
  {
    id: "verified",
    step: "05",
    label: "Verified Outcome",
    input: "Target system receipt compared against Outcome Contract rules",
    output: "Verified closure or named exception routed to owner",
    mechanism: "Evidence Assurance Gate",
    note: "Feeds realized timing and exception rates back to refine future planning.",
  },
] as const;

export function DriveSkillPipeline() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = PIPELINE_STEPS[selectedIdx] ?? PIPELINE_STEPS[0]!;

  return (
    <div className="ek-panel" style={{ padding: "1.75rem" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: "0.6rem",
          marginBottom: "1.75rem",
        }}
        role="group"
        aria-label="Skill-first execution pipeline"
      >
        {PIPELINE_STEPS.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            className="ek-tab-btn"
            aria-pressed={idx === selectedIdx}
            onClick={() => setSelectedIdx(idx)}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: "0.25rem",
              padding: "0.85rem",
            }}
          >
            <span style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.72rem", opacity: 0.78 }}>
              STEP {item.step}
            </span>
            <span style={{ fontSize: "0.9rem", fontWeight: 600 }}>{item.label}</span>
          </button>
        ))}
      </div>

      <div
        className="ek-grid-12"
        style={{
          borderTop: "1px solid var(--ek-rule)",
          paddingTop: "1.5rem",
          alignItems: "center",
        }}
      >
        <div className="ek-span-7">
          <div className="ek-spec-label" style={{ marginBottom: "0.4rem" }}>
            {current.mechanism}
          </div>
          <h3 style={{ fontSize: "1.45rem", marginBottom: "0.65rem" }}>{current.label}</h3>
          <p style={{ marginBottom: "1rem" }}>{current.note}</p>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.86rem", color: "#0f5c57", fontWeight: 500 }}>
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>Controlled execution preview</span>
          </div>
        </div>

        <div className="ek-span-5">
          <div
            style={{
              background: "#f7f6f2",
              border: "1px solid var(--ek-rule)",
              borderRadius: "6px",
              padding: "1.1rem",
              display: "grid",
              gap: "0.85rem",
            }}
          >
            <div>
              <div style={{ fontSize: "0.72rem", textTransform: "uppercase", color: "#444c54", fontWeight: 600 }}>
                Receives
              </div>
              <div style={{ fontSize: "0.9rem", color: "#121619", marginTop: "0.2rem" }}>
                {current.input}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#0f5c57" }}>
              <ArrowRight size={14} aria-hidden="true" />
              <span style={{ fontSize: "0.78rem", fontWeight: 600 }}>Produces</span>
            </div>
            <div>
              <div style={{ fontSize: "0.9rem", color: "#121619", fontWeight: 500 }}>
                {current.output}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
