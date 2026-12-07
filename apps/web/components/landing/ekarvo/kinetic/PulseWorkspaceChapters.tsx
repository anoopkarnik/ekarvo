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

const TABS: readonly { id: CapabilityId; label: string; headline: string; desc: string }[] = [
  {
    id: "plan",
    label: "Plan",
    headline: "Know what you can deliver.",
    desc: "Compare demand arrival curves against certified staff pools, shrinkage and donor team floors before releasing plans.",
  },
  {
    id: "deliver",
    label: "Deliver",
    headline: "Keep commitments on track.",
    desc: "Track live queue burn-down toward same-day filing windows and shift cutoff risks.",
  },
  {
    id: "perform",
    label: "Perform",
    headline: "Understand how work gets done.",
    desc: "Inspect handle-time distribution, throughput variance and revision trends across operational pods.",
  },
  {
    id: "assure",
    label: "Assure",
    headline: "Make quality part of delivery.",
    desc: "Run sample quality audits inside live workflow execution and assign targeted coaching or SOP fixes.",
  },
  {
    id: "develop",
    label: "Develop",
    headline: "Build the expertise your operation needs.",
    desc: "Track cross-queue operator certification matrices directly alongside upcoming arrival spikes.",
  },
  {
    id: "economics",
    label: "Economics",
    headline: "See the economics behind every decision.",
    desc: "Model intervention costs against engagement pricing structure and portfolio contribution floors.",
  },
  {
    id: "transform",
    label: "Transform",
    headline: "Find better ways to deliver.",
    desc: "Identify repetitive lookup steps ready for Drive automation while retaining human review on judgment work.",
  },
] as const;

