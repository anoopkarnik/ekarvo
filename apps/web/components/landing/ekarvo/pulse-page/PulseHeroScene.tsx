"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Bell,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Compass,
  FileSpreadsheet,
  Gauge,
  GraduationCap,
  Layers,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";

export type PulseSuiteId =
  | "plan"
  | "deliver"
  | "perform"
  | "assure"
  | "develop"
  | "economics"
  | "transform";

type HeroDecisionKey = "reallocate" | "automate" | "manual";

const SUITE_RAIL: readonly {
  id: PulseSuiteId;
  label: string;
  desc: string;
  Icon: typeof Calendar;
}[] = [
  { id: "plan", label: "Plan", desc: "Align demand, capacity and work", Icon: CalendarClock },
  { id: "deliver", label: "Deliver", desc: "Execute with the right expertise", Icon: Layers },
  { id: "perform", label: "Perform", desc: "Track output, quality and SLA", Icon: TrendingUp },
  { id: "assure", label: "Assure", desc: "Maintain compliance and control", Icon: ShieldCheck },
  { id: "develop", label: "Develop", desc: "Build skills and cross-coverage", Icon: GraduationCap },
  { id: "economics", label: "Economics", desc: "Manage margin and commercials", Icon: Wallet },
  { id: "transform", label: "Transform", desc: "Drive continuous improvement", Icon: Sparkles },
] as const;

const WORK_QUEUES = [
  { label: "Denial Follow-up", count: "1,248", active: true },
  { label: "Invoice Matching", count: "684", active: false },
  { label: "Claims Intake South", count: "909", active: false },
  { label: "Appeals Desk North", count: "287", active: false },
] as const;

const CHART_WEEKS = [
  { label: "Mar 3", demand: 5450, baseCap: 5480, util: 6350 },
  { label: "Mar 10", demand: 5760, baseCap: 5720, util: 6680 },
  { label: "Mar 17", demand: 5820, baseCap: 5780, util: 6820 },
  { label: "Mar 24", demand: 6360, baseCap: 6180, util: 7060 },
  { label: "Mar 31", demand: 5940, baseCap: 5890, util: 6910 },
  { label: "Apr 7", demand: 6280, baseCap: 6120, util: 7240 },
] as const;

const DECISIONS: Record<
  HeroDecisionKey,
  {
    label: string;
    detail: string;
    capacityText: string;
    utilText: string;
    atRiskText: string;
    costText: string;
    contributionText: string;
    contributionDelta: string;
    addedAprCap: number;
    highlightedQueue: string;
  }
> = {
  reallocate: {
    label: "Reallocate +2 qualified staff",
    detail: "Claims Intake South keeps 909 / 877 donor floor",
    capacityText: "6,805",
    utilText: "88.4%",
    atRiskText: "12",
    costText: "₹65",
    contributionText: "₹35",
    contributionDelta: "▲ +40%",
    addedAprCap: 120,
    highlightedQueue: "Denial Follow-up",
  },
  automate: {
    label: "Redesign 80 routine steps",
    detail: "Deterministic rules + Drive verification gate",
    capacityText: "6,885",
    utilText: "87.8%",
    atRiskText: "4",
    costText: "₹61",
    contributionText: "₹39",
    contributionDelta: "▲ +56%",
    addedAprCap: 200,
    highlightedQueue: "Appeals Desk North",
  },
  manual: {
    label: "Hold current manual plan",
    detail: "Leaves 80-unit capacity gap exposed",
    capacityText: "6,685",
    utilText: "96.4%",
    atRiskText: "24",
    costText: "₹75",
    contributionText: "₹25",
    contributionDelta: "Baseline",
    addedAprCap: 0,
    highlightedQueue: "Denial Follow-up",
  },
};

