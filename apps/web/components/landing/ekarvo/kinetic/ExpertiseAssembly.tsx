"use client";

import { CheckCircle2, RotateCcw } from "lucide-react";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

const STAGES: readonly SceneStageSpec[] = [
  { id: "source", label: "Operating procedure", caption: "Two-page SOP spread shows paragraphs, margins and highlighted rule passages.", at: 0 },
  { id: "extract", label: "Text strips move", caption: "Four passages leave the procedure as individual strips (800ms staggered 180ms).", at: 0.42 },
  { id: "populate", label: "Expertise populated", caption: "Structured fields populate the reusable Invoice matching record cleanly.", at: 0.86 },
] as const;

const PASSAGES = [
  {
    type: "Business objective",
    text: "Match every supplier invoice line against the approved Purchase Order and signed Goods Receipt prior to ledger close.",
    color: "#176B61",
    ink: "#176B61",
    targetField: "Objective",
    structuredValue: "Three-way PO, GRN & tax schedule match",
    delayMs: 0,
  },
  {
    type: "Required information",
    text: "Extract Supplier Invoice ID, Purchase Order reference, unit quantities and base subtotal.",
    color: "#3C6E71",
    ink: "#3C6E71",
    targetField: "Required fields",
    structuredValue: "INV-4082 · PO-8841 · 120 u · ₹1,42,500",
    delayMs: 180,
  },
  {
    type: "Business rule",
    text: "Auto-clear vouchers with 0.0% price and quantity delta up to ₹2,00,000 authority limit.",
    color: "#102F29",
    ink: "#102F29",
    targetField: "Tolerance rule",
    structuredValue: "0.0% base delta <= ₹2,00,000 ceiling",
    delayMs: 360,
  },
  {
    type: "Exception gate",
    text: "Hold unapproved freight surcharges exceeding +2.0% and route directly to Financial Controller review.",
    color: "#BD9254",
    ink: "#7B5624",
    targetField: "Escalation",
    structuredValue: "Freight > +2.0% -> Financial Controller",
    delayMs: 540,
  },
] as const;

