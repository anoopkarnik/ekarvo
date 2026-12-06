"use client";

import { useState } from "react";

type CapabilityId =
  | "plan"
  | "deliver"
  | "perform"
  | "assure"
  | "develop"
  | "economics"
  | "transform";

type SuiteChapter = {
  id: CapabilityId;
  navLabel: string;
  headline: string;
  description: string;
  windowTitle: string;
  cards: readonly { label: string; value: string; note: string }[];
  rows: readonly { item: string; colA: string; colB: string; badge: string }[];
};

const CHAPTERS: readonly SuiteChapter[] = [
  {
    id: "plan",
    navLabel: "Plan",
    headline: "Know what you can deliver.",
    description:
      "Evaluate incoming client commitments, arrival curves, leave and shrinkage together before releasing shift plans.",
    windowTitle: "Pulse · Demand & Capacity Planning",
    cards: [
      { label: "Forecast arrival", value: "6,840 u", note: "+476 added commitment" },
      { label: "Planned capacity", value: "6,685 u", note: "With +2 flex + 1h OT" },
      { label: "Residual gap", value: "155 u", note: "Closed from 631" },
      { label: "Donor buffer", value: "103.6%", note: "909 u vs 877 floor" },
    ],
    rows: [
      { item: "Denial Follow-up", colA: "Shift plan with +2 certified staff", colB: "476 u recovery modeled", tag: "Scheduled" },
      { item: "Claims Intake South", colA: "Donor floor locked at 102%", colB: "32 u headroom retained", tag: "Protected" },
      { item: "Appeals Desk North", colA: "16:00 filing deadline", colB: "Excluded from transfers", tag: "Locked" },
    ].map((r) => ({ item: r.item, colA: r.colA, colB: r.colB, badge: r.tag })),
  },
  {
    id: "deliver",
    navLabel: "Deliver",
    headline: "Keep commitments on track.",
    description:
      "Track real-time queue progress against same-day filing windows and shift capacity before bottlenecks breach customer SLAs.",
    windowTitle: "Pulse · Live Queue Delivery Control",
    cards: [
      { label: "Interval SLA pace", value: "97.8%", note: "+3.2 pts vs baseline" },
      { label: "Due before 17:00", value: "1,120 u", note: "965 cleared · 155 active" },
      { label: "Active pod staff", value: "11 FTE", note: "2 flex redeployed" },
      { label: "At-risk items", value: "14 u", note: "Routed to senior desk" },
    ],
    rows: [
      { item: "Payer Cutoff Batch A", colA: "Due 17:00 IST", colB: "98.4% cleared on pace", badge: "On track" },
      { item: "Priority Re-submissions", colA: "Due 15:30 IST", colB: "Assigned to certified pod", badge: "Active" },
      { item: "Holdover Escalations", colA: "Awaiting payer feed", colB: "Flagged cleanly", badge: "Tracked" },
    ],
  },
  {
    id: "perform",
    navLabel: "Perform",
    headline: "Understand how work gets done.",
    description:
      "Measure throughput, handle-time consistency and revision rates across teams without reducing oversight to raw keystroke surveillance.",
    windowTitle: "Pulse · Operational Performance Explorer",
    cards: [
      { label: "Completed yield", value: "448 u", note: "Shift target 430 u" },
      { label: "Median cycle time", value: "6.4 min", note: "−0.9 min with guided prefetch" },
      { label: "First-contact resolution", value: "94.2%", note: "+2.1 pts over prior week" },
      { label: "Reopened cases", value: "1.8%", note: "Below 3.0% ceiling" },
    ],
    rows: [
      { item: "Claims Adjudication Pod B", colA: "94.8% clean pass", colB: "Stable variance across intervals", badge: "Healthy" },
      { item: "Vendor Reconciliation Cohort", colA: "120 invoices cleared", colB: "1.4 hrs/day reclaimed", badge: "Strong" },
      { item: "Night Shift Transition", colA: "Zero unacknowledged handoffs", colB: "Receipt audit complete", badge: "Verified" },
    ],
  },
  {
    id: "assure",
    navLabel: "Assure",
    headline: "Make quality part of delivery.",
    description:
      "Embed inline QA sampling and error-pattern tracking into live queue flow so rework is stopped before delivery sign-off.",
    windowTitle: "Pulse · Quality Assurance & Sample Audits",
    cards: [
      { label: "Sample QA accuracy", value: "98.1%", note: "148 packets audited" },
      { label: "Rework exposure", value: "1.9%", note: "Within 2.5% tolerance" },
      { label: "CARC coding flags", value: "2 items", note: "Corrected prior to submit" },
      { label: "Receipt completeness", value: "99.3%", note: "1 exception held open" },
    ],
    rows: [
      { item: "CARC 16 Attachment Audit", colA: "48 / 48 matched EOB codes", colB: "Passed pre-submission gate", badge: "Passed" },
      { item: "High-Dollar Adjustment Gate", colA: "2 adjustments > ₹50,000", colB: "Held for supervisor sign-off", badge: "Held" },
      { item: "Missing Portal Confirmation", colA: "Claim #419 awaiting receipt", colB: "Excluded from completion total", badge: "Open" },
    ],
  },
  {
    id: "develop",
    navLabel: "Develop",
    headline: "Build the expertise your operation needs.",
    description:
      "Link audit findings directly to role readiness, targeted coaching modules and multi-queue cross-certification pipelines.",
    windowTitle: "Pulse · Workforce Skills & Readiness Matrix",
    cards: [
      { label: "Certified pool", value: "9 / 12 FTE", note: "Denial SOP v2.3 active" },
      { label: "Readiness index", value: "91.4%", note: "Synced with live QA audits" },
      { label: "In coaching", value: "2 staff", note: "Secondary payer rules" },
      { label: "Cross-queue flex", value: "+190 u", note: "Unlocked from readiness" },
    ],
    rows: [
      { item: "Denial SOP v2.3 Cohort", colA: "9 fully certified · 2 shadowing", colB: "Ready for peak coverage", badge: "Certified" },
      { item: "New-Hire Graduation Batch", colA: "Day 8 accuracy 96.4%", colB: "Cleared for supervised desk", badge: "On pace" },
      { item: "Cross-Skilled Appeals Bench", colA: "4 backup specialists", colB: "Protects donor SLA headroom", badge: "Ready" },
    ],
  },
  {
    id: "economics",
    navLabel: "Economics",
    headline: "See the economics behind every decision.",
    description:
      "Connect shift staffing choices, overtime costs and efficiency gains directly to client revenue and engagement margin.",
    windowTitle: "Pulse · Account Margin & Contract Modeling",
    cards: [
      { label: "Move cost", value: "₹2.8L", note: "Actuals −10.9% under budget" },
      { label: "Account margin", value: "26.4%", note: "Above 24.0% target floor" },
      { label: "Fixed-fee contribution", value: "+40%", note: "25 -> 35 contribution units" },
      { label: "FTE-billed sensitivity", value: "−40%", note: "25 -> 15 if billed hours drop" },
    ],
    rows: [
      { item: "Outcome Retainer A", colA: "Cost 75 -> 65 units", colB: "Revenue holds 100 · +10 lift", badge: "+40% lift" },
      { item: "Gainshare Renewal B", colA: "Shared efficiency split", colB: "Account margin holds 28.2%", badge: "Balanced" },
      { item: "Staffing-Billed Schedule C", colA: "Fewer billed hours lower top-line", colB: "Flags renewal repricing", badge: "Review" },
    ],
  },
  {
    id: "transform",
    navLabel: "Transform",
    headline: "Find better ways to deliver.",
    description:
      "Identify repetitive manual lookups inside queues and graduate verified rules into guided software execution.",
    windowTitle: "Pulse · Work Redesign & Automation Readiness",
    cards: [
      { label: "Repetitive lookups", value: "38%", note: "Eligible for Drive execution" },
      { label: "Time reclaimed", value: "1.4 hr/day", note: "Per certified specialist" },
      { label: "Standardized rules", value: "12 active", note: "Documented & tested in Drive" },
      { label: "Human review rate", value: "8%", note: "Focused on judgment edge cases" },
    ],
    rows: [
      { item: "Payer Status Pre-Fetch", colA: "Moved from manual portal checks", colB: "Verified receipt rate 99.1%", badge: "Adopted" },
      { item: "Three-Way PO Validation", colA: "Tolerance rules standardized", colB: "Exceptions routed cleanly", badge: "Active" },
      { item: "Ambiguous Denial Appeals", colA: "Retained with Senior Specialists", colB: "Guided evidence panel added", badge: "Human-led" },
    ],
  },
] as const;

