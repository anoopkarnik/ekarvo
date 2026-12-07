"use client";

import { useState } from "react";
import { ProductWindow } from "./primitives";

type ObjectiveId = "capacity" | "quality" | "skills" | "economics";

const OBJECTIVES: readonly {
  id: ObjectiveId;
  label: string;
  suites: readonly { name: string; role: string }[];
  headline: string;
  decisionPrompt: string;
  metrics: readonly { label: string; value: string }[];
  rows: readonly { queue: string; detail: string; outcome: string }[];
}[] = [
  {
    id: "capacity",
    label: "Plan and allocate capacity",
    suites: [
      { name: "Plan", role: "Forecast arrival load and backlog exposure against cutoffs." },
      { name: "Deliver", role: "Allocate certified flex capacity without breaking donor queues." },
    ],
    headline: "Compare redeployment and overtime before releasing shift rosters.",
    decisionPrompt: "DEC-77 · Recover 476 units before 17:00 cutoff",
    metrics: [
      { label: "Baseline gap", value: "631u" },
      { label: "Modeled gap", value: "155u" },
      { label: "Donor headroom", value: "103.6%" },
      { label: "Incremental cost", value: "$3,344" },
    ],
    rows: [
      { queue: "Denial Follow-up", detail: "2 flex FTE + 1h OT", outcome: "+476u covered" },
      { queue: "Claims Intake South (Donor)", detail: "909u for 877u floor", outcome: "Protected" },
    ],
  },
  {
    id: "quality",
    label: "Protect service and quality",
    suites: [
      { name: "Perform", role: "Track throughput, SLA compliance and real-time queue aging." },
      { name: "Assure", role: "Audit completed work and hold uncertain receipts open." },
    ],
    headline: "Catch QA drift early so speed never degrades accepted quality.",
    decisionPrompt: "QA-19 · First-pass accuracy across 148 sampled claims",
    metrics: [
      { label: "Queue SLA met", value: "97.8%" },
      { label: "First-pass QA", value: "98.1%" },
      { label: "Rework delta", value: "−18%" },
      { label: "Held exceptions", value: "2 items" },
    ],
    rows: [
      { queue: "Payer CARC Verification", detail: "Sample audit + receipt", outcome: "98.4% pass" },
      { queue: "CARC Ambiguity Queue", detail: "Escalated to lead", outcome: "In review" },
    ],
  },
  {
    id: "skills",
    label: "Develop workforce expertise",
    suites: [
      { name: "Develop", role: "Pair QA defect patterns directly with targeted coaching." },
      { name: "Transform", role: "Model how human expertise and software tools split the flow." },
    ],
    headline: "Keep capability matrices honest by linking live audit results to readiness.",
    decisionPrompt: "DEV-08 · Upgrade 4 operators to SOP-04 readiness",
    metrics: [
      { label: "Certified pool", value: "9 / 12" },
      { label: "Readiness index", value: "91.4%" },
      { label: "Audit-linked skill", value: "+3.0 pts" },
      { label: "Flex unlock", value: "+190u" },
    ],
    rows: [
      { queue: "Payer Portal Drill", detail: "2 operators coached", outcome: "Ready next wk" },
      { queue: "Document Pre-check", detail: "Moved to Drive rule", outcome: "−22% manual" },
    ],
  },
  {
    id: "economics",
    label: "Improve commercial performance",
    suites: [
      { name: "Economics", role: "Model contribution across Staffing FTE, Fixed Retainer & Gainshare." },
    ],
    headline: "See how every operational move translates into gross margin and billing exposure.",
    decisionPrompt: "ECO-12 · Portfolio margin check across contract models",
    metrics: [
      { label: "Modeled margin", value: "26.4%" },
      { label: "Fixed-fee lift", value: "+40%" },
      { label: "Billed-FTE exposure", value: "−40%" },
      { label: "Actual vs plan", value: "−$364" },
    ],
    rows: [
      { queue: "Outcome Retainer A", detail: "Cost 75 → 65, rev 100", outcome: "+$10 contribution" },
      { queue: "FTE Staffing Account B", detail: "Billed hours trimmed", outcome: "Reprice needed" },
    ],
  },
] as const;

