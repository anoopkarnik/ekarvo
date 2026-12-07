"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Check,
  CheckCircle2,
  CirclePause,
  CodeXml,
  Cpu,
  FileText,
  Layers3,
  Monitor,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import { ProductsAmbientStage } from "./ProductsAmbientStage";
import styles from "./products-story.module.css";

const stages = [
  {
    label: "Find the constraint",
    summary: "Baseline capacity covers 1,000 invoices; +200 demand opens a gap.",
  },
  {
    label: "Build the plan",
    summary: "Reallocate +120 qualified staff and match +80 eligible invoices.",
  },
  {
    label: "Verify the work",
    summary: "INV-4082 matches ₹48,000 PO-8841; ₹500 unlisted freight held.",
  },
] as const;

const pulseRailSuites = [
  "Overview",
  "Plan",
  "Deliver",
  "Perform",
  "Assure",
  "Economics",
  "Transform",
] as const;

type OperatingDecision = "reallocate" | "automate" | "manual";

const decisionOptions: readonly {
  id: OperatingDecision;
  title: string;
  subtitle: string;
  reallocated: number;
  automated: number;
}[] = [
  {
    id: "reallocate",
    title: "Reallocate +120",
    subtitle: "From low-risk queues (1,120 covered)",
    reallocated: 120,
    automated: 0,
  },
  {
    id: "automate",
    title: "Automate +80",
    subtitle: "Combined +120 staff & +80 eligible matching",
    reallocated: 120,
    automated: 80,
  },
  {
    id: "manual",
    title: "Manual only",
    subtitle: "Leaves 200-unit gap against next week ask",
    reallocated: 0,
    automated: 0,
  },
];

const heroCapabilities = [
  { label: "Operational planning", icon: Activity },
  { label: "Intelligent execution", icon: Layers3 },
  { label: "Voice & conversation", icon: AudioLines },
  { label: "Document intelligence", icon: FileText },
  { label: "Application interaction", icon: Monitor },
  { label: "APIs & integration", icon: CodeXml },
  { label: "Human augmentation", icon: UsersRound },
] as const;

function moveFocus(
  event: KeyboardEvent<HTMLButtonElement>,
  index: number,
  length: number,
  select: (value: number) => void,
) {
  const target =
    event.key === "ArrowRight"
      ? (index + 1) % length
      : event.key === "ArrowLeft"
        ? (index - 1 + length) % length
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? length - 1
            : null;
  if (target === null) return;
  event.preventDefault();
  const buttons =
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
      "button",
    );
  select(target);
  buttons?.[target]?.focus();
}

function PulseCapacityChart({
  decision,
  reducedMotion,
}: {
  decision: OperatingDecision;
  reducedMotion: boolean;
}) {
  const weeks = [
    { label: "Mar 3", demand: 5720, qualified: 5840, util: 84.2 },
    { label: "Mar 10", demand: 6040, qualified: 6150, util: 85.4 },
    { label: "Mar 17", demand: 6240, qualified: 6340, util: 86.1 },
    { label: "Mar 24", demand: 6780, qualified: 6720, util: 87.9 },
    { label: "Mar 31", demand: 6420, qualified: 6490, util: 86.8 },
    {
      label: "Apr 7",
      demand: 6840,
      qualified:
        decision === "automate"
          ? 6840
          : decision === "reallocate"
            ? 6760
            : 6640,
      util:
        decision === "automate"
          ? 88.6
          : decision === "reallocate"
            ? 91.4
            : 94.8,
    },
  ];

  // Plot area: y from 14 to 122 (values 3000..8000)
  const minY = 3000;
  const maxY = 8000;
  const top = 14;
  const bottom = 122;
  const yTicks = [8000, 7000, 6000, 5000, 4000, 3000];

  function yFor(val: number) {
    return bottom - ((val - minY) / (maxY - minY)) * (bottom - top);
  }

  // Utilization line maps 80%..98% across top+8..bottom-30
  function yUtil(pct: number) {
    const norm = Math.max(0, Math.min(1, (pct - 80) / 18));
    return 68 - norm * 46;
  }

  const centers = [64, 128, 192, 256, 320, 384];
  const utilPoints = weeks
    .map((w, i) => `${centers[i]},${yUtil(w.util).toFixed(1)}`)
    .join(" ");

  return (
    <div className={styles.heroChartBox}>
      <div className={styles.heroChartTop}>
        <strong>Demand vs. qualified capacity</strong>
        <div className={styles.heroChartLegend}>
          <span>
            <i style={{ background: "#3B7A67" }} /> Demand
          </span>
          <span>
            <i style={{ background: "#8DE0B9" }} /> Qualified
          </span>
          <span>
            <i
              style={{
                background: "#F2EFE4",
                borderRadius: "50%",
              }}
            />{" "}
            Utilization
          </span>
        </div>
      </div>

      <svg
        viewBox="0 0 430 144"
        className={styles.heroChartSvg}
        role="img"
        aria-label="Demand versus qualified capacity across six weeks"
      >
        <defs>
          <linearGradient id="pulseQualGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9EECC4" />
            <stop offset="100%" stopColor="#3B8E74" />
          </linearGradient>
          <linearGradient id="pulseDemGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4A7E6E" />
            <stop offset="100%" stopColor="#214C40" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={38}
                x2={418}
                y1={y}
                y2={y}
                stroke="rgba(185, 220, 206, 0.12)"
                strokeWidth={1}
              />
              <text
                x={33}
                y={y + 3}
                textAnchor="end"
                fill="#9BC0AE"
                fontSize={8.5}
              >
                {tick.toLocaleString()}
              </text>
            </g>
          );
        })}

        {weeks.map((week, i) => {
          const cx = centers[i]!;
          const demY = yFor(week.demand);
          const qualY = yFor(week.qualified);
          const isLast = i === weeks.length - 1;
          const transitionStyle = reducedMotion
            ? undefined
            : { transition: "all 280ms cubic-bezier(0.22, 1, 0.36, 1)" };
          return (
            <g key={week.label}>
              <rect
                x={cx - 13}
                y={demY}
                width={12}
                height={Math.max(2, bottom - demY)}
                rx={2.5}
                fill="url(#pulseDemGrad)"
                style={transitionStyle}
              />
              <rect
                x={cx + 1}
                y={qualY}
                width={12}
                height={Math.max(2, bottom - qualY)}
                rx={2.5}
                fill={
                  isLast && decision === "manual"
                    ? "#D9A862"
                    : "url(#pulseQualGrad)"
                }
                style={transitionStyle}
              />
              <text
                x={cx}
                y={137}
                textAnchor="middle"
                fill={isLast ? "#EBF6EE" : "#9BC0AE"}
                fontSize={8.8}
                fontWeight={isLast ? 700 : 500}
              >
                {week.label}
              </text>
            </g>
          );
        })}

        <polyline
          fill="none"
          stroke="#DCEEE2"
          strokeWidth={1.6}
          points={utilPoints}
        />
        {weeks.map((week, i) => (
          <circle
            key={`u-${week.label}`}
            cx={centers[i]}
            cy={yUtil(week.util)}
            r={3}
            fill="#102F29"
            stroke="#F2EFE4"
            strokeWidth={1.5}
          />
        ))}
      </svg>
    </div>
  );
}

