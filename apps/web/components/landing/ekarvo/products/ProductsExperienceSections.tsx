"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

const DISRUPTION_STAGES = [
  {
    id: "surge",
    step: "01",
    title: "Unplanned arrival surge enters intake",
    actor: "Client Operations Feed · Morning Cutoff",
    summary:
      "A healthcare payer sends 1,800 supplemental prior-authorization cases due within 24 hours across two queues.",
    state: [
      ["Incoming Backlog", "4,240 cases (+74%)"],
      ["Rostered Headcount", "46 specialists on shift"],
      ["Unmitigated SLA Gap", "-142 productive hours"],
    ],
    control: "Spreadsheets would miss cross-queue skill eligibility and leave overlap.",
  },
  {
    id: "isolate",
    step: "02",
    title: "Pulse isolates qualified net capacity",
    actor: "Ekarvo Pulse · Plan & Deliver",
    summary:
      "Pulse filters workers holding active payer accreditation and deduplicates overlapping approved leaves across shifts.",
    state: [
      ["Accredited Buffer Pool", "14 cross-skilled FTEs"],
      ["True Deduplicated Leave", "48 hrs (not 72 hrs raw)"],
      ["Verified Net Gap", "-78 hours"],
    ],
    control: "Deterministic capacity calculations eliminate phantom deficits before spend.",
  },
  {
    id: "compare",
    step: "03",
    title: "Evaluate recovery options against margin",
    actor: "Ekarvo Pulse · Economics & Assure",
    summary:
      "Leadership compares overtime extension vs. partial reallocation from lower-urgency reconciliation queues.",
    state: [
      ["Option A (Overtime)", "+$6.8k cost · 97.1% SLA"],
      ["Option B (Hybrid Rebalance)", "+$1.9k cost · 99.0% SLA"],
      ["Donor Queue Impact", "Reconciliation stays within 48h buffer"],
    ],
    control: "Cost-to-serve and SLA penalty exposure appear alongside service levels.",
  },
  {
    id: "execute",
    step: "04",
    title: "Drive applies captured operating expertise",
    actor: "Ekarvo Drive · Governed Execution",
    summary:
      "Upon Practice Lead sign-off, Drive activates the approved shift reallocation skill, routes pre-check packets via API, and keeps human escalations in the supervisor inbox.",
    state: [
      ["Execution Mechanism", "Roster API + Case Routing Rules"],
      ["AI Assistance", "Document triage & exception tagging"],
      ["Human Authority", "Practice Lead approved exact 80h ceiling"],
    ],
    control: "Predictable routing uses deterministic APIs; ambiguity routes to a named owner.",
  },
  {
    id: "verify",
    step: "05",
    title: "Independent evidence verifies closure",
    actor: "Outcome Reviewer · Close & Learn",
    summary:
      "A separate Outcome Reviewer inspects source queue completion receipts before marking recovery verified—updating baseline throughput norms.",
    state: [
      ["Self-Verification Guard", "Action owner blocked from sign-off"],
      ["SLA Adherence Achieved", "99.1% prior to cutoff"],
      ["Baseline Update", "Calibration feeds next-week forecast"],
    ],
    control: "Completed status never overrides verified business completion.",
  },
] as const;

const CAPABILITY_LANDSCAPE = [
  {
    id: "intel",
    need: "Operating intelligence",
    summary:
      "Connect intake forecasts, skill readiness, queue slippage, and margin impact in one relational baseline rather than disconnected BI dashboards.",
    mechanisms: ["Multi-horizon demand forecasting", "Overlap-safe capacity & leave math", "Portfolio SLA & revenue exposure tracking"],
    destination: "/landing/products/operations-os",
  },
  {
    id: "knowledge",
    need: "Enterprise knowledge",
    summary:
      "Capture client-specific SOPs, escalation rules, exception taxonomies, and compliance checks once—stored as versioned, inspectable expertise.",
    mechanisms: ["Reusable operational playbooks", "Contract SLA & pricing rules", "Exception resolution criteria"],
    destination: "/landing/products/autonomous-execution",
  },
  {
    id: "collab",
    need: "Human–AI collaboration",
    summary:
      "Route ambiguous judgments and high-consequence exceptions to the exact accredited person while deterministic work clears automatically.",
    mechanisms: ["Approval Decision Inbox", "Duty-separated verification", "Supervisory coaching triggers"],
    destination: "/landing/approach",
  },
  {
    id: "execution",
    need: "Workflow execution",
    summary:
      "Select the most reliable execution mechanism per task—API calls, structured browser/desktop workflows, or human queues—inside explicit ceilings.",
    mechanisms: ["Bounded execution contracts", "Web & desktop task runners", "Fallback escalation state machines"],
    destination: "/landing/products/autonomous-execution",
  },
  {
    id: "comms",
    need: "Intelligent communication",
    summary:
      "Support high-volume voice and unstructured document channels inside service workflows as integrated platform capabilities rather than standalone bots.",
    mechanisms: ["Voice AI handling", "Accent translation & speech enhancement", "Document intelligence extraction"],
    destination: "/landing/platform",
  },
  {
    id: "connectivity",
    need: "Enterprise connectivity",
    summary:
      "Operate cleanly alongside existing ticketing, ERP, HRMS, and payer portals without rip-and-replace migration programs.",
    mechanisms: ["Scoped REST & webhook adapters", "Structured CSV / ledger ingestion", "Idempotent state synchronization"],
    destination: "/landing/platform",
  },
  {
    id: "governance",
    need: "Governance and assurance",
    summary:
      "Protect enterprise accountability with role grants, financial attestation separation, immutable transition trails, and synthetic demo isolation.",
    mechanisms: ["Role- & queue-scoped RBAC", "Finance Controller vs Outcome Reviewer split", "Evidence-linked completion receipts"],
    destination: "/landing/trust",
  },
] as const;

