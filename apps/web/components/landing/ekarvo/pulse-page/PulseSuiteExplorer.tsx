"use client";

import { useState } from "react";
import { navigateProductTabs } from "../product-pages/product-tabs";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Wallet,
} from "lucide-react";
import type { PulseSuiteId } from "./PulseHeroScene";

const SUITES: readonly {
  id: PulseSuiteId;
  label: string;
  headline: string;
  summary: string;
  Icon: typeof CalendarClock;
}[] = [
  {
    id: "plan",
    label: "Plan",
    headline: "Match forecast demand to qualified capacity.",
    summary: "Select any constrained work queue to inspect eligible operators, donor floors and allocation moves before releasing schedules.",
    Icon: CalendarClock,
  },
  {
    id: "deliver",
    label: "Deliver",
    headline: "Keep queue execution inside cutoff deadlines.",
    summary: "Track batch progression toward daily filing cutoffs, surface approaching SLA risks and deploy standby cover early.",
    Icon: Layers,
  },
  {
    id: "perform",
    label: "Perform",
    headline: "Understand throughput, utilization and quality together.",
    summary: "Select an individual operator to review handle-time consistency, revision trends and clean-pass reliability.",
    Icon: TrendingUp,
  },
  {
    id: "assure",
    label: "Assure",
    headline: "Trace quality findings to root cause and action.",
    summary: "Inspect sample quality heatmaps across queues and route detected exception clusters directly to SOP updates or coaching.",
    Icon: ShieldCheck,
  },
  {
    id: "develop",
    label: "Develop",
    headline: "Build cross-queue capability before arrival spikes hit.",
    summary: "Select any certification to identify team readiness gaps, qualified mentors and targeted shadowing slots.",
    Icon: GraduationCap,
  },
  {
    id: "economics",
    label: "Economics",
    headline: "See the commercial outcome of every staffing choice.",
    summary: "Connect delivery volume, overtime rates, rework expenses and revenue structure directly to unit contribution.",
    Icon: Wallet,
  },
  {
    id: "transform",
    label: "Transform",
    headline: "Design hybrid human, software and AI delivery.",
    summary: "Evaluate structured step automation where determinism holds while reserving expert judgment for policy exceptions.",
    Icon: Sparkles,
  },
] as const;

const PLAN_QUEUES = [
  {
    id: "inv-match",
    name: "Invoice Matching",
    demand: 1248,
    capacity: 1093,
    gap: 155,
    sla: "16:30 IST",
    skills: ["Three-way PO matching v3.2", "Freight variance check"],
    candidates: [
      { name: "Asha Nair · L3", source: "Payment Posting", gain: "+82 u", donorHeadroom: "106%" },
      { name: "Karan Rao · L2", source: "Vendor Setup", gain: "+73 u", donorHeadroom: "104%" },
    ],
  },
  {
    id: "denials",
    name: "Denial Recovery",
    demand: 920,
    capacity: 640,
    gap: 280,
    sla: "17:00 IST",
    skills: ["Payer CARC v2.3", "Addendum submission"],
    candidates: [
      { name: "Meera Iyer · L3", source: "Claims South", gain: "+160 u", donorHeadroom: "103%" },
      { name: "Rohan Desai · L2", source: "Intake Queue", gain: "+120 u", donorHeadroom: "105%" },
    ],
  },
  {
    id: "exceptions",
    name: "Exceptions (review)",
    demand: 287,
    capacity: 245,
    gap: 42,
    sla: "18:00 IST",
    skills: ["Controller escalation", "Receipt verification"],
    candidates: [
      { name: "Vikram Sen · Senior", source: "Audit Pool", gain: "+42 u", donorHeadroom: "112%" },
    ],
  },
] as const;

