"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  Bell,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckCircle2,
  CircleCheck,
  FileText,
  Gauge,
  GitBranch,
  GraduationCap,
  Layers,
  LayoutGrid,
  LockKeyhole,
  Play,
  Plug,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import type { PulseSuiteId } from "../pulse-page/PulseHeroScene";
import { SpatialStage3D } from "../kinetic/SpatialStage3D";
import styles from "./product-case.module.css";

const SUITE_ITEMS: readonly {
  id: PulseSuiteId;
  label: string;
  desc: string;
  Icon: typeof CalendarClock;
}[] = [
  { id: "plan", label: "Plan", desc: "Align demand, capacity and work", Icon: CalendarClock },
  { id: "deliver", label: "Deliver", desc: "Execute with the right expertise", Icon: Layers },
  { id: "perform", label: "Perform", desc: "Track output, quality and SLA", Icon: TrendingUp },
  { id: "assure", label: "Assure", desc: "Maintain compliance and control", Icon: ShieldCheck },
  { id: "develop", label: "Develop", desc: "Build skills and cross-coverage", Icon: GraduationCap },
  { id: "economics", label: "Economics", desc: "Manage margin and commercials", Icon: Wallet },
  { id: "transform", label: "Transform", desc: "Drive continuous improvement", Icon: Sparkles },
] as const;

const CHART_SERIES = [
  { label: "Mar 3", demand: 6420, capacity: 6450, util: 6680 },
  { label: "Mar 10", demand: 6640, capacity: 6580, util: 6910 },
  { label: "Mar 24", demand: 6690, capacity: 6620, util: 7020 },
  { label: "Mar 31", demand: 7040, capacity: 6910, util: 7340 },
  { label: "Apr 7", demand: 6760, capacity: 6710, util: 7180 },
  { label: "Apr 13", demand: 7040, capacity: 6840, util: 7490 },
] as const;

const CAPACITY_PLANS = [
  {
    ariaName: "Current plan",
    title: "Current plan (1,000)",
    sub: "Existing team · leaves 200 invoices beyond capacity",
    staff: 0,
    automation: 0,
    summaryLabel: "200 invoices short",
    gapShort: "200 short",
    riskLabel: "24",
    contribution: "Baseline ₹0",
    contributionSub: "No incremental lift",
    qualifiedTotal: "6,685",
    util: "87.8%",
    chartAprLift: 0,
    explanation:
      "The current team can process 1,000 invoices. That leaves 200 invoices beyond the existing plan.",
  },
  {
    ariaName: "Move qualified staff",
    title: "Reallocate 120 units",
    sub: "Move qualified staff from low-risk donor queues",
    staff: 120,
    automation: 0,
    summaryLabel: "80 invoices short",
    gapShort: "80 short",
    riskLabel: "24 → 14",
    contribution: "+₹1.12L",
    contributionSub: "+23% contribution",
    qualifiedTotal: "6,805",
    util: "88.4%",
    chartAprLift: 120,
    explanation:
      "Transfer qualified time only after confirming the source queue keeps its donor commitment floor.",
  },
  {
    ariaName: "Add eligible work",
    title: "Combined +120 / +80 (1,200)",
    sub: "Reallocate 120 + 80 rule-eligible matching invoices",
    staff: 120,
    automation: 80,
    summaryLabel: "1,200 invoices planned",
    gapShort: "0 planned gap",
    riskLabel: "24 → 6",
    contribution: "+₹1.96L",
    contributionSub: "+40% contribution",
    qualifiedTotal: "6,885",
    util: "87.2%",
    chartAprLift: 200,
    explanation:
      "80 invoices qualify for deterministic matching under approved rules. Coverage remains contingent on staffing and rule sign-off.",
  },
] as const;