export function PulseWorkspaceChapters() {
  const [activeId, setActiveId] = useState<CapabilityId>("plan");
  const current = CHAPTERS.find((c) => c.id === activeId) ?? CHAPTERS[0]!;

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      {/* Sticky horizontally scrollable capability navigation: Plan | Deliver | Perform | Assure | Develop | Economics | Transform */}
      <div className="ek-sticky-subnav">
        <div
          role="tablist"
          aria-label="Pulse capability suites"
          style={{ display: "flex", gap: "0.45rem", minWidth: "max-content" }}
        >
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={ch.id === current.id}
              className="ek-seg-btn ek-seg-btn--light"
              onClick={() => setActiveId(ch.id)}
            >
              {ch.navLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Single Large 1,280 x 650 Product Stage (300px Copy Left | ~940px Product Window Right) */}
      <div
        key={current.id}
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(250px, 300px) minmax(0, 1fr)",
          gap: "clamp(1.75rem, 3.5vw, 3.25rem)",
          alignItems: "center",
          minHeight: 500,
          animation: "ek-pulse-slide-in 420ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="ek-split-exhibit"
      >
        {/* Left 300px copy */}
        <div style={{ display: "grid", gap: "0.85rem", alignContent: "start" }}>
          <span className="ek-eyebrow-txt" style={{ marginBottom: 0 }}>
            Pulse · {current.navLabel}
          </span>
          <h2 style={{ fontSize: "clamp(1.85rem, 2.9vw, 2.6rem)", margin: 0 }}>
            {current.headline}
          </h2>
          <p style={{ margin: 0, color: "#52645A", fontSize: "1.0625rem" }}>
            {current.description}
          </p>
        </div>

        {/* Right ~940px authentic Pulse workspace */}
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 10,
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
              padding: "0.8rem 1.2rem",
              background: "#F6F8F7",
              borderBottom: "1px solid #E2EAE5",
            }}
          >
            <strong style={{ fontSize: "0.9375rem", color: "#102F29" }}>
              {current.windowTitle}
            </strong>
            <span style={{ fontSize: "0.8125rem", color: "#176B61", fontWeight: 650 }}>
              {current.navLabel} workspace
            </span>
          </div>

          <div style={{ padding: "1.25rem", display: "grid", gap: "1rem" }}>
            <div className="ek-metric-4">
              {current.cards.map((kpi, idx) => (
                <div
                  key={kpi.label}
                  style={{
                    padding: "0.78rem",
                    borderRadius: 6,
                    background: idx === 0 ? "#EAF4EF" : "#F7F9F8",
                    border: "1px solid #DCE5DF",
                  }}
                >
                  <div style={{ fontSize: "0.8125rem", color: "#52645A" }}>{kpi.label}</div>
                  <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "#102F29", fontVariantNumeric: "tabular-nums" }}>
                    {kpi.value}
                  </div>
                  <div style={{ fontSize: "0.8125rem", color: "#176B61", fontWeight: 600 }}>{kpi.note}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "grid", gap: "0.5rem" }}>
              {current.rows.map((r) => (
                <div
                  key={r.item}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "0.75rem",
                    padding: "0.72rem 0.9rem",
                    borderRadius: 6,
                    background: "#F8FAF8",
                    border: "1px solid #E2EAE5",
                    fontSize: "0.875rem",
                  }}
                >
                  <strong style={{ color: "#102F29" }}>{r.item}</strong>
                  <span style={{ color: "#52645A" }}>{r.colA}</span>
                  <span style={{ color: "#102F29", fontWeight: 550 }}>{r.colB}</span>
                  <span
                    style={{
                      fontSize: "0.8125rem",
                      fontWeight: 650,
                      padding: "0.2rem 0.55rem",
                      borderRadius: 4,
                      background: "#E2F2EB",
                      color: "#102F29",
                    }}
                  >
                    {r.badge}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
