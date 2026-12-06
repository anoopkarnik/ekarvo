"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, ShieldAlert } from "lucide-react";
import { DriveWorkspaceShowcase } from "./DriveWorkspaceShowcase";

type ProductKey = "pulse" | "drive";
type PulseDomainTab = "plan" | "deliver" | "assure" | "develop" | "economics";

const PULSE_TABS: readonly {
  id: PulseDomainTab;
  label: string;
  headline: string;
  metrics: readonly { label: string; value: string }[];
  rows: readonly { name: string; detail: string; badge: string; warn?: boolean }[];
}[] = [
  {
    id: "plan",
    label: "Plan",
    headline: "Weekly demand vs. qualified capacity across close queues",
    metrics: [
      { label: "Planned demand", value: "6,840 u" },
      { label: "Qualified capacity", value: "6,685 u" },
      { label: "Reallocation fit", value: "+155 u" },
      { label: "Donor floor", value: "103.6%" },
    ],
    rows: [
      { name: "AP close – North", detail: "Peak arrival Thu 13:00–16:30 (+120 covered)", badge: "Balanced" },
      { name: "Claims intake – South", detail: "909 units staffed vs. 877 unit SLA floor", badge: "Protected" },
      { name: "Vendor audit", detail: "Cross-trained standby reserved", badge: "Ready" },
    ],
  },
  {
    id: "deliver",
    label: "Deliver",
    headline: "Live shift allocations, queue assignments and intra-day recovery",
    metrics: [
      { label: "Active operators", value: "42 staff" },
      { label: "Drive matched", value: "118 inv." },
      { label: "Held exceptions", value: "2 items" },
      { label: "Cutoff health", value: "17:00 safe" },
    ],
    rows: [
      { name: "PO Three-Way Match", detail: "Routed 24 overflow invoices via approved rule", badge: "On cutoff" },
      { name: "Freight Variance Queue", detail: "+₹500 freight line paused on INV-4082", badge: "Controller hold", warn: true },
      { name: "Payment Release Desk", detail: "Awaiting ledger receipt confirmation", badge: "Active" },
    ],
  },
  {
    id: "assure",
    label: "Assure",
    headline: "Sample quality audits, SLA protection and exception compliance",
    metrics: [
      { label: "SLA adherence", value: "98.4%" },
      { label: "Audit pass rate", value: "99.1%" },
      { label: "Open exceptions", value: "2 held" },
      { label: "Receipt proof", value: "100%" },
    ],
    rows: [
      { name: "Tolerance ceiling rule", detail: "Zero unapproved postings above 2% freight variance", badge: "Enforced" },
      { name: "Receipt verification", detail: "ERP voucher confirmation attached before close", badge: "Verified" },
      { name: "Random audit sample", detail: "25 completed files reviewed cleanly", badge: "Passed" },
    ],
  },
  {
    id: "develop",
    label: "Develop",
    headline: "Certified capability matrix and cross-training readiness",
    metrics: [
      { label: "Multi-queue certified", value: "28 staff" },
      { label: "SOP v4.1 completed", value: "96%" },
      { label: "Shadow cohort", value: "6 learners" },
      { label: "Review accuracy", value: "99.3%" },
    ],
    rows: [
      { name: "Three-Way Match Certification", detail: "18 specialists cleared to cover AP peak intervals", badge: "Certified" },
      { name: "Freight Exception Handling", detail: "Updated controller escalation criteria published", badge: "Current" },
    ],
  },
  {
    id: "economics",
    label: "Economics",
    headline: "Unit delivery cost and contract contribution impact",
    metrics: [
      { label: "Unit cost delta", value: "−18%" },
      { label: "Fixed-fee margin", value: "+10 u" },
      { label: "Overtime avoided", value: "₹2.8L" },
      { label: "Contract health", value: "Green" },
    ],
    rows: [
      { name: "Fixed-retainer AP close", detail: "Cost reduction 75 → 65 lifts contribution 25 → 35 units", badge: "+40% margin" },
      { name: "Reallocated capacity", detail: "Covered surge using certified pool before paid overtime", badge: "Cost protected" },
    ],
  },
];