export function PulseWorkspaceChapters() {
  const [activeId, setActiveId] = useState<CapabilityId>("plan");
  const cur = TABS.find((t) => t.id === activeId) ?? TABS[0]!;

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      <div className="ek-sticky-subnav">
        <div role="tablist" aria-label="Pulse capability suites" style={{ display: "flex", gap: "0.45rem", minWidth: "max-content" }}>
          {TABS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={ch.id === cur.id}
              className="ek-seg-btn ek-seg-btn--light"
              onClick={() => setActiveId(ch.id)}
            >
              {ch.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1,280 x 650 Suite Stage with Distinct Authentic Suite Screen per Selection */}
      <div
        key={cur.id}
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(250px, 300px) minmax(0, 1fr)",
          gap: "clamp(1.75rem, 3.2vw, 3rem)",
          alignItems: "center",
          minHeight: 500,
          animation: "ek-pulse-slide-in 380ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="ek-split-exhibit"
      >
        <div style={{ display: "grid", gap: "0.85rem", alignContent: "start" }}>
          <span className="ek-eyebrow-txt" style={{ marginBottom: 0 }}>Pulse · {cur.label}</span>
          <h2 style={{ fontSize: "clamp(1.85rem, 2.8vw, 2.5rem)", margin: 0 }}>{cur.headline}</h2>
          <p style={{ margin: 0, color: "#52645A", fontSize: "1.0625rem" }}>{cur.desc}</p>
        </div>

        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 11,
            border: "1px solid #CFD9D3",
            boxShadow: "0 24px 60px rgba(16, 47, 41, 0.08)",
            overflow: "hidden",
            minHeight: 470,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", padding: "0.75rem 1.15rem", background: "#F5F7F6", borderBottom: "1px solid #DCE3E8", fontSize: "0.875rem" }}>
            <strong style={{ color: "#102F29" }}>Pulse / {cur.label} Suite</strong>
            <span style={{ color: "#0E796E", fontWeight: 650 }}>Meridian Health Portfolio</span>
          </div>

          <div style={{ padding: "1.25rem", display: "grid", gap: "1.1rem" }}>
            {activeId === "plan" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="ek-split-2">
                  <div style={{ padding: "0.85rem", borderRadius: 7, border: "1px solid #DCE3E8" }}>
                    <strong style={{ fontSize: "0.8125rem", display: "block", marginBottom: "0.5rem" }}>Demand vs. Planned Supply (Claims/Day)</strong>
                    <svg viewBox="0 0 360 130" width="100%">
                      {[95, 110, 128, 114, 98].map((v, i) => (
                        <g key={i}>
                          <rect x={22 + i * 68} y={115 - v * 0.78} width={22} height={v * 0.78} rx={2} fill="#4869BB" />
                          <rect x={46 + i * 68} y={115 - (v - 4) * 0.78} width={22} height={(v - 4) * 0.78} rx={2} fill="#0E796E" />
                        </g>
                      ))}
                    </svg>
                  </div>
                  <div style={{ padding: "0.85rem", borderRadius: 7, background: "#EAF4EF", border: "1px solid #0E796E", display: "grid", gap: "0.4rem", alignContent: "start", fontSize: "0.8125rem" }}>
                    <strong>Intervention Comparison</strong>
                    <div>Baseline gap: 631 claims</div>
                    <div>Move: +2 certified staff (318) + 1h OT (158) = +476</div>
                    <div>Residual: 155 claims · Donor headroom 909 / 877</div>
                  </div>
                </div>
              </>
            )}

            {activeId === "deliver" && (
              <div style={{ display: "grid", gap: "0.9rem" }}>
                <div style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#102F29" }}>Live Queue Burn-Down Toward 17:00 Cutoff</div>
                {[
                  { name: "Payer Cutoff Batch A", cleared: 84, due: "17:00 IST", risk: "Low" },
                  { name: "Secondary Resubmissions", cleared: 92, due: "15:30 IST", risk: "Protected" },
                  { name: "CARC Exception Escalations", cleared: 68, due: "Supervisor desk", risk: "Watch" },
                ].map((q) => (
                  <div key={q.name} style={{ display: "grid", gap: "0.35rem", padding: "0.75rem", borderRadius: 7, background: "#F8FAF9", border: "1px solid #DCE3E8" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
                      <strong>{q.name}</strong>
                      <span style={{ color: "#52645A" }}>{q.due} · {q.risk}</span>
                    </div>
                    <div style={{ height: 10, borderRadius: 5, background: "#E1E9E4", overflow: "hidden" }}>
                      <div style={{ width: `${q.cleared}%`, height: "100%", background: q.risk === "Watch" ? "#BD9254" : "#0E796E" }} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeId === "perform" && (
              <div style={{ display: "grid", gap: "0.9rem" }}>
                <div style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#102F29" }}>Cycle Time &amp; First-Contact Attainment Across Pods</div>
                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr 0.7fr", gap: "0.5rem", fontSize: "0.8125rem", padding: "0.5rem 0.7rem", background: "#F5F7F6", fontWeight: 650 }}>
                  <span>Operational pod</span>
                  <span>Median cycle</span>
                  <span>Clean pass</span>
                </div>
                {[
                  ["Denial Recovery Pod B", "6.4 min", "432 / 448"],
                  ["Northstar Invoice Close", "3.1 min", "118 / 120"],
                  ["Appeals North Shift 2", "8.2 min", "204 / 210"],
                ].map(([pod, cyc, pass]) => (
                  <div key={pod} style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr 0.7fr", gap: "0.5rem", fontSize: "0.875rem", padding: "0.65rem 0.7rem", borderBottom: "1px solid #EAEFEA" }}>
                    <strong>{pod}</strong>
                    <span style={{ color: "#52645A" }}>{cyc}</span>
                    <span style={{ color: "#0E796E", fontWeight: 650 }}>{pass}</span>
                  </div>
                ))}
              </div>
            )}

            {activeId === "assure" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="ek-split-2">
                <div style={{ padding: "0.9rem", borderRadius: 7, background: "#F8FAF9", border: "1px solid #DCE3E8", display: "grid", gap: "0.45rem" }}>
                  <strong style={{ fontSize: "0.875rem", color: "#102F29" }}>Primary Quality Findings</strong>
                  <div style={{ fontSize: "0.8125rem", color: "#52645A" }}>• Denial reason mismatch (Meridian CARC 16)</div>
                  <div style={{ fontSize: "0.8125rem", color: "#52645A" }}>• Filing window confirmation unchecked</div>
                  <div style={{ fontSize: "0.8125rem", color: "#52645A" }}>• Purchase order freight override &gt; 2.0%</div>
                </div>
                <div style={{ padding: "0.9rem", borderRadius: 7, background: "#EAF4EF", border: "1px solid #0E796E", display: "grid", gap: "0.45rem" }}>
                  <strong style={{ fontSize: "0.875rem", color: "#102F29" }}>Remediation Assignment</strong>
                  <div style={{ fontSize: "0.8125rem" }}>Owner: Quality Lead · Action: Coaching &amp; SOP gate</div>
                  <div style={{ fontSize: "0.8125rem", color: "#7B5624", fontWeight: 650 }}>2 claims lacking portal receipt held open cleanly</div>
                </div>
              </div>
            )}

            {activeId === "develop" && (
              <div style={{ display: "grid", gap: "0.75rem" }}>
                <div style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#102F29" }}>Certification &amp; Readiness Matrix (Denial SOP v2.3)</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "0.55rem" }}>
                  {["Claims Intake", "Denial Audit", "CARC Codes", "AP 3-Way Match"].map((skill, idx) => (
                    <div key={skill} style={{ padding: "0.75rem", borderRadius: 7, background: idx < 3 ? "#EAF4EF" : "#F5EDE0", border: "1px solid #CFD9D3", fontSize: "0.8125rem" }}>
                      <strong style={{ display: "block", color: "#102F29" }}>{skill}</strong>
                      <span style={{ color: idx < 3 ? "#0E796E" : "#7B5624", fontWeight: 650 }}>
                        {idx === 0 ? "11 certified" : idx === 1 ? "9 certified · 2 shadow" : idx === 2 ? "9 certified" : "Controller gated"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeId === "economics" && (
              <div style={{ display: "grid", gap: "0.85rem" }}>
                <div style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#102F29" }}>Contract Commercial Comparison (100-unit revenue baseline)</div>
                {[
                  { label: "Baseline (cost 75 · contribution 25)", cost: 75, contrib: 25, lost: 0 },
                  { label: "Staffing-billed (rev 80 · cost 65 · contrib 15)", cost: 65, contrib: 15, lost: 20 },
                  { label: "Fixed-retainer (rev 100 · cost 65 · contrib 35)", cost: 65, contrib: 35, lost: 0 },
                ].map((bar) => (
                  <div key={bar.label} style={{ display: "grid", gap: "0.28rem", fontSize: "0.8125rem" }}>
                    <strong>{bar.label}</strong>
                    <div style={{ display: "flex", height: 22, borderRadius: 4, overflow: "hidden", background: "#EEF2EF" }}>
                      <div style={{ width: `${bar.cost}%`, background: "#102F29" }} />
                      <div style={{ width: `${bar.contrib}%`, background: "#B9DCCE" }} />
                      {bar.lost > 0 && <div style={{ width: `${bar.lost}%`, background: "#F5EDE0" }} />}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeId === "transform" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="ek-split-2">
                <div style={{ padding: "0.95rem", borderRadius: 7, background: "#F8FAF9", border: "1px solid #DCE3E8" }}>
                  <strong style={{ fontSize: "0.875rem", color: "#0E796E" }}>Graduated to Drive Verification</strong>
                  <p style={{ margin: "0.35rem 0 0", fontSize: "0.8125rem", color: "#52645A" }}>
                    PO quantity checks, tax rate validation and standard portal status prefetch move cleanly into governed Drive steps.
                  </p>
                </div>
                <div style={{ padding: "0.95rem", borderRadius: 7, background: "#0D2622", color: "#FFFFFF" }}>
                  <strong style={{ fontSize: "0.875rem", color: "#B9DCCE" }}>Retained for Specialist Judgment</strong>
                  <p style={{ margin: "0.35rem 0 0", fontSize: "0.8125rem", color: "#D6E5DE" }}>
                    Freight surcharges above 2.0%, CARC coding appeals and credit overrides remain explicitly human-led.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