export function ExpertiseAssembly({
  showHeader = true,
  forcedReducedMotion,
  forcedStage,
}: {
  showHeader?: boolean;
  forcedReducedMotion?: boolean;
  forcedStage?: number;
}) {
  const lifecycle = useSceneLifecycle({
    stages: STAGES,
    durationMs: 5200,
    initialStage: 2,
    forcedReducedMotion,
    forcedStage,
  });

  const p = lifecycle.reducedMotion ? 1 : lifecycle.progress;
  const stripsLaunched = p >= 0.25 || lifecycle.reducedMotion;
  const recordPopulated = lifecycle.stageIndex >= 2 || lifecycle.reducedMotion;

  return (
    <div ref={lifecycle.containerRef} style={{ display: "grid", gap: "1.75rem" }}>
      {showHeader && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.5rem" }}>
          <div style={{ maxWidth: "42rem" }}>
            <h2 style={{ marginBottom: "0.55rem" }}>Capture what your people know.</h2>
            <p style={{ margin: 0, color: "#52645A" }}>
              Extract highlighted rules from approved operating procedures into reusable structured capabilities.
            </p>
          </div>
          {!lifecycle.reducedMotion && (
            <button
              type="button"
              onClick={lifecycle.replay}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                minHeight: 44,
                minWidth: 44,
                padding: "0.45rem 0.9rem",
                borderRadius: 999,
                border: "1px solid #B5C6BD",
                background: "#FFFFFF",
                color: "#102F29",
                fontSize: "0.8125rem",
                fontWeight: 650,
                cursor: "pointer",
              }}
            >
              <RotateCcw size={14} aria-hidden="true" /> Replay transformation
            </button>
          )}
        </div>
      )}

      {/* Open 1,200 x 470 Two-Page Book Spread -> 800ms Staggered Text Strips -> Populated Expertise Record */}
      <div
        className="ek-k-viewport--desktop-only"
        style={{
          maxWidth: 1200,
          minHeight: 440,
          marginInline: "auto",
          display: "grid",
          gridTemplateColumns: "430px 330px 360px",
          justifyContent: "space-between",
          gap: "1rem",
          alignItems: "center",
        }}
      >
        {/* Left: Realistic Two-Page Open Operating Procedure with Margins, Headings & Highlighted Rule Passages */}
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 9,
            border: "1px solid #C6D4CC",
            boxShadow: "0 18px 44px rgba(16, 47, 41, 0.08)",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            overflow: "hidden",
          }}
        >
          {/* Left Page */}
          <div style={{ padding: "1.05rem 0.95rem", borderRight: "1.5px solid #D9E2DC", display: "grid", gap: "0.6rem", alignContent: "start" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "#52645A" }}>
              <span>AP POLICY · REV 4.1</span>
              <span>p. 12</span>
            </div>
            <strong style={{ fontSize: "0.8125rem", color: "#102F29" }}>Section 3.1 · Scope</strong>
            <p style={{ margin: 0, fontSize: "0.78rem", color: "#52645A", lineHeight: 1.45 }}>
              All vendor close invoices enter AP review prior to T+2 cutoff.{" "}
              <mark style={{ background: "#E3F2EC", color: "#102F29", borderBottom: `2px solid ${PASSAGES[0]!.color}`, paddingInline: 2 }}>
                {PASSAGES[0]!.text}
              </mark>
            </p>
            <strong style={{ fontSize: "0.8125rem", color: "#102F29", marginTop: "0.2rem" }}>Section 3.4 · Data</strong>
            <p style={{ margin: 0, fontSize: "0.78rem", color: "#52645A", lineHeight: 1.45 }}>
              <mark style={{ background: "#E6F1F2", color: "#102F29", borderBottom: `2px solid ${PASSAGES[1]!.color}`, paddingInline: 2 }}>
                {PASSAGES[1]!.text}
              </mark>
            </p>
          </div>

          {/* Right Page */}
          <div style={{ padding: "1.05rem 0.95rem", display: "grid", gap: "0.6rem", alignContent: "start", background: "#FCFDFC" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "#52645A" }}>
              <span>NORTHSTAR LOGISTICS</span>
              <span>p. 13</span>
            </div>
            <strong style={{ fontSize: "0.8125rem", color: "#102F29" }}>Section 4.2 · Limits</strong>
            <p style={{ margin: 0, fontSize: "0.78rem", color: "#52645A", lineHeight: 1.45 }}>
              <mark style={{ background: "#EAF0EB", color: "#102F29", borderBottom: `2px solid ${PASSAGES[2]!.color}`, paddingInline: 2 }}>
                {PASSAGES[2]!.text}
              </mark>
            </p>
            <strong style={{ fontSize: "0.8125rem", color: "#102F29", marginTop: "0.2rem" }}>Section 4.5 · Holds</strong>
            <p style={{ margin: 0, fontSize: "0.78rem", color: "#52645A", lineHeight: 1.45 }}>
              <mark style={{ background: "#F6EFE2", color: "#7B5624", borderBottom: `2px solid ${PASSAGES[3]!.color}`, paddingInline: 2 }}>
                {PASSAGES[3]!.text}
              </mark>
            </p>
          </div>
        </div>

        {/* Center: 4 Individual Horizontal Strips Animating 800ms Staggered 180ms Across the Canvas */}
        <div style={{ display: "grid", gap: "0.65rem" }}>
          {PASSAGES.map((item) => (
            <div
              key={item.targetField}
              style={{
                padding: "0.62rem 0.85rem",
                borderRadius: 6,
                background: "#FFFFFF",
                border: `1.2px solid ${item.color}`,
                borderLeftWidth: 4,
                boxShadow: "0 10px 24px rgba(16, 47, 41, 0.08)",
                transform: stripsLaunched ? "translateX(12px)" : "translateX(-28px)",
                opacity: stripsLaunched ? 1 : 0.25,
                transition: `transform 800ms cubic-bezier(0.22, 1, 0.36, 1) ${item.delayMs}ms, opacity 800ms ease ${item.delayMs}ms`,
                display: "grid",
                gap: "0.14rem",
              }}
            >
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: item.ink }}>{item.type}</span>
              <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "#102F29", lineHeight: 1.3 }}>
                {item.structuredValue}
              </span>
            </div>
          ))}
        </div>

        {/* Right: Populated Invoice Matching Expertise Record */}
        <div
          style={{
            background: "#0D2622",
            color: "#F3F1EB",
            borderRadius: 10,
            border: "1.5px solid #1E443C",
            boxShadow: "0 22px 54px rgba(13, 38, 34, 0.22)",
            padding: "1.15rem",
            display: "grid",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#B9DCCE" }}>Expertise Record</span>
            <span style={{ fontSize: "0.8125rem", color: "#CBE0D6" }}>Version 4.1</span>
          </div>
          <strong style={{ fontSize: "1.125rem", color: "#FFFFFF" }}>Invoice matching</strong>

          <div style={{ display: "grid", gap: "0.45rem" }}>
            {PASSAGES.map((item) => (
              <div
                key={item.targetField}
                style={{
                  padding: "0.48rem 0.65rem",
                  borderRadius: 5,
                  background: recordPopulated ? "#143A32" : "#102F29",
                  border: `1px solid ${recordPopulated ? "#4D8074" : "#22463E"}`,
                  transition: `background 500ms ease ${item.delayMs}ms`,
                  fontSize: "0.8125rem",
                }}
              >
                <span style={{ color: "#B9DCCE", fontWeight: 700, marginRight: 6 }}>{item.targetField}:</span>
                <span style={{ color: "#FFFFFF" }}>{recordPopulated ? item.structuredValue : "Waiting for strip…"}</span>
              </div>
            ))}
          </div>

          <div
            style={{
              padding: "0.58rem 0.75rem",
              borderRadius: 6,
              background: recordPopulated ? "rgba(185, 220, 206, 0.16)" : "rgba(255, 255, 255, 0.05)",
              border: `1px solid ${recordPopulated ? "#B9DCCE" : "#30584E"}`,
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              fontSize: "0.8125rem",
              fontWeight: 650,
              color: "#B9DCCE",
            }}
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{recordPopulated ? "Populated & checked against 18 AP close scenarios" : "Extracting procedure…"}</span>
          </div>
        </div>
      </div>

      {/* Mobile Vertical Flow */}
      <div className="ek-k-mobile-view">
        <div className="ek-k-mobile-stack">
          <div className="ek-k-mobile-node">
            <strong>Procurement Matching SOP (p. 12–13)</strong>
            <span>Two-page procedure highlights Objective, Inputs, Tolerance limits and Controller escalation.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Invoice matching (Version 4.1)</strong>
            <span>Populates structured fields checked cleanly across 18 representative AP close scenarios.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
