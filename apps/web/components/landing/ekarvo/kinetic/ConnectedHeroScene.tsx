"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Compass,
  FileCheck2,
  GraduationCap,
  Home,
  Layers,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

const STAGES: readonly SceneStageSpec[] = [
  {
    id: "plan",
    label: "Allocation identified",
    caption: "Pulse surfaces 24 at-risk close items and queues an allocation of 120 units.",
    at: 0,
  },
  {
    id: "handoff",
    label: "Approved allocation transfers",
    caption: "Approved allocation moves from Pulse into Drive for invoice reconciliation.",
    at: 0.34,
  },
  {
    id: "reconciled",
    label: "PO comparison & hold",
    caption: "Drive verifies supplier, qty and base amount on INV-4082 while flagging ₹500 freight.",
    at: 0.72,
  },
] as const;

const PULSE_NAV = [
  { label: "Overview", Icon: Home, active: true },
  { label: "Plan", Icon: Calendar, active: false },
  { label: "Deliver", Icon: ClipboardList, active: false },
  { label: "Perform", Icon: BarChart3, active: false },
  { label: "Assure", Icon: FileCheck2, active: false },
  { label: "Develop", Icon: GraduationCap, active: false },
  { label: "Economics", Icon: TrendingUp, active: false },
  { label: "Transform", Icon: Sparkles, active: false },
] as const;

const CHART_WEEKS = [
  { label: "Mar 3", demand: 5500, capacity: 5560, util: 6320 },
  { label: "Mar 10", demand: 5820, capacity: 5760, util: 6600 },
  { label: "Mar 17", demand: 6010, capacity: 5940, util: 6910 },
  { label: "Mar 24", demand: 6520, capacity: 6260, util: 7160 },
  { label: "Mar 31", demand: 6040, capacity: 5960, util: 6980 },
  { label: "Apr 7", demand: 6420, capacity: 6460, util: 7300 },
] as const;

const WORK_QUEUES = [
  { queue: "Invoice matching", items: "1,248", sla: "> 98%", status: "At risk", warn: true },
  { queue: "Payment approval", items: "312", sla: "> 99%", status: "On track", warn: false },
  { queue: "Vendor setup", items: "96", sla: "> 98%", status: "On track", warn: false },
  { queue: "Exceptions (review)", items: "287", sla: "< 2%", status: "Monitor", warn: true },
] as const;