function HeroPipelineSvg({
  active,
  reducedMotion,
}: {
  active: boolean;
  reducedMotion: boolean;
}) {
  const gradId = useId();
  const pathId = useId();
  const beamD = "M 435 452 C 520 452 548 396 604 396 S 674 352 742 352";
  return (
    <svg
      viewBox="0 0 1200 560"
      preserveAspectRatio="none"
      className={styles.rails}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="12%" x2="88%" y2="55%">
          <stop offset="0%" stopColor="#65B896" stopOpacity="0.2" />
          <stop offset="48%" stopColor="#9CECC7" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#E6D79D" stopOpacity="0.92" />
        </linearGradient>
        <path id={pathId} d={beamD} />
      </defs>
      <path
        d={beamD}
        fill="none"
        stroke="rgba(143, 226, 196, 0.24)"
        strokeWidth={10}
        strokeLinecap="round"
      />
      <path
        d={beamD}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth={active ? 3.2 : 1.8}
        strokeLinecap="round"
        className={
          active && !reducedMotion ? styles.heroBeamActive : styles.heroBeamIdle
        }
      />
      {!reducedMotion && active && (
        <>
          <circle r={4.5} fill="#EBF6EE" opacity={0.95}>
            <animateMotion dur="2.4s" repeatCount="indefinite">
              <mpath href={`#${pathId}`} />
            </animateMotion>
          </circle>
          <circle r={3.5} fill="#F2C879" opacity={0.9}>
            <animateMotion dur="2.4s" begin="1.2s" repeatCount="indefinite">
              <mpath href={`#${pathId}`} />
            </animateMotion>
          </circle>
        </>
      )}
    </svg>
  );
}