export function PulseHeroScene({
  onSelectSuite,
}: {
  onSelectSuite?: (suite: PulseSuiteId) => void;
}) {
  const prefersReduced = useReducedMotion() ?? false;
  const [decision, setDecision] = useState<HeroDecisionKey>("reallocate");
  const [applied, setApplied] = useState(false);
  const [seqKey, setSeqKey] = useState(0);
  const [stage, setStage] = useState(prefersReduced ? 3 : 0);

  useEffect(() => {
    if (prefersReduced) {
      setStage(3);
      return;
    }
    setStage(0);
    const t1 = window.setTimeout(() => setStage(1), 220);
    const t2 = window.setTimeout(() => setStage(2), 780);
    const t3 = window.setTimeout(() => setStage(3), 1320);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [prefersReduced, seqKey]);

  const activeDecision = DECISIONS[decision];

  const handlePlayAction = () => {
    setApplied(false);
    setSeqKey((k) => k + 1);
  };

  const handleRailClick = (suite: PulseSuiteId) => {
    onSelectSuite?.(suite);
    const target = document.getElementById("capabilities-carousel");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      className="ed-wrap"
      aria-label="Ekarvo Pulse hero workspace"
      style={{
        position: "relative",
        paddingBlock: "clamp(1.35rem, 2.5vw, 2rem) clamp(1.25rem, 2.2vw, 1.85rem)",
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr)",
        gap: "1.25rem",
      }}
    >
      {/* Subtle curved procedural wave ribbon behind the hero frame */}
      <svg
        viewBox="0 0 1280 560"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "-4%",
          right: "-4%",
          top: "26%",
          width: "108%",
          height: 360,
          pointerEvents: "none",
          zIndex: 0,
        }}
      >
        <path
          d="M 0 190 C 320 90, 620 310, 1280 120 L 1280 280 C 620 420, 320 220, 0 320 Z"
          fill="rgba(23, 107, 97, 0.08)"
        />
        <path
          d="M 0 240 C 340 130, 680 350, 1280 175"
          fill="none"
          stroke="rgba(13, 38, 34, 0.12)"
          strokeWidth={1.4}
        />
      </svg>
      {/* Upper ~25% Header Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.35fr) minmax(0, 0.85fr)",
          gap: "1.5rem 2.5rem",
          alignItems: "end",
        }}
        className="pd-hero-top-split"
      >
        <div style={{ display: "grid", gap: "0.45rem" }}>
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#31544A",
            }}
          >
            EKARVO PULSE
          </span>
          <h1
            style={{
              fontSize: "clamp(2.35rem, 4.15vw, 3.65rem)",
              fontWeight: 600,
              lineHeight: 1.03,
              letterSpacing: "-0.04em",
              color: "#0D2622",
              margin: 0,
              maxWidth: "17ch",
            }}
          >
            Run the operation with the whole picture.
          </h1>
        </div>

        <div style={{ display: "grid", gap: "0.85rem", justifyItems: "start" }}>
          <p
            style={{
              margin: 0,
              fontSize: "1.0625rem",
              lineHeight: 1.48,
              color: "#3F534A",
              maxWidth: "40ch",
            }}
          >
            Operational intelligence to plan, deliver and improve enterprise work across people, technology and expertise.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", alignItems: "center" }}>
            <button
              type="button"
              onClick={handlePlayAction}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                minHeight: 44,
                padding: "0.6rem 1.15rem",
                borderRadius: 7,
                border: "1px solid #0D2622",
                background: "#0D2622",
                color: "#FFFFFF",
                fontSize: "0.9375rem",
                fontWeight: 600,
                cursor: "pointer",
                transition: "transform 200ms ease, background 200ms ease",
              }}
            >
              <span>See Pulse in action</span>
              <Play size={14} fill="currentColor" aria-hidden="true" />
            </button>
            <a
              href="#capabilities-carousel"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                minHeight: 44,
                padding: "0.6rem 1.05rem",
                borderRadius: 7,
                border: "1px solid #9CB0A6",
                background: "#FFFFFF",
                color: "#0D2622",
                fontSize: "0.9375rem",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <span>Explore capabilities</span>
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* Desktop Hero: Finely Engineered Forest-Green Frame & Coordinated Workspace Sequence */}
      <motion.div
        key={seqKey}
        initial={prefersReduced ? false : { opacity: 0.92, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="pd-desktop-only"
        style={{
          position: "relative",
          maxWidth: 1240,
          width: "100%",
          marginInline: "auto",
          borderRadius: 14,
          padding: 6,
          background: "linear-gradient(155deg, #163E37 0%, #0D2622 65%, #091B18 100%)",
          boxShadow:
            "0 44px 96px -22px rgba(13, 38, 34, 0.28), 0 18px 42px -12px rgba(13, 38, 34, 0.16), inset 0 1px 0 rgba(255,255,255,0.16)",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "184px minmax(0, 1fr)",
            borderRadius: 10,
            overflow: "hidden",
            background: "#FFFFFF",
            color: "#102F29",
          }}
        >
          {/* Left Forest App Navigation Panel */}
          <div
            role="region"
            aria-label="Pulse navigation"
            style={{
              background: "linear-gradient(180deg, #0D2622 0%, #0A1E1B 100%)",
              color: "#E8F0EC",
              padding: "0.95rem 0.72rem",
              display: "grid",
              gridTemplateRows: "auto auto 1fr",
              gap: "0.85rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", paddingInline: "0.3rem" }}>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 7,
                  background: "rgba(185, 220, 206, 0.12)",
                  border: "1px solid rgba(185, 220, 206, 0.22)",
                  display: "grid",
                  placeItems: "center",
                  color: "#8FE2C4",
                }}
              >
                <Activity size={16} aria-hidden="true" />
              </div>
              <div>
                <div style={{ fontSize: "0.9375rem", fontWeight: 680, color: "#FFFFFF", lineHeight: 1.1 }}>Pulse</div>
                <div style={{ fontSize: "0.6875rem", color: "#9CBAB0" }}>Operations Intelligence</div>
              </div>
            </div>

            <nav aria-label="Pulse suites" style={{ display: "grid", gap: "0.18rem" }}>
              {SUITE_RAIL.map((item) => {
                const Icon = item.Icon;
                const active = item.id === "plan";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleRailClick(item.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.55rem",
                      width: "100%",
                      padding: "0.42rem 0.6rem",
                      borderRadius: 6,
                      border: active ? "1px solid rgba(143, 226, 196, 0.35)" : "1px solid transparent",
                      background: active ? "linear-gradient(90deg, rgba(23,107,97,0.65), rgba(23,107,97,0.38))" : "transparent",
                      color: active ? "#FFFFFF" : "#C5D8D0",
                      fontSize: "0.8125rem",
                      fontWeight: active ? 650 : 500,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <Icon size={14} style={{ color: active ? "#8FE2C4" : "#8AA89E" }} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div
              style={{
                borderTop: "1px solid rgba(185, 220, 206, 0.14)",
                paddingTop: "0.75rem",
                display: "grid",
                gap: "0.42rem",
                alignContent: "start",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingInline: "0.3rem", color: "#9CBAB0", fontSize: "0.75rem", fontWeight: 600 }}>
                <span>Work queues</span>
                <Search size={12} aria-hidden="true" />
              </div>
              {WORK_QUEUES.map((q) => (
                <div
                  key={q.label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.35rem",
                    padding: "0.28rem 0.35rem",
                    borderRadius: 5,
                    background: stage >= 2 && q.active ? "rgba(185, 220, 206, 0.11)" : "transparent",
                    fontSize: "0.75rem",
                    transition: "background 320ms ease",
                  }}
                >
                  <span style={{ color: q.active ? "#FFFFFF" : "#C5D8D0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {q.label}
                  </span>
                  <span
                    style={{
                      padding: "0.08rem 0.38rem",
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.12)",
                      color: "#E4F1EC",
                      fontSize: "0.6875rem",
                      fontWeight: 650,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {stage >= 1 ? q.count : "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Main Workspace Canvas */}
          <div style={{ padding: "0.9rem 1.05rem", display: "grid", gap: "0.75rem", background: "#FAFBF9" }}>
            {/* Top Toolbar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 680, color: "#0D2622", letterSpacing: "-0.02em" }}>
                  Operating plan
                </h2>
                <div style={{ fontSize: "0.75rem", color: "#52645A", marginTop: "0.1rem" }}>
                  Finance Operations · AP Close ▾
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    padding: "0.32rem 0.65rem",
                    borderRadius: 6,
                    border: "1px solid #D5E0D9",
                    background: "#FFFFFF",
                    fontSize: "0.75rem",
                    fontWeight: 550,
                    color: "#102F29",
                  }}
                >
                  <Calendar size={13} aria-hidden="true" />
                  <span>Mar 3 – Apr 13, 2025 ▾</span>
                </div>
                <button
                  type="button"
                  onClick={handlePlayAction}
                  aria-label="Replay Pulse workspace sequence"
                  title="Replay sequence"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 6,
                    border: "1px solid #D5E0D9",
                    background: "#FFFFFF",
                    color: "#31544A",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                  }}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                </button>
                <div style={{ width: 28, height: 28, borderRadius: 6, border: "1px solid #D5E0D9", background: "#FFFFFF", display: "grid", placeItems: "center", color: "#52645A" }}>
                  <Search size={13} aria-hidden="true" />
                </div>
                <div style={{ width: 28, height: 28, borderRadius: 6, border: "1px solid #D5E0D9", background: "#FFFFFF", display: "grid", placeItems: "center", color: "#52645A" }}>
                  <Bell size={13} aria-hidden="true" />
                </div>
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 999,
                    background: "#E3ECE7",
                    color: "#0D2622",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  JM
                </div>
              </div>
            </div>

            {/* 6 KPI Metric Strip */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: "0.55rem" }}>
              {[
                { label: "Forecast demand", val: "6,840", sub: "▲ +12% vs. prior period", subColor: "#0B6158", Icon: Layers, risk: false },
                { label: "Qualified capacity", val: applied ? activeDecision.capacityText : "6,685", sub: "▲ +10% vs. prior period", subColor: "#0B6158", Icon: Users, risk: false },
                { label: "Utilization", val: applied ? activeDecision.utilText : "87.8%", sub: "✓ Within target", subColor: "#0B6158", Icon: Gauge, risk: false },
                { label: "Service commitments", val: "103.6%", sub: "vs. 98% target", subColor: "#45584F", Icon: Target, risk: false },
                { label: "Quality assurance", val: "99.2%", sub: "+0.6 pp", subColor: "#0B6158", Icon: ShieldCheck, risk: false },
                {
                  label: "At risk",
                  val: applied ? activeDecision.atRiskText : "24",
                  sub: applied && decision !== "manual" ? "Rebalanced via plan" : "— Requires action",
                  subColor: applied && decision !== "manual" ? "#0B6158" : "#7D4B10",
                  Icon: AlertTriangle,
                  risk: !(applied && decision !== "manual"),
                },
              ].map((kpi) => {
                const KpiIcon = kpi.Icon;
                const emphasized = kpi.risk && stage >= 2;
                return (
                  <div
                    key={kpi.label}
                    style={{
                      background: emphasized ? "#FFF9F1" : "#FFFFFF",
                      border: `1px solid ${emphasized ? "#D99B4E" : "#DCE4DE"}`,
                      borderRadius: 8,
                      padding: "0.55rem 0.65rem",
                      boxShadow: emphasized ? "0 6px 16px rgba(189, 146, 84, 0.16)" : "none",
                      transition: "all 350ms ease",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.6875rem", color: "#45584F", fontWeight: 550 }}>
                      <span>{kpi.label}</span>
                      <KpiIcon size={13} style={{ color: kpi.risk ? "#9E5E16" : "#0B6158" }} aria-hidden="true" />
                    </div>
                    <div style={{ fontSize: "1.22rem", fontWeight: 700, color: kpi.risk ? "#7D4B10" : "#0D2622", fontVariantNumeric: "tabular-nums", marginTop: "0.18rem", lineHeight: 1.1 }}>
                      {kpi.val}
                    </div>
                    <div style={{ fontSize: "0.65rem", color: kpi.subColor, fontWeight: 600, marginTop: "0.2rem" }}>
                      {kpi.sub}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Middle Bento Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.38fr) minmax(0, 0.96fr) minmax(0, 0.96fr)", gap: "0.6rem" }}>
              {/* Chart Card */}
              <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 9, padding: "0.7rem 0.8rem", display: "grid", gap: "0.45rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>Demand vs. qualified capacity</strong>
                  <span style={{ fontSize: "0.6875rem", color: "#52645A" }}>Weekly workload &amp; cover</span>
                </div>

                <svg viewBox="0 0 430 156" width="100%" aria-label="Demand versus qualified capacity across six weeks">
                  {[8000, 7000, 6000, 5000, 4000, 3000].map((tick, i) => {
                    const y = 14 + i * 22;
                    return (
                      <g key={tick}>
                        <text x={4} y={y + 3} fontSize="9" fill="#45584F">{tick.toLocaleString()}</text>
                        <line x1={38} y1={y} x2={418} y2={y} stroke="#EEF2EF" strokeWidth={1} />
                      </g>
                    );
                  })}

                  {CHART_WEEKS.map((w, i) => {
                    const xBase = 52 + i * 61;
                    const capVal = w.baseCap + (i >= 4 && applied ? activeDecision.addedAprCap : 0);
                    const yDem = 124 - ((w.demand - 3000) / 5000) * 110;
                    const hDem = 124 - yDem;
                    const yCap = 124 - ((capVal - 3000) / 5000) * 110;
                    const hCap = 124 - yCap;
                    const show = stage >= 1;
                    return (
                      <g key={w.label}>
                        <motion.rect
                          x={xBase}
                          width={18}
                          rx={2}
                          fill="#0D4B43"
                          initial={{ y: 124, height: 0 }}
                          animate={{ y: show ? yDem : 124, height: show ? hDem : 0 }}
                          transition={{ duration: 0.55, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                        />
                        <motion.rect
                          x={xBase + 20}
                          width={18}
                          rx={2}
                          fill={i >= 3 ? "#5AA78D" : "#77BFA5"}
                          initial={{ y: 124, height: 0 }}
                          animate={{ y: show ? yCap : 124, height: show ? hCap : 0 }}
                          transition={{ duration: 0.55, delay: 0.08 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                        />
                        <text x={xBase + 19} y={138} fontSize="9" fill="#52645A" textAnchor="middle">{w.label}</text>
                      </g>
                    );
                  })}

                  <motion.path
                    d={CHART_WEEKS.map((w, i) => {
                      const cx = 71 + i * 61;
                      const cy = 124 - ((w.util - 3000) / 5000) * 110;
                      return `${i === 0 ? "M" : "L"} ${cx} ${cy.toFixed(1)}`;
                    }).join(" ")}
                    fill="none"
                    stroke="#0B6158"
                    strokeWidth={2}
                    initial={{ pathLength: prefersReduced ? 1 : 0 }}
                    animate={{ pathLength: stage >= 1 ? 1 : 0 }}
                    transition={{ duration: 0.75, ease: "easeOut" }}
                  />
                  {CHART_WEEKS.map((w, i) => {
                    const cx = 71 + i * 61;
                    const cy = 124 - ((w.util - 3000) / 5000) * 110;
                    return (
                      <circle key={w.label} cx={cx} cy={cy} r={3.2} fill="#FFFFFF" stroke="#0B6158" strokeWidth={2} />
                    );
                  })}
                </svg>

                <div style={{ display: "flex", justifyContent: "center", gap: "1rem", fontSize: "0.6875rem", color: "#52645A" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <i style={{ width: 8, height: 8, borderRadius: 2, background: "#0D4B43" }} /> Demand
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <i style={{ width: 8, height: 8, borderRadius: 2, background: "#77BFA5" }} /> Qualified capacity
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <i style={{ width: 10, height: 2, background: "#0B6158" }} /> Utilization
                  </span>
                </div>
              </div>

              {/* Operating Decision Card (Appears cleanly next to constrained queues) */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0.35, scale: 0.985 }}
                animate={{ opacity: stage >= 2 ? 1 : 0.4, scale: 1 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #C6D8CE",
                  borderRadius: 9,
                  padding: "0.7rem 0.75rem",
                  display: "grid",
                  gap: "0.45rem",
                  alignContent: "space-between",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.875rem", fontWeight: 700, color: "#0D2622" }}>
                    <Zap size={14} color="#0B6158" aria-hidden="true" />
                    <span>Operating decision</span>
                  </div>
                  <p style={{ margin: "0.22rem 0 0", fontSize: "0.72rem", lineHeight: 1.38, color: "#52645A" }}>
                    Take on +200 invoices next week without impacting commitments.
                  </p>
                </div>

                <div role="radiogroup" aria-label="Operating decision choices" style={{ display: "grid", gap: "0.35rem" }}>
                  {(["reallocate", "automate", "manual"] as const).map((key) => {
                    const item = DECISIONS[key];
                    const selected = decision === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setDecision(key);
                          setApplied(true);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "0.45rem",
                          padding: "0.4rem 0.55rem",
                          borderRadius: 7,
                          border: `1px solid ${selected ? "#0B6158" : "#DCE4DE"}`,
                          background: selected ? "#ECF5F1" : "#FAFBF9",
                          textAlign: "left",
                          cursor: "pointer",
                        }}
                      >
                        <span
                          style={{
                            width: 14,
                            height: 14,
                            marginTop: 2,
                            borderRadius: 999,
                            border: `1.5px solid ${selected ? "#0B6158" : "#9BAEA4"}`,
                            background: selected ? "#0B6158" : "#FFFFFF",
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                          }}
                        >
                          {selected && <i style={{ width: 5, height: 5, borderRadius: 999, background: "#FFFFFF" }} />}
                        </span>
                        <span>
                          <strong style={{ display: "block", fontSize: "0.75rem", color: "#0D2622" }}>{item.label}</strong>
                          <span style={{ fontSize: "0.66rem", color: "#52645A" }}>{item.detail}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setApplied(true)}
                  style={{
                    width: "100%",
                    padding: "0.42rem 0.7rem",
                    borderRadius: 6,
                    border: "none",
                    background: "#0D2622",
                    color: "#FFFFFF",
                    fontSize: "0.75rem",
                    fontWeight: 650,
                    cursor: "pointer",
                  }}
                >
                  {applied ? "Plan consequences active ✓" : "Apply plan →"}
                </button>
              </motion.div>

              {/* Right Column: Reusable Expertise + Commercial View */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0.45 }}
                animate={{ opacity: stage >= 3 ? 1 : 0.65 }}
                transition={{ duration: 0.4 }}
                style={{ display: "grid", gap: "0.55rem" }}
              >
                <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 9, padding: "0.65rem 0.75rem", display: "grid", gap: "0.35rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.8125rem", fontWeight: 700, color: "#0D2622" }}>
                      <FileSpreadsheet size={13} color="#0B6158" aria-hidden="true" /> Reusable expertise
                    </span>
                    <Link href="/landing/products/autonomous-execution" style={{ fontSize: "0.6875rem", color: "#0B6158", fontWeight: 600, textDecoration: "none" }}>
                      View library →
                    </Link>
                  </div>
                  {[
                    ["Invoice matching v3.2", "Applied", true],
                    ["Freight variance review v1.4", "Applied", true],
                    ["PO match & tolerance v2.1", "Available", false],
                  ].map(([title, badge, isApplied]) => (
                    <div key={String(title)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBlock: "0.18rem", borderTop: "1px solid #F0F3F1", fontSize: "0.72rem" }}>
                      <span style={{ color: "#102F29", fontWeight: 550 }}>{title}</span>
                      <span
                        style={{
                          padding: "0.08rem 0.42rem",
                          borderRadius: 5,
                          background: isApplied ? "#E5F3ED" : "#F3F5F4",
                          color: isApplied ? "#0B6158" : "#45584F",
                          fontSize: "0.65rem",
                          fontWeight: 650,
                        }}
                      >
                        {badge}
                      </span>
                    </div>
                  ))}
                </div>

                <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 9, padding: "0.65rem 0.75rem", display: "grid", gap: "0.38rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.8125rem", fontWeight: 700, color: "#0D2622" }}>
                    <Compass size={13} color="#0B6158" aria-hidden="true" />
                    <span>Commercial view</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.4rem", paddingTop: "0.15rem" }}>
                    <div>
                      <div style={{ fontSize: "0.66rem", color: "#45584F" }}>Revenue</div>
                      <strong style={{ fontSize: "1.1rem", color: "#0D2622" }}>₹100</strong>
                    </div>
                    <div>
                      <div style={{ fontSize: "0.66rem", color: "#45584F" }}>Cost</div>
                      <strong style={{ fontSize: "1.1rem", color: "#0D2622" }}>{activeDecision.costText}</strong>
                    </div>
                    <div>
                      <div style={{ fontSize: "0.66rem", color: "#45584F" }}>Contribution</div>
                      <strong style={{ fontSize: "1.1rem", color: "#0B6158" }}>{activeDecision.contributionText}</strong>
                      <div style={{ fontSize: "0.65rem", color: "#0B6158", fontWeight: 700 }}>{activeDecision.contributionDelta}</div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Bottom 3 Panels */}
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.38fr) minmax(0, 0.96fr) minmax(0, 0.96fr)", gap: "0.6rem" }}>
              {/* Work queue health */}
              <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 9, padding: "0.65rem 0.75rem", display: "grid", gap: "0.35rem" }}>
                <strong style={{ fontSize: "0.8125rem", color: "#0D2622" }}>Work queue health</strong>
                <div style={{ display: "grid", gridTemplateColumns: "1.25fr 0.6fr 0.7fr 0.55fr 0.5fr", fontSize: "0.66rem", color: "#45584F", fontWeight: 650, paddingBottom: "0.18rem", borderBottom: "1px solid #EEF2EF" }}>
                  <span>Queue</span>
                  <span>Work items</span>
                  <span>Trend</span>
                  <span>SLA</span>
                  <span>Quality</span>
                </div>
                {[
                  { q: "Denial Follow-up", n: "1,248", sla: "> 98%", qual: "99.3%", trend: "M2,11 L12,7 L22,9 L34,3 L44,5", stroke: "#0B6158" },
                  { q: "Invoice Matching", n: "684", sla: "> 98%", qual: "99.6%", trend: "M2,9 L14,10 L24,6 L34,7 L44,4", stroke: "#0B6158" },
                  { q: "Claims Intake South", n: "909", sla: "> 99%", qual: "99.1%", trend: "M2,7 L14,9 L24,5 L34,8 L44,6", stroke: "#0B6158" },
                  { q: "Appeals Desk North", n: "287", sla: "< 2%", qual: "96.8%", trend: "M2,5 L14,8 L24,6 L34,9 L44,4", stroke: "#D99B4E" },
                ].map((row) => {
                  const hi = row.q === activeDecision.highlightedQueue;
                  return (
                    <div
                      key={row.q}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1.25fr 0.6fr 0.7fr 0.55fr 0.5fr",
                        alignItems: "center",
                        fontSize: "0.7rem",
                        padding: "0.22rem 0.2rem",
                        borderRadius: 4,
                        background: hi && stage >= 2 ? "#F2F8F5" : "transparent",
                        color: "#102F29",
                      }}
                    >
                      <strong style={{ fontWeight: 600 }}>{row.q}</strong>
                      <span style={{ fontVariantNumeric: "tabular-nums" }}>{row.n}</span>
                      <svg width="46" height="14" aria-hidden="true">
                        <path d={row.trend} fill="none" stroke={row.stroke} strokeWidth={1.6} />
                      </svg>
                      <span style={{ color: "#52645A" }}>{row.sla}</span>
                      <span style={{ fontWeight: 650 }}>{row.qual}</span>
                    </div>
                  );
                })}
              </div>

              {/* Capacity by skill */}
              <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 9, padding: "0.65rem 0.75rem", display: "grid", gap: "0.38rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", fontSize: "0.8125rem", fontWeight: 700, color: "#0D2622" }}>
                  <ShieldCheck size={13} color="#0B6158" aria-hidden="true" />
                  <span>Capacity by skill</span>
                </div>
                {[
                  { skill: "Invoice processing", pct: 72 },
                  { skill: "Payment operations", pct: 58 },
                  { skill: "Vendor management", pct: 49 },
                  { skill: "Exceptions review", pct: 83 },
                ].map((s) => (
                  <div key={s.skill} style={{ display: "grid", gridTemplateColumns: "105px 1fr 30px", alignItems: "center", gap: "0.4rem", fontSize: "0.68rem" }}>
                    <span style={{ color: "#3F534A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.skill}</span>
                    <div style={{ height: 7, borderRadius: 4, background: "#E7EFEA", overflow: "hidden" }}>
                      <div style={{ width: `${s.pct}%`, height: "100%", background: "#0B6158", borderRadius: 4 }} />
                    </div>
                    <strong style={{ color: "#0D2622", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{s.pct}%</strong>
                  </div>
                ))}
              </div>

              {/* Quality signals */}
              <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 9, padding: "0.65rem 0.75rem", display: "grid", gap: "0.34rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", fontSize: "0.8125rem", fontWeight: 700, color: "#0D2622" }}>
                  <CheckCircle2 size={13} color="#0B6158" aria-hidden="true" />
                  <span>Quality signals</span>
                </div>
                {[
                  { text: "DQA pass rate stable at 99.2%", ok: true },
                  { text: "Rework < 0.8% (within threshold)", ok: true },
                  { text: "Freight variance exceptions +6", ok: false },
                  { text: "2 new exception patterns detected", ok: false },
                ].map((sig) => (
                  <div key={sig.text} style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.6875rem", color: sig.ok ? "#102F29" : "#7B5624" }}>
                    {sig.ok ? (
                      <CheckCircle2 size={12} color="#0B6158" aria-hidden="true" style={{ flexShrink: 0 }} />
                    ) : (
                      <AlertTriangle size={12} color="#D99B4E" aria-hidden="true" style={{ flexShrink: 0 }} />
                    )}
                    <span>{sig.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Mobile Dedicated Pulse Excerpt Card (Clean, legible, zero shrinking) */}
      <div
        className="pd-mobile-only"
        style={{
          background: "#0D2622",
          borderRadius: 12,
          padding: 5,
          boxShadow: "0 20px 44px rgba(13, 38, 34, 0.22)",
        }}
      >
        <div style={{ background: "#FFFFFF", borderRadius: 8, padding: "1rem", display: "grid", gap: "0.85rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: "1rem", color: "#0D2622" }}>Pulse · Operating plan</strong>
            <span style={{ fontSize: "0.75rem", color: "#0B6158", fontWeight: 650 }}>AP Close · 6 wks</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.55rem" }}>
            <div style={{ padding: "0.6rem", borderRadius: 7, background: "#F5F8F6", border: "1px solid #DCE4DE" }}>
              <div style={{ fontSize: "0.72rem", color: "#52645A" }}>Demand</div>
              <strong style={{ fontSize: "1.25rem", color: "#0D2622" }}>6,840</strong>
            </div>
            <div style={{ padding: "0.6rem", borderRadius: 7, background: "#FFF9F1", border: "1px solid #D99B4E" }}>
              <div style={{ fontSize: "0.72rem", color: "#7B4F18" }}>At risk</div>
              <strong style={{ fontSize: "1.25rem", color: "#7D4B10" }}>{applied ? activeDecision.atRiskText : "24"}</strong>
            </div>
          </div>
          <div style={{ padding: "0.75rem", borderRadius: 8, background: "#ECF5F1", border: "1px solid #0B6158", display: "grid", gap: "0.45rem" }}>
            <strong style={{ fontSize: "0.84rem", color: "#0D2622" }}>Recommended: +120 reallocation &amp; +80 automation</strong>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8125rem", color: "#102F29" }}>
              <span>Contribution: <b>{activeDecision.contributionText}</b> ({activeDecision.contributionDelta})</span>
              <span>SLA: <b>103.6%</b></span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Horizontal 7-Suite Navigation Strip (matches Pulse Hero Reference) */}
      <nav
        aria-label="Pulse seven capability suites strip"
        style={{
          maxWidth: 1240,
          width: "100%",
          marginInline: "auto",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
          gap: "0.55rem 0.75rem",
          paddingTop: "0.35rem",
          borderTop: "1px solid #DCE4DE",
        }}
      >
        {SUITE_RAIL.map((suite) => {
          const Icon = suite.Icon;
          return (
            <button
              key={suite.id}
              type="button"
              onClick={() => handleRailClick(suite.id)}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "0.48rem",
                padding: "0.55rem 0.35rem",
                background: "transparent",
                border: "none",
                borderRadius: 7,
                textAlign: "left",
                cursor: "pointer",
                color: "#102F29",
              }}
            >
              <Icon size={15} color="#0B6158" style={{ marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
              <span>
                <strong style={{ display: "block", fontSize: "0.8125rem", fontWeight: 680, color: "#0D2622" }}>
                  {suite.label}
                </strong>
                <span style={{ display: "block", fontSize: "0.72rem", lineHeight: 1.32, color: "#45584F" }}>
                  {suite.desc}
                </span>
              </span>
            </button>
          );
        })}
      </nav>
    </section>
  );
}