const OPERATORS = [
  {
    name: "Priya Nair",
    role: "Senior Operator · AP Close",
    throughput: "148 u/day",
    utilization: "91%",
    quality: "99.6%",
    cycle: "2.8 min",
    trend: [86, 90, 92, 94, 95, 97],
    note: "Zero freight-exception reworks across the last 3 closes.",
  },
  {
    name: "Vikram Sen",
    role: "Specialist · Denial Recovery",
    throughput: "136 u/day",
    utilization: "88%",
    quality: "99.1%",
    cycle: "3.4 min",
    trend: [82, 85, 84, 89, 91, 93],
    note: "Primary mentor for updated Payer CARC v2.3 cohort.",
  },
  {
    name: "Neha Kapoor",
    role: "Operator · Payment Posting",
    throughput: "162 u/day",
    utilization: "86%",
    quality: "98.8%",
    cycle: "2.4 min",
    trend: [79, 82, 86, 88, 90, 92],
    note: "Eligible to flex +80 units to Invoice Matching without OT.",
  },
] as const;

const HEATMAP_CHECKS = [
  {
    id: "po-rate",
    queue: "Invoice Matching",
    check: "PO unit rate variance",
    score: 99.6,
    severity: "low",
    finding: "2 minor decimal rounding variances flagged prior to posting.",
    rootCause: "Legacy supplier ERP export rounded line totals to integer rupees.",
    action: "Applied Drive rule v3.2 tolerance parser; coaching note archived.",
  },
  {
    id: "freight",
    queue: "Invoice Matching",
    check: "Unlisted freight charges",
    score: 94.2,
    severity: "high",
    finding: "6 freight surcharges exceeded +2.0% threshold during carrier peak.",
    rootCause: "Carrier fuel addendum updated ahead of PO amendment sync.",
    action: "Routed automatically to L2 Financial Controller with GRN attachment.",
  },
  {
    id: "carc",
    queue: "Denial Recovery",
    check: "CARC 16 addendum",
    score: 96.8,
    severity: "med",
    finding: "4 secondary EOB packets missing timestamped portal receipts.",
    rootCause: "Payer portal maintenance window delayed sync confirmation.",
    action: "Held retries behind receipt check; added 15-min post-sync sweep.",
  },
  {
    id: "vendor",
    queue: "Vendor Setup",
    check: "Signatory verification",
    score: 99.4,
    severity: "low",
    finding: "All active registrations cross-verified across 2 registries.",
    rootCause: "No variance detected.",
    action: "Standard automated evidence log retained.",
  },
] as const;

const SKILLS = [
  {
    skill: "Invoice matching v3.2",
    certified: 14,
    required: 16,
    gap: "2 operators in shadowing",
    mentor: "Priya Nair (L3)",
    module: "Three-way PO + freight gate simulation (45 min)",
  },
  {
    skill: "Payer CARC recovery v2.3",
    certified: 11,
    required: 13,
    gap: "2 operators pending sign-off",
    mentor: "Vikram Sen (L3)",
    module: "Secondary EOB addendum verification drill",
  },
  {
    skill: "Payment ledger posting",
    certified: 18,
    required: 15,
    gap: "+3 surplus certified capacity",
    mentor: "Neha Kapoor (L2)",
    module: "Available donor pool for AP month-end peaks",
  },
] as const;

const TRANSFORM_MODES = {
  baseline: {
    label: "Current manual plan",
    humanPct: 86,
    softwarePct: 14,
    aiPct: 0,
    freedUnits: "+0 u",
    quality: "98.6%",
    margin: "₹25 (+0%)",
  },
  hybrid: {
    label: "Hybrid human + Drive",
    humanPct: 48,
    softwarePct: 34,
    aiPct: 18,
    freedUnits: "+200 u",
    quality: "99.4%",
    margin: "₹35 (+40%)",
  },
} as const;