export function ProductExhibition() {
  const [active, setActive] = useState<ProductKey>("pulse");
  const [pulseTab, setPulseTab] = useState<PulseDomainTab>("plan");
  const [direction, setDirection] = useState<1 | -1>(1);
  const touchStartX = useRef<number | null>(null);

  const select = (next: ProductKey) => {
    if (next === active) return;
    setDirection(next === "drive" ? 1 : -1);
    setActive(next);
  };

  const isPulse = active === "pulse";
  const currentPulse = PULSE_TABS.find((t) => t.id === pulseTab) ?? PULSE_TABS[0]!;

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
        <div>
          <h2 style={{ marginBottom: "0.55rem" }}>Two products. One connected operation.</h2>
          <p style={{ margin: 0, color: "#52645A", maxWidth: "46ch" }}>
            Understand how work should be delivered, then apply the expertise needed to deliver it.
          </p>
        </div>

        {/* Manual Previous / Next Controls (zero autoplay!) */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <button
            type="button"
            aria-label="Show Ekarvo Pulse"
            onClick={() => select("pulse")}
            style={{
              width: 44,
              height: 44,
              borderRadius: 999,
              border: "1px solid #C5D2CB",
              background: isPulse ? "#FFFFFF" : "#176B61",
              color: isPulse ? "#495B51" : "#FFFFFF",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Show Ekarvo Drive"
            onClick={() => select("drive")}
            style={{
              width: 44,
              height: 44,
              borderRadius: 999,
              border: "1px solid #176B61",
              background: !isPulse ? "#FFFFFF" : "#176B61",
              color: !isPulse ? "#495B51" : "#FFFFFF",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Shared baseline with Motion layoutId underline */}
      <div
        role="tablist"
        aria-label="Explore Ekarvo products"
        style={{
          position: "relative",
          display: "inline-flex",
          gap: "2.25rem",
          width: "fit-content",
          maxWidth: "100%",
          borderBottom: "1px solid #CFD9D3",
        }}
      >
        {(
          [
            { id: "pulse", label: "Ekarvo Pulse" },
            { id: "drive", label: "Ekarvo Drive" },
          ] as const
        ).map((tab) => {
          const selected = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => select(tab.id)}
              style={{
                position: "relative",
                minHeight: 48,
                padding: "0.6rem 0.25rem",
                border: 0,
                background: "transparent",
                fontSize: "1.2rem",
                fontWeight: 650,
                letterSpacing: "-0.025em",
                color: selected ? "#102F29" : "#52645A",
                cursor: "pointer",
                textAlign: "left",
                transition: "color 200ms ease",
              }}
            >
              {tab.label}
              {selected && (
                <motion.span
                  layoutId="exhibition-tab-underline"
                  aria-hidden="true"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: -1,
                    height: 2.5,
                    background: "#176B61",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Large Directional Shared-Element Exhibition Stage */}
      <div
        className="ek-product-exhibition"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
          if (dx < -40) select("drive");
          else if (dx > 40) select("pulse");
          touchStartX.current = null;
        }}
        style={{ minHeight: 590, overflow: "hidden" }}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={active}
            initial={{ x: direction * 28 }}
            animate={{ x: 0 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(250px, 310px) minmax(0, 1fr)",
              gap: "clamp(1.75rem, 3.2vw, 3rem)",
              alignItems: "center",
            }}
            className="ek-split-exhibit"
          >
            {/* Left Copy Column */}
            <div style={{ display: "grid", gap: "1rem", justifyItems: "start" }}>
              <h3 style={{ fontSize: "clamp(1.75rem, 2.5vw, 2.25rem)", color: "#102F29", margin: 0 }}>
                {isPulse ? "See the whole operation." : "Put enterprise expertise to work."}
              </h3>
              <p style={{ margin: 0, color: "#52645A", fontSize: "1.0625rem" }}>
                {isPulse
                  ? "Plan capacity, protect service commitments and understand the commercial impact of operating decisions."
                  : "Apply the way your business works across people, applications and AI."}
              </p>
              <Link
                className="ed-link"
                href={
                  isPulse
                    ? "/landing/products/operations-os"
                    : "/landing/products/autonomous-execution"
                }
              >
                {isPulse ? "Explore Pulse" : "Explore Drive"}{" "}
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>

            {/* Right Interactive Product Workspace */}
            <div style={{ position: "relative", minHeight: 560 }}>
              {isPulse ? (
                <div
                  style={{
                    position: "relative",
                    background: "#FFFFFF",
                    borderRadius: 11,
                    border: "1px solid #CFD9D3",
                    boxShadow: "0 24px 60px rgba(16, 47, 41, 0.08)",
                    overflow: "hidden",
                    minHeight: 556,
                    display: "grid",
                    gridTemplateRows: "auto 1fr",
                  }}
                >
                  {/* Complete Pulse Header + Interactive 5-Suite Navigation */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "0.7rem 1.1rem",
                      background: "#0D2622",
                      color: "#FFFFFF",
                      fontSize: "0.8125rem",
                      flexWrap: "wrap",
                      gap: "0.65rem",
                    }}
                  >
                    <strong>Ekarvo Pulse · Operations Command Center</strong>
                    <div role="tablist" aria-label="Pulse capability views" style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                      {PULSE_TABS.map((tab) => {
                        const sel = tab.id === pulseTab;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={sel}
                            onClick={() => setPulseTab(tab.id)}
                            style={{
                              minHeight: 44,
                              minWidth: 44,
                              padding: "0.35rem 0.72rem",
                              borderRadius: 6,
                              border: `1px solid ${sel ? "#B9DCCE" : "rgba(185,220,206,0.22)"}`,
                              background: sel ? "#B9DCCE" : "transparent",
                              color: sel ? "#0D2622" : "#E5F0EB",
                              fontSize: "0.78rem",
                              fontWeight: sel ? 700 : 550,
                              cursor: "pointer",
                            }}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ padding: "1.15rem", display: "grid", gap: "0.95rem", alignContent: "start" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                      <strong style={{ fontSize: "0.95rem", color: "#102F29" }}>{currentPulse.headline}</strong>
                      <span style={{ fontSize: "0.78rem", fontWeight: 650, color: "#0E796E" }}>Service SLA · 98.4%</span>
                    </div>

                    <div className="ek-metric-4">
                      {currentPulse.metrics.map((m) => (
                        <div key={m.label} style={{ padding: "0.62rem 0.72rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DCE3E8" }}>
                          <span style={{ fontSize: "0.75rem", color: "#52645A", display: "block" }}>{m.label}</span>
                          <strong style={{ fontSize: "1.08rem", color: "#102F29" }}>{m.value}</strong>
                        </div>
                      ))}
                    </div>

                    {/* Forecast & Capacity Visual */}
                    <div style={{ border: "1px solid #DCE3E8", borderRadius: 7, padding: "0.75rem", background: "#FFFFFF" }}>
                      <svg viewBox="0 0 720 140" width="100%" role="img" aria-label="Demand versus qualified capacity across six operating intervals">
                        {[0, 0.5, 1].map((t) => (
                          <line key={t} x1={40} x2={700} y1={115 - t * 92} y2={115 - t * 92} stroke="#E4EBE7" />
                        ))}
                        {[
                          { d: "Mon", dem: 1080, cap: 1080 },
                          { d: "Tue", dem: 1140, cap: 1120 },
                          { d: "Wed", dem: 1380, cap: 1340 },
                          { d: "Thu", dem: 1220, cap: 1210 },
                          { d: "Fri", dem: 1060, cap: 1060 },
                          { d: "Sat", dem: 960, cap: 960 },
                        ].map((row, idx) => {
                          const x = 66 + idx * 104;
                          const demH = (row.dem / 1450) * 92;
                          const capH = (row.cap / 1450) * 92;
                          return (
                            <g key={row.d}>
                              <rect x={x} y={115 - demH} width={26} height={demH} rx={3} fill="#102F29" />
                              <rect x={x + 30} y={115 - capH} width={26} height={capH} rx={3} fill="#176B61" />
                              <text x={x + 28} y={133} textAnchor="middle" fill="#102F29" fontSize={12.5}>{row.d}</text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    {/* Queue / Outcomes Rows + Donor Protection Lens */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 270px", gap: "0.85rem", alignItems: "stretch" }} className="ek-split-2">
                      <div style={{ display: "grid", gap: "0.42rem" }}>
                        {currentPulse.rows.map((r) => (
                          <div
                            key={r.name}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "0.65rem",
                              padding: "0.55rem 0.75rem",
                              borderRadius: 6,
                              background: r.warn ? "#FDF6E9" : "#F7F9F8",
                              border: `1px solid ${r.warn ? "#D9B982" : "#DCE3E8"}`,
                              fontSize: "0.8125rem",
                            }}
                          >
                            <div>
                              <strong style={{ display: "block", color: "#102F29" }}>{r.name}</strong>
                              <span style={{ color: "#52645A" }}>{r.detail}</span>
                            </div>
                            <span style={{ color: r.warn ? "#7B5624" : "#0E796E", fontWeight: 700, whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                              {r.warn ? <ShieldAlert size={13} aria-hidden="true" /> : <CheckCircle2 size={13} aria-hidden="true" />}
                              {r.badge}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div
                        style={{
                          background: "#0D2622",
                          color: "#FFFFFF",
                          borderRadius: 9,
                          padding: "0.85rem 1rem",
                          border: "1px solid #244A42",
                          display: "grid",
                          gap: "0.25rem",
                          alignContent: "center",
                        }}
                      >
                        <span style={{ fontSize: "0.75rem", color: "#B9DCCE", fontWeight: 700 }}>Donor Protection Floor</span>
                        <strong style={{ fontSize: "1.12rem" }}>909 u vs 877 u minimum</strong>
                        <span style={{ fontSize: "0.8125rem", color: "#CBE0D6" }}>
                          Sibling queues stay 32 units above SLA floor during transfers.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <DriveWorkspaceShowcase initialSection="execution" />
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