export function ProductsHero() {
  const [step, setStep] = useState(1);
  const [decision, setDecision] = useState<OperatingDecision>("automate");
  const [activeSuite, setActiveSuite] = useState<string>("Overview");
  const [driveTab, setDriveTab] = useState<"invoice" | "attachments" | "activity">("invoice");
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = Boolean(prefersReducedMotion);
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const horizon = useTransform(scrollYProgress, [0, 1], [0, 55]);
  const tabId = useId();

  function selectStage(nextStep: number) {
    setStep(nextStep);
    if (nextStep === 0) setDecision("manual");
    else if (nextStep === 1) setDecision("automate");
    else setDecision("automate");
  }

  const activeDecisionMeta =
    decisionOptions.find((d) => d.id === decision) ?? decisionOptions[1]!;
  const plannedTotal =
    1000 + activeDecisionMeta.reallocated + activeDecisionMeta.automated;
  const gapUnits = Math.max(0, 1200 - plannedTotal);

  return (
    <section
      className={styles.hero}
      aria-labelledby="products-hero-heading"
      ref={heroRef}
      onMouseMove={(e) => {
        if (reducedMotion) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
        setMousePos({ x: nx, y: ny });
      }}
      onMouseLeave={() => setMousePos({ x: 0, y: 0 })}
    >
      <ProductsAmbientStage
        className={styles.ambientCanvas}
        intensity="hero"
        mouseX={mousePos.x}
        mouseY={mousePos.y}
      />
      <motion.div
        aria-hidden="true"
        className={styles.horizon}
        style={{ y: reducedMotion ? 0 : horizon }}
      />

      <div className="ed-wrap">
        {/* Hero Intro */}
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}>EKARVO · PRODUCTS</p>
            <h1 id="products-hero-heading">
              Scale delivery, <br />
              not just headcount.
            </h1>
          </div>
          <div className={styles.introAside}>
            <p>
              Plan, perform and improve enterprise work across people,
              technology and expertise.
            </p>
            <div className={styles.heroActions}>
              <Link className={styles.heroDemo} href="/landing/contact">
                Request a private demo{" "}
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <a className={styles.heroLink} href="#products-conversation">
                Hear the decision <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Interactive Stage Switcher with Motion layoutId */}
        <div className={styles.stageRow}>
          <div
            className={styles.stageNav}
            role="tablist"
            aria-label="Explore the invoice scenario"
          >
            {stages.map(({ label }, index) => {
              const selected = step === index;
              return (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  id={`${tabId}-tab-${index}`}
                  aria-controls={`${tabId}-panel`}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectStage(index)}
                  onKeyDown={(event) =>
                    moveFocus(event, index, stages.length, selectStage)
                  }
                >
                  {selected && (
                    <motion.span
                      layoutId={
                        reducedMotion ? undefined : "products-hero-stage-pill"
                      }
                      className={styles.stageHighlight}
                      transition={{ duration: 0.22 }}
                    />
                  )}
                  <i aria-hidden="true" className={styles.stageDot} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <span className={styles.stageSummary}>{stages[step]!.summary}</span>
        </div>

        {/* Layered 3-Window 3D Command Stage */}
        <div
          role="tabpanel"
          id={`${tabId}-panel`}
          aria-labelledby={`${tabId}-tab-${step}`}
          className={styles.composition}
          data-step={step}
          style={
            reducedMotion
              ? undefined
              : {
                  transform: `rotateY(${(mousePos.x * 1.4).toFixed(2)}deg) rotateX(${(-mousePos.y * 1.1).toFixed(2)}deg)`,
                }
          }
        >
          <HeroPipelineSvg
            active={decision !== "manual"}
            reducedMotion={reducedMotion}
          />

          {/* 1. Back-Left: Pulse Operations Command Center */}
          <div
            className={styles.pulseWindow}
            data-focused={step === 0 || step === 1}
          >
            <div className={styles.windowTop}>
              <div className={styles.windowTitle}>
                <Activity size={16} aria-hidden="true" />
                <strong>Pulse</strong>
                <span className={styles.windowSub}>
                  Operations Command Center · Finance Operations · AP Close
                </span>
              </div>
              <Link
                href="/landing/products/operations-os"
                className={styles.windowTopLink}
              >
                Explore Ekarvo Pulse{" "}
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <div className={styles.pulseCommandGrid}>
              {/* Left Suite Rail */}
              <nav
                className={styles.pulseRail}
                aria-label="Pulse workspace suites"
              >
                {pulseRailSuites.map((suite) => (
                  <button
                    key={suite}
                    type="button"
                    data-active={activeSuite === suite}
                    onClick={() => setActiveSuite(suite)}
                  >
                    {suite}
                  </button>
                ))}
              </nav>

              {/* Main Pulse Analytics & Decision */}
              <div className={styles.pulseMain}>
                <div className={styles.pulseKpiStrip}>
                  <div className={styles.pulseKpi}>
                    <span>Demand</span>
                    <strong>6,840</strong>
                    <small>+12% vs. prior</small>
                  </div>
                  <div className={styles.pulseKpi}>
                    <span>Qualified</span>
                    <strong>6,685</strong>
                    <small>+10% vs. prior</small>
                  </div>
                  <div className={styles.pulseKpi}>
                    <span>Commitments</span>
                    <strong>98.4%</strong>
                    <small>Within target</small>
                  </div>
                  <div
                    className={styles.pulseKpi}
                    data-alert={gapUnits > 0}
                  >
                    <span>Next wk gap</span>
                    <strong>{gapUnits}</strong>
                    <small>
                      {gapUnits === 0 ? "Plan covered" : "Requires action"}
                    </small>
                  </div>
                </div>

                <div className={styles.pulseBodyGrid}>
                  <PulseCapacityChart
                    decision={decision}
                    reducedMotion={reducedMotion}
                  />

                  <div className={styles.operatingDecisionBox}>
                    <div className={styles.decisionBoxHead}>
                      <Sparkles size={13} aria-hidden="true" />
                      <strong>Operating decision</strong>
                    </div>
                    <p>
                      Take on +200 invoices next week without impacting
                      commitments.
                    </p>
                    <div
                      className={styles.decisionList}
                      role="radiogroup"
                      aria-label="Operating decision options"
                    >
                      {decisionOptions.map((opt) => {
                        const checked = decision === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            data-checked={checked}
                            onClick={() => {
                              setDecision(opt.id);
                              if (opt.id === "manual") setStep(0);
                              else if (step === 0) setStep(1);
                            }}
                          >
                            <span
                              className={styles.radioDot}
                              aria-hidden="true"
                            />
                            <div>
                              <strong>{opt.title}</strong>
                              <span>{opt.subtitle}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Bottom-Left: Connected In Conversation With Ekarvo */}
          <div className={styles.heroConvoCard}>
            <div className={styles.heroConvoLeft}>
              <div className={styles.heroConvoHead}>
                <AudioLines size={15} aria-hidden="true" />
                <strong>In conversation with Ekarvo</strong>
                <span>Example scenario</span>
              </div>
              <div className={styles.heroConvoLines}>
                <p>
                  <b>Jordan · Operations Lead</b> “Can we take on another two
                  hundred invoices next week without pushing existing work back?”
                </p>
                <p>
                  <b>Ekarvo</b> “We can move 120 across qualified staff, and
                  handle 80 through matching.”
                </p>
              </div>
              <a
                href="#products-conversation"
                className={styles.heroConvoLink}
              >
                Hear full conversation{" "}
                <ArrowDown size={13} aria-hidden="true" />
              </a>
            </div>

            <div className={styles.heroConvoPlan}>
              <span>Proposed delivery plan</span>
              <strong>
                {plannedTotal.toLocaleString()}{" "}
                {plannedTotal >= 1200 ? "invoices planned" : "invoices"}
              </strong>
              <div className={styles.gauge} aria-hidden="true">
                <span style={{ width: `${(1000 / 1200) * 100}%` }} />
                <span
                  data-present={activeDecisionMeta.reallocated > 0}
                  style={{
                    width: `${(activeDecisionMeta.reallocated / 1200) * 100}%`,
                  }}
                />
                <span
                  data-present={activeDecisionMeta.automated > 0}
                  style={{
                    width: `${(activeDecisionMeta.automated / 1200) * 100}%`,
                  }}
                />
              </div>
              <dl className={styles.heroConvoBreakdown}>
                <div>
                  <dt>Existing capacity</dt>
                  <dd>1,000</dd>
                </div>
                <div>
                  <dt>Reallocation</dt>
                  <dd>{activeDecisionMeta.reallocated}</dd>
                </div>
                <div>
                  <dt>Automation (eligible)</dt>
                  <dd>{activeDecisionMeta.automated}</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Floating Pipeline Handoff Node */}
          <div className={styles.handoff} aria-hidden="true">
            <Layers3 size={19} />
          </div>

          {/* 3. Foreground-Right: Drive / Invoice Reconciliation 3-Pane Workspace */}
          <div className={styles.driveWindow} data-focused={step === 2}>
            <div className={styles.windowTop}>
              <div className={styles.windowTitle}>
                <Layers3 size={16} aria-hidden="true" />
                <strong>Drive / Invoice reconciliation</strong>
              </div>
              <div className={styles.driveTopActions}>
                <span
                  className={styles.driveStatusPill}
                  data-held={step === 2}
                >
                  <i aria-hidden="true" />
                  {step === 2
                    ? "1 invoice held for review"
                    : "Execution in progress"}
                </span>
                <Link
                  href="/landing/products/autonomous-execution"
                  className={styles.windowTopLink}
                >
                  Explore Ekarvo Drive{" "}
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className={styles.driveWorkspace}>
              {/* Pane 1: Invoice / Attachments / Activity */}
              <div className={styles.drivePane}>
                <div className={styles.driveSubTabs} role="tablist" aria-label="Invoice document views">
                  {(
                    [
                      ["invoice", "Invoice"],
                      ["attachments", "Attachments (2)"],
                      ["activity", "Activity"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={driveTab === id}
                      onClick={() => setDriveTab(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {driveTab === "invoice" && (
                  <div className={styles.driveDocCard}>
                    <div className={styles.driveDocHeader}>
                      <strong>INVOICE</strong>
                      <span>INV-4082</span>
                    </div>
                    <div className={styles.driveDocMeta}>
                      <div>
                        <span>Supplier</span>
                        <b>Northstar Logistics Pvt. Ltd.</b>
                      </div>
                      <div>
                        <span>PO reference</span>
                        <b>PO-8841 · Mar 5, 2025</b>
                      </div>
                    </div>
                    <div className={styles.driveLineItems}>
                      <div>
                        <span>Transportation</span>
                        <span>₹48,000</span>
                      </div>
                      <div data-warn="true">
                        <span>Freight surcharge</span>
                        <span>₹500</span>
                      </div>
                      <div className={styles.driveLineTotal}>
                        <span>Total</span>
                        <strong>₹48,500</strong>
                      </div>
                    </div>
                  </div>
                )}

                {driveTab === "attachments" && (
                  <div className={styles.driveDocCard}>
                    <div className={styles.driveAttachItem}>
                      <FileText size={15} aria-hidden="true" />
                      <div>
                        <strong>INV-4082_Northstar.pdf</strong>
                        <span>Extracted · 2 line items</span>
                      </div>
                    </div>
                    <div className={styles.driveAttachItem}>
                      <FileText size={15} aria-hidden="true" />
                      <div>
                        <strong>PO-8841_Approved.pdf</strong>
                        <span>Authorized · ₹48,000 cap</span>
                      </div>
                    </div>
                  </div>
                )}

                {driveTab === "activity" && (
                  <div className={styles.driveDocCard}>
                    <div className={styles.driveActivityRow}>
                      <Check size={14} aria-hidden="true" />
                      <span>Base amount ₹48,000 matched to PO-8841</span>
                    </div>
                    <div className={styles.driveActivityRow} data-warn="true">
                      <CirclePause size={14} aria-hidden="true" />
                      <span>Unlisted freight ₹500 held under Policy v3.2</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Pane 2: Purchase Order Comparison */}
              <div className={styles.drivePane}>
                <strong className={styles.drivePaneTitle}>
                  Purchase order comparison
                </strong>
                <div className={styles.poCompareTable}>
                  <div className={styles.poCompareHead}>
                    <span>Field</span>
                    <span>Invoice</span>
                    <span>PO</span>
                    <span>Result</span>
                  </div>
                  <div className={styles.poCompareRow}>
                    <span>Supplier</span>
                    <span>Northstar</span>
                    <span>Northstar</span>
                    <em data-ok="true">
                      <Check size={12} aria-hidden="true" /> Match
                    </em>
                  </div>
                  <div className={styles.poCompareRow}>
                    <span>Quantity</span>
                    <span>1</span>
                    <span>1</span>
                    <em data-ok="true">
                      <Check size={12} aria-hidden="true" /> Match
                    </em>
                  </div>
                  <div className={styles.poCompareRow}>
                    <span>Amount</span>
                    <span>₹48,000</span>
                    <span>₹48,000</span>
                    <em data-ok="true">
                      <Check size={12} aria-hidden="true" /> Match
                    </em>
                  </div>
                  <div className={styles.poCompareRow} data-warn="true">
                    <span>Freight</span>
                    <span>₹500</span>
                    <span>—</span>
                    <em data-warn="true">
                      <AlertTriangle size={12} aria-hidden="true" /> Exception
                    </em>
                  </div>
                </div>
              </div>

              {/* Pane 3: Applied Expertise */}
              <div className={styles.drivePane}>
                <div className={styles.expertiseHead}>
                  <BookOpen size={14} aria-hidden="true" />
                  <div>
                    <strong>Applied expertise</strong>
                    <span>Invoice matching v3.2</span>
                  </div>
                </div>
                <div className={styles.expertiseChecks}>
                  <span className={styles.expertiseLabel}>
                    Approval requirements
                  </span>
                  <div className={styles.checkItem} data-checked="true">
                    <Check size={13} aria-hidden="true" />
                    <span>Match invoice and PO details</span>
                  </div>
                  <div className={styles.checkItem} data-checked="true">
                    <Check size={13} aria-hidden="true" />
                    <span>Variance within tolerance (≤ 2%)</span>
                  </div>
                  <div className={styles.checkItem} data-checked="false">
                    <span className={styles.emptyBox} aria-hidden="true" />
                    <span>Additional charge review &amp; approval</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Exception Callout */}
            <div className={styles.driveExceptionBar}>
              <div className={styles.driveExceptionMsg}>
                <AlertTriangle size={16} aria-hidden="true" />
                <span>
                  <strong>Amount exception: ₹500 freight surcharge</strong> · Not
                  in purchase order. Review and approve to reconcile.
                </span>
              </div>
              <a href="#products-surfaces" className={styles.driveReviewBtn}>
                Review exception
              </a>
            </div>
          </div>
        </div>

        {/* Hero Floor: 7-Item Capability Ribbon */}
        <ul
          className={styles.heroCapabilityRibbon}
          aria-label="Ekarvo platform capabilities"
        >
          {heroCapabilities.map(({ label, icon: Icon }) => (
            <li key={label}>
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ============================================================================
 * SECTION 3: ProductsSurfaces — Connected Enterprise Ecosystem (Ref 03)
 * ============================================================================ */

const surfaceNodes = [
  {
    id: "erp",
    name: "ERP / Purchase Ledger",
    capability: "Application interaction",
    stepLabel: "Retrieve invoice",
    icon: Monitor,
    status: "PO-8841 located · ₹48,000",
    summary:
      "Locate the purchase order and open invoice record directly inside the ledger.",
  },
  {
    id: "document",
    name: "Source Invoice Document",
    capability: "Document intelligence",
    stepLabel: "Extract & validate",
    icon: FileText,
    status: "INV-4082 · ₹500 freight highlighted",
    summary:
      "Read line items, tax details, and supplier metadata from the source invoice.",
  },
  {
    id: "rules",
    name: "Comparison & Rules",
    capability: "Reusable expertise",
    stepLabel: "Freight variance identified",
    icon: Layers3,
    status: "Invoice matching v3.2 · Review required",
    summary:
      "Compare extracted charges against PO-8841 and evaluate Logistics Cost Policy v3.2.",
  },
  {
    id: "api",
    name: "APIs",
    title: "API Exchange",
    capability: "API connectivity",
    stepLabel: "Validation complete",
    icon: CodeXml,
    status: "POST /reconcile · HELD",
    summary:
      "Return structured validation JSON with exact variance fields and hold status.",
  },
  {
    id: "voice",
    name: "Voice AI",
    capability: "Voice AI",
    stepLabel: "Clarify variance",
    icon: AudioLines,
    status: "Policy check spoken · 00:24",
    summary:
      "Answer reviewer or supplier questions immediately with grounded policy context.",
  },
  {
    id: "assistance",
    name: "Employee Assistance",
    capability: "Employee assistance",
    stepLabel: "Assist & resolve",
    icon: UsersRound,
    status: "Controller approval boundary",
    summary:
      "Present policy §4.3 guidance and evidence to the authorized controller to close.",
  },
] as const;

const bottomCapabilities = [
  {
    title: "Application interaction",
    desc: "Work directly in enterprise systems",
    icon: Monitor,
  },
  {
    title: "API connectivity",
    desc: "Exchange and validate business information",
    icon: CodeXml,
  },
  {
    title: "Document intelligence",
    desc: "Extract, understand and apply from business documents",
    icon: FileText,
  },
  {
    title: "Voice AI",
    desc: "Natural, task-focused business conversations",
    icon: AudioLines,
  },
  {
    title: "Employee assistance",
    desc: "Real-time, contextual guidance for confident execution",
    icon: UsersRound,
  },
  {
    title: "Reusable expertise",
    desc: "One source of business logic across people, systems and AI",
    icon: Cpu,
  },
] as const;

export function ProductsSurfaces() {
  const [selected, setSelected] = useState(0);
  const [rulesSubTab, setRulesSubTab] = useState<"match" | "rules" | "outcome">(
    "match",
  );
  const [guidanceApplied, setGuidanceApplied] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = Boolean(prefersReducedMotion);

  const activeNode = surfaceNodes[selected]!;

  function handleFollowNext() {
    setSelected((prev) => (prev + 1) % surfaceNodes.length);
  }

  return (
    <section
      id="products-surfaces"
      className={styles.surfaces}
      aria-labelledby="products-surfaces-heading"
    >
      <ProductsAmbientStage
        className={styles.ambientCanvas}
        intensity="surfaces"
      />
      <div className="ed-wrap">
        <header className={styles.surfaceHeadline}>
          <div>
            <p className={styles.eyebrow}>CONNECTED CAPABILITIES</p>
            <h2 id="products-surfaces-heading">
              Work happens everywhere.
              <br />
              Intelligence should too.
            </h2>
          </div>
          <div className={styles.surfaceHeadlineAside}>
            <p>
              Apply the same enterprise expertise across applications,
              documents, conversations, APIs and people — with consistent
              decisions and outcomes.
            </p>
          </div>
        </header>

        {/* Interactive Surface Flow Controls */}
        <div className={styles.ecosystemControls}>
          <div
            className={styles.flowPills}
            role="tablist"
            aria-label="Follow invoice INV-4082 across connected surfaces"
          >
            {surfaceNodes.map((node, index) => {
              const Icon = node.icon;
              const isSelected = selected === index;
              return (
                <button
                  key={node.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setSelected(index)}
                  onKeyDown={(e) =>
                    moveFocus(e, index, surfaceNodes.length, setSelected)
                  }
                  className={styles.flowPillBtn}
                  data-selected={isSelected}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{node.name}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleFollowNext}
            className={styles.followInvoiceBtn}
          >
            <span>Follow invoice</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        {/* Active Step Status Strip */}
        <div className={styles.ecosystemActiveBar} aria-live="polite">
          <div>
            <span className={styles.activeStepTag}>
              {activeNode.stepLabel}
            </span>
            <strong>{activeNode.name}</strong>
            <span>— {activeNode.summary}</span>
          </div>
          <span className={styles.activeStepStatus}>{activeNode.status}</span>
        </div>

        {/* Orbital 3D Hub-and-Spoke Spatial Ecosystem with Glowing Flowing Conduits */}
        <div className={styles.ecosystemCanvas}>
          {/* Desktop Radial Glowing SVG Cables + Animated Optical Pulses */}
          <svg
            viewBox="0 0 1200 780"
            preserveAspectRatio="none"
            className={styles.ecosystemSplines}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="ecoBeamGrad" x1="0%" x2="100%">
                <stop offset="0%" stopColor="#66C29C" stopOpacity="0.25" />
                <stop offset="50%" stopColor="#B8F0D2" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#E6C687" stopOpacity="0.92" />
              </linearGradient>
              <path id="eco-spoke-erp" d="M 270 215 C 340 310 430 345 600 390" />
              <path id="eco-spoke-doc" d="M 930 215 C 860 310 770 345 600 390" />
              <path id="eco-spoke-voice" d="M 600 390 C 440 440 310 490 220 590" />
              <path id="eco-spoke-api" d="M 600 390 L 600 580" />
              <path id="eco-spoke-assist" d="M 600 390 C 760 440 890 490 980 590" />
            </defs>

            {/* Orbital 3D Radar Rings around Core */}
            <ellipse
              cx="600"
              cy="390"
              rx="430"
              ry="168"
              fill="none"
              stroke="rgba(157, 229, 190, 0.14)"
              strokeWidth="1.3"
              strokeDasharray="6 6"
            />
            <ellipse
              cx="600"
              cy="390"
              rx="280"
              ry="108"
              fill="none"
              stroke="rgba(157, 229, 190, 0.22)"
              strokeWidth="1.2"
            />

            {/* Radial Fiber Conduits */}
            <use href="#eco-spoke-erp" className={styles.splineBase} />
            <use href="#eco-spoke-doc" className={styles.splineBase} />
            <use href="#eco-spoke-voice" className={styles.splineBase} />
            <use href="#eco-spoke-api" className={styles.splineBase} />
            <use href="#eco-spoke-assist" className={styles.splineBase} />

            {/* Continuous Moving Light Packets */}
            {!reducedMotion && (
              <>
                <circle r="4.2" fill="#8FE2C4" opacity="0.95">
                  <animateMotion dur="2.6s" repeatCount="indefinite">
                    <mpath href="#eco-spoke-erp" />
                  </animateMotion>
                </circle>
                <circle r="4.2" fill="#F2C879" opacity="0.95">
                  <animateMotion dur="2.8s" begin="0.4s" repeatCount="indefinite">
                    <mpath href="#eco-spoke-doc" />
                  </animateMotion>
                </circle>
                <circle r="3.8" fill="#8FE2C4" opacity="0.9">
                  <animateMotion dur="2.5s" begin="0.8s" repeatCount="indefinite">
                    <mpath href="#eco-spoke-voice" />
                  </animateMotion>
                </circle>
                <circle r="4.2" fill="#F2C879" opacity="0.95">
                  <animateMotion dur="2.2s" begin="0.2s" repeatCount="indefinite">
                    <mpath href="#eco-spoke-api" />
                  </animateMotion>
                </circle>
                <circle r="4.2" fill="#9EECC4" opacity="0.95">
                  <animateMotion dur="2.6s" begin="1.1s" repeatCount="indefinite">
                    <mpath href="#eco-spoke-assist" />
                  </animateMotion>
                </circle>
              </>
            )}

            {/* Active Focused Beam */}
            <motion.path
              key={`beam-${selected}`}
              d={
                selected === 0
                  ? "M 270 215 C 340 310 430 345 600 390"
                  : selected === 1
                    ? "M 930 215 C 860 310 770 345 600 390"
                    : selected === 2
                      ? "M 410 390 L 790 390"
                      : selected === 3
                        ? "M 600 390 L 600 580"
                        : selected === 4
                          ? "M 600 390 C 440 440 310 490 220 590"
                          : "M 600 390 C 760 440 890 490 980 590"
              }
              fill="none"
              stroke="url(#ecoBeamGrad)"
              strokeWidth={3.4}
              strokeLinecap="round"
              initial={reducedMotion ? false : { pathLength: 0, opacity: 0.35 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            />
          </svg>

          {/* Pathway Pill Labels — nestled cleanly inside orbital channels around central Hub */}
          <div className={styles.pathwayBadge} data-slot="top-center" aria-hidden="true">
            <span>Retrieve invoice</span>
          </div>
          <div className={styles.pathwayBadge} data-slot="mid-left" aria-hidden="true">
            <span>Extract &amp; validate</span>
          </div>
          <div className={styles.pathwayBadge} data-slot="mid-right" data-variant="warn" aria-hidden="true">
            <AlertTriangle size={13} aria-hidden="true" />
            <span>Freight variance identified</span>
          </div>

          {/* 1. ERP / Purchase Ledger */}
          <article
            className={styles.surfaceCard}
            data-surface="erp"
            data-focused={selected === 0}
            onClick={() => setSelected(0)}
          >
            <header className={styles.cardChromeDark}>
              <div className={styles.cardChromeTitle}>
                <Monitor size={14} aria-hidden="true" />
                <strong>ERP · Purchase Ledger</strong>
              </div>
              <span>PO-8841 · ₹48,000</span>
            </header>
            <div className={styles.erpBody}>
              <div className={styles.erpHeading}>
                <strong>Invoice Processing</strong>
                <span>Northstar Logistics</span>
              </div>
              <div className={styles.erpTable}>
                <div className={styles.erpHead}>
                  <span>Invoice #</span>
                  <span>Vendor</span>
                  <span>Amount</span>
                  <span>Status</span>
                </div>
                <div className={styles.erpRow} data-highlight="true">
                  <strong>INV-4082</strong>
                  <span>Northstar Logistics</span>
                  <span>₹48,500</span>
                  <em>In review</em>
                </div>
                <div className={styles.erpRow}>
                  <strong>INV-4083</strong>
                  <span>Pactrans Services</span>
                  <span>₹1,24,000</span>
                  <em>Pending</em>
                </div>
                <div className={styles.erpRow}>
                  <strong>INV-4084</strong>
                  <span>Metro Freight</span>
                  <span>₹62,300</span>
                  <em>Pending</em>
                </div>
              </div>
            </div>
          </article>

          {/* 2. Source Invoice Document */}
          <article
            className={styles.surfaceCard}
            data-surface="document"
            data-focused={selected === 1}
            onClick={() => setSelected(1)}
          >
            <header className={styles.cardChromeLight}>
              <div className={styles.cardChromeTitle}>
                <FileText size={14} aria-hidden="true" />
                <strong>Source Invoice Document</strong>
              </div>
              <span>INV-4082</span>
            </header>
            <div className={styles.invoicePaper}>
              <div className={styles.invoicePaperTop}>
                <div>
                  <strong>Northstar Logistics Pvt. Ltd.</strong>
                  <span>PO reference: PO-8841 · Mar 5, 2025</span>
                </div>
                <span className={styles.invoicePaperTag}>TAX INVOICE</span>
              </div>
              <div className={styles.invoicePaperLines}>
                <div>
                  <span>Transportation (Qty 1)</span>
                  <b>₹48,000</b>
                </div>
                <div data-warn="true">
                  <span>Freight surcharge (Qty 1)</span>
                  <b>₹500</b>
                </div>
                <div className={styles.invoicePaperTotal}>
                  <span>Total</span>
                  <strong>₹48,500</strong>
                </div>
              </div>
            </div>
          </article>

          {/* 3. Comparison & Rules */}
          <article
            className={styles.surfaceCard}
            data-surface="rules"
            data-focused={selected === 2}
            onClick={() => setSelected(2)}
          >
            <header className={styles.cardChromeDark}>
              <div className={styles.cardChromeTitle}>
                <Layers3 size={14} aria-hidden="true" />
                <strong>Comparison &amp; Rules</strong>
              </div>
              <span>Invoice matching v3.2</span>
            </header>
            <div className={styles.rulesBody}>
              <div className={styles.rulesSubTabs}>
                {(
                  [
                    ["match", "PO Match"],
                    ["rules", "Business Rules"],
                    ["outcome", "Outcome"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    data-active={rulesSubTab === id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected(2);
                      setRulesSubTab(id);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {rulesSubTab === "match" && (
                <div className={styles.rulesTable}>
                  <div className={styles.rulesRow}>
                    <span>Supplier</span>
                    <span>Northstar Logistics</span>
                    <em data-ok="true">✓ Match</em>
                  </div>
                  <div className={styles.rulesRow}>
                    <span>PO Amount</span>
                    <span>₹48,000 vs ₹48,500</span>
                    <em data-warn="true">⚠ Variance</em>
                  </div>
                  <div className={styles.rulesRow} data-warn="true">
                    <span>Freight</span>
                    <span>₹500 unlisted</span>
                    <em data-warn="true">⚠ Review</em>
                  </div>
                </div>
              )}

              {rulesSubTab === "rules" && (
                <div className={styles.rulesList}>
                  <div>
                    <Check size={14} aria-hidden="true" />
                    <span>Rule 1: Base amount matches PO-8841 (₹48,000)</span>
                  </div>
                  <div>
                    <AlertTriangle size={14} aria-hidden="true" />
                    <span>
                      Rule 2: Unlisted freight ₹500 requires Policy v3.2 review
                    </span>
                  </div>
                </div>
              )}

              {rulesSubTab === "outcome" && (
                <div className={styles.rulesOutcome}>
                  <CirclePause size={15} aria-hidden="true" />
                  <span>
                    Posting held on INV-4082 until an authorized reviewer
                    resolves the ₹500 freight line.
                  </span>
                </div>
              )}
            </div>
          </article>

          {/* 4. Voice AI */}
          <article
            className={styles.surfaceCard}
            data-surface="voice"
            data-focused={selected === 4}
            onClick={() => setSelected(4)}
          >
            <header className={styles.cardChromeDark}>
              <div className={styles.cardChromeTitle}>
                <AudioLines size={14} aria-hidden="true" />
                <strong>Voice AI</strong>
              </div>
              <span>00:24 / 01:08</span>
            </header>
            <div className={styles.voiceCardBody}>
              <div className={styles.voiceMiniWave} aria-hidden="true">
                {[
                  0.35, 0.7, 0.45, 0.9, 0.6, 0.85, 0.4, 0.75, 0.95, 0.55, 0.8,
                  0.45, 0.65, 0.9, 0.5, 0.7, 0.38, 0.6,
                ].map((h, i) => (
                  <span key={i} style={{ height: `${Math.round(h * 100)}%` }} />
                ))}
              </div>
              <p className={styles.voiceTurn}>
                <b>AP Lead</b> “Can you check the freight charge on invoice
                INV-4082? It looks higher than the PO.”
              </p>
              <p className={styles.voiceTurn} data-ai="true">
                <b>Ekarvo Voice</b> “The invoice is ₹48,500, which is ₹500 above
                PO-8841. Policy v3.2 requires review before approval.”
              </p>
            </div>
          </article>

          {/* 5. API Exchange */}
          <article
            className={styles.surfaceCard}
            data-surface="api"
            data-focused={selected === 3}
            onClick={() => setSelected(3)}
          >
            <header className={styles.cardChromeDark}>
              <div className={styles.cardChromeTitle}>
                <CodeXml size={14} aria-hidden="true" />
                <strong>API Exchange</strong>
              </div>
              <span>POST /reconcile</span>
            </header>
            <div className={styles.apiBody}>
              <pre
                className={styles.apiCode}
                tabIndex={0}
                aria-label="Validation API response payload"
              >
                <code>
                  {`{\n  "invoiceId": "INV-4082",\n  "poId": "PO-8841",\n  "matchStatus": "VARIANCE",\n  "variance": { "field": "freight", "invoice": 500, "po": 0 },\n  "action": "REVIEW_REQUIRED",\n  "status": `}
                  <span data-status="held">{'"HELD"'}</span>
                  {`\n}`}
                </code>
              </pre>
              <div className={styles.apiStatusBadge}>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>Validation complete · Rules applied · Decision pending</span>
              </div>
            </div>
          </article>

          {/* 6. Employee Assistance */}
          <article
            className={styles.surfaceCard}
            data-surface="assistance"
            data-focused={selected === 5}
            onClick={() => setSelected(5)}
          >
            <header className={styles.cardChromeDark}>
              <div className={styles.cardChromeTitle}>
                <UsersRound size={14} aria-hidden="true" />
                <strong>Employee Assistance</strong>
              </div>
              <span>Controller review</span>
            </header>
            <div className={styles.assistBody}>
              <div className={styles.assistPrompt}>
                <span>What should I do with this freight variance?</span>
                <b>RM</b>
              </div>
              <div className={styles.assistAnswer}>
                <p>
                  The freight charge is <strong>₹500 above PO-8841</strong>. As
                  per <strong>Policy v3.2 §4.3</strong>:
                </p>
                <ul>
                  <li>Confirm the expedited freight reason with Northstar.</li>
                  <li>Approve with justification or request a revised invoice.</li>
                </ul>
                <div className={styles.assistActions}>
                  <button
                    type="button"
                    data-applied={guidanceApplied}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected(5);
                      setGuidanceApplied((v) => !v);
                    }}
                  >
                    <ShieldCheck size={13} aria-hidden="true" />
                    {guidanceApplied ? "Guidance logged" : "Apply guidance"}
                  </button>
                  <span className={styles.policyTag}>Policy v3.2 §4.3</span>
                </div>
              </div>
            </div>
          </article>
        </div>

        {/* Bottom 6-Item Capability Ribbon */}
        <ul
          className={styles.surfacesCapabilityRibbon}
          aria-label="Enterprise capability layers"
        >
          {bottomCapabilities.map(({ title, desc, icon: Icon }) => (
            <li key={title}>
              <Icon size={17} aria-hidden="true" />
              <div>
                <strong>{title}</strong>
                <span>{desc}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
