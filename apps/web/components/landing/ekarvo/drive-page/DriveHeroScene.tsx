"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  FileCheck2,
  GitBranch,
  Home,
  Layers,
  Pause,
  Play,
  Plug,
  RotateCcw,
  ShieldCheck,
  Zap,
} from "lucide-react";

type SequencePhase = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

const CAPABILITIES = [
  {
    title: "Capture knowledge",
    desc: "From SOPs, policies and domain expertise",
    Icon: BookOpen,
  },
  {
    title: "Build reusable expertise",
    desc: "Codify rules, tolerances and approvals",
    Icon: Layers,
  },
  {
    title: "Execute the work",
    desc: "Run across documents, applications and people",
    Icon: Zap,
  },
  {
    title: "Verify outcomes",
    desc: "With evidence, audit trail and control",
    Icon: ShieldCheck,
  },
] as const;

const DRIVE_NAV = [
  { label: "Home", Icon: Home },
  { label: "Knowledge", Icon: BookOpen },
  { label: "Expertise", Icon: Layers },
  { label: "Workflows", Icon: GitBranch },
  { label: "Execution", Icon: Play, active: true },
  { label: "Evaluations", Icon: ShieldCheck },
  { label: "Connections", Icon: Plug },
] as const;

const PHASE_CAPTIONS: Record<SequencePhase, string> = {
  1: "1 · Incoming invoice INV-4082 enters the document workspace",
  2: "2 · Supplier, PO-8841, subtotal and freight surcharge scanned",
  3: "3 · Line items map across into purchase order comparison",
  4: "4 · Supplier, quantity and ₹48,000 subtotal verify cleanly",
  5: "5 · Invoice matching v3.2 policy rules and tolerances load",
  6: "6 · ₹500 freight surcharge variance identified outside PO",
  7: "7 · Execution pauses cleanly at human approval gate (80%)",
  8: "8 · Exception approved by reviewer · posting ERP ledger journal",
  9: "9 · Work item reconciled, posted and verified with full audit trail",
};