export function ConnectedHeroScene({
  forcedReducedMotion,
  forcedStage,
}: {
  forcedReducedMotion?: boolean;
  forcedStage?: number;
}) {
  const [exceptionApproved, setExceptionApproved] = useState(false);

  const lifecycle = useSceneLifecycle({
    stages: STAGES,
    durationMs: 6000,
    initialStage: 2,
    forcedReducedMotion,
    forcedStage,
  });

  const p = lifecycle.reducedMotion ? 1 : lifecycle.progress;
  const transferActive = p >= 0.32 || lifecycle.reducedMotion;
  const settled = lifecycle.stageIndex >= 2 || lifecycle.reducedMotion;

  return (
    <div
      ref={lifecycle.containerRef}
      className="ek-hero-stage"
      style={{ position: "relative", display: "block", paddingBlock: 0 }}
      aria-label="Ekarvo Pulse operations command center connected to Drive invoice reconciliation"
    >
      <div className="ek-hero-canvas-1280">
        {/* LEFT / BACKGROUND: Genuine Pulse Operations Command Center (930 x 540) */}
        <section
          aria-label="Ekarvo Pulse Operations Command Center"
          className="ek-hero-pulse-abs"
        >
          <div className="ek-hero-pulse-shell" style={{ display: "grid", gridTemplateColumns: "168px minmax(0, 1fr)", height: "100%" }}>
            {/* Live Pulse Left Sidebar */}
            <div
              className="ek-hero-pulse-aside"
              style={{
                background: "#0D2622",
                color: "#CBE0D6",
                padding: "0.95rem 0.7rem",
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", paddingInline: "0.35rem" }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    background: "rgba(185, 220, 206, 0.14)",
                    border: "1px solid rgba(185, 220, 206, 0.32)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#B9DCCE",
                  }}
                >
                  <Activity size={14} />
                </span>
                <div style={{ lineHeight: 1.15 }}>
                  <strong style={{ display: "block", color: "#FFFFFF", fontSize: "0.875rem" }}>Pulse</strong>
                  <span style={{ fontSize: "0.6875rem", color: "#A9C8BC" }}>Operating Intelligence</span>
                </div>
              </div>

              <nav aria-label="Pulse workspace navigation" style={{ display: "grid", gap: "0.2rem" }}>
                {PULSE_NAV.map(({ label, Icon, active }) => (
                  <div
                    key={label}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.55rem",
                      padding: "0.42rem 0.58rem",
                      borderRadius: 6,
                      background: active ? "rgba(185, 220, 206, 0.16)" : "transparent",
                      color: active ? "#FFFFFF" : "#B8D0C5",
                      fontSize: "0.78rem",
                      fontWeight: active ? 650 : 500,
                    }}
                  >
                    <Icon size={14} aria-hidden="true" />
                    <span>{label}</span>
                  </div>
                ))}
              </nav>

              <div style={{ marginTop: "auto", padding: "0.5rem 0.4rem", borderTop: "1px solid rgba(185,220,206,0.16)", fontSize: "0.72rem", color: "#9CC2B3" }}>
                <span>Northstar · Finance AP</span>
              </div>
            </div>

            {/* Pulse Main Canvas */}
            <div style={{ background: "#F9FBFA", padding: "0.85rem 1.05rem", display: "grid", gap: "0.68rem", alignContent: "start" }}>
              {/* Application Bar */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <div>
                  <strong style={{ display: "block", fontSize: "1.0625rem", color: "#102F29", letterSpacing: "-0.02em" }}>
                    Operations Command Center
                  </strong>
                  <span style={{ fontSize: "0.75rem", color: "#52645A" }}>
                    Finance Operations · AP Close · Next 6 weeks
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <Link
                    href="/landing/products/operations-os"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.2rem",
                      fontSize: "0.75rem",
                      fontWeight: 650,
                      color: "#176B61",
                      textDecoration: "none",
                      marginRight: "0.25rem",
                    }}
                  >
                    Explore Ekarvo Pulse <ArrowUpRight size={12} aria-hidden="true" />
                  </Link>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      padding: "0.28rem 0.55rem",
                      borderRadius: 6,
                      border: "1px solid #D5DFD9",
                      background: "#FFFFFF",
                      fontSize: "0.75rem",
                      color: "#102F29",
                      fontWeight: 550,
                    }}
                  >
                    <Calendar size={12} aria-hidden="true" /> Mar 3 – Apr 13, 2025
                  </span>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 6,
                      border: "1px solid #D5DFD9",
                      background: "#FFFFFF",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#52645A",
                    }}
                  >
                    <Search size={12} />
                  </span>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 6,
                      border: "1px solid #D5DFD9",
                      background: "#FFFFFF",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#52645A",
                    }}
                  >
                    <Bell size={12} />
                  </span>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 999,
                      background: "#102F29",
                      color: "#FFFFFF",
                      fontSize: "0.6875rem",
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    AS
                  </span>
                </div>
              </div>

              {/* 5 Authentic KPI Cards */}
              <div className="ek-hero-kpi-5" style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "0.55rem" }}>
                {[
                  { label: "Forecast work", val: "6,840", sub: "▲ +12% vs. prior period", tone: "#0E796E", alert: false },
                  { label: "Qualified capacity", val: transferActive ? "6,805" : "6,685", sub: transferActive ? "▲ +120 units added" : "▲ +10% vs. prior", tone: "#0E796E", alert: false },
                  { label: "Utilization", val: "87.8%", sub: "✓ Within target", tone: "#0E796E", alert: false },
                  { label: "Service commitments", val: "103.6%", sub: "vs. 98% target", tone: "#52645A", alert: false },
                  { label: "At risk", val: "24", sub: settled ? "1 exception held" : "Requires action", tone: "#7B5624", alert: true },
                ].map((k) => (
                  <div
                    key={k.label}
                    style={{
                      background: k.alert ? "#FDF8EE" : "#FFFFFF",
                      border: `1px solid ${k.alert ? "#DEC496" : "#DAE3DD"}`,
                      borderRadius: 7,
                      padding: "0.48rem 0.6rem",
                    }}
                  >
                    <div style={{ fontSize: "0.6875rem", color: "#52645A" }}>{k.label}</div>
                    <strong style={{ display: "block", fontSize: "1.18rem", color: k.alert ? "#7B5624" : "#102F29", fontVariantNumeric: "tabular-nums", lineHeight: 1.2 }}>
                      {k.val}
                    </strong>
                    <div style={{ fontSize: "0.6875rem", color: k.tone, fontWeight: 600 }}>{k.sub}</div>
                  </div>
                ))}
              </div>

              {/* Middle Row: Demand vs. Qualified Capacity Combo Chart + Service Risk (safely left of Drive overlay) */}
              <div className="ek-hero-mid-2" style={{ display: "grid", gridTemplateColumns: "1.55fr 0.72fr", gap: "0.65rem", maxWidth: 660 }}>
                <div style={{ background: "#FFFFFF", border: "1px solid #DAE3DD", borderRadius: 7, padding: "0.55rem 0.72rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem", fontSize: "0.75rem" }}>
                    <strong style={{ color: "#102F29" }}>Demand vs. qualified capacity</strong>
                    <span style={{ color: "#0E796E", fontWeight: 650 }}>6-week outlook</span>
                  </div>
                  <svg viewBox="0 0 430 132" width="100%" role="img" aria-label="Demand versus qualified capacity and utilization trend across six weeks">
                    {[3000, 5000, 7000].map((v) => {
                      const y = 104 - ((v - 2500) / 5200) * 86;
                      return (
                        <g key={v}>
                          <line x1={32} x2={422} y1={y} y2={y} stroke="#E8EEEA" strokeWidth={1} />
                          <text x={27} y={y + 3.5} textAnchor="end" fill="#52645A" fontSize={9.5}>{v.toLocaleString()}</text>
                        </g>
                      );
                    })}
                    {CHART_WEEKS.map((w, idx) => {
                      const gx = 46 + idx * 62;
                      const demH = ((w.demand - 2500) / 5200) * 86;
                      const capVal = idx === 3 && transferActive ? w.capacity + 120 : w.capacity;
                      const capH = ((capVal - 2500) / 5200) * 86;
                      return (
                        <g key={w.label}>
                          <rect x={gx} y={104 - demH} width={15} height={demH} rx={2.5} fill="#102F29" />
                          <rect x={gx + 18} y={104 - capH} width={15} height={capH} rx={2.5} fill="#176B61" />
                          <text x={gx + 16} y={118} textAnchor="middle" fill="#495B51" fontSize={9.5}>{w.label}</text>
                        </g>
                      );
                    })}
                    {/* Utilization Line */}
                    <polyline
                      fill="none"
                      stroke="#4D8F7F"
                      strokeWidth={1.8}
                      points={CHART_WEEKS.map((w, idx) => {
                        const x = 62 + idx * 62;
                        const y = 104 - ((w.util - 2500) / 5200) * 86;
                        return `${x},${y}`;
                      }).join(" ")}
                    />
                    {CHART_WEEKS.map((w, idx) => {
                      const x = 62 + idx * 62;
                      const y = 104 - ((w.util - 2500) / 5200) * 86;
                      return <circle key={w.label} cx={x} cy={y} r={3} fill="#FFFFFF" stroke="#176B61" strokeWidth={1.6} />;
                    })}
                  </svg>
                </div>

                {/* Service Risk List (strictly left of Drive overlap at x=560) */}
                <div style={{ background: "#FFFFFF", border: "1px solid #DAE3DD", borderRadius: 7, padding: "0.55rem 0.65rem", display: "grid", gap: "0.35rem", alignContent: "start" }}>
                  <strong style={{ fontSize: "0.75rem", color: "#102F29" }}>Service risk</strong>
                  {[
                    { name: "AP close – North", pill: settled ? "Covered" : "At risk", warn: !settled },
                    { name: "Vendor queries", pill: "On track", warn: false },
                    { name: "Payment posting", pill: "On track", warn: false },
                  ].map((r) => (
                    <div key={r.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.3rem", fontSize: "0.72rem", padding: "0.3rem 0.4rem", borderRadius: 5, background: "#F7FAF8" }}>
                      <span style={{ color: "#102F29", fontWeight: 550 }}>{r.name}</span>
                      <span style={{ padding: "0.1rem 0.38rem", borderRadius: 4, background: r.warn ? "#F5EDE0" : "#E3F2EC", color: r.warn ? "#7B5624" : "#0E796E", fontWeight: 700, fontSize: "0.68rem" }}>
                        {r.pill}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Row (kept left so Drive sits cleanly in front on right) */}
              <div className="ek-hero-bot-2" style={{ display: "grid", gridTemplateColumns: "1.12fr 0.88fr", gap: "0.55rem", maxWidth: 428 }}>
                <div style={{ background: "#FFFFFF", border: "1px solid #DAE3DD", borderRadius: 7, padding: "0.48rem 0.58rem", display: "grid", gap: "0.24rem" }}>
                  <strong style={{ fontSize: "0.72rem", color: "#102F29" }}>Operational work queues</strong>
                  {WORK_QUEUES.map((q) => (
                    <div key={q.queue} style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: "0.35rem", fontSize: "0.68rem", alignItems: "center", paddingBlock: "0.12rem", borderBottom: "1px solid #EEF3F0" }}>
                      <span style={{ color: "#102F29", fontWeight: 550 }}>{q.queue}</span>
                      <span style={{ color: "#52645A", fontVariantNumeric: "tabular-nums" }}>{q.items}</span>
                      <span style={{ color: q.warn ? "#7B5624" : "#0E796E", fontWeight: 650 }}>{q.status}</span>
                    </div>
                  ))}
                </div>

                {/* Recommended Actions Origin Card */}
                <div style={{ background: "#FFFFFF", border: `1px solid ${transferActive ? "#176B61" : "#DAE3DD"}`, borderRadius: 7, padding: "0.48rem 0.58rem", display: "grid", gap: "0.3rem", alignContent: "start" }}>
                  <strong style={{ fontSize: "0.72rem", color: "#102F29" }}>Recommended actions</strong>
                  <div style={{ padding: "0.34rem 0.45rem", borderRadius: 6, background: "#EAF4EF", border: "1px solid #B7D8C9", fontSize: "0.69rem" }}>
                    <strong style={{ color: "#102F29", display: "block" }}>Allocate 120 units</strong>
                    <span style={{ color: "#495B51" }}>Cover AP close peak</span>
                  </div>
                  <div style={{ padding: "0.3rem 0.45rem", borderRadius: 6, background: "#F7F9F8", fontSize: "0.68rem", color: "#52645A" }}>
                    Rebalance · 80 auto
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Curved Connector Conduit between Pulse Approved Allocation & Drive Invoice */}
        <svg
          viewBox="0 0 1280 570"
          aria-hidden="true"
          className="ek-hero-conduit-svg"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 4 }}
        >
          <motion.path
            d="M 548 395 C 584 395, 594 432, 622 432"
            fill="none"
            stroke="#176B61"
            strokeWidth={2.2}
            strokeLinecap="round"
            initial={false}
            animate={{ pathLength: transferActive ? 1 : 0.2 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.circle
            cx={622}
            cy={432}
            r={4.5}
            fill="#176B61"
            initial={false}
            animate={{ scale: settled ? 1 : 0.6, opacity: transferActive ? 1 : 0.4 }}
            transition={{ duration: 0.35 }}
          />
        </svg>

        {/* Single Shared-Element Animation: Approved Allocation moves from Pulse to Drive bridge */}
        <div
          className="ek-hero-bridge"
          style={{
            position: "absolute",
            left: transferActive ? 452 : 395,
            top: transferActive ? 344 : 418,
            zIndex: 7,
            transition: lifecycle.reducedMotion ? "none" : "left 700ms cubic-bezier(0.22, 1, 0.36, 1), top 700ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <motion.div
            layoutId="approved-allocation-handoff"
            style={{
              background: "#102F29",
              color: "#FFFFFF",
              border: "1.5px solid #2A7C6F",
              borderRadius: 8,
              padding: "0.42rem 0.78rem",
              fontSize: "0.8125rem",
              fontWeight: 650,
              boxShadow: "0 14px 32px rgba(13, 38, 34, 0.24)",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.45rem",
              whiteSpace: "nowrap",
            }}
          >
            <CheckCircle2 size={15} color="#8FE2C4" aria-hidden="true" />
            <span>Approved allocation</span>
            <span style={{ color: "#B9DCCE", fontWeight: 550 }}>· INV-4082</span>
          </motion.div>
        </div>

        {/* RIGHT / FOREGROUND: Drive / Invoice reconciliation (615 x 380) */}
        <section
          aria-label="Drive / Invoice reconciliation"
          className="ek-hero-drive-abs"
        >
          {/* Dark Forest Window Titlebar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "0.55rem 0.9rem",
              background: "#0D2622",
              color: "#FFFFFF",
              fontSize: "0.8125rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Layers size={14} color="#8FE2C4" aria-hidden="true" />
              <strong>Drive / Invoice reconciliation</strong>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              <span
                style={{
                  padding: "0.14rem 0.5rem",
                  borderRadius: 999,
                  background: "rgba(185, 220, 206, 0.16)",
                  border: "1px solid rgba(185, 220, 206, 0.34)",
                  color: "#B9DCCE",
                  fontSize: "0.72rem",
                  fontWeight: 650,
                }}
              >
                Execution
              </span>
              <Link
                href="/landing/products/autonomous-execution"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.2rem",
                  color: "#FFFFFF",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Explore Ekarvo Drive <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div style={{ padding: "0.72rem 0.85rem", display: "grid", gap: "0.65rem" }}>
            {/* Three Interior Panes: Invoice | PO Comparison | Applied Expertise */}
            <div className="ek-hero-drive-cols" style={{ display: "grid", gridTemplateColumns: "1.05fr 1.05fr 0.9fr", gap: "0.6rem" }}>
              {/* Invoice Document */}
              <div style={{ background: "#FFFFFF", border: "1px solid #D5DFD9", borderRadius: 7, padding: "0.55rem 0.65rem", fontSize: "0.72rem", display: "grid", gap: "0.32rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #E5ECE7", paddingBottom: "0.25rem", fontWeight: 650, color: "#176B61" }}>
                  <span>Invoice</span>
                  <span style={{ color: "#52645A" }}>Attachments (2)</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <strong style={{ fontSize: "0.875rem", color: "#102F29" }}>INVOICE</strong>
                  <strong style={{ color: "#102F29" }}>INV-4082</strong>
                </div>
                <div style={{ color: "#52645A", fontSize: "0.6875rem" }}>
                  Northstar Logistics Pvt. Ltd. · Mar 5, 2025 · PO-8841
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "0.24rem 0.35rem", background: "#F6F9F7", borderRadius: 4 }}>
                  <span>Transportation (1)</span>
                  <strong>₹48,000</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "0.24rem 0.35rem", background: "#F5EDE0", borderRadius: 4, color: "#7B5624", fontWeight: 650 }}>
                  <span>Freight surcharge</span>
                  <span>₹500</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #102F29", paddingTop: "0.25rem", fontSize: "0.78rem" }}>
                  <strong>Total</strong>
                  <strong>₹48,500</strong>
                </div>
              </div>

              {/* Purchase Order Comparison */}
              <div style={{ background: "#FFFFFF", border: "1px solid #D5DFD9", borderRadius: 7, padding: "0.55rem 0.65rem", fontSize: "0.71rem", display: "grid", gap: "0.3rem", alignContent: "start" }}>
                <strong style={{ fontSize: "0.75rem", color: "#102F29" }}>Purchase order comparison</strong>
                {[
                  { field: "Supplier", inv: "Northstar", ok: true, res: "Match" },
                  { field: "Quantity", inv: "1", ok: true, res: "Match" },
                  { field: "Amount", inv: "₹48,000", ok: true, res: "Match" },
                  { field: "Freight", inv: "₹500", ok: false, res: exceptionApproved ? "Approved" : "Exception" },
                ].map((r) => (
                  <div
                    key={r.field}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr auto auto",
                      gap: "0.35rem",
                      alignItems: "center",
                      padding: "0.24rem 0.35rem",
                      borderRadius: 4,
                      background: !r.ok && !exceptionApproved ? "#FDF6E9" : "#EAF4EF",
                    }}
                  >
                    <span style={{ color: "#102F29", fontWeight: 550 }}>{r.field}</span>
                    <span style={{ color: "#52645A" }}>{r.inv}</span>
                    <span style={{ color: !r.ok && !exceptionApproved ? "#7B5624" : "#0E796E", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.15rem" }}>
                      {(!r.ok && !exceptionApproved) ? null : <Check size={11} aria-hidden="true" />}
                      {r.res}
                    </span>
                  </div>
                ))}
              </div>

              {/* Applied Expertise Panel */}
              <div style={{ background: "#F7FAF8", border: "1px solid #D5DFD9", borderRadius: 7, padding: "0.55rem 0.6rem", fontSize: "0.7rem", display: "grid", gap: "0.3rem", alignContent: "start" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", color: "#102F29", fontWeight: 700 }}>
                  <Compass size={13} color="#176B61" aria-hidden="true" />
                  <span>Applied expertise</span>
                </div>
                <span style={{ color: "#176B61", fontWeight: 650 }}>Invoice matching v3.2</span>
                <div style={{ padding: "0.28rem 0.4rem", borderRadius: 5, background: "#FFFFFF", border: "1px solid #DAE3DD", display: "grid", gap: "0.18rem" }}>
                  <strong style={{ color: "#102F29" }}>Approval requirements</strong>
                  <span>☑ Match invoice &amp; PO</span>
                  <span>☑ Variance ceiling ≤ 2%</span>
                  <span style={{ color: exceptionApproved ? "#0E796E" : "#7B5624", fontWeight: 600 }}>
                    {exceptionApproved ? "☑ Charge review signed" : "☐ Additional charge sign-off"}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Exception Hold Alert & Action Button */}
            <div
              style={{
                padding: "0.48rem 0.7rem",
                borderRadius: 7,
                background: exceptionApproved ? "#E3F2EC" : "#FDF6E9",
                border: `1px solid ${exceptionApproved ? "#176B61" : "#D9B982"}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.65rem",
                fontSize: "0.74rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: exceptionApproved ? "#102F29" : "#7B5624" }}>
                {exceptionApproved ? <CheckCircle2 size={15} color="#0E796E" aria-hidden="true" /> : <ShieldAlert size={15} color="#7B5624" aria-hidden="true" />}
                <span>
                  <strong>{exceptionApproved ? "Exception reviewed: ₹500 freight cleared" : "Amount exception: ₹500 freight surcharge."}</strong>{" "}
                  {exceptionApproved ? "Receipt logged for INV-4082." : "Not in purchase order. Review and approve."}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setExceptionApproved((v) => !v)}
                style={{
                  minHeight: 44,
                  minWidth: 44,
                  padding: "0.45rem 0.85rem",
                  borderRadius: 6,
                  border: 0,
                  background: "#102F29",
                  color: "#FFFFFF",
                  fontSize: "0.74rem",
                  fontWeight: 650,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {exceptionApproved ? "Reset review" : "Review exception"}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Sequence Replay Strip */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", maxWidth: 1280, margin: "0.65rem auto 0", fontSize: "0.84rem", color: "#495B51" }}>
        <span aria-live="polite">
          {STAGES[lifecycle.stageIndex]?.caption}
        </span>
        {!lifecycle.reducedMotion && (
          <button
            type="button"
            onClick={lifecycle.replay}
            className="ek-seg-btn ek-seg-btn--light"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", minHeight: 44 }}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Replay sequence
          </button>
        )}
      </div>
    </div>
  );
}
