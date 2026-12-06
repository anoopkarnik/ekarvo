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
  bars: readonly { label: string; primary: number; secondary: number }[];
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
    bars: [
      { label: "Mon", primary: 1080, secondary: 1080 },
      { label: "Tue", primary: 1140, secondary: 1120 },
      { label: "Wed", primary: 1380, secondary: 1340 },
      { label: "Thu", primary: 1220, secondary: 1210 },
      { label: "Fri", primary: 1060, secondary: 1060 },
      { label: "Sat", primary: 960, secondary: 960 },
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
    bars: [
      { label: "09:00", primary: 240, secondary: 240 },
      { label: "11:00", primary: 320, secondary: 320 },
      { label: "13:00", primary: 410, secondary: 395 },
      { label: "15:00", primary: 360, secondary: 360 },
      { label: "16:30", primary: 280, secondary: 280 },
      { label: "17:00", primary: 190, secondary: 190 },
    ],
    rows: [
      { name: "PO Three-Way Match", detail: "Routed 80 eligible invoices via approved rule", badge: "On cutoff" },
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
    bars: [
      { label: "Wk 1", primary: 98, secondary: 96 },
      { label: "Wk 2", primary: 99, secondary: 97 },
      { label: "Wk 3", primary: 98, secondary: 98 },
      { label: "Wk 4", primary: 99, secondary: 99 },
      { label: "Wk 5", primary: 100, secondary: 99 },
      { label: "Wk 6", primary: 99, secondary: 99 },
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
    bars: [
      { label: "PO Match", primary: 34, secondary: 32 },
      { label: "Freight", primary: 28, secondary: 26 },
      { label: "Tax", primary: 24, secondary: 23 },
      { label: "Payer", primary: 30, secondary: 29 },
      { label: "Claims", primary: 36, secondary: 35 },
      { label: "Audit", primary: 22, secondary: 21 },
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
    bars: [
      { label: "Jan", primary: 75, secondary: 25 },
      { label: "Feb", primary: 72, secondary: 28 },
      { label: "Mar", primary: 69, secondary: 31 },
      { label: "Apr", primary: 65, secondary: 35 },
      { label: "May", primary: 64, secondary: 36 },
      { label: "Jun", primary: 62, secondary: 38 },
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
  const maxBarVal = Math.max(...currentPulse.bars.flatMap((b) => [b.primary, b.secondary]), 1);

  return (
    <div style={{ display: "grid", gap: "1.65rem" }}>
      <div style={{ display: "grid", gap: "0.45rem" }}>
        <h2 style={{ margin: 0 }}>Two products. One connected operation.</h2>
        <p style={{ margin: 0, color: "#52645A", maxWidth: "48ch" }}>
          Understand how work should be delivered, then apply the expertise needed to deliver it.
        </p>
      </div>

      {/* Unified Product Navigation Baseline: Tabs + Layout Underline + Directional Arrows */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #CFD9D3",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div
          role="tablist"
          aria-label="Explore Ekarvo products"
          style={{
            position: "relative",
            display: "inline-flex",
            gap: "2.25rem",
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

        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", paddingBottom: "0.35rem" }}>
          <button
            type="button"
            aria-label="Show Ekarvo Pulse"
            onClick={() => select("pulse")}
            style={{
              width: 44,
              height: 44,
              borderRadius: 999,
              border: `1px solid ${isPulse ? "#CFD9D3" : "#176B61"}`,
              background: isPulse ? "#F6F8F7" : "#176B61",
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
              background: !isPulse ? "#F6F8F7" : "#176B61",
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

      {/* Enlarged Directional Exhibition Stage (stable dimensions) */}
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
        style={{ minHeight: 615, overflow: "hidden" }}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={active}
            initial={{ x: direction * 28 }}
            animate={{ x: 0 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(230px, 275px) minmax(0, 1fr)",
              gap: "clamp(1.5rem, 3vw, 2.75rem)",
              alignItems: "center",
            }}
            className="ek-split-exhibit"
          >
            {/* Left Narrative Column */}
            <div style={{ display: "grid", gap: "1rem", justifyItems: "start" }}>
              <h3 style={{ fontSize: "clamp(1.75rem, 2.5vw, 2.25rem)", color: "#102F29", margin: 0 }}>
                {isPulse ? "See the whole operation." : "Put enterprise expertise to work."}
              </h3>
              <p style={{ margin: 0, color: "#495B51", fontSize: "1.0625rem" }}>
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

            {/* Right Enlarged Product Stage */}
            <div style={{ position: "relative", minHeight: 590 }}>
              {isPulse ? (
                <div
                  style={{
                    position: "relative",
                    background: "#FFFFFF",
                    borderRadius: 12,
                    border: "1px solid #C8D6CE",
                    boxShadow: "0 28px 68px rgba(13, 38, 34, 0.1)",
                    overflow: "hidden",
                    minHeight: 585,
                    display: "grid",
                    gridTemplateRows: "auto 1fr",
                  }}
                >
                  {/* Complete Pulse Header + Integrated 5-Suite Navigation */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "0.75rem 1.15rem",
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
                              padding: "0.35rem 0.78rem",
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

                  <div style={{ padding: "1.2rem", display: "grid", gap: "1rem", alignContent: "start" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                      <strong style={{ fontSize: "1rem", color: "#102F29" }}>{currentPulse.headline}</strong>
                      <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0B5E54" }}>Service SLA · 98.4%</span>
                    </div>

                    <div className="ek-metric-4">
                      {currentPulse.metrics.map((m) => (
                        <div key={m.label} style={{ padding: "0.65rem 0.78rem", borderRadius: 7, background: "#F7F9F8", border: "1px solid #DCE3E8" }}>
                          <span style={{ fontSize: "0.75rem", color: "#495B51", display: "block" }}>{m.label}</span>
                          <strong style={{ fontSize: "1.14rem", color: "#102F29" }}>{m.value}</strong>
                        </div>
                      ))}
                    </div>

                    {/* Dynamic Suite-Responsive Chart */}
                    <div style={{ border: "1px solid #DCE3E8", borderRadius: 8, padding: "0.85rem", background: "#FFFFFF" }}>
                      <svg viewBox="0 0 720 150" width="100%" role="img" aria-label={`Pulse ${currentPulse.label} operational visualization`}>
                        {[0, 0.5, 1].map((t) => (
                          <line key={t} x1={36} x2={704} y1={122 - t * 98} y2={122 - t * 98} stroke="#E4EBE7" />
                        ))}
                        {currentPulse.bars.map((row, idx) => {
                          const x = 66 + idx * 104;
                          const h1 = (row.primary / maxBarVal) * 98;
                          const h2 = (row.secondary / maxBarVal) * 98;
                          return (
                            <g key={row.label}>
                              <rect x={x} y={122 - h1} width={28} height={h1} rx={3.5} fill="#102F29" />
                              <rect x={x + 32} y={122 - h2} width={28} height={h2} rx={3.5} fill="#176B61" />
                              <text x={x + 30} y={142} textAnchor="middle" fill="#102F29" fontSize={12.5} fontWeight={550}>{row.label}</text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    {/* Queue / Outcomes Rows + Donor Protection Lens */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 275px", gap: "0.9rem", alignItems: "stretch" }} className="ek-split-2">
                      <div style={{ display: "grid", gap: "0.45rem" }}>
                        {currentPulse.rows.map((r) => (
                          <div
                            key={r.name}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "0.65rem",
                              padding: "0.58rem 0.78rem",
                              borderRadius: 7,
                              background: r.warn ? "#FDF6E9" : "#F7F9F8",
                              border: `1px solid ${r.warn ? "#D9B982" : "#DCE3E8"}`,
                              fontSize: "0.8125rem",
                            }}
                          >
                            <div>
                              <strong style={{ display: "block", color: "#102F29" }}>{r.name}</strong>
                              <span style={{ color: "#495B51" }}>{r.detail}</span>
                            </div>
                            <span style={{ color: r.warn ? "#7B5624" : "#0B5E54", fontWeight: 700, whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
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
                          padding: "0.9rem 1.05rem",
                          border: "1px solid #244A42",
                          display: "grid",
                          gap: "0.28rem",
                          alignContent: "center",
                        }}
                      >
                        <span style={{ fontSize: "0.75rem", color: "#B9DCCE", fontWeight: 700 }}>Donor Protection Floor</span>
                        <strong style={{ fontSize: "1.14rem" }}>909 u vs 877 u minimum</strong>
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
