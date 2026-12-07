"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

type ProductViewKey = "plan" | "perform" | "economics";

const VIEWS: Record<
  ProductViewKey,
  {
    label: string;
    windowTitle: string;
    windowMeta: string;
    kpis: readonly { label: string; value: string; delta: string }[];
    rows: readonly { item: string; col1: string; col2: string; badge: string }[];
    lensTitle: string;
    lensMetric: string;
    lensNote: string;
  }
> = {
  plan: {
    label: "Plan delivery",
    windowTitle: "Pulse · Weekly Capacity & Shift Plan",
    windowMeta: "Meridian Health · Denial Follow-up",
    kpis: [
      { label: "Forecast arrival", value: "6,840 u", delta: "+7.4% week-over-week" },
      { label: "Certified pool", value: "9 / 12 FTE", delta: "Claims SOP ready" },
      { label: "Residual gap", value: "155 u", delta: "Closed from 631" },
      { label: "Donor coverage", value: "103.6%", delta: "909 / 877 protected" },
    ],
    rows: [
      { item: "Denial Follow-up", col1: "2 flex + 1h OT", col2: "+476 capacity units", badge: "Covered" },
      { item: "Claims Intake South", col1: "Donor queue", col2: "32u buffer preserved", badge: "Protected" },
      { item: "Appeals Desk North", col1: "16:00 filing rule", col2: "Excluded from transfers", badge: "Held" },
    ],
    lensTitle: "Donor Protection Rule",
    lensMetric: "909 u vs 877 u minimum",
    lensNote: "Transfer automatically caps before donor SLA headroom crosses 102%.",
  },
  perform: {
    label: "Manage performance",
    windowTitle: "Pulse · Queue Attainment & Quality Audits",
    windowMeta: "Live Operational Health",
    kpis: [
      { label: "Queue SLA attainment", value: "97.8%", delta: "+3.2 pts vs prior shift" },
      { label: "First-pass QA pass", value: "98.1%", delta: "148 packets audited" },
      { label: "Effective readiness", value: "91.4%", delta: "Synced from audit scores" },
      { label: "Escalated exceptions", value: "2 cases", delta: "Senior lead queue" },
    ],
    rows: [
      { item: "Payer CARC Validation", col1: "Target 97.5%", col2: "Actual 98.4%", badge: "On target" },
      { item: "EOB Documentation Check", col1: "448 cleared", col2: "28 assisted steps", badge: "Logged" },
      { item: "Coaching Assignment", col1: "2 team members", col2: "Appeals rule module", badge: "Queued" },
    ],
    lensTitle: "Quality-Linked Skill Index",
    lensMetric: "98.1% sample accuracy",
    lensNote: "Passed audits lift operator readiness immediately inside future scheduling.",
  },
  economics: {
    label: "Improve economics",
    windowTitle: "Pulse · Engagement Margin & Contract Mix",
    windowMeta: "Commercial Sensitivity View",
    kpis: [
      { label: "Intervention cost", value: "$3,344", delta: "Actuals tracking −10.9%" },
      { label: "Fixed-retainer lift", value: "+40%", delta: "25 -> 35 contribution" },
      { label: "Staffing-billed delta", value: "−40%", delta: "25 -> 15 if hours drop" },
      { label: "Account margin floor", value: "26.4%", delta: "Above 24.0% threshold" },
    ],
    rows: [
      { item: "Outcome Retainer A", col1: "Cost 75 -> 65", col2: "Revenue holds 100", badge: "+10 contribution" },
      { item: "Shared Gainshare B", col1: "50 / 50 efficiency", col2: "Margin 28.2%", badge: "Balanced" },
      { item: "FTE-Billed Account C", col1: "Billed hours fall", col2: "Revenue 100 -> 80", badge: "Reprice review" },
    ],
    lensTitle: "Contract Term Comparison",
    lensMetric: "$35 vs $15 contribution",
    lensNote: "Reveals when efficiency gains strengthen profitability versus shrink invoices.",
  },
};