export function DisruptionWalkthrough() {
  const [stageIdx, setStageIdx] = useState(0);
  const current = DISRUPTION_STAGES[stageIdx] ?? DISRUPTION_STAGES[0]!;

  return (
    <div className="ek-grid-12" style={{ alignItems: "stretch" }}>
      <div className="ek-span-5" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {DISRUPTION_STAGES.map((stage, idx) => (
          <button
            key={stage.id}
            type="button"
            className="ek-tab-btn"
            aria-pressed={stageIdx === idx}
            onClick={() => setStageIdx(idx)}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
              padding: "0.85rem 1rem",
            }}
          >
            <span>
              <span style={{ fontFamily: "ui-monospace, monospace", opacity: 0.72, marginRight: "0.65rem" }}>
                {stage.step}
              </span>
              {stage.title}
            </span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        ))}
      </div>

      <div className="ek-span-7">
        <div
          className="ek-panel"
          style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "1.5rem" }}
        >
          <div>
            <p className="ek-spec-label" style={{ margin: "0 0 0.5rem" }}>
              STAGE {current.step} · {current.actor}
            </p>
            <h3 style={{ fontSize: "1.4rem", marginBottom: "0.75rem" }}>{current.title}</h3>
            <p style={{ margin: 0 }}>{current.summary}</p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: "1rem",
              borderTop: "1px solid var(--ek-obsidian-rule)",
              borderBottom: "1px solid var(--ek-obsidian-rule)",
              paddingBlock: "1.15rem",
            }}
          >
            {current.state.map(([label, val]) => (
              <div key={label}>
                <div style={{ fontSize: "0.76rem", opacity: 0.78 }}>{label}</div>
                <div className="ek-tabular" style={{ fontSize: "1rem", fontWeight: 600, marginTop: "0.25rem", color: "#ffffff" }}>
                  {val}
                </div>
              </div>
            ))}
          </div>

          <p style={{ margin: 0, fontSize: "0.9rem" }}>
            <strong style={{ color: "#7ed3b2" }}>Why this matters:</strong> {current.control}
          </p>
        </div>
      </div>
    </div>
  );
}

export function CapabilityLandscape() {
  const [selectedId, setSelectedId] = useState<string>(CAPABILITY_LANDSCAPE[0].id);
  const active =
    CAPABILITY_LANDSCAPE.find((item) => item.id === selectedId) ?? CAPABILITY_LANDSCAPE[0];

  return (
    <div className="ek-grid-12" style={{ alignItems: "start" }}>
      <div className="ek-span-5" role="group" aria-label="Enterprise capability needs">
        {CAPABILITY_LANDSCAPE.map((item) => {
          const isSelected = item.id === active.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              aria-pressed={isSelected}
              style={{
                width: "100%",
                minHeight: "52px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0.85rem 1rem",
                background: isSelected ? "#ffffff" : "transparent",
                border: "0",
                borderBottom: "1px solid var(--ek-rule)",
                borderLeft: isSelected ? "3px solid var(--ek-teal)" : "3px solid transparent",
                color: isSelected ? "#0f5c57" : "#121619",
                fontWeight: isSelected ? 600 : 500,
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <span>{item.need}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <div className="ek-span-7">
        <div className="ek-panel" role="region" aria-label="Capability mechanism detail">
          <p className="ek-spec-label" style={{ margin: "0 0 0.6rem" }}>
            ENTERPRISE NEED
          </p>
          <h3 style={{ fontSize: "1.5rem", marginBottom: "0.9rem" }}>{active.need}</h3>
          <p style={{ marginBottom: "1.5rem" }}>{active.summary}</p>
          <p className="ek-spec-label" style={{ margin: "0 0 0.75rem" }}>
            SUPPORTING PLATFORM MECHANISMS
          </p>
          <ul style={{ listStyle: "none", padding: 0, margin: "0 0 1.5rem", display: "grid", gap: "0.6rem" }}>
            {active.mechanisms.map((mech) => (
              <li key={mech} style={{ display: "flex", alignItems: "center", gap: "0.6rem", color: "#121619", fontSize: "0.95rem" }}>
                <Check size={16} color="#0f5c57" aria-hidden="true" />
                <span>{mech}</span>
              </li>
            ))}
          </ul>
          <Link className="product-link" href={active.destination}>
            See how this is structured <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
