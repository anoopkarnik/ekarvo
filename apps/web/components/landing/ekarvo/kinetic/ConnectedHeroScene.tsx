"use client";

import Link from "next/link";
import { ArrowUpRight, CheckCircle2, RotateCcw, ShieldAlert } from "lucide-react";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

const STAGES: readonly SceneStageSpec[] = [
  { id: "plan", label: "Shortfall located", caption: "Pulse flags 24 unallocated invoices against Northstar AP close.", at: 0 },
  { id: "handoff", label: "Allocation approved", caption: "Pulse transfers approved allocation (+24 capacity) to Drive.", at: 0.42 },
  { id: "reconciled", label: "Batch reconciled", caption: "Drive matches 118 invoices cleanly and holds 2 freight variances.", at: 0.84 },
] as const;

const CLOSE_INTERVALS = [
  { label: "09:00", demand: 20, base: 18 },
  { label: "11:00", demand: 24, base: 20 },
  { label: "13:00", demand: 28, base: 20 },
  { label: "15:00", demand: 26, base: 20 },
  { label: "16:30", demand: 22, base: 18 },
] as const;

export function ConnectedHeroScene({
  forcedReducedMotion,
  forcedStage,
}: {
  forcedReducedMotion?: boolean;
  forcedStage?: number;
}) {
  const lifecycle = useSceneLifecycle({
    stages: STAGES,
    durationMs: 6000,
    initialStage: 2,
    forcedReducedMotion,
    forcedStage,
  });

  const p = lifecycle.reducedMotion ? 1 : lifecycle.progress;
  const stage = lifecycle.stageIndex;
  const allocated = p >= 0.42 || lifecycle.reducedMotion;
  const reconciled = stage >= 2 || lifecycle.reducedMotion;
  const conduitT = Math.max(0, Math.min(1, (p - 0.35) / 0.25));

  return (
    <div
      ref={lifecycle.containerRef}
      className="ek-hero-stage"
      style={{ position: "relative", display: "block", paddingBlock: 0 }}
      aria-label="Ekarvo Pulse operations workspace connected to Drive invoice reconciliation"
    >
      {/* Desktop 1280 x 560 Stage: Pulse 1000x530 at (20,15) + Drive 560x350 at (710,180) */}
      <div className="ek-hero-canvas-1280">
        {/* Pulse 1000 x 530 Window */}
        <section
          aria-label="Ekarvo Pulse operations workspace"
          className="ek-hero-pulse-abs"
        >
          {/* Authentic Pulse Top Application Bar & Suite Nav */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "0.62rem 1.05rem",
              background: "#F5F7F6",
              borderBottom: "1px solid #DCE3E8",
              fontSize: "0.8125rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <strong style={{ color: "#102F29", fontSize: "0.875rem" }}>Ekarvo Pulse</strong>
              <span style={{ color: "#52645A" }}>Northstar Logistics · Month-End AP Close</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
              <div style={{ display: "flex", gap: "0.55rem", color: "#52645A", fontWeight: 550 }}>
                <span style={{ color: "#0E796E", fontWeight: 700, borderBottom: "2px solid #0E796E" }}>Plan</span>
                <span>Deliver</span>
                <span>Assure</span>
                <span>Economics</span>
              </div>
              <Link
                href="/landing/products/operations-os"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.2rem",
                  fontSize: "0.8125rem",
                  fontWeight: 650,
                  color: "#176B61",
                  textDecoration: "none",
                }}
              >
                Explore Ekarvo Pulse <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div style={{ padding: "0.95rem 1.15rem", display: "grid", gap: "0.85rem" }}>
            {/* Reconciled Batch Metrics (120 Planned = 96 Base + 24 Drive = 118 Verified + 2 Held) */}
            <div className="ek-metric-4">
              {[
                { label: "Planned close batch", value: "120 inv.", note: "Due 17:00 ledger cutoff" },
                { label: "Available capacity", value: allocated ? "120 inv." : "96 inv.", note: allocated ? "96 staff + 24 Drive" : "24-invoice deficit flagged" },
                { label: "Accepted outcomes", value: reconciled ? "118 inv." : "96 inv.", note: reconciled ? "PO + tax verified" : "Pending Drive match" },
                { label: "Exception hold", value: "2 inv.", note: "+2.8% freight variance" },
              ].map((m, i) => (
                <div
                  key={m.label}
                  style={{
                    padding: "0.55rem 0.72rem",
                    borderRadius: 6,
                    background: i === 1 && allocated ? "#EAF4EF" : "#F8FAF9",
                    border: `1px solid ${i === 1 && allocated ? "#0E796E" : "#DCE3E8"}`,
                  }}
                >
                  <div style={{ fontSize: "0.75rem", color: "#52645A" }}>{m.label}</div>
                  <strong style={{ fontSize: "1.15rem", color: "#102F29", fontVariantNumeric: "tabular-nums" }}>
                    {m.value}
                  </strong>
                  <div style={{ fontSize: "0.75rem", color: i === 3 ? "#7B5624" : "#0E796E", fontWeight: 600 }}>
                    {m.note}
                  </div>
                </div>
              ))}
            </div>

            {/* Demand vs. Qualified Capacity Interval Chart + Left Table Columns (all kept left of x=710 Drive overlay) */}
            <div style={{ maxWidth: 650, display: "grid", gridTemplateColumns: "1.28fr 0.96fr", gap: "0.75rem" }}>
              <div style={{ border: "1px solid #DCE3E8", borderRadius: 7, padding: "0.62rem 0.72rem", background: "#FFFFFF" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem", fontSize: "0.78rem", gap: "0.4rem" }}>
                  <strong style={{ color: "#102F29" }}>Close demand vs. qualified capacity</strong>
                  <span style={{ color: allocated ? "#0E796E" : "#7B5624", fontWeight: 650, whiteSpace: "nowrap" }}>
                    {allocated ? "120 / 120 covered" : "13:00–16:30 gap"}
                  </span>
                </div>
                <svg viewBox="0 0 540 150" width="100%" role="img" aria-label="Demand versus qualified capacity across five month-end close intervals">
                  {[0, 15, 30].map((tick) => {
                    const y = 122 - (tick / 32) * 98;
                    return (
                      <g key={tick}>
                        <line x1={32} x2={526} y1={y} y2={y} stroke="#E5EBE7" strokeWidth={1} />
                        <text x={26} y={y + 4} textAnchor="end" fill="#52645A" fontSize={12}>{tick}</text>
                      </g>
                    );
                  })}
                  {CLOSE_INTERVALS.map((iv, idx) => {
                    const gx = 54 + idx * 94;
                    const demH = (iv.demand / 32) * 98;
                    const baseH = (iv.base / 32) * 98;
                    const addUnits = iv.demand - iv.base;
                    const addH = allocated ? (addUnits / 32) * 98 : 0;
                    return (
                      <g key={iv.label}>
                        <rect x={gx} y={122 - demH} width={22} height={demH} rx={3} fill="#4869BB" />
                        <rect x={gx + 26} y={122 - baseH} width={22} height={baseH} rx={3} fill="#0E796E" />
                        {addH > 0 && (
                          <rect x={gx + 26} y={122 - baseH - addH} width={22} height={addH} rx={2} fill="#176B61" stroke="#B9DCCE" strokeWidth={1} />
                        )}
                        <text x={gx + 24} y={142} textAnchor="middle" fill="#102F29" fontSize={12.5} fontWeight={550}>
                          {iv.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Left-hand Queue & Service-Risk Stack (strictly inside 650px so 0% clipped by Drive) */}
              <div style={{ display: "grid", gap: "0.44rem", alignContent: "start" }}>
                <div style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#102F29" }}>Operational queues</div>
                {[
                  { q: "PO Three-Way Match", s: "96 base + 24 Drive", r: "On cutoff" },
                  { q: "Freight Variance Desk", s: "2 invoices > 2.0%", r: "Held" },
                  { q: "Vendor Tax Schedule", s: "Donor capacity intact", r: "100% safe" },
                ].map((row, idx) => (
                  <div
                    key={row.q}
                    style={{
                      padding: "0.46rem 0.58rem",
                      borderRadius: 6,
                      background: idx === 0 && allocated ? "#EAF4EF" : "#F7F9F8",
                      border: `1px solid ${idx === 0 && allocated ? "#0E796E" : "#DCE3E8"}`,
                      fontSize: "0.78rem",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "0.35rem" }}>
                      <strong style={{ color: "#102F29" }}>{row.q}</strong>
                      <span style={{ color: idx === 1 ? "#7B5624" : "#0E796E", fontWeight: 650, whiteSpace: "nowrap" }}>{row.r}</span>
                    </div>
                    <div style={{ color: "#52645A", marginTop: "0.1rem" }}>{row.s}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Pulse Intervention Bar (460px left-aligned so conduit sits in open corridor to Drive) */}
            <div
              style={{
                maxWidth: 460,
                padding: "0.52rem 0.75rem",
                borderRadius: 6,
                background: allocated ? "#EAF4EF" : "#F5EDE0",
                border: `1px solid ${allocated ? "#0E796E" : "#BD9254"}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.5rem",
                fontSize: "0.78rem",
              }}
            >
              <strong style={{ color: "#102F29" }}>
                {allocated ? "Approved: Route +24 invoices to Drive" : "Intervention queued: +24 invoices"}
              </strong>
              <span style={{ color: allocated ? "#0E796E" : "#7B5624", fontWeight: 700, whiteSpace: "nowrap" }}>
                {reconciled ? "118 verified · 2 held" : "Closing 24-unit gap"}
              </span>
            </div>
          </div>
        </section>

        {/* Precision Connecting Path from Pulse Allocation Bar -> Drive Foreground Window */}
        <svg
          viewBox="0 0 1280 560"
          aria-hidden="true"
          className="ek-hero-conduit-svg"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 4 }}
        >
          <path
            d="M 498 486 L 710 486"
            fill="none"
            stroke="#176B61"
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <circle
            cx={498 + (710 - 498) * conduitT}
            cy={486}
            r={5.5}
            fill="#176B61"
          />
        </svg>

        <div
          className="ek-hero-bridge"
          style={{
            position: "absolute",
            left: 604,
            top: 466,
            transform: "translate(-50%, 0)",
            zIndex: 6,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              background: "#102F29",
              color: "#FFFFFF",
              border: "1.5px solid #176B61",
              borderRadius: 6,
              padding: "0.34rem 0.72rem",
              fontSize: "0.8125rem",
              fontWeight: 650,
              boxShadow: "0 10px 24px rgba(16, 47, 41, 0.2)",
              whiteSpace: "nowrap",
            }}
          >
            Approved allocation · +24 inv.
          </div>
        </div>

        {/* Drive 560 x 350 Foreground Window at (710, 180) */}
        <section
          aria-label="Drive invoice reconciliation"
          className="ek-hero-drive-abs"
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "0.68rem 1rem",
              background: "#0D2622",
              color: "#FFFFFF",
              borderBottom: "1px solid #244A42",
            }}
          >
            <strong style={{ fontSize: "0.875rem" }}>Drive / Invoice reconciliation</strong>
            <Link
              href="/landing/products/autonomous-execution"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.2rem",
                fontSize: "0.8125rem",
                fontWeight: 650,
                color: "#B9DCCE",
                textDecoration: "none",
              }}
            >
              Explore Ekarvo Drive <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div style={{ padding: "0.85rem", display: "grid", gap: "0.7rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 0.95fr", gap: "0.55rem" }} className="ek-drive-preview-grid">
              {/* Document */}
              <div style={{ padding: "0.58rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DCE3E8", fontSize: "0.8125rem", display: "grid", gap: "0.22rem" }}>
                <strong style={{ color: "#102F29" }}>Invoice #INV-4082</strong>
                <span style={{ color: "#52645A" }}>Apex Logistics · 120 u</span>
                <span style={{ color: "#176B61", fontWeight: 650 }}>Base ₹1,42,500</span>
                <span style={{ color: "#7B5624", fontWeight: 600 }}>Freight +2.8%</span>
              </div>
              {/* System Record */}
              <div style={{ padding: "0.58rem", borderRadius: 6, background: "#EAF4EF", border: "1px solid #176B61", fontSize: "0.8125rem", display: "grid", gap: "0.22rem" }}>
                <strong style={{ color: "#102F29" }}>ERP · PO #PO-8841</strong>
                <span style={{ color: "#52645A" }}>GRN qty 120 = 120</span>
                <span style={{ color: "#0E796E", fontWeight: 650 }}>118 matched cleanly</span>
                <span style={{ color: "#7B5624", fontWeight: 600 }}>2 held &gt; 2% cap</span>
              </div>
              {/* Business Knowledge */}
              <div style={{ padding: "0.58rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DCE3E8", fontSize: "0.8125rem", display: "grid", gap: "0.22rem" }}>
                <strong style={{ color: "#102F29" }}>AP Policy v4.1</strong>
                <span style={{ color: "#52645A" }}>Tolerance &plusmn;2.0%</span>
                <span style={{ color: "#102F29", fontWeight: 600 }}>Ceiling ₹2,00,000</span>
                <span style={{ color: "#7B5624", fontWeight: 600 }}>Controller gate</span>
              </div>
            </div>

            {/* Execution Result Strip */}
            <div style={{ display: "grid", gridTemplateColumns: "1.15fr 0.85fr", gap: "0.55rem" }} className="ek-drive-preview-grid">
              <div style={{ padding: "0.55rem 0.7rem", borderRadius: 6, background: "#E3F2EC", color: "#102F29", fontSize: "0.8125rem", fontWeight: 650, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <CheckCircle2 size={15} color="#0E796E" aria-hidden="true" />
                <span>118 invoices verified · Receipts stored</span>
              </div>
              <div style={{ padding: "0.55rem 0.7rem", borderRadius: 6, background: "#F5EDE0", color: "#7B5624", fontSize: "0.8125rem", fontWeight: 650, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <ShieldAlert size={15} color="#7B5624" aria-hidden="true" />
                <span>2 held for Controller</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {!lifecycle.reducedMotion && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.5rem" }}>
          <button
            type="button"
            onClick={lifecycle.replay}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
              minHeight: 44,
              minWidth: 44,
              padding: "0.45rem 0.85rem",
              borderRadius: 999,
              border: "1px solid #C7D1CA",
              background: "transparent",
              color: "#52645A",
              fontSize: "0.8125rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RotateCcw size={13} aria-hidden="true" /> Replay sequence
          </button>
        </div>
      )}
    </div>
  );
}