export function PulseSuiteExplorer({
  activeSuite,
  onChangeSuite,
}: {
  activeSuite?: PulseSuiteId;
  onChangeSuite?: (suite: PulseSuiteId) => void;
}) {
  const [internalSuite, setInternalSuite] = useState<PulseSuiteId>("plan");
  const currentId = activeSuite ?? internalSuite;
  const setSuite = (id: PulseSuiteId) => {
    setInternalSuite(id);
    onChangeSuite?.(id);
  };

  const prefersReduced = useReducedMotion() ?? false;
  const [selectedQueueId, setSelectedQueueId] = useState<string>(PLAN_QUEUES[0].id);
  const [atRiskOnly, setAtRiskOnly] = useState(false);
  const [selectedOpIdx, setSelectedOpIdx] = useState(0);
  const [selectedHeatId, setSelectedHeatId] = useState<string>(HEATMAP_CHECKS[1].id);
  const [selectedSkillIdx, setSelectedSkillIdx] = useState(0);
  const [econScenario, setEconScenario] = useState<"baseline" | "reallocate" | "hybrid">("reallocate");
  const [transformMode, setTransformMode] = useState<keyof typeof TRANSFORM_MODES>("hybrid");

  const activeSuiteMeta = SUITES.find((s) => s.id === currentId) ?? SUITES[0]!;
  const selectedQueue = PLAN_QUEUES.find((q) => q.id === selectedQueueId) ?? PLAN_QUEUES[0]!;
  const selectedOp = OPERATORS[selectedOpIdx] ?? OPERATORS[0]!;
  const selectedHeat = HEATMAP_CHECKS.find((h) => h.id === selectedHeatId) ?? HEATMAP_CHECKS[1]!;
  const selectedSkill = SKILLS[selectedSkillIdx] ?? SKILLS[0]!;

  const econMap = {
    baseline: { rev: 100, labor: 61, overhead: 14, contrib: 25, lift: "Baseline" },
    reallocate: { rev: 100, labor: 55, overhead: 13, contrib: 32, lift: "+28% contribution" },
    hybrid: { rev: 100, labor: 46, overhead: 19, contrib: 35, lift: "+40% contribution" },
  } as const;
  const activeEcon = econMap[econScenario];
  const activeTransform = TRANSFORM_MODES[transformMode];

  return (
    <section
      id="capabilities-carousel"
      className="ek-band-sage"
      aria-labelledby="pulse-suites-heading"
    >
      <div className="ed-wrap" style={{ display: "grid", gap: "1.75rem" }}>
        <div className="ed-detail-section-intro" id="capabilities" style={{ marginBlockEnd: 0 }}>
          <div>
            <h2 id="pulse-suites-heading">Seven suites. One operating environment.</h2>
          </div>
          <p>
            Inspect each suite inside a single connected Pulse frame — from demand planning through delivery quality and contribution margin.
          </p>
        </div>

        {/* Sticky/Scrollable Horizontal Navigation Rail */}
        <div
          role="tablist"
          aria-label="Pulse seven capability suites"
          onKeyDown={navigateProductTabs}
          className="pd-scroll-rail"
          style={{
            borderBottom: "1px solid #C2D2C9",
            paddingBottom: "0.35rem",
            gap: "0.45rem",
          }}
        >
          {SUITES.map((s) => {
            const Icon = s.Icon;
            const selected = s.id === currentId;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setSuite(s.id)}
                style={{
                  position: "relative",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.45rem",
                  minHeight: 44,
                  padding: "0.55rem 0.95rem",
                  borderRadius: 8,
                  border: "none",
                  background: selected ? "#FFFFFF" : "transparent",
                  color: selected ? "#0D2622" : "#354940",
                  fontSize: "0.9rem",
                  fontWeight: selected ? 680 : 540,
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                  boxShadow: selected ? "0 4px 12px rgba(13, 38, 34, 0.08)" : "none",
                }}
              >
                <Icon size={15} color={selected ? "#0B6158" : "#45584F"} aria-hidden="true" />
                <span>{s.label}</span>
                {selected && (
                  <motion.span
                    layoutId="pulse-suite-underline"
                    style={{
                      position: "absolute",
                      left: 10,
                      right: 10,
                      bottom: 2,
                      height: 2.5,
                      borderRadius: 2,
                      background: "#0B6158",
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Surroundings stay consistent while internal suite workspace transitions */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0.92, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          style={{
            background: "#FFFFFF",
            borderRadius: 12,
            border: "1px solid #C5D4CC",
            boxShadow: "0 26px 64px rgba(13, 38, 34, 0.09)",
            overflow: "hidden",
          }}
        >
          {/* Preserved Top Chrome Bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.5rem 1rem",
              padding: "0.85rem 1.25rem",
              background: "#0D2622",
              color: "#FFFFFF",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
              <Activity size={16} color="#8FE2C4" aria-hidden="true" />
              <strong style={{ fontSize: "0.95rem" }}>Pulse / {activeSuiteMeta.label}</strong>
            </div>
            <span style={{ fontSize: "0.8125rem", color: "#B9DCCE", fontWeight: 550 }}>
              AP Close &amp; Meridian Portfolio · Live Operating Environment
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentId}
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              style={{ padding: "clamp(1.1rem, 2.5vw, 1.65rem)", display: "grid", gap: "1.25rem" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem 1.5rem", alignItems: "baseline", borderBottom: "1px solid #E5ECE8", paddingBottom: "0.85rem" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "clamp(1.25rem, 2vw, 1.55rem)", color: "#0D2622" }}>
                    {activeSuiteMeta.headline}
                  </h3>
                  <p style={{ margin: "0.25rem 0 0", color: "#45584F", fontSize: "0.94rem", maxWidth: "62ch" }}>
                    {activeSuiteMeta.summary}
                  </p>
                </div>
              </div>

              {/* SUITE 1: PLAN */}
              {currentId === "plan" && (
                <div className="pd-split-sidebar">
                  <div style={{ display: "grid", gap: "0.55rem" }}>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#45584F", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      Select constrained work queue
                    </div>
                    {PLAN_QUEUES.map((q) => {
                      const active = q.id === selectedQueue.id;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setSelectedQueueId(q.id)}
                          aria-pressed={active}
                          style={{
                            padding: "0.78rem 0.9rem",
                            borderRadius: 9,
                            border: `1.5px solid ${active ? "#0B6158" : "#DCE4DE"}`,
                            background: active ? "#ECF5F1" : "#FAFBF9",
                            textAlign: "left",
                            cursor: "pointer",
                            display: "grid",
                            gap: "0.2rem",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", color: "#0D2622" }}>
                            <strong>{q.name}</strong>
                            <strong style={{ color: "#7D4B10" }}>−{q.gap} u</strong>
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "#45584F" }}>
                            Demand {q.demand} · Qualified {q.capacity} · SLA {q.sla}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: "grid", gap: "0.95rem" }}>
                    <div style={{ padding: "0.95rem 1.05rem", borderRadius: 9, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.65rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
                        <strong style={{ fontSize: "0.9375rem", color: "#0D2622" }}>
                          {selectedQueue.name}: Forecast demand vs. qualified staffing
                        </strong>
                        <span style={{ fontSize: "0.8rem", fontWeight: 650, color: "#0B6158" }}>
                          Required skills: {selectedQueue.skills.join(" · ")}
                        </span>
                      </div>
                      <div style={{ display: "grid", gap: "0.4rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8125rem" }}>
                          <span>Forecast volume</span>
                          <strong>{selectedQueue.demand} units</strong>
                        </div>
                        <div style={{ height: 12, borderRadius: 6, background: "#E2EAE5", overflow: "hidden", display: "flex" }}>
                          <div style={{ width: `${Math.round((selectedQueue.capacity / selectedQueue.demand) * 100)}%`, background: "#0B6158" }} />
                          <div style={{ flex: 1, background: "#D99B4E" }} />
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", color: "#45584F" }}>
                          <span>Qualified covered: {selectedQueue.capacity} units</span>
                          <span style={{ color: "#7D4B10", fontWeight: 650 }}>Gap to allocate: {selectedQueue.gap} units</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "grid", gap: "0.5rem" }}>
                      <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>Available certified staffing moves</strong>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.65rem" }}>
                        {selectedQueue.candidates.map((c) => (
                          <div key={c.name} style={{ padding: "0.78rem 0.9rem", borderRadius: 8, border: "1px solid #C5D6CD", background: "#FFFFFF", display: "grid", gap: "0.2rem" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
                              <strong style={{ color: "#0D2622" }}>{c.name}</strong>
                              <strong style={{ color: "#0B6158" }}>{c.gain}</strong>
                            </div>
                            <span style={{ fontSize: "0.78rem", color: "#45584F" }}>
                              From {c.source} · Donor stays at {c.donorHeadroom}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SUITE 2: DELIVER */}
              {currentId === "deliver" && (
                <div style={{ display: "grid", gap: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      {[false, true].map((flag) => (
                        <button
                          key={String(flag)}
                          type="button"
                          onClick={() => setAtRiskOnly(flag)}
                          style={{
                            minHeight: 40,
                            padding: "0.45rem 0.9rem",
                            borderRadius: 7,
                            border: `1px solid ${atRiskOnly === flag ? "#0B6158" : "#C9D6CE"}`,
                            background: atRiskOnly === flag ? "#0D2622" : "#FFFFFF",
                            color: atRiskOnly === flag ? "#FFFFFF" : "#102F29",
                            fontSize: "0.84rem",
                            fontWeight: 650,
                            cursor: "pointer",
                          }}
                        >
                          {flag ? "Emphasize at-risk queues" : "All live work queues (4)"}
                        </button>
                      ))}
                    </div>
                    <span style={{ fontSize: "0.78rem", color: "#45584F", fontWeight: 600 }}>
                      Intraday SLA Cutoffs: 16:30 · 17:00 · 18:00 IST
                    </span>
                  </div>

                  {/* Horizontal Shift Timeline Track */}
                  <div style={{ display: "grid", gap: "0.65rem" }}>
                    {[
                      { queue: "Denial Follow-up · Batch A", cleared: 84, due: "16:30 IST", remaining: "48 items left", risk: true, action: "Flex +2 operators from Claims Intake South" },
                      { queue: "Invoice Matching · Northstar AP", cleared: 68, due: "17:00 IST", remaining: "112 items left", risk: true, action: "Stage 1 hr OT or Drive rule verification" },
                      { queue: "Claims Intake South", cleared: 94, due: "17:30 IST", remaining: "18 items left", risk: false, action: "103.6% donor headroom — eligible donor" },
                      { queue: "Appeals Desk North", cleared: 91, due: "18:00 IST", remaining: "26 items left", risk: false, action: "On pace · zero escalations pending" },
                    ]
                      .filter((r) => !atRiskOnly || r.risk)
                      .map((row) => (
                        <div
                          key={row.queue}
                          style={{
                            padding: "0.85rem 1rem",
                            borderRadius: 9,
                            border: `1px solid ${row.risk ? "#D99B4E" : "#DCE4DE"}`,
                            background: row.risk ? "#FFF9F1" : "#FAFBF9",
                            display: "grid",
                            gap: "0.45rem",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem", fontSize: "0.9rem" }}>
                            <strong style={{ color: "#0D2622" }}>{row.queue}</strong>
                            <span style={{ color: row.risk ? "#7D4B10" : "#0B6158", fontWeight: 650 }}>
                              {row.cleared}% cleared ({row.remaining}) · Cutoff {row.due}
                            </span>
                          </div>
                          <div style={{ height: 10, borderRadius: 5, background: "#E2EAE5", overflow: "hidden" }}>
                            <div style={{ width: `${row.cleared}%`, height: "100%", background: row.risk ? "#C57E22" : "#0B6158" }} />
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "#45584F" }}>
                            Active Intervention: <strong style={{ color: "#102F29" }}>{row.action}</strong>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* SUITE 3: PERFORM */}
              {currentId === "perform" && (
                <div className="pd-split-sidebar">
                  <div style={{ display: "grid", gap: "0.55rem" }}>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#45584F", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      Select operator to inspect trends
                    </div>
                    {OPERATORS.map((op, idx) => {
                      const active = idx === selectedOpIdx;
                      return (
                        <button
                          key={op.name}
                          type="button"
                          onClick={() => setSelectedOpIdx(idx)}
                          aria-pressed={active}
                          style={{
                            padding: "0.8rem 0.9rem",
                            borderRadius: 9,
                            border: `1.5px solid ${active ? "#0B6158" : "#DCE4DE"}`,
                            background: active ? "#ECF5F1" : "#FAFBF9",
                            textAlign: "left",
                            cursor: "pointer",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <span>
                            <strong style={{ display: "block", fontSize: "0.9rem", color: "#0D2622" }}>{op.name}</strong>
                            <span style={{ fontSize: "0.76rem", color: "#45584F" }}>{op.role}</span>
                          </span>
                          <strong style={{ color: "#0B6158", fontSize: "0.875rem" }}>{op.quality}</strong>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ padding: "1.05rem", borderRadius: 10, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.9rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                      <strong style={{ fontSize: "1.05rem", color: "#0D2622" }}>{selectedOp.name} · Six-week performance trend</strong>
                      <span style={{ fontSize: "0.8125rem", color: "#0B6158", fontWeight: 650 }}>Median cycle {selectedOp.cycle}</span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "0.65rem" }}>
                      {[
                        ["Throughput", selectedOp.throughput],
                        ["Utilization", selectedOp.utilization],
                        ["DQA Quality", selectedOp.quality],
                      ].map(([k, v]) => (
                        <div key={k} style={{ padding: "0.65rem 0.8rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
                          <div style={{ fontSize: "0.75rem", color: "#45584F" }}>{k}</div>
                          <strong style={{ fontSize: "1.18rem", color: "#0D2622" }}>{v}</strong>
                        </div>
                      ))}
                    </div>
                    <svg viewBox="0 0 420 96" width="100%" aria-label={`${selectedOp.name} weekly trend`}>
                      {selectedOp.trend.map((val, i) => (
                        <g key={i}>
                          <rect x={20 + i * 66} y={76 - (val - 70) * 2.1} width={34} height={(val - 70) * 2.1} rx={3} fill="#0B6158" />
                          <text x={37 + i * 66} y={90} fontSize="10" fill="#45584F" textAnchor="middle">W{i + 1}</text>
                        </g>
                      ))}
                    </svg>
                    <p style={{ margin: 0, fontSize: "0.84rem", color: "#45584F" }}>{selectedOp.note}</p>
                  </div>
                </div>
              )}

              {/* SUITE 4: ASSURE */}
              {currentId === "assure" && (
                <div className="pd-split-sidebar">
                  <div style={{ display: "grid", gap: "0.55rem" }}>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#45584F", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      Quality heatmap (select cell)
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.55rem" }}>
                      {HEATMAP_CHECKS.map((h) => {
                        const active = h.id === selectedHeat.id;
                        const bg = h.severity === "high" ? "#FBEFD8" : h.severity === "med" ? "#F4F6EE" : "#EAF4EF";
                        const ink = h.severity === "high" ? "#7D4B10" : "#0B6158";
                        return (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() => setSelectedHeatId(h.id)}
                            aria-pressed={active}
                            style={{
                              padding: "0.85rem",
                              borderRadius: 9,
                              border: `2px solid ${active ? "#0D2622" : "#DCE4DE"}`,
                              background: bg,
                              textAlign: "left",
                              cursor: "pointer",
                              display: "grid",
                              gap: "0.25rem",
                            }}
                          >
                            <span style={{ fontSize: "0.74rem", fontWeight: 650, color: "#45584F" }}>{h.queue}</span>
                            <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>{h.check}</strong>
                            <strong style={{ fontSize: "1.05rem", color: ink }}>{h.score}% pass</strong>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ padding: "1.05rem", borderRadius: 10, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.75rem" }}>
                    <strong style={{ fontSize: "1rem", color: "#0D2622" }}>
                      Assurance Trace: {selectedHeat.queue} · {selectedHeat.check}
                    </strong>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "0.65rem" }}>
                      <div style={{ padding: "0.75rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
                        <strong style={{ display: "block", fontSize: "0.75rem", color: "#0B6158" }}>1 · Detection</strong>
                        <p style={{ margin: "0.3rem 0 0", fontSize: "0.8125rem", color: "#102F29" }}>{selectedHeat.finding}</p>
                      </div>
                      <div style={{ padding: "0.75rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
                        <strong style={{ display: "block", fontSize: "0.75rem", color: "#7D4B10" }}>2 · Root cause</strong>
                        <p style={{ margin: "0.3rem 0 0", fontSize: "0.8125rem", color: "#102F29" }}>{selectedHeat.rootCause}</p>
                      </div>
                      <div style={{ padding: "0.75rem", borderRadius: 8, background: "#ECF5F1", border: "1px solid #0B6158" }}>
                        <strong style={{ display: "block", fontSize: "0.75rem", color: "#0D2622" }}>3 · Corrective action</strong>
                        <p style={{ margin: "0.3rem 0 0", fontSize: "0.8125rem", color: "#102F29" }}>{selectedHeat.action}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SUITE 5: DEVELOP */}
              {currentId === "develop" && (
                <div className="pd-split-sidebar">
                  <div style={{ display: "grid", gap: "0.55rem" }}>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#45584F", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      Capability matrix (select skill)
                    </div>
                    {SKILLS.map((sk, idx) => {
                      const active = idx === selectedSkillIdx;
                      return (
                        <button
                          key={sk.skill}
                          type="button"
                          onClick={() => setSelectedSkillIdx(idx)}
                          aria-pressed={active}
                          style={{
                            padding: "0.8rem 0.9rem",
                            borderRadius: 9,
                            border: `1.5px solid ${active ? "#0B6158" : "#DCE4DE"}`,
                            background: active ? "#ECF5F1" : "#FAFBF9",
                            textAlign: "left",
                            cursor: "pointer",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>{sk.skill}</strong>
                          <span style={{ fontSize: "0.8rem", fontWeight: 650, color: sk.certified < sk.required ? "#7D4B10" : "#0B6158" }}>
                            {sk.certified} / {sk.required} certified
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ padding: "1.05rem", borderRadius: 10, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.85rem" }}>
                    <strong style={{ fontSize: "1rem", color: "#0D2622" }}>{selectedSkill.skill} · Readiness Matrix</strong>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "0.65rem" }}>
                      <div style={{ padding: "0.75rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
                        <div style={{ fontSize: "0.74rem", color: "#45584F" }}>Readiness gap</div>
                        <strong style={{ fontSize: "0.9rem", color: "#0D2622" }}>{selectedSkill.gap}</strong>
                      </div>
                      <div style={{ padding: "0.75rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
                        <div style={{ fontSize: "0.74rem", color: "#45584F" }}>Certified mentor</div>
                        <strong style={{ fontSize: "0.9rem", color: "#0B6158" }}>{selectedSkill.mentor}</strong>
                      </div>
                      <div style={{ padding: "0.75rem", borderRadius: 8, background: "#ECF5F1", border: "1px solid #0B6158" }}>
                        <div style={{ fontSize: "0.74rem", color: "#45584F" }}>Targeted module</div>
                        <strong style={{ fontSize: "0.84rem", color: "#0D2622" }}>{selectedSkill.module}</strong>
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "0.45rem", fontSize: "0.75rem" }}>
                      {([
                        ["Priya Nair", "L3 · Certified"],
                        ["Vikram Sen", "L3 · Mentor"],
                        ["Neha Kapoor", "L2 · Ready"],
                        ["Arjun Das", selectedSkillIdx === 2 ? "L2 · Ready" : "L1 · Shadowing"],
                      ] as const).map(([op, lvl]) => (
                        <div key={op} style={{ padding: "0.52rem 0.6rem", borderRadius: 7, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
                          <strong style={{ display: "block", color: "#0D2622" }}>{op}</strong>
                          <span style={{ color: lvl.includes("Shadow") ? "#7D4B10" : "#0B6158", fontWeight: 600 }}>{lvl}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SUITE 6: ECONOMICS */}
              {currentId === "economics" && (
                <div style={{ display: "grid", gap: "1rem" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                    {(["baseline", "reallocate", "hybrid"] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setEconScenario(k)}
                        style={{
                          minHeight: 40,
                          padding: "0.45rem 0.9rem",
                          borderRadius: 7,
                          border: `1px solid ${econScenario === k ? "#0B6158" : "#C9D6CE"}`,
                          background: econScenario === k ? "#0D2622" : "#FFFFFF",
                          color: econScenario === k ? "#FFFFFF" : "#102F29",
                          fontSize: "0.84rem",
                          fontWeight: 650,
                          cursor: "pointer",
                        }}
                      >
                        {k === "baseline" ? "Baseline staffing" : k === "reallocate" ? "Reallocate donor cover" : "Hybrid human + Drive"}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.75rem" }}>
                    {[
                      { label: "Contract revenue", val: `₹${activeEcon.rev}`, pct: 100, color: "#0D2622" },
                      { label: "Direct delivery labor", val: `₹${activeEcon.labor}`, pct: activeEcon.labor, color: "#4869BB" },
                      { label: "Tooling & QA overhead", val: `₹${activeEcon.overhead}`, pct: activeEcon.overhead, color: "#C57E22" },
                      { label: `Net contribution (${activeEcon.lift})`, val: `₹${activeEcon.contrib}`, pct: activeEcon.contrib, color: "#0B6158" },
                    ].map((row) => (
                      <div key={row.label} style={{ padding: "0.85rem", borderRadius: 9, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.45rem" }}>
                        <span style={{ fontSize: "0.78rem", color: "#45584F" }}>{row.label}</span>
                        <strong style={{ fontSize: "1.4rem", color: row.color }}>{row.val}</strong>
                        <div style={{ height: 8, borderRadius: 4, background: "#E2EAE5", overflow: "hidden" }}>
                          <div style={{ width: `${row.pct}%`, height: "100%", background: row.color, transition: "width 380ms ease" }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SUITE 7: TRANSFORM */}
              {currentId === "transform" && (
                <div style={{ display: "grid", gap: "1rem" }}>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    {(["baseline", "hybrid"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setTransformMode(m)}
                        style={{
                          minHeight: 40,
                          padding: "0.45rem 0.9rem",
                          borderRadius: 7,
                          border: `1px solid ${transformMode === m ? "#0B6158" : "#C9D6CE"}`,
                          background: transformMode === m ? "#0D2622" : "#FFFFFF",
                          color: transformMode === m ? "#FFFFFF" : "#102F29",
                          fontSize: "0.84rem",
                          fontWeight: 650,
                          cursor: "pointer",
                        }}
                      >
                        {TRANSFORM_MODES[m].label}
                      </button>
                    ))}
                  </div>
                  <div style={{ padding: "1rem", borderRadius: 10, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.85rem" }}>
                    <strong style={{ fontSize: "0.9375rem", color: "#0D2622" }}>
                      Work Redesign Studio · Step-level Delivery Split
                    </strong>
                    <div style={{ height: 22, borderRadius: 6, overflow: "hidden", display: "flex", background: "#E2EAE5" }}>
                      <div style={{ width: `${activeTransform.humanPct}%`, background: "#0D2622", transition: "width 400ms ease" }} />
                      <div style={{ width: `${activeTransform.softwarePct}%`, background: "#0B6158", transition: "width 400ms ease" }} />
                      <div style={{ width: `${activeTransform.aiPct}%`, background: "#77BFA5", transition: "width 400ms ease" }} />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.55rem", fontSize: "0.8rem" }}>
                      {[
                        ["Document & PO intake", transformMode === "hybrid" ? "Software OCR + Drive rule" : "Manual data entry", "−42 hrs/wk"],
                        ["Three-way subtotal match", transformMode === "hybrid" ? "Deterministic policy gate" : "Manual line audit", "99.6% accuracy"],
                        ["Exception resolution", "Human Operations Lead", "Preserved control"],
                      ].map(([step, modeTxt, outcome]) => (
                        <div key={step} style={{ padding: "0.68rem 0.8rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
                          <strong style={{ display: "block", color: "#0D2622" }}>{step}</strong>
                          <span style={{ display: "block", color: "#45584F", marginTop: "0.15rem" }}>{modeTxt} · <b style={{ color: "#0B6158" }}>{outcome}</b></span>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.65rem", borderTop: "1px solid #E2EAE5", paddingTop: "0.65rem" }}>
                      <div><span style={{ fontSize: "0.75rem", color: "#45584F" }}>Capacity freed</span><strong style={{ display: "block", fontSize: "1.1rem", color: "#0B6158" }}>{activeTransform.freedUnits}</strong></div>
                      <div><span style={{ fontSize: "0.75rem", color: "#45584F" }}>Quality attainment</span><strong style={{ display: "block", fontSize: "1.1rem", color: "#0D2622" }}>{activeTransform.quality}</strong></div>
                      <div><span style={{ fontSize: "0.75rem", color: "#45584F" }}>Commercial impact</span><strong style={{ display: "block", fontSize: "1.1rem", color: "#0B6158" }}>{activeTransform.margin}</strong></div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
