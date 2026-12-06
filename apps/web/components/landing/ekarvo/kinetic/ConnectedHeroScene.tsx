"use client";

import Link from "next/link";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

const STAGES: readonly SceneStageSpec[] = [
  { id: "settle", label: "Constraint located", caption: "Pulse detects demand surge against donor headroom.", at: 0 },
  { id: "transfer", label: "Allocation approved", caption: "Approved allocation travels from Pulse into Drive.", at: 0.42 },
  { id: "confirm", label: "Reconciled & confirmed", caption: "Drive verifies invoice match and confirms status back to Pulse.", at: 0.82 },
] as const;

const CHART_DAYS = [
  { day: "Mon", demand: 1080, capacity: 1040 },
  { day: "Tue", demand: 1140, capacity: 1120 },
  { day: "Wed", demand: 1380, capacity: 1100, peak: true },
  { day: "Thu", demand: 1220, capacity: 1190 },
  { day: "Fri", demand: 1060, capacity: 1050 },
  { day: "Sat", demand: 960, capacity: 950 },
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
  const pulseEntered = lifecycle.hasEntered || lifecycle.reducedMotion || p > 0.02;
  const driveEntered = lifecycle.hasEntered || lifecycle.reducedMotion || p >= 0.08;
  const constraintActive = p >= 0.21 || lifecycle.reducedMotion;
  const confirmed = stage >= 2 || lifecycle.reducedMotion;
  const recordPct = Math.max(0, Math.min(1, (p - 0.38) / 0.22));

  return (
    <div
      ref={lifecycle.containerRef}
      style={{ position: "relative" }}
      aria-label="Pulse capacity environment connected to Drive invoice reconciliation"
    >
      {/* Subtle ivory-to-sage stage with faint perspective grid — no enclosing border */}
      <div
        className="ek-hero-stage"
        style={{
          background: "linear-gradient(180deg, rgba(243, 241, 235, 0) 0%, #DDE9E0 100%)",
          borderRadius: 12,
          padding: "1.5rem 1.25rem 2.25rem",
        }}
      >
        <svg
          viewBox="0 0 1280 220"
          width="100%"
          aria-hidden="true"
          style={{
            position: "absolute",
            insetInline: 0,
            bottom: 0,
            height: 220,
            pointerEvents: "none",
            opacity: 0.28,
          }}
        >
          <g stroke="#176B61" strokeWidth={0.85} fill="none">
            <line x1={70} y1={210} x2={310} y2={16} />
            <line x1={310} y1={210} x2={470} y2={16} />
            <line x1={640} y1={210} x2={640} y2={16} />
            <line x1={970} y1={210} x2={810} y2={16} />
            <line x1={1210} y1={210} x2={970} y2={16} />
            <line x1={120} y1={165} x2={1160} y2={165} />
            <line x1={190} y1={110} x2={1090} y2={110} />
            <line x1={260} y1={58} x2={1020} y2={58} />
          </g>
        </svg>

        {/* Pulse rear-left operations workspace (~960px on desktop) */}
        <section
          aria-label="Ekarvo Pulse operations workspace"
          className="ek-hero-pulse-win"
          style={{
            transform: pulseEntered ? "translateY(0)" : "translateY(16px)",
            opacity: pulseEntered ? 1 : 0.92,
            transition: "transform 600ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms ease",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "0.75rem",
              padding: "0.72rem 1.15rem",
              borderBottom: "1px solid #DCE3E8",
              background: "#F7F9F7",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
              <strong style={{ fontSize: "0.875rem", color: "#102F29" }}>
                Pulse · Operations &amp; Capacity Plan
              </strong>
              <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>
                Finance &amp; Claims Commitments
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span
                style={{
                  fontSize: "0.8125rem",
                  fontWeight: 650,
                  padding: "0.22rem 0.65rem",
                  borderRadius: 4,
                  background: confirmed ? "#E2F2EB" : "#F5EDE0",
                  color: confirmed ? "#102F29" : "#7B5624",
                }}
              >
                {confirmed ? "Coverage balanced" : "Peak shortfall flagged"}
              </span>
              <Link
                href="/landing/products/operations-os"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.25rem",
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

          <div style={{ padding: "1rem 1.15rem 1.15rem", display: "grid", gap: "0.85rem" }}>
            {/* Top Metrics Strip */}
            <div className="ek-metric-4">
              {[
                { k: "Weekly forecast", v: "6,840 u", sub: "Wed peak +280 u" },
                { k: "Planned coverage", v: confirmed ? "6,685 u" : "6,209 u", sub: confirmed ? "Gap closed from 631 u" : "Shortfall flagged" },
                { k: "Service SLA", v: "97.8%", sub: "17:00 cutoff protected" },
                { k: "Donor buffer", v: "103.6%", sub: "909 u / 877 u minimum" },
              ].map((m, idx) => (
                <div
                  key={m.k}
                  style={{
                    padding: "0.55rem 0.7rem",
                    borderRadius: 6,
                    background: idx === 1 && constraintActive ? "#EAF4EF" : "#F7F9F8",
                    border: `1px solid ${idx === 1 && constraintActive ? "#176B61" : "#DCE3E8"}`,
                  }}
                >
                  <div style={{ fontSize: "0.75rem", color: "#52645A" }}>{m.k}</div>
                  <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29", fontVariantNumeric: "tabular-nums" }}>
                    {m.v}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#176B61", fontWeight: 600 }}>{m.sub}</div>
                </div>
              ))}
            </div>

            {/* Demand versus capacity chart using Pulse chart palette */}
            <div
              style={{
                borderRadius: 7,
                border: "1px solid #DCE3E8",
                padding: "0.7rem 0.85rem 0.55rem",
                background: "#FFFFFF",
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.45rem 1rem", marginBottom: "0.4rem" }}>
                <span style={{ fontSize: "0.8125rem", fontWeight: 650, color: "#102F29" }}>
                  Demand vs. planned capacity
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.7rem", fontSize: "0.75rem", color: "#52645A" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                    <i style={{ width: 9, height: 9, borderRadius: 2, background: "#0E796E", display: "inline-block" }} />
                    Demand
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                    <i style={{ width: 9, height: 9, borderRadius: 2, background: "#4869BB", display: "inline-block" }} />
                    Planned capacity
                  </span>
                  {constraintActive && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", color: "#7B5624", fontWeight: 650 }}>
                      <i style={{ width: 9, height: 9, borderRadius: 2, background: "#BD9254", display: "inline-block" }} />
                      Allocation lift (+2 flex)
                    </span>
                  )}
                </div>
              </div>
              <svg viewBox="0 0 640 128" width="100%" role="img" aria-label="Demand versus planned capacity chart across six operating days">
                {[0, 0.5, 1].map((tick) => {
                  const y = 100 - tick * 78;
                  return (
                    <g key={tick}>
                      <line x1={38} x2={624} y1={y} y2={y} stroke="#E4EAE6" strokeWidth={1} />
                      <text x={32} y={y + 4} textAnchor="end" fill="#52645A" fontSize={13}>
                        {Math.round(tick * 1400)}
                      </text>
                    </g>
                  );
                })}
                {CHART_DAYS.map((d, idx) => {
                  const gx = 68 + idx * 94;
                  const demH = (d.demand / 1450) * 84;
                  const extraCap = d.day === "Wed" && confirmed ? 230 : 0;
                  const capH = ((d.capacity + extraCap) / 1450) * 84;
                  return (
                    <g key={d.day}>
                      <rect x={gx} y={100 - demH} width={22} height={demH} rx={3} fill="#0E796E" />
                      <rect
                        x={gx + 26}
                        y={100 - capH}
                        width={22}
                        height={capH}
                        rx={3}
                        fill={d.day === "Wed" && constraintActive && !confirmed ? "#BD9254" : "#4869BB"}
                      />
                      <text x={gx + 24} y={120} textAnchor="middle" fill="#102F29" fontSize={13} fontWeight={d.day === "Wed" ? 700 : 500}>
                        {d.day}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Operational Work Queues */}
            <div style={{ display: "grid", gap: "0.35rem" }}>
              {[
                { queue: "Invoice & PO Close", state: confirmed ? "Approved allocation routed to Drive" : "631 units exceeding base plan", tag: confirmed ? "On target" : "Attention" },
                { queue: "Claims Intake South", state: "909 u active vs 877 u donor floor", tag: "Protected" },
              ].map((q) => (
                <div
                  key={q.queue}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.5rem 0.7rem",
                    borderRadius: 6,
                    background: "#F7F9F8",
                    border: "1px solid #E2EAE5",
                    fontSize: "0.8125rem",
                  }}
                >
                  <strong style={{ color: "#102F29" }}>{q.queue}</strong>
                  <span style={{ color: "#52645A" }}>{q.state}</span>
                  <span style={{ fontWeight: 650, color: "#176B61" }}>{q.tag}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Curved 2px teal pathway + moving "Approved allocation" work record */}
        <svg
          viewBox="0 0 1280 510"
          aria-hidden="true"
          className="ek-hero-conduit-svg"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: 2,
          }}
        >
          <path
            d="M 650 112 C 740 112, 748 168, 768 206"
            fill="none"
            stroke="#176B61"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <circle
            cx={650 + (768 - 650) * recordPct}
            cy={112 + (206 - 112) * recordPct}
            r={5}
            fill="#176B61"
          />
        </svg>

        <div
          className="ek-hero-bridge"
          style={{
            transform: `translate(-50%, -50%) translateX(${Math.round(recordPct * 18)}px)`,
            transition: "transform 450ms ease",
          }}
        >
          <div
            style={{
              background: "#102F29",
              color: "#FFFFFF",
              border: "1.5px solid #176B61",
              borderRadius: 6,
              padding: "0.38rem 0.72rem",
              fontSize: "0.8125rem",
              fontWeight: 650,
              boxShadow: "0 10px 24px rgba(16, 47, 41, 0.18)",
              whiteSpace: "nowrap",
            }}
          >
            Approved allocation
          </div>
        </div>

        {/* Drive foreground window (~520x320): Drive / Invoice reconciliation */}
        <section
          aria-label="Drive invoice reconciliation"
          className="ek-hero-drive-win"
          style={{
            background: "#FFFFFF",
            color: "#102F29",
            border: "1px solid #C6D4CC",
            boxShadow: "0 30px 72px rgba(13, 38, 34, 0.24), 0 8px 22px rgba(13, 38, 34, 0.12)",
            transform: driveEntered ? "translateY(0)" : "translateY(24px)",
            opacity: driveEntered ? 1 : 0.9,
            transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1), opacity 600ms ease",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.75rem",
              padding: "0.68rem 0.95rem",
              background: "#0D2622",
              color: "#F3F1EB",
            }}
          >
            <strong style={{ fontSize: "0.875rem", color: "#FFFFFF" }}>
              Drive / Invoice reconciliation
            </strong>
            <Link
              href="/landing/products/autonomous-execution"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
                fontSize: "0.8125rem",
                fontWeight: 650,
                color: "#B9DCCE",
                textDecoration: "none",
              }}
            >
              Explore Ekarvo Drive <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div style={{ padding: "0.85rem", display: "grid", gap: "0.65rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.55rem" }} className="ek-drive-preview-grid">
              {/* Left: Compact invoice document */}
              <div style={{ padding: "0.55rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DDE6E0", fontSize: "0.8125rem", display: "grid", gap: "0.25rem" }}>
                <strong style={{ color: "#102F29" }}>Invoice #INV-408</strong>
                <span style={{ color: "#52645A" }}>120 units · Services</span>
                <span style={{ color: "#176B61", fontWeight: 650 }}>₹1,42,500 total</span>
              </div>

              {/* Center: PO comparison */}
              <div
                style={{
                  padding: "0.55rem",
                  borderRadius: 6,
                  background: confirmed ? "#EAF4EF" : "#F7F9F8",
                  border: `1px solid ${confirmed ? "#176B61" : "#DDE6E0"}`,
                  fontSize: "0.8125rem",
                  display: "grid",
                  gap: "0.25rem",
                }}
              >
                <strong style={{ color: "#102F29" }}>PO #PO-8841</strong>
                <span style={{ color: "#52645A" }}>Qty 120 = 120</span>
                <span style={{ color: "#102F29", fontWeight: 650 }}>0.0% variance</span>
              </div>

              {/* Right: Policy & approvals */}
              <div style={{ padding: "0.55rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DDE6E0", fontSize: "0.8125rem", display: "grid", gap: "0.25rem" }}>
                <strong style={{ color: "#102F29" }}>Policy rule</strong>
                <span style={{ color: "#52645A" }}>Threshold &le; ₹2L</span>
                <span style={{ color: "#7B5624", fontWeight: 600 }}>&gt;2% supervisor hold</span>
              </div>
            </div>

            {/* Bottom: Reconciliation result */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.65rem",
                padding: "0.55rem 0.7rem",
                borderRadius: 6,
                background: confirmed ? "#E3F2EC" : "#F5EDE0",
                color: confirmed ? "#102F29" : "#7B5624",
                fontSize: "0.8125rem",
                fontWeight: 650,
              }}
            >
              <span>{confirmed ? "Reconciled within tolerance · Receipt #REC-408" : "Matching PO & tax schedule…"}</span>
              <span style={{ color: "#176B61" }}>Confirmed</span>
            </div>
          </div>
        </section>
      </div>

      {/* Discreet replay button */}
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
