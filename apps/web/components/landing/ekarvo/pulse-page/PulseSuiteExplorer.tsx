"use client";

import { useState } from "react";
import { navigateProductTabs } from "../product-pages/product-tabs";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  CalendarClock,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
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
    summary: "Select any constrained work queue to inspect weekly demand vs. qualified staffing, donor floors and candidate transfers.",
    Icon: CalendarClock,
  },
  {
    id: "deliver",
    label: "Deliver",
    headline: "Keep queue execution inside cutoff deadlines.",
    summary: "Track hourly clearance curves against daily filing cutoffs, surface approaching SLA risks and stage standby cover early.",
    Icon: Layers,
  },
  {
    id: "perform",
    label: "Perform",
    headline: "Understand throughput, utilization and quality together.",
    summary: "Select an individual operator to review six-week output, handle-time consistency and clean-pass DQA overlay.",
    Icon: TrendingUp,
  },
  {
    id: "assure",
    label: "Assure",
    headline: "Trace quality findings to root cause and action.",
    summary: "Inspect the DQA sample quality matrix across queues and route exception clusters directly to SOP updates or coaching.",
    Icon: ShieldCheck,
  },
  {
    id: "develop",
    label: "Develop",
    headline: "Build cross-queue capability before arrival spikes hit.",
    summary: "Inspect certified vs. required depth bars across core skills and assign targeted shadowing with certified mentors.",
    Icon: GraduationCap,
  },
  {
    id: "economics",
    label: "Economics",
    headline: "See the commercial outcome of every staffing choice.",
    summary: "Trace contract revenue through direct labor and QA overhead down to net contribution per unit in an economic margin bridge.",
    Icon: Wallet,
  },
  {
    id: "transform",
    label: "Transform",
    headline: "Design hybrid human, software and AI delivery.",
    summary: "Compare step-level handle times in a bottleneck waterfall while reserving human judgment for policy exceptions.",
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
    weeklyCurve: [
      { wk: "W1", dem: 1080, cap: 1060 },
      { wk: "W2", dem: 1120, cap: 1080 },
      { wk: "W3", dem: 1190, cap: 1090 },
      { wk: "W4", dem: 1248, cap: 1093 },
    ],
    candidates: [
      { name: "Asha Nair · L3", source: "Payment Posting", gain: 82, donorHeadroom: "106%" },
      { name: "Karan Rao · L2", source: "Vendor Setup", gain: 73, donorHeadroom: "104%" },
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
    weeklyCurve: [
      { wk: "W1", dem: 760, cap: 650 },
      { wk: "W2", dem: 810, cap: 645 },
      { wk: "W3", dem: 875, cap: 640 },
      { wk: "W4", dem: 920, cap: 640 },
    ],
    candidates: [
      { name: "Meera Iyer · L3", source: "Claims South", gain: 160, donorHeadroom: "103%" },
      { name: "Rohan Desai · L2", source: "Intake Queue", gain: 120, donorHeadroom: "105%" },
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
    weeklyCurve: [
      { wk: "W1", dem: 220, cap: 235 },
      { wk: "W2", dem: 245, cap: 240 },
      { wk: "W3", dem: 268, cap: 245 },
      { wk: "W4", dem: 287, cap: 245 },
    ],
    candidates: [
      { name: "Vikram Sen · Senior", source: "Audit Pool", gain: 42, donorHeadroom: "112%" },
    ],
  },
] as const;

const DELIVER_QUEUES = [
  { queue: "Denial Follow-up · Batch A", cleared: 84, due: "16:30 IST", remaining: "48 items left", risk: true, action: "Flex +2 operators from Claims Intake South" },
  { queue: "Invoice Matching · Northstar AP", cleared: 68, due: "17:00 IST", remaining: "112 items left", risk: true, action: "Stage 1 hr OT or Drive rule verification" },
  { queue: "Claims Intake South", cleared: 94, due: "17:30 IST", remaining: "18 items left", risk: false, action: "103.6% donor headroom — eligible donor" },
  { queue: "Appeals Desk North", cleared: 91, due: "18:00 IST", remaining: "26 items left", risk: false, action: "On pace · zero escalations pending" },
] as const;

const OPERATORS = [
  {
    name: "Priya Nair",
    role: "Senior Operator · AP Close",
    throughput: "148 u/day",
    utilization: "91%",
    quality: "99.6%",
    cycle: "2.8 min",
    trend: [128, 134, 138, 142, 146, 148],
    dqaTrend: [98.8, 99.0, 99.2, 99.4, 99.5, 99.6],
    note: "Zero freight-exception reworks across the last 3 monthly closes.",
  },
  {
    name: "Vikram Sen",
    role: "Specialist · Denial Recovery",
    throughput: "136 u/day",
    utilization: "88%",
    quality: "99.1%",
    cycle: "3.4 min",
    trend: [118, 122, 120, 129, 133, 136],
    dqaTrend: [98.1, 98.4, 98.5, 98.8, 99.0, 99.1],
    note: "Primary mentor for updated Payer CARC v2.3 cohort.",
  },
  {
    name: "Neha Kapoor",
    role: "Operator · Payment Posting",
    throughput: "162 u/day",
    utilization: "86%",
    quality: "98.8%",
    cycle: "2.4 min",
    trend: [140, 144, 150, 154, 159, 162],
    dqaTrend: [97.9, 98.2, 98.4, 98.6, 98.7, 98.8],
    note: "Eligible to flex +80 units to Invoice Matching without overtime.",
  },
] as const;

const DQA_MATRIX = [
  {
    id: "po-rate",
    queue: "Invoice Matching",
    check: "PO unit rate variance",
    score: 99.6,
    samples: 420,
    exceptions: 2,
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
    samples: 310,
    exceptions: 18,
    severity: "high",
    finding: "18 freight surcharges exceeded +2.0% threshold during carrier peak.",
    rootCause: "Carrier fuel addendum updated ahead of PO amendment sync.",
    action: "Routed automatically to L2 Financial Controller with GRN attachment.",
  },
  {
    id: "carc",
    queue: "Denial Recovery",
    check: "CARC 16 addendum",
    score: 96.8,
    samples: 250,
    exceptions: 8,
    severity: "med",
    finding: "8 secondary EOB packets missing timestamped portal receipts.",
    rootCause: "Payer portal maintenance window delayed sync confirmation.",
    action: "Held retries behind receipt check; added 15-min post-sync sweep.",
  },
  {
    id: "vendor",
    queue: "Vendor Setup",
    check: "Signatory verification",
    score: 99.4,
    samples: 180,
    exceptions: 1,
    severity: "low",
    finding: "Active registrations cross-verified across GST & bank registries.",
    rootCause: "1 mismatched branch code caught before activation.",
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
    levels: [
      { op: "Priya Nair", level: "L3 · Mentor", pct: 100 },
      { op: "Karan Rao", level: "L2 · Certified", pct: 88 },
      { op: "Neha Kapoor", level: "L2 · Certified", pct: 84 },
      { op: "Arjun Das", level: "L1 · Shadowing", pct: 58 },
    ],
  },
  {
    skill: "Payer CARC recovery v2.3",
    certified: 11,
    required: 13,
    gap: "2 operators pending sign-off",
    mentor: "Vikram Sen (L3)",
    module: "Secondary EOB addendum verification drill",
    levels: [
      { op: "Vikram Sen", level: "L3 · Mentor", pct: 100 },
      { op: "Meera Iyer", level: "L3 · Certified", pct: 94 },
      { op: "Rohan Desai", level: "L2 · Certified", pct: 82 },
      { op: "Arjun Das", level: "L1 · Shadowing", pct: 52 },
    ],
  },
  {
    skill: "Payment ledger posting",
    certified: 18,
    required: 15,
    gap: "+3 surplus donor capacity",
    mentor: "Neha Kapoor (L2)",
    module: "Available donor pool for AP month-end peaks",
    levels: [
      { op: "Neha Kapoor", level: "L3 · Lead", pct: 98 },
      { op: "Asha Nair", level: "L3 · Certified", pct: 95 },
      { op: "Karan Rao", level: "L2 · Certified", pct: 90 },
      { op: "Arjun Das", level: "L2 · Ready", pct: 84 },
    ],
  },
] as const;

const ECON_SCENARIOS = {
  baseline: {
    label: "Baseline staffing",
    rev: 100,
    labor: 61,
    overhead: 14,
    contrib: 25,
    weeklyContrib: "₹1.38L",
    lift: "Baseline",
  },
  reallocate: {
    label: "Reallocate donor cover",
    rev: 100,
    labor: 55,
    overhead: 13,
    contrib: 32,
    weeklyContrib: "₹1.76L",
    lift: "+28% contribution",
  },
  hybrid: {
    label: "Hybrid human + Drive",
    rev: 100,
    labor: 46,
    overhead: 19,
    contrib: 35,
    weeklyContrib: "₹1.96L",
    lift: "+40% contribution",
  },
} as const;

const TRANSFORM_MODES = {
  baseline: {
    label: "Current manual plan",
    humanPct: 86,
    softwarePct: 14,
    aiPct: 0,
    freedUnits: "+0 u",
    quality: "98.6%",
    margin: "₹25 (Baseline)",
    steps: [
      { step: "1. Intake & OCR", baselineMin: 4.2, activeMin: 4.2, owner: "Manual entry" },
      { step: "2. Three-way PO match", baselineMin: 5.5, activeMin: 5.5, owner: "Manual line audit" },
      { step: "3. Freight exception gate", baselineMin: 3.1, activeMin: 3.1, owner: "Operations Lead" },
      { step: "4. ERP journal post", baselineMin: 2.2, activeMin: 2.2, owner: "Manual upload" },
    ],
  },
  hybrid: {
    label: "Hybrid human + Drive",
    humanPct: 48,
    softwarePct: 34,
    aiPct: 18,
    freedUnits: "+200 u",
    quality: "99.4%",
    margin: "₹35 (+40%)",
    steps: [
      { step: "1. Intake & OCR", baselineMin: 4.2, activeMin: 0.7, owner: "Drive document parser" },
      { step: "2. Three-way PO match", baselineMin: 5.5, activeMin: 0.9, owner: "Deterministic rule gate" },
      { step: "3. Freight exception gate", baselineMin: 3.1, activeMin: 2.4, owner: "Human L2 (preserved)" },
      { step: "4. ERP journal post", baselineMin: 2.2, activeMin: 0.5, owner: "Staged with receipt" },
    ],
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
  const [appliedMoveIdx, setAppliedMoveIdx] = useState<number | null>(0);
  const [atRiskOnly, setAtRiskOnly] = useState(false);
  const [selectedOpIdx, setSelectedOpIdx] = useState(0);
  const [selectedHeatId, setSelectedHeatId] = useState<string>(DQA_MATRIX[1].id);
  const [selectedSkillIdx, setSelectedSkillIdx] = useState(0);
  const [econScenario, setEconScenario] = useState<keyof typeof ECON_SCENARIOS>("reallocate");
  const [transformMode, setTransformMode] = useState<keyof typeof TRANSFORM_MODES>("hybrid");

  const activeSuiteMeta = SUITES.find((s) => s.id === currentId) ?? SUITES[0]!;
  const selectedQueue = PLAN_QUEUES.find((q) => q.id === selectedQueueId) ?? PLAN_QUEUES[0]!;
  const selectedOp = OPERATORS[selectedOpIdx] ?? OPERATORS[0]!;
  const selectedHeat = DQA_MATRIX.find((h) => h.id === selectedHeatId) ?? DQA_MATRIX[1]!;
  const selectedSkill = SKILLS[selectedSkillIdx] ?? SKILLS[0]!;
  const activeEcon = ECON_SCENARIOS[econScenario];
  const activeTransform = TRANSFORM_MODES[transformMode];

  const addedCover =
    appliedMoveIdx !== null && selectedQueue.candidates[appliedMoveIdx]
      ? selectedQueue.candidates[appliedMoveIdx]!.gain
      : 0;
  const remainingQueueGap = Math.max(0, selectedQueue.gap - addedCover);

  return (
    <section
      id="capabilities-carousel"
      className="ek-band-sage"
      aria-labelledby="pulse-suites-heading"
    >
      <div className="ed-wrap" style={{ display: "grid", gap: "1.65rem" }}>
        <div className="ed-detail-section-intro" id="capabilities" style={{ marginBlockEnd: 0 }}>
          <div>
            <h2 id="pulse-suites-heading">Seven suites. One operating environment.</h2>
          </div>
          <p>
            Inspect each suite inside a single connected Pulse frame — from demand planning through delivery quality and unit economics.
          </p>
        </div>

        {/* Horizontal 7-Suite Tab Rail */}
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

        <motion.div
          initial={prefersReduced ? false : { opacity: 0.92, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          style={{
            background: "#FFFFFF",
            borderRadius: 12,
            border: "1px solid #C5D4CC",
            boxShadow: "0 26px 64px rgba(13, 38, 34, 0.09)",
            overflow: "hidden",
          }}
        >
          {/* Persistent Top Chrome */}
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
              Finance Operations · AP Close &amp; Recovery Portfolio
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentId}
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              style={{ padding: "clamp(1.1rem, 2.5vw, 1.65rem)", display: "grid", gap: "1.25rem" }}
            >
              <div style={{ borderBottom: "1px solid #E5ECE8", paddingBottom: "0.85rem" }}>
                <h3 style={{ margin: 0, fontSize: "clamp(1.25rem, 2vw, 1.55rem)", color: "#0D2622" }}>
                  {activeSuiteMeta.headline}
                </h3>
                <p style={{ margin: "0.25rem 0 0", color: "#45584F", fontSize: "0.94rem", maxWidth: "64ch" }}>
                  {activeSuiteMeta.summary}
                </p>
              </div>

              {/* 1. PLAN — Queue Selector + 4-Week Demand vs Capacity SVG + Clickable Staffing Moves */}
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
                          onClick={() => {
                            setSelectedQueueId(q.id);
                            setAppliedMoveIdx(0);
                          }}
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
                    <div style={{ padding: "1rem", borderRadius: 10, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.75rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
                        <strong style={{ fontSize: "0.95rem", color: "#0D2622" }}>
                          {selectedQueue.name}: 4-week demand vs. qualified cover
                        </strong>
                        <span style={{ fontSize: "0.78rem", fontWeight: 650, color: "#0B6158" }}>
                          {selectedQueue.skills.join(" · ")}
                        </span>
                      </div>

                      <svg viewBox="0 0 460 120" width="100%" aria-label={`${selectedQueue.name} 4-week demand and qualified capacity`}>
                        {selectedQueue.weeklyCurve.map((pt, idx) => {
                          const maxVal = selectedQueue.demand * 1.1;
                          const x = 24 + idx * 108;
                          const capWithCover = idx === 3 ? pt.cap + addedCover : pt.cap;
                          const hDem = Math.round((pt.dem / maxVal) * 84);
                          const hCap = Math.round((capWithCover / maxVal) * 84);
                          return (
                            <g key={pt.wk}>
                              <rect x={x} y={94 - hDem} width={28} height={hDem} rx={3} fill="#0D4B43" />
                              <rect x={x + 32} y={94 - hCap} width={28} height={hCap} rx={3} fill={idx === 3 && addedCover > 0 ? "#43997E" : "#7AC1A7"} />
                              <text x={x + 14} y={90 - hDem} fontSize="9" fill="#0D2622" textAnchor="middle">{pt.dem}</text>
                              <text x={x + 46} y={90 - hCap} fontSize="9" fill="#0B6158" textAnchor="middle">{capWithCover}</text>
                              <text x={x + 30} y={110} fontSize="10" fill="#45584F" textAnchor="middle">{pt.wk}</text>
                            </g>
                          );
                        })}
                      </svg>

                      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", fontSize: "0.8rem", color: "#354940", borderTop: "1px solid #E5ECE8", paddingTop: "0.55rem" }}>
                        <span>Base qualified: <strong>{selectedQueue.capacity} u</strong></span>
                        <span>Simulated move: <strong style={{ color: "#0B6158" }}>+{addedCover} u</strong></span>
                        <span>Residual gap: <strong style={{ color: remainingQueueGap > 0 ? "#7D4B10" : "#0B6158" }}>{remainingQueueGap} u</strong></span>
                      </div>
                    </div>

                    <div style={{ display: "grid", gap: "0.45rem" }}>
                      <strong style={{ fontSize: "0.86rem", color: "#0D2622" }}>Preview certified donor moves (click to toggle)</strong>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.6rem" }}>
                        {selectedQueue.candidates.map((c, idx) => {
                          const active = appliedMoveIdx === idx;
                          return (
                            <button
                              key={c.name}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setAppliedMoveIdx(active ? null : idx)}
                              style={{
                                padding: "0.75rem 0.9rem",
                                borderRadius: 8,
                                border: `1.5px solid ${active ? "#0B6158" : "#C5D6CD"}`,
                                background: active ? "#ECF5F1" : "#FFFFFF",
                                textAlign: "left",
                                cursor: "pointer",
                                display: "grid",
                                gap: "0.2rem",
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem" }}>
                                <strong style={{ color: "#0D2622" }}>{c.name}</strong>
                                <strong style={{ color: "#0B6158" }}>+{c.gain} u</strong>
                              </div>
                              <span style={{ fontSize: "0.76rem", color: "#45584F" }}>
                                From {c.source} · Donor stays at {c.donorHeadroom}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. DELIVER — Intraday Cutoff Trajectory SVG + Live Queue Pace */}
              {currentId === "deliver" && (
                <div style={{ display: "grid", gap: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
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

                  {/* SVG Intraday Cumulative Clearance vs Cutoff */}
                  <div style={{ padding: "0.9rem 1rem", borderRadius: 9, border: "1px solid #DCE4DE", background: "#FAFBF9" }}>
                    <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#0D2622", marginBottom: "0.45rem" }}>
                      Intraday queue clearance trajectory (09:00 → 18:00 IST)
                    </div>
                    <svg viewBox="0 0 600 110" width="100%" aria-label="Intraday SLA clearance trajectory against 16:30, 17:00 and 18:00 cutoffs">
                      <line x1={30} y1={22} x2={570} y2={22} stroke="#DCE4DE" strokeDasharray="4 4" />
                      <line x1={415} y1={10} x2={415} y2={92} stroke="#C57E22" strokeWidth={1.3} strokeDasharray="3 3" />
                      <text x={415} y={104} fontSize="9.5" fill="#7D4B10" textAnchor="middle">16:30 Cutoff</text>
                      <line x1={475} y1={10} x2={475} y2={92} stroke="#0B6158" strokeWidth={1.3} strokeDasharray="3 3" />
                      <text x={475} y={104} fontSize="9.5" fill="#0B6158" textAnchor="middle">17:00 Cutoff</text>
                      <path d="M 35 84 C 150 72, 270 50, 390 36 L 555 22" fill="none" stroke="#0B6158" strokeWidth={2.4} />
                      <path d="M 35 84 C 150 78, 270 64, 390 52 L 555 32" fill="none" stroke="#C57E22" strokeWidth={2.2} />
                      <text x={556} y={20} fontSize="9.5" fill="#0B6158">Target pace</text>
                      <text x={556} y={36} fontSize="9.5" fill="#7D4B10">At-risk queue</text>
                    </svg>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0.65rem" }}>
                    {DELIVER_QUEUES.filter((r) => !atRiskOnly || r.risk).map((row) => (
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
                        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem", fontSize: "0.88rem" }}>
                          <strong style={{ color: "#0D2622" }}>{row.queue}</strong>
                          <span style={{ color: row.risk ? "#7D4B10" : "#0B6158", fontWeight: 650 }}>
                            {row.cleared}% ({row.remaining})
                          </span>
                        </div>
                        <div style={{ height: 9, borderRadius: 5, background: "#E2EAE5", overflow: "hidden" }}>
                          <div style={{ width: `${row.cleared}%`, height: "100%", background: row.risk ? "#C57E22" : "#0B6158" }} />
                        </div>
                        <div style={{ fontSize: "0.78rem", color: "#45584F" }}>
                          Cutoff {row.due} · <strong style={{ color: "#102F29" }}>{row.action}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. PERFORM — Operator Throughput Bars + Clean-Pass Quality Line Overlay */}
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

                  <div style={{ padding: "1.05rem", borderRadius: 10, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.85rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                      <strong style={{ fontSize: "1.02rem", color: "#0D2622" }}>{selectedOp.name} · Six-week throughput &amp; DQA</strong>
                      <span style={{ fontSize: "0.8125rem", color: "#0B6158", fontWeight: 650 }}>Median handle {selectedOp.cycle}</span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))", gap: "0.6rem" }}>
                      {[
                        ["Throughput", selectedOp.throughput],
                        ["Utilization", selectedOp.utilization],
                        ["Clean-pass DQA", selectedOp.quality],
                      ].map(([k, v]) => (
                        <div key={k} style={{ padding: "0.62rem 0.78rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
                          <div style={{ fontSize: "0.74rem", color: "#45584F" }}>{k}</div>
                          <strong style={{ fontSize: "1.15rem", color: "#0D2622" }}>{v}</strong>
                        </div>
                      ))}
                    </div>
                    <svg viewBox="0 0 430 112" width="100%" aria-label={`${selectedOp.name} six-week throughput and quality trend`}>
                      {selectedOp.trend.map((val, i) => {
                        const h = Math.round(((val - 95) / 75) * 68);
                        return (
                          <g key={i}>
                            <rect x={24 + i * 65} y={84 - h} width={32} height={h} rx={3} fill="#7AC1A7" />
                            <text x={40 + i * 65} y={99} fontSize="10" fill="#45584F" textAnchor="middle">W{i + 1}</text>
                          </g>
                        );
                      })}
                      <path
                        d={selectedOp.dqaTrend
                          .map((q, i) => {
                            const x = 40 + i * 65;
                            const y = 78 - ((q - 97) / 3) * 56;
                            return `${i === 0 ? "M" : "L"} ${x} ${y.toFixed(1)}`;
                          })
                          .join(" ")}
                        fill="none"
                        stroke="#0D2622"
                        strokeWidth={2.2}
                      />
                      {selectedOp.dqaTrend.map((q, i) => {
                        const x = 40 + i * 65;
                        const y = 78 - ((q - 97) / 3) * 56;
                        return (
                          <g key={i}>
                            <circle cx={x} cy={y} r={3.4} fill="#FFFFFF" stroke="#0D2622" strokeWidth={2} />
                            <text x={x} y={y - 7} fontSize="8.5" fill="#0D2622" textAnchor="middle">{q}%</text>
                          </g>
                        );
                      })}
                    </svg>
                    <p style={{ margin: 0, fontSize: "0.84rem", color: "#45584F" }}>{selectedOp.note}</p>
                  </div>
                </div>
              )}

              {/* 4. ASSURE — DQA Sample Quality Matrix + Root-Cause Trace */}
              {currentId === "assure" && (
                <div className="pd-split-sidebar">
                  <div style={{ display: "grid", gap: "0.55rem" }}>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#45584F", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      DQA quality matrix (select cell)
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.55rem" }}>
                      {DQA_MATRIX.map((h) => {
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
                              padding: "0.8rem",
                              borderRadius: 9,
                              border: `2px solid ${active ? "#0D2622" : "#DCE4DE"}`,
                              background: bg,
                              textAlign: "left",
                              cursor: "pointer",
                              display: "grid",
                              gap: "0.24rem",
                            }}
                          >
                            <span style={{ fontSize: "0.72rem", fontWeight: 650, color: "#45584F" }}>{h.queue}</span>
                            <strong style={{ fontSize: "0.86rem", color: "#0D2622" }}>{h.check}</strong>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: "0.15rem" }}>
                              <strong style={{ fontSize: "1.02rem", color: ink }}>{h.score}%</strong>
                              <span style={{ fontSize: "0.7rem", color: "#45584F" }}>{h.exceptions} / {h.samples}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ padding: "1.05rem", borderRadius: 10, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.75rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
                      <strong style={{ fontSize: "1rem", color: "#0D2622" }}>
                        Assurance Trace: {selectedHeat.queue} · {selectedHeat.check}
                      </strong>
                      <span style={{ fontSize: "0.78rem", fontWeight: 650, color: "#0B6158" }}>
                        {selectedHeat.samples} audited samples
                      </span>
                    </div>
                    {/* Weekly Quality Heatmap (W1-W6 × IM/PP/VS/AR) */}
                    <div style={{ padding: "0.85rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE", display: "grid", gap: "0.5rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.76rem", color: "#45584F" }}>
                        <strong style={{ color: "#0D2622" }}>Weekly audit heatmap (6-week DQA trend)</strong>
                        <span>≥ 99.5% pass · 99–99.5% watch · &lt; 99% alert</span>
                      </div>
                      <svg viewBox="0 0 540 94" width="100%" role="img" aria-label="Six-week DQA quality heatmap across Invoice Matching, Payment Posting, Vendor Setup, and Appeals Recovery">
                        {["W1", "W2", "W3", "W4", "W5", "W6"].map((w, ci) => (
                          <text key={w} x={86 + ci * 74} y={12} fontSize="9.5" fill="#45584F" textAnchor="middle" fontWeight="600">
                            {w}
                          </text>
                        ))}
                        {(
                          [
                            ["IM", [99.1, 99.3, 98.7, 98.4, 98.6, 98.4]],
                            ["PP", [99.7, 99.8, 99.6, 99.8, 99.9, 99.8]],
                            ["VS", [99.4, 99.2, 99.5, 99.3, 99.6, 99.7]],
                            ["AR", [98.9, 99.1, 99.3, 99.4, 99.5, 99.6]],
                          ] as const
                        ).map(([code, vals], ri) => (
                          <g key={code}>
                            <text x={14} y={32 + ri * 18} fontSize="9.5" fill="#0D2622" fontWeight="700">
                              {code}
                            </text>
                            {vals.map((v, ci) => {
                              const fill = v >= 99.5 ? "#0B6158" : v >= 99.0 ? "#8CD1B5" : "#F0C885";
                              const txt = v >= 99.5 ? "#FFFFFF" : "#0D2622";
                              return (
                                <g key={ci}>
                                  <rect x={54 + ci * 74} y={20 + ri * 18} width={64} height={14} rx={3} fill={fill} />
                                  <text x={86 + ci * 74} y={30 + ri * 18} fontSize="8.2" fill={txt} textAnchor="middle" fontWeight="600">
                                    {v.toFixed(1)}
                                  </text>
                                </g>
                              );
                            })}
                          </g>
                        ))}
                      </svg>
                    </div>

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

              {/* 5. DEVELOP — Skill Depth Bars + Certification Coverage Matrix */}
              {currentId === "develop" && (
                <div className="pd-split-sidebar">
                  <div style={{ display: "grid", gap: "0.55rem" }}>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#45584F", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      Capability matrix (select skill)
                    </div>
                    {SKILLS.map((sk, idx) => {
                      const active = idx === selectedSkillIdx;
                      const pct = Math.min(100, Math.round((sk.certified / sk.required) * 100));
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
                            display: "grid",
                            gap: "0.35rem",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>{sk.skill}</strong>
                            <span style={{ fontSize: "0.78rem", fontWeight: 680, color: sk.certified < sk.required ? "#7D4B10" : "#0B6158" }}>
                              {sk.certified} / {sk.required}
                            </span>
                          </div>
                          <div style={{ height: 7, borderRadius: 4, background: "#E2EAE5", overflow: "hidden" }}>
                            <div style={{ width: `${pct}%`, height: "100%", background: sk.certified < sk.required ? "#C57E22" : "#0B6158" }} />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ padding: "1.05rem", borderRadius: 10, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.85rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}>
                      <strong style={{ fontSize: "1rem", color: "#0D2622" }}>{selectedSkill.skill} · Readiness depth</strong>
                      <span style={{ fontSize: "0.8rem", fontWeight: 650, color: "#0B6158" }}>{selectedSkill.gap}</span>
                    </div>

                    <div style={{ display: "grid", gap: "0.5rem" }}>
                      {selectedSkill.levels.map((row) => (
                        <div key={row.op} style={{ display: "grid", gridTemplateColumns: "minmax(88px, 110px) minmax(0, 1fr) auto", alignItems: "center", gap: "0.55rem", fontSize: "0.8rem" }}>
                          <strong style={{ color: "#0D2622" }}>{row.op}</strong>
                          <div style={{ height: 9, borderRadius: 5, background: "#E2EAE5", overflow: "hidden" }}>
                            <div style={{ width: `${row.pct}%`, height: "100%", background: row.level.includes("Shadow") ? "#C57E22" : "#0B6158" }} />
                          </div>
                          <span style={{ fontSize: "0.75rem", fontWeight: 650, color: row.level.includes("Shadow") ? "#7D4B10" : "#0B6158", textAlign: "right" }}>
                            {row.level}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: "0.6rem", borderTop: "1px solid #E5ECE8", paddingTop: "0.7rem" }}>
                      <div style={{ fontSize: "0.8rem", color: "#354940" }}>
                        Certified mentor: <strong style={{ color: "#0B6158" }}>{selectedSkill.mentor}</strong>
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "#354940" }}>
                        Module: <strong style={{ color: "#0D2622" }}>{selectedSkill.module}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 6. ECONOMICS — SVG Economic Margin Bridge (Waterfall) */}
              {currentId === "economics" && (
                <div style={{ display: "grid", gap: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                      {(Object.keys(ECON_SCENARIOS) as (keyof typeof ECON_SCENARIOS)[]).map((k) => (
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
                          {ECON_SCENARIOS[k].label}
                        </button>
                      ))}
                    </div>
                    <strong style={{ fontSize: "0.9rem", color: "#0B6158" }}>
                      Weekly contribution: {activeEcon.weeklyContrib} ({activeEcon.lift})
                    </strong>
                  </div>

                  <div style={{ padding: "1rem", borderRadius: 10, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.8rem" }}>
                    <strong style={{ fontSize: "0.92rem", color: "#0D2622" }}>
                      Unit economic margin bridge (₹ per 100 contract revenue)
                    </strong>
                    <svg viewBox="0 0 560 155" width="100%" aria-label="Unit economic margin bridge waterfall chart">
                      {/* Revenue bar: 0 to 100 */}
                      <rect x={40} y={20} width={92} height={100} rx={4} fill="#0D2622" />
                      <text x={86} y={14} fontSize="10.5" fontWeight="700" fill="#0D2622" textAnchor="middle">₹{activeEcon.rev}</text>
                      <text x={86} y={138} fontSize="10" fill="#45584F" textAnchor="middle">Contract rev</text>

                      {/* Connector 1 */}
                      <line x1={132} y1={20} x2={172} y2={20} stroke="#B8CBC1" strokeDasharray="3 3" />

                      {/* Direct labor deduction */}
                      <rect x={172} y={20} width={92} height={activeEcon.labor} rx={4} fill="#4869BB" />
                      <text x={218} y={14} fontSize="10.5" fontWeight="700" fill="#4869BB" textAnchor="middle">−₹{activeEcon.labor}</text>
                      <text x={218} y={138} fontSize="10" fill="#45584F" textAnchor="middle">Direct labor</text>

                      {/* Connector 2 */}
                      <line x1={264} y1={20 + activeEcon.labor} x2={304} y2={20 + activeEcon.labor} stroke="#B8CBC1" strokeDasharray="3 3" />

                      {/* Overhead deduction */}
                      <rect x={304} y={20 + activeEcon.labor} width={92} height={activeEcon.overhead} rx={4} fill="#C57E22" />
                      <text x={350} y={14 + activeEcon.labor} fontSize="10.5" fontWeight="700" fill="#7D4B10" textAnchor="middle">−₹{activeEcon.overhead}</text>
                      <text x={350} y={138} fontSize="10" fill="#45584F" textAnchor="middle">QA &amp; tooling</text>

                      {/* Connector 3 */}
                      <line x1={396} y1={20 + activeEcon.labor + activeEcon.overhead} x2={436} y2={20 + activeEcon.labor + activeEcon.overhead} stroke="#B8CBC1" strokeDasharray="3 3" />

                      {/* Net contribution */}
                      <rect x={436} y={120 - activeEcon.contrib} width={92} height={activeEcon.contrib} rx={4} fill="#0B6158" />
                      <text x={482} y={114 - activeEcon.contrib} fontSize="11" fontWeight="700" fill="#0B6158" textAnchor="middle">₹{activeEcon.contrib}</text>
                      <text x={482} y={138} fontSize="10" fill="#0D2622" fontWeight="700" textAnchor="middle">Contribution</text>
                    </svg>
                  </div>
                </div>
              )}

              {/* 7. TRANSFORM — Step-Level Bottleneck Waterfall + Hybrid Delivery Split */}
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
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                      <strong style={{ fontSize: "0.9375rem", color: "#0D2622" }}>
                        Bottleneck waterfall &amp; delivery split (Human {activeTransform.humanPct}% · Software {activeTransform.softwarePct}% · AI {activeTransform.aiPct}%)
                      </strong>
                    </div>
                    <div style={{ height: 18, borderRadius: 6, overflow: "hidden", display: "flex", background: "#E2EAE5" }}>
                      <div style={{ width: `${activeTransform.humanPct}%`, background: "#0D2622", transition: "width 400ms ease" }} />
                      <div style={{ width: `${activeTransform.softwarePct}%`, background: "#0B6158", transition: "width 400ms ease" }} />
                      <div style={{ width: `${activeTransform.aiPct}%`, background: "#77BFA5", transition: "width 400ms ease" }} />
                    </div>
                    <div style={{ display: "grid", gap: "0.48rem" }}>
                      {activeTransform.steps.map((st) => {
                        const basePct = Math.round((st.baselineMin / 6) * 100);
                        const activePct = Math.round((st.activeMin / 6) * 100);
                        return (
                          <div key={st.step} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", alignItems: "center", gap: "0.45rem 0.75rem", fontSize: "0.8rem" }}>
                            <strong style={{ color: "#0D2622" }}>{st.step}</strong>
                            <div style={{ display: "grid", gap: 3 }}>
                              <div style={{ height: 7, borderRadius: 4, background: "#E5ECE8", overflow: "hidden" }}>
                                <div style={{ width: `${basePct}%`, height: "100%", background: "#B8C8C0" }} />
                              </div>
                              <div style={{ height: 8, borderRadius: 4, background: "#E5ECE8", overflow: "hidden" }}>
                                <div style={{ width: `${activePct}%`, height: "100%", background: st.step.includes("exception") ? "#C57E22" : "#0B6158", transition: "width 380ms ease" }} />
                              </div>
                            </div>
                            <span style={{ textAlign: "right", color: "#354940" }}>
                              <strong style={{ color: "#0D2622" }}>{st.activeMin} min</strong> · {st.owner}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.65rem", borderTop: "1px solid #E2EAE5", paddingTop: "0.65rem" }}>
                      <div><span style={{ fontSize: "0.75rem", color: "#45584F" }}>Capacity freed</span><strong style={{ display: "block", fontSize: "1.1rem", color: "#0B6158" }}>{activeTransform.freedUnits}</strong></div>
                      <div><span style={{ fontSize: "0.75rem", color: "#45584F" }}>Quality attainment</span><strong style={{ display: "block", fontSize: "1.1rem", color: "#0D2622" }}>{activeTransform.quality}</strong></div>
                      <div><span style={{ fontSize: "0.75rem", color: "#45584F" }}>Unit contribution</span><strong style={{ display: "block", fontSize: "1.1rem", color: "#0B6158" }}>{activeTransform.margin}</strong></div>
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