export function PulseProductShowcase() {
  const [selected, setSelected] = useState<ProductViewKey>("plan");
  const view = VIEWS[selected];

  return (
    <div className="ek-pulse-chapter">
      {/* Left: Editorial copy + crisp product-view selectors */}
      <div>
        <span className="ek-eyebrow-txt">Ekarvo Pulse</span>
        <h2>Know what you can deliver before you commit.</h2>
        <p style={{ color: "#52645A", maxWidth: "36ch" }}>
          Bring demand, capacity, skills, service commitments and commercial performance into the same decision.
        </p>

        <div className="ek-view-selectors" role="tablist" aria-label="Select Pulse workspace view">
          {(["plan", "perform", "economics"] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={selected === key}
              className="ek-view-selector"
              onClick={() => setSelected(key)}
            >
              <span>{VIEWS[key].label}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ))}
        </div>

        <Link className="ed-link" href="/landing/products/operations-os">
          Explore Pulse <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {/* Right: Wide authentic Pulse product interface (~900px) with enlarged foreground detail */}
      <div className="ek-pulse-stage-wrap">
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 8,
            border: "1px solid #CFD9D3",
            boxShadow: "0 24px 60px rgba(16, 47, 41, 0.08)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "0.75rem 1.15rem",
              background: "#F6F8F7",
              borderBottom: "1px solid #E2EAE5",
            }}
          >
            <strong style={{ fontSize: "0.88rem", color: "#102F29" }}>
              {view.windowTitle}
            </strong>
            <span style={{ fontSize: "0.8rem", color: "#52645A" }}>
              {view.windowMeta}
            </span>
          </div>

          <div style={{ padding: "1.2rem", display: "grid", gap: "1rem" }}>
            <div className="ek-metric-4">
              {view.kpis.map((kpi, idx) => (
                <div
                  key={kpi.label}
                  style={{
                    padding: "0.75rem",
                    borderRadius: 6,
                    background: idx === 1 ? "#E9F4EE" : "#F6F8F6",
                    border: "1px solid #DFEAE3",
                  }}
                >
                  <div style={{ fontSize: "0.74rem", color: "#52645A" }}>{kpi.label}</div>
                  <div
                    style={{
                      fontSize: "1.26rem",
                      fontWeight: 700,
                      color: "#102F29",
                      marginTop: "0.15rem",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {kpi.value}
                  </div>
                  <div style={{ fontSize: "0.76rem", color: "#176B61", fontWeight: 600 }}>
                    {kpi.delta}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ borderRadius: 6, border: "1px solid #DFEAE3", overflow: "hidden" }}>
              {view.rows.map((row, idx) => (
                <div
                  key={row.item}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1.2fr 1fr 1fr auto",
                    gap: "0.75rem",
                    alignItems: "center",
                    padding: "0.7rem 0.9rem",
                    fontSize: "0.88rem",
                    background: idx % 2 === 0 ? "#FAFBF9" : "#FFFFFF",
                    borderTop: idx > 0 ? "1px solid #E8EFEA" : undefined,
                  }}
                >
                  <strong style={{ color: "#102F29" }}>{row.item}</strong>
                  <span style={{ color: "#52645A" }}>{row.col1}</span>
                  <span style={{ color: "#102F29", fontWeight: 600 }}>{row.col2}</span>
                  <span
                    style={{
                      fontSize: "0.76rem",
                      fontWeight: 650,
                      padding: "0.22rem 0.5rem",
                      borderRadius: 4,
                      background: "#E3F2EC",
                      color: "#102F29",
                    }}
                  >
                    {row.badge}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Selectively enlarged foreground interface callout */}
        <div className="ek-pulse-detail-lens" aria-live="polite">
          <div style={{ fontSize: "0.76rem", color: "#B9DCCE", fontWeight: 600 }}>
            {view.lensTitle}
          </div>
          <div style={{ fontSize: "1.28rem", fontWeight: 700, color: "#FFFFFF", marginTop: "0.2rem" }}>
            {view.lensMetric}
          </div>
          <p style={{ margin: "0.35rem 0 0", fontSize: "0.86rem", color: "#DCEAE3", lineHeight: 1.45 }}>
            {view.lensNote}
          </p>
        </div>
      </div>
    </div>
  );
}