export function PulseObjectivesStage() {
  const [selectedId, setSelectedId] = useState<ObjectiveId>("capacity");
  const current = OBJECTIVES.find((o) => o.id === selectedId) ?? OBJECTIVES[0]!;

  return (
    <div style={{ display: "grid", gap: "1.35rem" }}>
      <div
        role="tablist"
        aria-label="Select customer objective"
        style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}
      >
        {OBJECTIVES.map((obj) => (
          <button
            key={obj.id}
            type="button"
            role="tab"
            aria-selected={obj.id === current.id}
            onClick={() => setSelectedId(obj.id)}
            style={{
              minHeight: 46,
              padding: "0.65rem 1rem",
              borderRadius: 6,
              border: `1.5px solid ${obj.id === current.id ? "#102F29" : "#9AB0A7"}`,
              background: obj.id === current.id ? "#102F29" : "#FFFFFF",
              color: obj.id === current.id ? "#FFFFFF" : "#102F29",
              fontWeight: 650,
              fontSize: "0.9rem",
              cursor: "pointer",
            }}
          >
            {obj.label}
          </button>
        ))}
      </div>

      <div
        className="ek-k-pulse-showcase-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.35fr) minmax(0, 0.9fr)",
          gap: "1.4rem",
          alignItems: "start",
        }}
      >
        <ProductWindow
          badge={`Pulse · ${current.suites.map((s) => s.name).join(" + ")}`}
          title={current.decisionPrompt}
          subtitle={current.headline}
          tone="light"
        >
          <div style={{ display: "grid", gap: "0.85rem" }}>
            <div className="ek-k-metric-4">
              {current.metrics.map((m, idx) => (
                <div
                  key={m.label}
                  style={{
                    padding: "0.65rem 0.7rem",
                    borderRadius: 5,
                    background: idx === 1 ? "#E2F0EA" : "#F5F7F4",
                    border: "1px solid #D5DDD8",
                  }}
                >
                  <div style={{ fontSize: "0.72rem", color: "#4E6259" }}>{m.label}</div>
                  <div
                    style={{
                      fontSize: "1.1rem",
                      fontWeight: 700,
                      color: "#102F29",
                      fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                    }}
                  >
                    {m.value}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ border: "1px solid #DCE3DF", borderRadius: 6, overflow: "hidden" }}>
              {current.rows.map((r, i) => (
                <div
                  key={r.queue}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1.2fr 1fr auto",
                    gap: "0.5rem",
                    padding: "0.65rem 0.8rem",
                    background: i % 2 === 0 ? "#FAFBF9" : "#FFFFFF",
                    borderTop: i > 0 ? "1px solid #E5ECE8" : undefined,
                    fontSize: "0.85rem",
                    alignItems: "center",
                  }}
                >
                  <strong style={{ color: "#102F29" }}>{r.queue}</strong>
                  <span style={{ color: "#4E6259" }}>{r.detail}</span>
                  <span style={{ fontWeight: 700, color: "#176B61" }}>{r.outcome}</span>
                </div>
              ))}
            </div>
          </div>
        </ProductWindow>

        <div style={{ display: "grid", gap: "0.85rem" }}>
          <span style={{ fontSize: "0.74rem", fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", color: "#176B61" }}>
            Mapped Pulse Suites
          </span>
          {current.suites.map((suite) => (
            <div
              key={suite.name}
              style={{
                padding: "0.95rem 1.05rem",
                borderRadius: 6,
                background: "#102F29",
                color: "#F3F1EB",
              }}
            >
              <strong style={{ fontSize: "1rem", color: "#B9DCCE", display: "block" }}>
                {suite.name}
              </strong>
              <span style={{ display: "block", fontSize: "0.88rem", marginTop: "0.25rem", color: "#E6EFEA" }}>
                {suite.role}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