const WORK_QUEUES = [
  { name: "Invoice matching", demand: "2,640", capacity: "2,520", util: "94.8%", sla: "> 98%", baseStatus: "At risk" },
  { name: "Payment posting", demand: "1,560", capacity: "1,640", util: "95.1%", sla: "> 99%", baseStatus: "On track" },
  { name: "Vendor setup", demand: "680", capacity: "720", util: "94.4%", sla: "> 98%", baseStatus: "On track" },
  { name: "Exceptions (review)", demand: "460", capacity: "560", util: "82.1%", sla: "> 95%", baseStatus: "Monitor" },
] as const;

const SKILL_CAPACITY = [
  { skill: "Invoice processing", pct: 72 },
  { skill: "Payment operations", pct: 58 },
  { skill: "Vendor management", pct: 49 },
  { skill: "Exceptions review", pct: 83 },
] as const;

export function PulseCaseHero({
  activeSuite = "plan",
  onSelectSuite,
}: {
  activeSuite?: PulseSuiteId;
  onSelectSuite?: (suite: PulseSuiteId) => void;
}) {
  const [selected, setSelected] = useState(0);
  const [sidebarMode, setSidebarMode] = useState<"overview" | PulseSuiteId>("overview");
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const prefersReduced = Boolean(useReducedMotion());
  const demand = 1200;
  const existing = 1000;
  const plan = CAPACITY_PLANS[selected]!;
  const planned = existing + plan.staff + plan.automation;

  const handleSuiteJump = (suite: PulseSuiteId) => {
    setSidebarMode(suite);
    onSelectSuite?.(suite);
    const target = document.getElementById("capabilities-carousel");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      className={styles.pulse}
      aria-labelledby="case-pulse-title"
      onMouseMove={(e) => {
        if (prefersReduced) return;
        const r = e.currentTarget.getBoundingClientRect();
        setMousePos({
          x: ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2,
          y: ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2,
        });
      }}
      onMouseLeave={() => setMousePos({ x: 0, y: 0 })}
    >
      {/* 3D Volumetric Particle & Sculpted Wave Field on warm ivory canvas */}
      <SpatialStage3D
        variant="pulse-ivory"
        className={styles.pulseWave}
        mouseX={mousePos.x}
        mouseY={mousePos.y}
      />

      <div className={`ed-wrap ${styles.container}`}>
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}>Ekarvo Pulse</p>
            <h1 id="case-pulse-title">
              Run the operation with the whole picture.
            </h1>
          </div>
          <div>
            <p>
              Operational intelligence to plan, deliver and improve enterprise
              work across people, technology and expertise.
            </p>
            <div className={styles.links}>
              <Link href="/sign-in" className="ed-btn">
                Open Pulse <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <a href="#capabilities-carousel" className="ed-link">
                Explore the suites <ArrowDown size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Full-Scale 3D Pulse Operations Command Center + Z-Lifted Intervention Card */}
        <div
          className={styles.pulseStage}
          style={
            prefersReduced
              ? undefined
              : {
                  transform: `rotateY(${(mousePos.x * 1.25).toFixed(2)}deg) rotateX(${(-mousePos.y * 0.9).toFixed(2)}deg)`,
                }
          }
        >
          <motion.div
            className={styles.pulseFrame}
            initial={prefersReduced ? false : { opacity: 0.9, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.pulseShell}>
              {/* Dark-Emerald Left Navigation Sidebar */}
              <aside className={styles.sidebar} aria-label="Pulse Command Center suites">
                <div className={styles.sidebarBrand}>
                  <div className={styles.sidebarBadge}>
                    <Activity size={16} aria-hidden="true" />
                  </div>
                  <div>
                    <div style={{ fontSize: "0.92rem", fontWeight: 700, color: "#FFFFFF", lineHeight: 1.1 }}>
                      Pulse
                    </div>
                    <div style={{ fontSize: "0.68rem", color: "#9CBAB0" }}>
                      Operations Intelligence
                    </div>
                  </div>
                </div>

                <nav className={styles.sidebarNav} aria-label="Command center views">
                  <button
                    type="button"
                    className={styles.sidebarBtn}
                    data-active={sidebarMode === "overview"}
                    onClick={() => setSidebarMode("overview")}
                  >
                    <LayoutGrid size={14} color={sidebarMode === "overview" ? "#8FE2C4" : "#8AA89E"} aria-hidden="true" />
                    <span>Overview</span>
                  </button>
                  {SUITE_ITEMS.map(({ id, label, Icon }) => {
                    const isActive = sidebarMode === id || (sidebarMode !== "overview" && activeSuite === id);
                    return (
                      <button
                        key={id}
                        type="button"
                        className={styles.sidebarBtn}
                        data-active={isActive}
                        onClick={() => handleSuiteJump(id)}
                      >
                        <Icon size={14} color={isActive ? "#8FE2C4" : "#8AA89E"} aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </nav>
              </aside>

              {/* Main Operations Command Center Canvas */}
              <div className={styles.pulseMain}>
                <div className={styles.pulseToolbar}>
                  <div>
                    <strong style={{ display: "block", fontSize: "1.18rem", fontWeight: 700, color: "#0D2622", letterSpacing: "-0.02em" }}>
                      Operations Command Center
                    </strong>
                    <span style={{ fontSize: "0.75rem", color: "#45584F" }}>
                      Finance Operations · AP Close (Monthly) · Northeast + West
                    </span>
                  </div>

                  <div className={styles.pulseToolbarMeta}>
                    <span className={styles.toolbarChip}>
                      <Calendar size={13} aria-hidden="true" />
                      <span>Mar 3 – Apr 13, 2025</span>
                    </span>
                    <span className={styles.toolbarIcon} aria-hidden="true">
                      <Search size={13} />
                    </span>
                    <span className={styles.toolbarIcon} aria-hidden="true">
                      <Bell size={13} />
                    </span>
                    <span
                      aria-hidden="true"
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 999,
                        background: "#E2ECE7",
                        color: "#0D2622",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      AS
                    </span>
                  </div>
                </div>

                {/* 5 Authentic KPI Cards */}
                <div className={styles.kpiGrid}>
                  {[
                    { label: "Forecast demand", val: "6,840", sub: "▲ +12% vs. prior period", Icon: Layers, risk: false },
                    { label: "Qualified capacity", val: plan.qualifiedTotal, sub: "▲ +10% vs. prior period", Icon: Users, risk: false },
                    { label: "Utilization", val: plan.util, sub: "✓ Within target", Icon: Gauge, risk: false },
                    { label: "Service commitments", val: "103.6%", sub: "vs. 98% target", Icon: Target, risk: false },
                    {
                      label: "At risk",
                      val: plan.riskLabel,
                      sub: selected === 0 ? "— Requires action" : "Reduced via plan",
                      Icon: AlertTriangle,
                      risk: selected === 0,
                    },
                  ].map((kpi) => {
                    const KpiIcon = kpi.Icon;
                    return (
                      <div key={kpi.label} className={styles.kpiCard} data-risk={kpi.risk}>
                        <div className={styles.kpiHead}>
                          <span>{kpi.label}</span>
                          <KpiIcon size={13} color={kpi.risk ? "#9E5E16" : "#0B6158"} aria-hidden="true" />
                        </div>
                        <div className={styles.kpiVal}>{kpi.val}</div>
                        <div className={styles.kpiSub}>{kpi.sub}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Middle Row: Demand vs. Qualified Capacity Chart + Service Risk Strip */}
                <div className={styles.pulseMiddleRow}>
                  <div className={styles.panelCard}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                      <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>
                        Demand vs. qualified capacity
                      </strong>
                      <span style={{ fontSize: "0.72rem", color: "#45584F", fontWeight: 600 }}>
                        {planned.toLocaleString()} / {demand.toLocaleString()} AP Close target
                      </span>
                    </div>

                    <svg
                      role="img"
                      aria-label={`Demand versus qualified capacity: ${planned} planned of ${demand} invoices across 1,000 existing capacity`}
                      viewBox="0 0 430 156"
                      width="100%"
                      style={{ display: "block" }}
                    >
                      {[8000, 7500, 7000, 6500, 6000, 5000].map((tick, i) => {
                        const y = 14 + i * 22;
                        return (
                          <g key={tick}>
                            <text x={2} y={y + 3} fontSize="8.5" fill="#45584F">
                              {tick.toLocaleString()}
                            </text>
                            <line x1={34} y1={y} x2={420} y2={y} stroke="#EEF2EF" strokeWidth={1} />
                          </g>
                        );
                      })}

                      {CHART_SERIES.map((pt, i) => {
                        const xBase = 48 + i * 62;
                        const cap = pt.capacity + (i === 5 ? plan.chartAprLift : 0);
                        const yDem = 124 - ((pt.demand - 5000) / 3000) * 110;
                        const hDem = Math.max(8, 124 - yDem);
                        const yCap = 124 - ((cap - 5000) / 3000) * 110;
                        const hCap = Math.max(8, 124 - yCap);
                        return (
                          <g key={pt.label}>
                            <rect x={xBase} y={yDem} width={18} height={hDem} rx={2.5} fill="#0D4B43" />
                            <rect
                              x={xBase + 20}
                              y={yCap}
                              width={18}
                              height={hCap}
                              rx={2.5}
                              fill={i === 5 && plan.chartAprLift > 0 ? "#43997E" : "#7AC1A7"}
                            />
                            <text x={xBase + 19} y={140} fontSize="8.5" fill="#45584F" textAnchor="middle">
                              {pt.label}
                            </text>
                          </g>
                        );
                      })}

                      <path
                        d={CHART_SERIES.map((pt, i) => {
                          const cx = 67 + i * 62;
                          const utilAdj = pt.util + (i === 5 ? plan.chartAprLift * 0.45 : 0);
                          const cy = 124 - ((utilAdj - 5000) / 3000) * 110;
                          return `${i === 0 ? "M" : "L"} ${cx} ${cy.toFixed(1)}`;
                        }).join(" ")}
                        fill="none"
                        stroke="#0B6158"
                        strokeWidth={2}
                      />
                      {CHART_SERIES.map((pt, i) => {
                        const cx = 67 + i * 62;
                        const utilAdj = pt.util + (i === 5 ? plan.chartAprLift * 0.45 : 0);
                        const cy = 124 - ((utilAdj - 5000) / 3000) * 110;
                        return (
                          <circle
                            key={pt.label}
                            cx={cx}
                            cy={cy}
                            r={3.2}
                            fill="#FFFFFF"
                            stroke="#0B6158"
                            strokeWidth={2}
                          />
                        );
                      })}
                    </svg>

                    <div style={{ display: "flex", justifyContent: "center", gap: "1rem", fontSize: "0.7rem", color: "#45584F" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <i style={{ width: 8, height: 8, borderRadius: 2, background: "#0D4B43" }} /> Demand
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <i style={{ width: 8, height: 8, borderRadius: 2, background: "#7AC1A7" }} /> Qualified capacity
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <i style={{ width: 10, height: 2, background: "#0B6158" }} /> Utilization
                      </span>
                    </div>
                  </div>

                  {/* Service Risk Status Card */}
                  <div className={styles.panelCard}>
                    <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>Service risk</strong>
                    <div style={{ display: "grid", gap: "0.42rem" }}>
                      {[
                        {
                          name: "Invoice matching",
                          status: selected === 0 ? "At risk" : selected === 1 ? "Monitor" : "Covered (plan)",
                          tone: selected === 0 ? "amber" : selected === 1 ? "amber" : "green",
                        },
                        { name: "Payment posting", status: "On track", tone: "green" },
                        { name: "Vendor setup", status: "On track", tone: "green" },
                        { name: "Exceptions (review)", status: "Monitor", tone: "amber" },
                      ].map((row) => (
                        <div
                          key={row.name}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "0.4rem",
                            padding: "0.42rem 0.55rem",
                            borderRadius: 6,
                            background: "#FAFBF9",
                            border: "1px solid #E8EFEA",
                            fontSize: "0.75rem",
                          }}
                        >
                          <span style={{ fontWeight: 600, color: "#102F29" }}>{row.name}</span>
                          <span
                            className={styles.statusPill}
                            style={{
                              background: row.tone === "amber" ? "#FDF4E4" : "#E5F3ED",
                              color: row.tone === "amber" ? "#7D4B10" : "#0B6158",
                            }}
                          >
                            {row.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Spacer slot on desktop where Operating Intervention card overlaps */}
                  <div aria-hidden="true" />
                </div>

                {/* Bottom Row: Work Queue Status & Capacity by Skill */}
                <div className={styles.pulseBottomRow}>
                  <div className={styles.panelCard}>
                    <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>Work queue status</strong>
                    <div>
                      <div className={styles.queueTableHeader}>
                        <span>Work queue</span>
                        <span>Demand</span>
                        <span className={styles.queueColHideSm}>Capacity</span>
                        <span className={styles.queueColHideSm}>SLA</span>
                        <span>Status</span>
                      </div>
                      {WORK_QUEUES.map((q, idx) => {
                        const statusText =
                          idx === 0 && selected === 2
                            ? "Planned"
                            : idx === 0 && selected === 1
                              ? "Monitor"
                              : q.baseStatus;
                        const isRisk = statusText === "At risk" || statusText === "Monitor";
                        return (
                          <div key={q.name} className={styles.queueTableRow}>
                            <strong style={{ color: "#0D2622", fontWeight: 620 }}>{q.name}</strong>
                            <span>{q.demand}</span>
                            <span className={styles.queueColHideSm}>{q.capacity}</span>
                            <span className={styles.queueColHideSm}>{q.sla}</span>
                            <span
                              className={styles.statusPill}
                              style={{
                                background: isRisk ? "#FDF4E4" : "#E5F3ED",
                                color: isRisk ? "#7D4B10" : "#0B6158",
                              }}
                            >
                              {statusText}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className={styles.panelCard}>
                    <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>Capacity by skill</strong>
                    <div style={{ display: "grid", gap: "0.48rem" }}>
                      {SKILL_CAPACITY.map((s) => (
                        <div key={s.skill} className={styles.skillBarRow}>
                          <span style={{ color: "#3F534A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {s.skill}
                          </span>
                          <div style={{ height: 8, borderRadius: 4, background: "#E5ECE8", overflow: "hidden" }}>
                            <div style={{ width: `${s.pct}%`, height: "100%", background: "#0B6158", borderRadius: 4 }} />
                          </div>
                          <strong style={{ color: "#0D2622", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                            {s.pct}%
                          </strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div aria-hidden="true" />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Elevated Overlapping Operating Intervention Card */}
          <div className={styles.interventionCard}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.38rem", fontSize: "0.95rem", fontWeight: 700, color: "#0D2622" }}>
                <Zap size={15} color="#0B6158" aria-hidden="true" />
                <span>Operating intervention</span>
              </div>
              <p style={{ margin: "0.22rem 0 0", fontSize: "0.76rem", lineHeight: 1.4, color: "#45584F" }}>
                Can we take +200 invoices next week without impacting donor commitments?
              </p>
            </div>

            <div role="group" aria-label="Change capacity plan" className={styles.interventionOptions}>
              {CAPACITY_PLANS.map((opt, index) => (
                <button
                  type="button"
                  key={opt.ariaName}
                  aria-label={opt.ariaName}
                  aria-pressed={selected === index}
                  onClick={() => setSelected(index)}
                  className={styles.interventionBtn}
                >
                  <span className={styles.radioDot}>
                    {selected === index && <i style={{ width: 5, height: 5, borderRadius: 999, background: "#FFFFFF" }} />}
                  </span>
                  <span>
                    <strong style={{ display: "block", fontSize: "0.8rem", color: "#0D2622" }}>
                      {opt.title}
                    </strong>
                    <span style={{ display: "block", fontSize: "0.69rem", color: "#45584F", lineHeight: 1.3 }}>
                      {opt.sub}
                    </span>
                  </span>
                </button>
              ))}
            </div>

            <div aria-live="polite" className={styles.consequence}>
              <strong style={{ fontSize: "0.95rem", color: "#0D2622" }}>
                {plan.summaryLabel}
              </strong>
              <p style={{ margin: 0, fontSize: "0.74rem", color: "#354940", lineHeight: 1.38 }}>
                {plan.explanation}
              </p>
              <div className={styles.consequenceMetrics}>
                <div>
                  <span style={{ display: "block", fontSize: "0.64rem", color: "#45584F" }}>Planned gap</span>
                  <strong style={{ fontSize: "0.78rem", color: selected === 2 ? "#0B6158" : "#7D4B10" }}>
                    {plan.gapShort}
                  </strong>
                </div>
                <div>
                  <span style={{ display: "block", fontSize: "0.64rem", color: "#45584F" }}>Service risk</span>
                  <strong style={{ fontSize: "0.78rem", color: "#0D2622" }}>
                    {plan.riskLabel}
                  </strong>
                </div>
                <div>
                  <span style={{ display: "block", fontSize: "0.64rem", color: "#45584F" }}>Contribution</span>
                  <strong style={{ fontSize: "0.78rem", color: "#0B6158" }}>
                    {plan.contribution}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 7-Suite Interactive Navigation Strip */}
        <nav aria-label="Pulse seven capability suites strip" className={styles.suiteStrip}>
          {SUITE_ITEMS.map(({ id, label, desc, Icon }) => (
            <button
              key={id}
              type="button"
              data-active={activeSuite === id}
              onClick={() => handleSuiteJump(id)}
              className={styles.suiteStripBtn}
            >
              <Icon size={15} color="#0B6158" style={{ marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
              <span>
                <strong style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "#0D2622" }}>
                  {label}
                </strong>
                <span style={{ display: "block", fontSize: "0.71rem", lineHeight: 1.3, color: "#45584F" }}>
                  {desc}
                </span>
              </span>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}

const REVIEW_STATES = [
  {
    name: "Read invoice",
    badge: "Reading fields",
    headline: "Identify the source fields",
    detail:
      "Invoice INV-4082 lists Northstar Logistics, PO-8841 and two separate charges.",
    stepIndex: 0,
  },
  {
    name: "Match purchase order",
    badge: "PO matched",
    headline: "The ₹48,000 base amount matches",
    detail:
      "The supplier and purchase-order amount agree. PO-8841 contains no freight line.",
    stepIndex: 1,
  },
  {
    name: "Review unlisted freight",
    badge: "Review required",
    headline: "₹500 requires approval",
    detail:
      "The purchase order does not authorize this line. Posting remains on hold until the controller records a decision.",
    stepIndex: 2,
  },
] as const;

const DRIVE_NAV_LINKS = [
  { label: "Knowledge", href: "#capture", Icon: BookOpen, active: false },
  { label: "Expertise", href: "#capture", Icon: Layers, active: false },
  { label: "Workflows", href: "#execution-modes", Icon: GitBranch, active: false },
  { label: "Execution", href: "#verify-invoice", Icon: Play, active: true },
  { label: "Evaluations", href: "#capabilities", Icon: ShieldCheck, active: false },
  { label: "Connections", href: "#explore-drive", Icon: Plug, active: false },
] as const;

const EXECUTION_STEPS = [
  { num: 1, label: "Read" },
  { num: 2, label: "Match" },
  { num: 3, label: "Review" },
  { num: 4, label: "Approve" },
  { num: 5, label: "Post" },
] as const;

export function DriveCaseHero() {
  const [stage, setStage] = useState(2);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const prefersReduced = Boolean(useReducedMotion());
  const state = REVIEW_STATES[stage]!;

  return (
    <section
      className={styles.drive}
      aria-labelledby="case-drive-title"
      onMouseMove={(e) => {
        if (prefersReduced) return;
        const r = e.currentTarget.getBoundingClientRect();
        setMousePos({
          x: ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2,
          y: ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2,
        });
      }}
      onMouseLeave={() => setMousePos({ x: 0, y: 0 })}
    >
      {/* 3D Volumetric Field & Optical Streams on deep-emerald gradient */}
      <SpatialStage3D
        variant="drive-hero"
        className={styles.driveWave}
        mouseX={mousePos.x}
        mouseY={mousePos.y}
      />

      <div className={`ed-wrap ${styles.container}`}>
        <div className={styles.driveLayout}>
          <div className={styles.driveIntro}>
            <p className={styles.eyebrow}>Enterprise Execution · Ekarvo Drive</p>
            <h1 id="case-drive-title">
              Turn enterprise expertise into execution.
            </h1>
            <p>
              Read the work. Apply business rules. Act within approved authority.
              Verify every outcome against supporting evidence.
            </p>
            <a href="#capture" className="ed-btn">
              Explore Drive <ArrowDown size={17} aria-hidden="true" />
            </a>
          </div>

          <motion.div
            className={styles.window}
            initial={prefersReduced ? false : { opacity: 0.9, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            style={
              prefersReduced
                ? undefined
                : {
                    transform: `rotateY(${(-4.2 + mousePos.x * 1.4).toFixed(2)}deg) rotateX(${(1.1 - mousePos.y * 1.0).toFixed(2)}deg) translateZ(18px)`,
                  }
            }
          >
            <header className={styles.barTitle}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem" }}>
                <FileText size={18} color="#8FE2C4" aria-hidden="true" />
                <strong>Drive / Invoice reconciliation</strong>
              </div>
              <span
                className={styles.barBadge}
                style={{
                  background: stage === 2 ? "rgba(197, 126, 34, 0.28)" : "rgba(143, 226, 196, 0.18)",
                  color: stage === 2 ? "#F6D49B" : "#8FE2C4",
                  border: `1px solid ${stage === 2 ? "rgba(246, 212, 155, 0.4)" : "rgba(143, 226, 196, 0.36)"}`,
                }}
              >
                {state.badge}
              </span>
            </header>

            <div className={styles.driveShell}>
              <nav className={styles.driveSidebar} aria-label="Drive workspace navigation">
                {DRIVE_NAV_LINKS.map(({ label, href, Icon, active }) => (
                  <a
                    key={label}
                    href={href}
                    className={styles.driveSidebarLink}
                    data-active={active}
                  >
                    <Icon size={13} aria-hidden="true" />
                    <span>{label}</span>
                  </a>
                ))}
              </nav>

              <div className={styles.driveBody}>
                <div className={styles.driveWork}>
                  {/* Left: Invoice INV-4082 */}
                  <div>
                    <div style={{ marginBottom: "0.45rem" }}>
                      <strong style={{ display: "block", fontSize: "0.92rem", color: "#0D2622" }}>
                        Invoice INV-4082
                      </strong>
                      <span style={{ fontSize: "0.74rem", color: "#45584F" }}>
                        Accounts payable
                      </span>
                    </div>

                    <div className={styles.invoice}>
                      <span className={styles.eyebrow} style={{ color: "#0B6158" }}>
                        Invoice
                      </span>
                      <strong>Northstar Logistics</strong>
                      <span>PO reference · PO-8841</span>
                      <dl>
                        <div>
                          <dt>Transport</dt>
                          <dd>₹48,000</dd>
                        </div>
                        <div data-freight={stage >= 1 ? "true" : undefined}>
                          <dt>Freight surcharge</dt>
                          <dd>₹500</dd>
                        </div>
                        <div>
                          <dt>Total</dt>
                          <dd>₹48,500</dd>
                        </div>
                      </dl>
                      <span style={{ fontSize: "0.72rem", color: "#52645A", marginTop: "0.3rem" }}>
                        1 source document
                      </span>
                    </div>
                  </div>

                  {/* Right: Purchase order comparison + Decision Callout */}
                  <div className={styles.poComparison}>
                    <div>
                      <strong style={{ display: "block", fontSize: "0.92rem", color: "#0D2622" }}>
                        Purchase order comparison
                      </strong>
                      <span style={{ fontSize: "0.74rem", color: "#45584F" }}>
                        Applied expertise · Invoice matching
                      </span>
                    </div>

                    <div className={styles.poRow}>
                      <div>
                        <span style={{ display: "block", fontSize: "0.7rem", color: "#45584F" }}>Supplier</span>
                        <strong style={{ color: "#0D2622" }}>Northstar Logistics</strong>
                      </div>
                      <span style={{ fontWeight: 700, color: "#0B6158" }}>
                        {stage === 0 ? "Extracted" : "✓ Matched"}
                      </span>
                    </div>

                    <div className={styles.poRow}>
                      <div>
                        <span style={{ display: "block", fontSize: "0.7rem", color: "#45584F" }}>PO amount</span>
                        <strong style={{ color: "#0D2622" }}>₹48,000</strong>
                      </div>
                      <span style={{ fontWeight: 700, color: stage === 0 ? "#45584F" : "#0B6158" }}>
                        {stage === 0 ? "Pending" : "✓ Matched"}
                      </span>
                    </div>

                    <div className={styles.poRow} data-exception={stage >= 2 ? "true" : undefined}>
                      <div>
                        <span style={{ display: "block", fontSize: "0.7rem", color: "#45584F" }}>Extra freight</span>
                        <strong style={{ color: stage >= 2 ? "#7D4B10" : "#0D2622" }}>₹500</strong>
                      </div>
                      <span style={{ fontWeight: 700, color: stage >= 2 ? "#7D4B10" : "#45584F" }}>
                        {stage === 2 ? "Review" : stage === 1 ? "Unlisted" : "Pending"}
                      </span>
                    </div>

                    <div
                      className={styles.decision}
                      data-clear={stage < 2 ? "true" : undefined}
                      aria-live="polite"
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                        {stage === 2 ? (
                          <LockKeyhole size={16} color="#8A5311" aria-hidden="true" />
                        ) : (
                          <CircleCheck size={16} color="#0B6158" aria-hidden="true" />
                        )}
                        <h2>{state.headline}</h2>
                      </div>
                      <p>{state.detail}</p>
                      <a className="ed-link" href="#capture" style={{ width: "fit-content", fontSize: "0.8125rem", marginTop: "0.2rem" }}>
                        Trace the procedure <ArrowDown size={15} aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Interactive 5-Step Execution Progress Rail + Stage Controls */}
                <div className={styles.progressRail}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
                    <strong style={{ fontSize: "0.78rem", color: "#0D2622" }}>Execution progress</strong>
                    <span style={{ fontSize: "0.72rem", color: "#45584F" }}>
                      {stage === 2 ? "Paused at step 3 awaiting controller decision" : "Select a step below to inspect"}
                    </span>
                  </div>

                  <div className={styles.progressSteps}>
                    {EXECUTION_STEPS.map((s, idx) => {
                      const dotState =
                        idx < state.stepIndex
                          ? "done"
                          : idx === state.stepIndex
                            ? stage === 2
                              ? "hold"
                              : "done"
                            : "pending";
                      return (
                        <div key={s.label} className={styles.progressStep}>
                          <span className={styles.progressDot} data-state={dotState}>
                            {dotState === "done" ? "✓" : s.num}
                          </span>
                          <span style={{ fontWeight: dotState !== "pending" ? 700 : 500, color: dotState === "hold" ? "#7D4B10" : "#0D2622" }}>
                            {s.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className={styles.stages}
                    role="group"
                    aria-label="Invoice processing stages"
                  >
                    {REVIEW_STATES.map(({ name }, index) => (
                      <button
                        type="button"
                        key={name}
                        aria-pressed={stage === index}
                        onClick={() => setStage(index)}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom 4-Pillar Strip */}
        <div className={styles.drivePillars} aria-hidden="true">
          {["KNOWLEDGE", "EXPERTISE", "EXECUTION", "VERIFICATION"].map((pillar, i) => (
            <div key={pillar} className={styles.drivePillarItem}>
              <span>{pillar}</span>
              {i < 3 && <span className={styles.drivePillarLine} />}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