export function DriveHeroScene() {
  const prefersReduced = useReducedMotion() ?? false;
  // Rest cleanly at phase 7 (paused at human review gate — never completed before approval!)
  const [phase, setPhase] = useState<SequencePhase>(7);
  const [autoRunning, setAutoRunning] = useState(false);
  const [approved, setApproved] = useState(false);
  const [rightTab, setRightTab] = useState<"expertise" | "knowledge">("expertise");

  useEffect(() => {
    if (!autoRunning) return;
    if (prefersReduced) {
      setPhase(approved ? 9 : 7);
      setAutoRunning(false);
      return;
    }

    const timings: readonly [SequencePhase, number][] = [
      [1, 0],
      [2, 550],
      [3, 1150],
      [4, 1750],
      [5, 2350],
      [6, 2950],
      [7, 3600],
    ];
    const timers = timings.map(([nextPhase, delay]) =>
      window.setTimeout(() => {
        setPhase(nextPhase);
        if (nextPhase === 7) setAutoRunning(false);
      }, delay),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [autoRunning, prefersReduced, approved]);

  const handlePlayFromStart = () => {
    setApproved(false);
    setPhase(1);
    setAutoRunning(true);
  };

  const handleApproveException = () => {
    setApproved(true);
    setAutoRunning(false);
    setPhase(8);
    if (prefersReduced) {
      setPhase(9);
      return;
    }
    window.setTimeout(() => setPhase(9), 650);
  };

  const handleResetToHold = () => {
    setApproved(false);
    setAutoRunning(false);
    setPhase(7);
  };

  const docVisible = phase >= 1;
  const scanning = phase === 2;
  const rowsCompared = phase >= 3;
  const baseVerified = phase >= 4;
  const policyLoaded = phase >= 5;
  const varianceFlagged = phase >= 6;
  const isComplete = approved && phase >= 9;

  return (
    <section
      aria-label="Ekarvo Drive hero workspace"
      style={{
        position: "relative",
        overflow: "hidden",
        background: "radial-gradient(ellipse 85% 75% at 62% 20%, #17493F 0%, #0D2622 65%, #071916 100%)",
        color: "#F5F7F5",
        paddingBlock: "clamp(1.75rem, 3vw, 2.75rem) clamp(1.5rem, 2.6vw, 2.25rem)",
      }}
    >
      {/* Subtle procedural forest wave contours behind product workspace */}
      <svg
        viewBox="0 0 1440 760"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          opacity: 0.24,
          pointerEvents: "none",
        }}
      >
        <defs>
          <linearGradient id="drive-wave-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8FE2C4" stopOpacity="0.06" />
            <stop offset="55%" stopColor="#8FE2C4" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#8FE2C4" stopOpacity="0.06" />
          </linearGradient>
        </defs>
        <path d="M-40 610 C 310 530, 560 720, 940 595 C 1200 508, 1360 560, 1500 510 L 1500 780 L -40 780 Z" fill="rgba(23, 107, 97, 0.22)" />
        <path d="M-40 595 C 310 515, 560 705, 940 580 C 1200 495, 1360 545, 1500 495" fill="none" stroke="url(#drive-wave-stroke)" strokeWidth={1.6} />
        <path d="M-40 165 C 340 85, 760 225, 1180 110 C 1320 72, 1420 96, 1500 84" fill="none" stroke="url(#drive-wave-stroke)" strokeWidth={1.2} />
      </svg>

      <div className="ed-wrap" style={{ position: "relative", zIndex: 2, display: "grid", gap: "1.65rem" }}>
        {/* Main 30% Left / 70% Right Asymmetric Hero Grid */}
        <div
          className="pd-drive-hero-split"
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(280px, 340px) minmax(0, 1fr)",
            gap: "clamp(1.5rem, 2.8vw, 2.5rem)",
            alignItems: "center",
          }}
        >
          {/* Left ~30% Narrative & 4 Capability Statements */}
          <div style={{ display: "grid", gap: "1.05rem" }}>
            <div style={{ display: "grid", gap: "0.55rem" }}>
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "#98C8B8",
                }}
              >
                EKARVO DRIVE
              </span>
              <h1
                style={{
                  fontSize: "clamp(2.15rem, 3.25vw, 3rem)",
                  fontWeight: 600,
                  lineHeight: 1.04,
                  letterSpacing: "-0.038em",
                  color: "#FFFFFF",
                  margin: 0,
                }}
              >
                Turn enterprise expertise into execution.
              </h1>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.975rem",
                  lineHeight: 1.5,
                  color: "#C4DAD1",
                }}
              >
                Make business knowledge usable. Apply it across people, software and work to execute with speed, control and confidence.
              </p>
            </div>

            <div style={{ display: "grid", gap: "0.68rem", paddingBlock: "0.2rem" }}>
              {CAPABILITIES.map((cap) => {
                const Icon = cap.Icon;
                return (
                  <div key={cap.title} style={{ display: "flex", alignItems: "flex-start", gap: "0.7rem" }}>
                    <div
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 7,
                        background: "rgba(185, 220, 206, 0.1)",
                        border: "1px solid rgba(185, 220, 206, 0.24)",
                        display: "grid",
                        placeItems: "center",
                        color: "#8FE2C4",
                        flexShrink: 0,
                        marginTop: 2,
                      }}
                    >
                      <Icon size={15} aria-hidden="true" />
                    </div>
                    <div>
                      <strong style={{ display: "block", fontSize: "0.9375rem", color: "#FFFFFF", fontWeight: 620 }}>
                        {cap.title}
                      </strong>
                      <span style={{ display: "block", fontSize: "0.8125rem", color: "#A9C4B9", lineHeight: 1.38 }}>
                        {cap.desc}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.7rem", alignItems: "center", paddingTop: "0.25rem" }}>
              <a
                href="#capture"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.45rem",
                  minHeight: 44,
                  padding: "0.6rem 1.15rem",
                  borderRadius: 7,
                  background: "#F5F4EE",
                  color: "#0D2622",
                  fontSize: "0.9375rem",
                  fontWeight: 650,
                  textDecoration: "none",
                }}
              >
                <span>Explore Drive</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handlePlayFromStart}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.48rem",
                  minHeight: 44,
                  padding: "0.6rem 0.9rem",
                  borderRadius: 7,
                  border: "1px solid rgba(185, 220, 206, 0.34)",
                  background: "rgba(13, 38, 34, 0.55)",
                  color: "#E8F2EE",
                  fontSize: "0.9375rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <span>See it in action</span>
                <Play size={14} fill="currentColor" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right ~70%: Large Light Drive Execution Workspace (Desktop full app) */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0.94, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="pd-desktop-only"
            style={{
              borderRadius: 14,
              padding: 5,
              background: "linear-gradient(145deg, rgba(168,214,196,0.34), rgba(14,76,66,0.65))",
              boxShadow: "0 44px 96px -20px rgba(3, 12, 10, 0.68), 0 12px 32px rgba(4, 16, 14, 0.45)",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "152px minmax(0, 1fr)",
                background: "#FFFFFF",
                color: "#102F29",
                borderRadius: 10,
                overflow: "hidden",
              }}
            >
              {/* Left App Navigation */}
              <div
                role="region"
                aria-label="Drive workspace sections"
                style={{
                  background: "linear-gradient(180deg, #0D2622 0%, #091D1A 100%)",
                  color: "#E6EFEA",
                  padding: "0.9rem 0.65rem",
                  display: "grid",
                  gridTemplateRows: "auto 1fr auto",
                  gap: "0.9rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", paddingInline: "0.25rem" }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 7,
                      background: "rgba(143, 226, 196, 0.14)",
                      border: "1px solid rgba(143, 226, 196, 0.25)",
                      display: "grid",
                      placeItems: "center",
                      color: "#8FE2C4",
                    }}
                  >
                    <Activity size={15} aria-hidden="true" />
                  </div>
                  <div>
                    <div style={{ fontSize: "0.9rem", fontWeight: 680, color: "#FFFFFF", lineHeight: 1.1 }}>Drive</div>
                    <div style={{ fontSize: "0.65rem", color: "#9CBAB0" }}>Execution Intelligence</div>
                  </div>
                </div>

                <nav aria-label="Drive navigation" style={{ display: "grid", gap: "0.22rem", alignContent: "start" }}>
                  {DRIVE_NAV.map((item) => {
                    const Icon = item.Icon;
                    const isActive = item.label === "Execution";
                    return (
                      <div
                        key={item.label}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          padding: "0.44rem 0.58rem",
                          borderRadius: 6,
                          background: isActive ? "linear-gradient(90deg, rgba(23,107,97,0.7), rgba(23,107,97,0.42))" : "transparent",
                          border: isActive ? "1px solid rgba(143,226,196,0.35)" : "1px solid transparent",
                          color: isActive ? "#FFFFFF" : "#C4D8D0",
                          fontSize: "0.8rem",
                          fontWeight: isActive ? 650 : 500,
                        }}
                      >
                        <Icon size={13} style={{ color: isActive ? "#8FE2C4" : "#8AA89E" }} aria-hidden="true" />
                        <span>{item.label}</span>
                      </div>
                    );
                  })}
                </nav>

                <div style={{ fontSize: "0.6875rem", color: "#A9C4B9", paddingInline: "0.3rem", lineHeight: 1.35 }}>
                  Policy · v3.2 active
                </div>
              </div>

              {/* Main Light Reconciliation Surface */}
              <div style={{ padding: "0.85rem 0.95rem", display: "grid", gap: "0.65rem", background: "#FAFBF9" }}>
                {/* Header Toolbar */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", borderBottom: "1px solid #E3EAE5", paddingBottom: "0.55rem" }}>
                  <div>
                    <div style={{ fontSize: "1.0625rem", fontWeight: 680, color: "#0D2622", letterSpacing: "-0.02em" }}>
                      Execution / Invoice reconciliation
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", fontSize: "0.72rem", color: "#52645A", marginTop: "0.12rem" }}>
                      <span>Work item <strong style={{ color: "#102F29" }}>INV-4082</strong></span>
                      <span>· Accounts Payable</span>
                      <span style={{ padding: "0.06rem 0.42rem", borderRadius: 4, background: "#F9EDDC", color: "#8C5414", fontWeight: 650 }}>
                        Priority: High
                      </span>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <button
                      type="button"
                      onClick={() => (autoRunning ? setAutoRunning(false) : handlePlayFromStart())}
                      aria-label={autoRunning ? "Pause hero workflow animation" : "Replay hero workflow animation"}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 6,
                        border: "1px solid #D3DFD8",
                        background: "#FFFFFF",
                        color: "#102F29",
                        display: "grid",
                        placeItems: "center",
                        cursor: "pointer",
                      }}
                    >
                      {autoRunning ? <Pause size={12} aria-hidden="true" /> : <RotateCcw size={12} aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      onClick={approved ? handleResetToHold : handleApproveException}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        padding: "0.36rem 0.72rem",
                        borderRadius: 6,
                        border: "none",
                        background: isComplete ? "#0B6158" : "#0D2622",
                        color: "#FFFFFF",
                        fontSize: "0.75rem",
                        fontWeight: 650,
                        cursor: "pointer",
                      }}
                    >
                      <Check size={13} aria-hidden="true" />
                      <span>{isComplete ? "Completed & posted" : "Mark as complete"}</span>
                    </button>
                  </div>
                </div>

                {/* Sequence Live Caption */}
                <div
                  aria-live="polite"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "0.72rem",
                    color: "#35584D",
                    background: "#EFF5F2",
                    padding: "0.28rem 0.6rem",
                    borderRadius: 6,
                    fontWeight: 550,
                  }}
                >
                  <span>{PHASE_CAPTIONS[phase]}</span>
                  <span>{approved ? "Exception resolved" : "Human review gate active"}</span>
                </div>

                {/* 3 Inner Workspace Columns: Document | PO Comparison | Applied Expertise */}
                <div style={{ display: "grid", gridTemplateColumns: "1.02fr 1.18fr 0.92fr", gap: "0.55rem", alignItems: "stretch" }}>
                  {/* Pane 1: Realistic Invoice Document */}
                  <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 8, overflow: "hidden", display: "grid", gridTemplateRows: "auto 1fr" }}>
                    <div style={{ display: "flex", gap: "0.85rem", padding: "0.42rem 0.7rem", borderBottom: "1px solid #E5ECE8", fontSize: "0.72rem", background: "#F7FAF8" }}>
                      <span style={{ fontWeight: 700, color: "#0D2622", borderBottom: "2px solid #0B6158", paddingBottom: "0.18rem" }}>Invoice</span>
                      <span style={{ color: "#45584F" }}>Attachments (2)</span>
                    </div>

                    <motion.div
                      animate={{ opacity: docVisible ? 1 : 0.25, y: docVisible ? 0 : 10 }}
                      transition={{ duration: 0.4 }}
                      style={{ padding: "0.72rem", display: "grid", gap: "0.48rem", alignContent: "start" }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                        <strong style={{ fontSize: "0.875rem", letterSpacing: "0.02em", color: "#0D2622" }}>INVOICE</strong>
                        <strong style={{ fontSize: "0.75rem", color: "#0D2622" }}>INV-4082</strong>
                      </div>
                      <div style={{ fontSize: "0.6875rem", lineHeight: 1.38, color: "#52645A" }}>
                        <strong style={{ display: "block", color: "#102F29" }}>Northstar Logistics Pvt. Ltd.</strong>
                        123 Express Road, Bengaluru – 560076<br />
                        GSTIN: 29AABCN1123F1ZK
                      </div>

                      <div style={{ borderTop: "1px solid #EDF1EE", paddingTop: "0.38rem", display: "grid", gap: "0.2rem", fontSize: "0.6875rem" }}>
                        {[
                          ["Invoice date", "Mar 5, 2025"],
                          ["PO reference", "PO-8841"],
                          ["Payment terms", "Net 30"],
                        ].map(([k, v]) => (
                          <div key={k} style={{ display: "flex", justifyContent: "space-between", background: scanning ? "#E9F5F0" : "transparent", paddingInline: 2, borderRadius: 3 }}>
                            <span style={{ color: "#52645A" }}>{k}</span>
                            <strong style={{ color: "#102F29" }}>{v}</strong>
                          </div>
                        ))}
                      </div>

                      <div style={{ borderTop: "1px solid #EDF1EE", paddingTop: "0.38rem", display: "grid", gap: "0.24rem", fontSize: "0.6875rem" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 24px 54px", color: "#45584F", fontWeight: 650 }}>
                          <span>Item</span><span>Qty</span><span style={{ textAlign: "right" }}>Amount</span>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 24px 54px", color: "#102F29" }}>
                          <span>Transportation</span><span>1</span><span style={{ textAlign: "right", fontWeight: 600 }}>₹48,000</span>
                        </div>
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 24px 54px",
                            padding: "0.22rem 0.25rem",
                            borderRadius: 4,
                            background: isComplete ? "#E6F4EE" : "#FBF1DF",
                            color: isComplete ? "#0D2622" : "#7B4F18",
                            fontWeight: 650,
                          }}
                        >
                          <span>Freight surcharge</span><span>1</span><span style={{ textAlign: "right" }}>₹500</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #DCE4DE", paddingTop: "0.28rem", fontWeight: 700, color: "#0D2622" }}>
                          <span>Total</span><span>₹48,500</span>
                        </div>
                      </div>
                    </motion.div>
                  </div>

                  {/* Pane 2: Purchase Order Comparison + Interactive Exception Hold */}
                  <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 8, padding: "0.68rem", display: "grid", gap: "0.48rem", alignContent: "space-between" }}>
                    <div>
                      <strong style={{ display: "block", fontSize: "0.8125rem", color: "#0D2622", marginBottom: "0.4rem" }}>
                        Purchase order comparison
                      </strong>
                      <div style={{ display: "grid", gridTemplateColumns: "0.85fr 1fr 0.9fr 0.9fr", fontSize: "0.66rem", color: "#45584F", fontWeight: 650, paddingBottom: "0.25rem", borderBottom: "1px solid #EDF1EE" }}>
                        <span>Field</span><span>Invoice</span><span>PO</span><span>Result</span>
                      </div>
                      {[
                        { field: "Supplier", inv: "Northstar Logistics", po: "Northstar Logistics", isEx: false },
                        { field: "Quantity", inv: "1", po: "1", isEx: false },
                        { field: "Amount", inv: "₹48,000", po: "₹48,000", isEx: false },
                        { field: "Freight", inv: "₹500", po: "—", isEx: true },
                      ].map((row) => (
                        <div
                          key={row.field}
                          style={{
                            display: "grid",
                            gridTemplateColumns: "0.85fr 1fr 0.9fr 0.9fr",
                            alignItems: "center",
                            fontSize: "0.6875rem",
                            padding: "0.28rem 0.15rem",
                            borderBottom: "1px solid #F4F7F5",
                            opacity: rowsCompared ? 1 : 0.25,
                            transition: "opacity 320ms ease",
                          }}
                        >
                          <span style={{ color: "#52645A" }}>{row.field}</span>
                          <span style={{ color: "#102F29", fontWeight: 550 }}>{row.inv}</span>
                          <span style={{ color: "#52645A" }}>{row.po}</span>
                          {!row.isEx ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "0.1rem 0.35rem", borderRadius: 4, background: "#E5F3ED", color: "#0B6158", fontWeight: 650, fontSize: "0.64rem", width: "fit-content" }}>
                              {baseVerified ? "✓ Match" : "Pending"}
                            </span>
                          ) : (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 3,
                                padding: "0.1rem 0.35rem",
                                borderRadius: 4,
                                background: isComplete ? "#E5F3ED" : varianceFlagged ? "#FBEFD8" : "#F3F5F4",
                                color: isComplete ? "#0B6158" : varianceFlagged ? "#7D4B10" : "#45584F",
                                fontWeight: 650,
                                fontSize: "0.64rem",
                                width: "fit-content",
                              }}
                            >
                              {isComplete ? "✓ Approved" : varianceFlagged ? "▲ Exception" : "Checking"}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Exception Banner + Visitor Decision Button */}
                    <div
                      style={{
                        borderRadius: 7,
                        padding: "0.55rem 0.65rem",
                        background: isComplete ? "#E6F4EE" : "#FDF4E4",
                        border: `1px solid ${isComplete ? "#0B6158" : "#E0B677"}`,
                        display: "grid",
                        gap: "0.4rem",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.42rem" }}>
                        {isComplete ? (
                          <CheckCircle2 size={15} color="#0B6158" style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
                        ) : (
                          <AlertTriangle size={15} color="#9E5E16" style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
                        )}
                        <div style={{ fontSize: "0.72rem", lineHeight: 1.35, color: isComplete ? "#0D2622" : "#6D4110" }}>
                          <strong>{isComplete ? "Freight variance approved:" : "Amount exception: ₹500 freight surcharge"}</strong>{" "}
                          {isComplete
                            ? "Controller approval recorded alongside GRN-408. Ledger update verified."
                            : "Not in purchase order. Review and approve to reconcile."}
                        </div>
                      </div>
                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        {!isComplete ? (
                          <button
                            type="button"
                            onClick={handleApproveException}
                            style={{
                              padding: "0.3rem 0.65rem",
                              borderRadius: 5,
                              border: "none",
                              background: "#0D2622",
                              color: "#FFFFFF",
                              fontSize: "0.7rem",
                              fontWeight: 650,
                              cursor: "pointer",
                            }}
                          >
                            Approve ₹500 exception ↗
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleResetToHold}
                            style={{
                              padding: "0.26rem 0.6rem",
                              borderRadius: 5,
                              border: "1px solid #0B6158",
                              background: "#FFFFFF",
                              color: "#0D2622",
                              fontSize: "0.68rem",
                              fontWeight: 650,
                              cursor: "pointer",
                            }}
                          >
                            Reset exception hold
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Pane 3: Applied Expertise & Approval Requirements */}
                  <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 8, overflow: "hidden", display: "grid", gridTemplateRows: "auto 1fr" }}>
                    <div style={{ display: "flex", gap: "0.85rem", padding: "0.42rem 0.7rem", borderBottom: "1px solid #E5ECE8", fontSize: "0.72rem", background: "#F7FAF8" }}>
                      <button
                        type="button"
                        onClick={() => setRightTab("expertise")}
                        style={{
                          background: "transparent",
                          border: "none",
                          padding: "0 0 0.18rem",
                          borderBottom: rightTab === "expertise" ? "2px solid #0B6158" : "2px solid transparent",
                          fontWeight: rightTab === "expertise" ? 700 : 500,
                          color: rightTab === "expertise" ? "#0D2622" : "#45584F",
                          fontSize: "0.72rem",
                          cursor: "pointer",
                        }}
                      >
                        Applied expertise
                      </button>
                      <button
                        type="button"
                        onClick={() => setRightTab("knowledge")}
                        style={{
                          background: "transparent",
                          border: "none",
                          padding: "0 0 0.18rem",
                          borderBottom: rightTab === "knowledge" ? "2px solid #0B6158" : "2px solid transparent",
                          fontWeight: rightTab === "knowledge" ? 700 : 500,
                          color: rightTab === "knowledge" ? "#0D2622" : "#45584F",
                          fontSize: "0.72rem",
                          cursor: "pointer",
                        }}
                      >
                        Knowledge
                      </button>
                    </div>

                    <div style={{ padding: "0.68rem", display: "grid", gap: "0.52rem", alignContent: "start", opacity: policyLoaded ? 1 : 0.35, transition: "opacity 320ms ease" }}>
                      {rightTab === "expertise" ? (
                        <>
                          <div>
                            <strong style={{ display: "block", fontSize: "0.8125rem", color: "#0D2622" }}>Invoice matching v3.2</strong>
                            <span style={{ fontSize: "0.66rem", color: "#52645A" }}>AP · Logistics · Freight</span>
                          </div>
                          <div style={{ display: "grid", gap: "0.24rem" }}>
                            <strong style={{ fontSize: "0.7rem", color: "#102F29" }}>Business rules</strong>
                            {[
                              "Match invoice and PO details",
                              "Tolerance <= 2%",
                              "Freight charges require review",
                            ].map((rule) => (
                              <div key={rule} style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.68rem", color: "#354940" }}>
                                <CheckCircle2 size={12} color="#0B6158" aria-hidden="true" style={{ flexShrink: 0 }} />
                                <span>{rule}</span>
                              </div>
                            ))}
                          </div>
                          <div style={{ display: "grid", gap: "0.28rem", borderTop: "1px solid #EEF2EF", paddingTop: "0.38rem" }}>
                            <strong style={{ fontSize: "0.7rem", color: "#102F29" }}>Approval requirements</strong>
                            <div style={{ padding: "0.32rem 0.45rem", borderRadius: 5, background: "#F5F8F6", fontSize: "0.66rem", color: "#354940" }}>
                              AP reviewer (L1) — Review freight charge
                            </div>
                            <div style={{ padding: "0.32rem 0.45rem", borderRadius: 5, background: isComplete ? "#E6F4EE" : "#FDF4E4", fontSize: "0.66rem", color: isComplete ? "#0D2622" : "#7B4F18", fontWeight: 600 }}>
                              Operations lead (L2) — {isComplete ? "Approved ₹500" : "Approve >= ₹500"}
                            </div>
                          </div>
                        </>
                      ) : (
                        <div style={{ display: "grid", gap: "0.42rem", fontSize: "0.7rem", color: "#354940", lineHeight: 1.42 }}>
                          <strong style={{ color: "#0D2622" }}>Procurement Guide Rev 4.1 §4.3</strong>
                          <p style={{ margin: 0 }}>
                            “Base quantity and unit prices matching the approved purchase order clear cleanly. Unlisted freight surcharges require named reviewer approval.”
                          </p>
                          <div style={{ padding: "0.35rem 0.45rem", borderRadius: 5, background: "#EFF5F2", color: "#0D2622", fontWeight: 600 }}>
                            Source attachment: GRN-408
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom 3 Workspace Status Strips */}
                <div style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr 0.95fr", gap: "0.55rem" }}>
                  {/* Workflow progress */}
                  <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 8, padding: "0.52rem 0.65rem", display: "grid", gap: "0.35rem" }}>
                    <strong style={{ fontSize: "0.72rem", color: "#0D2622" }}>Workflow progress</strong>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", alignItems: "center", gap: "0.2rem", fontSize: "0.64rem", textAlign: "center" }}>
                      {[
                        { step: "Ingest", done: phase >= 1 },
                        { step: "Match", done: phase >= 4 },
                        { step: "Review", done: isComplete, active: phase >= 6 && !isComplete },
                        { step: "Approve", done: isComplete },
                        { step: "Post", done: isComplete },
                      ].map((s) => (
                        <div key={s.step} style={{ display: "grid", gap: "0.18rem", justifyItems: "center" }}>
                          <span
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: 999,
                              background: s.done ? "#0B6158" : s.active ? "#FDF4E4" : "#E8EFEA",
                              border: `1.5px solid ${s.done ? "#0B6158" : s.active ? "#D99B4E" : "#C9D6CE"}`,
                              color: s.done ? "#FFFFFF" : "#7B4F18",
                              display: "grid",
                              placeItems: "center",
                              fontSize: "0.6rem",
                              fontWeight: 700,
                            }}
                          >
                            {s.done ? "✓" : s.active ? "•" : ""}
                          </span>
                          <span style={{ color: s.done || s.active ? "#0D2622" : "#45584F", fontWeight: s.active ? 700 : 500 }}>{s.step}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Application interaction */}
                  <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 8, padding: "0.52rem 0.65rem", display: "grid", gap: "0.32rem" }}>
                    <strong style={{ fontSize: "0.72rem", color: "#0D2622" }}>Application interaction</strong>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.7rem", background: "#F6F9F7", padding: "0.35rem 0.5rem", borderRadius: 6, border: "1px solid #E2EAE5" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                        <Database size={13} color="#0B6158" aria-hidden="true" />
                        <span>
                          <strong style={{ display: "block", color: "#0D2622" }}>ERP Ledger</strong>
                          <span style={{ fontSize: "0.64rem", color: "#52645A" }}>PO-8841 · {isComplete ? "Journal posted" : "Ready to update"}</span>
                        </span>
                      </span>
                      <span
                        style={{
                          padding: "0.12rem 0.42rem",
                          borderRadius: 5,
                          background: isComplete ? "#E5F3ED" : "#FBEFD8",
                          color: isComplete ? "#0B6158" : "#7D4B10",
                          fontWeight: 650,
                          fontSize: "0.64rem",
                        }}
                      >
                        {isComplete ? "Posted" : "Pending approval"}
                      </span>
                    </div>
                  </div>

                  {/* Outcome evaluation */}
                  <div style={{ background: "#FFFFFF", border: "1px solid #DCE4DE", borderRadius: 8, padding: "0.52rem 0.65rem", display: "grid", gap: "0.32rem" }}>
                    <strong style={{ fontSize: "0.72rem", color: "#0D2622" }}>Outcome evaluation</strong>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.68rem", color: "#354940" }}>
                      <span>Reconciliation readiness</span>
                      <strong style={{ color: "#0D2622" }}>{isComplete ? "100%" : "80%"}</strong>
                    </div>
                    <div style={{ height: 8, borderRadius: 5, background: "#E2EAE5", overflow: "hidden" }}>
                      <div
                        style={{
                          width: isComplete ? "100%" : "80%",
                          height: "100%",
                          background: isComplete ? "#0B6158" : "#176B61",
                          borderRadius: 5,
                          transition: "width 450ms ease",
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Mobile Focused Drive Workspace Excerpt */}
          <div
            className="pd-mobile-card"
            style={{
              background: "#FFFFFF",
              color: "#102F29",
              borderRadius: 12,
              padding: "1rem",
              boxShadow: "0 20px 44px rgba(0,0,0,0.38)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
              <strong style={{ fontSize: "0.95rem", color: "#0D2622" }}>Execution / INV-4082</strong>
              <span style={{ padding: "0.14rem 0.5rem", borderRadius: 5, background: isComplete ? "#E5F3ED" : "#FBEFD8", color: isComplete ? "#0B6158" : "#7D4B10", fontSize: "0.75rem", fontWeight: 700 }}>
                {isComplete ? "Reconciled" : "Paused for review"}
              </span>
            </div>
            <div style={{ fontSize: "0.82rem", color: "#52645A", lineHeight: 1.42 }}>
              Northstar Logistics · PO-8841 matches ₹48,000 subtotal. Freight surcharge ₹500 requires approval.
            </div>
            <button
              type="button"
              onClick={approved ? handleResetToHold : handleApproveException}
              style={{
                width: "100%",
                minHeight: 44,
                borderRadius: 7,
                border: "none",
                background: isComplete ? "#0B6158" : "#0D2622",
                color: "#FFFFFF",
                fontWeight: 650,
                fontSize: "0.875rem",
                cursor: "pointer",
              }}
            >
              {isComplete ? "Posted & verified ✓ (Tap to reset)" : "Approve ₹500 freight exception"}
            </button>
          </div>
        </div>

        {/* Bottom Narrative Stage Flow + Right Outcome Card (matches Drive Hero Reference) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) auto",
            gap: "1rem 1.75rem",
            alignItems: "center",
            paddingTop: "0.85rem",
            borderTop: "1px solid rgba(185, 220, 206, 0.16)",
          }}
          className="ek-split-2"
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: "0.75rem 1.1rem",
            }}
          >
            {[
              { label: "Context", desc: "Invoice and PO received with freight variance", Icon: FileCheck2, done: true },
              { label: "Apply expertise", desc: "Match, validate and identify exception", Icon: Layers, done: policyLoaded },
              { label: "Execute", desc: "Review, approve and update the ledger", Icon: Zap, done: isComplete },
              { label: "Verify", desc: "Confirm posting and capture evidence", Icon: ShieldCheck, done: isComplete },
            ].map((step) => {
              const Icon = step.Icon;
              return (
                <div key={step.label} style={{ display: "flex", alignItems: "flex-start", gap: "0.55rem" }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 7,
                      background: step.done ? "rgba(143, 226, 196, 0.16)" : "rgba(255,255,255,0.06)",
                      border: `1px solid ${step.done ? "rgba(143,226,196,0.45)" : "rgba(255,255,255,0.14)"}`,
                      color: step.done ? "#8FE2C4" : "#9BB6AC",
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={14} aria-hidden="true" />
                  </div>
                  <div>
                    <strong style={{ display: "block", fontSize: "0.875rem", color: "#FFFFFF" }}>{step.label}</strong>
                    <span style={{ display: "block", fontSize: "0.75rem", color: "#9CBAB0", lineHeight: 1.32 }}>{step.desc}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              background: isComplete ? "#F5F4EE" : "rgba(24, 58, 50, 0.9)",
              color: isComplete ? "#0D2622" : "#F5F7F5",
              border: `1px solid ${isComplete ? "#F5F4EE" : "rgba(224, 182, 119, 0.5)"}`,
              borderRadius: 10,
              padding: "0.72rem 1rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              minWidth: 270,
              transition: "all 320ms ease",
            }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 999,
                background: isComplete ? "#0B6158" : "rgba(224, 182, 119, 0.2)",
                color: isComplete ? "#FFFFFF" : "#F5C97B",
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
            >
              {isComplete ? <Check size={16} aria-hidden="true" /> : <AlertTriangle size={15} aria-hidden="true" />}
            </div>
            <div>
              <strong style={{ display: "block", fontSize: "0.9rem" }}>
                {isComplete ? "Work item complete" : "Approval required"}
              </strong>
              <span style={{ fontSize: "0.76rem", color: isComplete ? "#35584D" : "#E5C996" }}>
                {isComplete ? "Invoice reconciled and posted" : "Held at ₹500 freight gate · Approve above to complete"}
              </span>
            </div>
            <ArrowRight size={15} style={{ marginLeft: "auto", opacity: 0.7 }} aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
