"use client";

import { CheckCircle2, RotateCcw } from "lucide-react";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

const STAGES: readonly SceneStageSpec[] = [
  { id: "doc", label: "Source document", caption: "Relevant passages are marked inside the operating procedure.", at: 0 },
  { id: "extract", label: "Structured strips", caption: "Document passages arrange into structured capability fields.", at: 0.45 },
  { id: "ready", label: "Verified capability", caption: "Reusable expertise passes representative evaluation checks.", at: 0.85 },
] as const;

const PASSAGES = [
  {
    type: "Business objective",
    text: "Match vendor invoices against approved POs and signed receipts cleanly.",
    color: "#176B61",
    bg: "#E3F2EC",
    field: "Objective: Three-way reconciliation",
  },
  {
    type: "Required information",
    text: "Extract line quantity, unit rate, PO reference and GST schedule.",
    color: "#2E6F73",
    bg: "#E6F1F2",
    field: "Inputs: Invoice PDF + PO # + GRN",
  },
  {
    type: "Rules",
    text: "Auto-clear 0.0% price & quantity matches up to ₹2,00,000 limit.",
    color: "#102F29",
    bg: "#EAEFEA",
    field: "Rule: Auto-clear <= ₹2,00,000 ceiling",
  },
  {
    type: "Exceptions",
    text: "Escalate freight variance > 2.0% to Financial Controller review.",
    color: "#BD9254",
    bg: "#F6EFE2",
    field: "Exception: Escalate freight > +2.0%",
  },
] as const;

/** P3.2 — Open 1,200 x 470 sage workbench: Two-page procedure -> Document strips -> Reusable expertise record. */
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
    durationMs: 5600,
    initialStage: 2,
    forcedReducedMotion,
    forcedStage,
  });

  const p = lifecycle.reducedMotion ? 1 : lifecycle.progress;
  const extracted = lifecycle.stageIndex >= 1 || lifecycle.reducedMotion;
  const evaluated = lifecycle.stageIndex >= 2 || lifecycle.reducedMotion;

  return (
    <div ref={lifecycle.containerRef} style={{ display: "grid", gap: "1.75rem" }}>
      {showHeader && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.5rem" }}>
          <div style={{ maxWidth: "42rem" }}>
            <h2 style={{ marginBottom: "0.55rem" }}>Capture what your people know.</h2>
            <p style={{ margin: 0, color: "#52645A" }}>
              Transform operating procedures into structured expertise records verified against representative cases.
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
              <RotateCcw size={14} aria-hidden="true" /> Replay extraction
            </button>
          )}
        </div>
      )}

      {/* Open 1,200 x 470 Sage Workbench (No central processor/chip) */}
      <div
        className="ek-k-viewport--desktop-only"
        style={{
          maxWidth: 1200,
          minHeight: 420,
          marginInline: "auto",
          display: "grid",
          gridTemplateColumns: "330px 420px 350px",
          justifyContent: "space-between",
          gap: "1.25rem",
          alignItems: "center",
        }}
      >
        {/* Left 330px: Realistic Two-Page Open Operating Procedure */}
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 9,
            border: "1px solid #C6D4CC",
            boxShadow: "0 18px 44px rgba(16, 47, 41, 0.08)",
            padding: "1rem",
            display: "grid",
            gap: "0.7rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #E5ECE7", paddingBottom: "0.45rem" }}>
            <strong style={{ fontSize: "0.875rem", color: "#102F29" }}>Procurement Matching SOP</strong>
            <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>p. 1–2</span>
          </div>
          {PASSAGES.map((item) => (
            <div key={item.type} style={{ display: "grid", gap: "0.2rem" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: item.type === "Exceptions" ? "#7B5624" : item.color }}>{item.type}</span>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.8125rem",
                  color: "#102F29",
                  lineHeight: 1.4,
                  paddingBottom: "0.22rem",
                  borderBottom: `2px solid ${item.color}`,
                }}
              >
                {item.text}
              </p>
            </div>
          ))}
        </div>

        {/* Middle 420px: Horizontal Document Strips Rearranging into Structured Fields */}
        <div style={{ display: "grid", gap: "0.65rem", position: "relative" }}>
          <div style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#176B61" }}>
            Structured Extraction Workspace
          </div>
          {PASSAGES.map((item, idx) => {
            const slideX = extracted ? 0 : -18 - idx * 6;
            const opacity = p > idx * 0.14 || lifecycle.reducedMotion ? 1 : 0.4;
            return (
              <div
                key={item.field}
                style={{
                  padding: "0.68rem 0.9rem",
                  borderRadius: 7,
                  background: "#FFFFFF",
                  border: `1px solid ${item.color}`,
                  borderLeftWidth: 4,
                  boxShadow: "0 10px 26px rgba(16, 47, 41, 0.07)",
                  transform: `translateX(${slideX}px)`,
                  opacity,
                  transition: `transform 550ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 90}ms, opacity 400ms ease`,
                  display: "grid",
                  gap: "0.18rem",
                }}
              >
                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: item.type === "Exceptions" ? "#7B5624" : item.color }}>{item.type}</span>
                <strong style={{ fontSize: "0.875rem", color: "#102F29" }}>{item.field}</strong>
              </div>
            );
          })}
        </div>

        {/* Right 350px: Reusable Expertise Record + Evaluation Verification */}
        <div
          style={{
            background: "#0D2622",
            color: "#F3F1EB",
            borderRadius: 10,
            border: "1px solid #1E443C",
            boxShadow: "0 22px 54px rgba(13, 38, 34, 0.22)",
            padding: "1.1rem",
            display: "grid",
            gap: "0.85rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#B9DCCE" }}>Expertise Record</span>
            <span style={{ fontSize: "0.8125rem", color: "#CBE0D6" }}>v2.4</span>
          </div>
          <strong style={{ fontSize: "1.125rem", color: "#FFFFFF" }}>Invoice matching</strong>
          <div style={{ display: "grid", gap: "0.45rem", fontSize: "0.8125rem", color: "#D7E6DF" }}>
            <div>Scope: Purchase Orders, GRNs &amp; GST schedule</div>
            <div>Threshold: Auto-clear &le; ₹2,00,000 · 0% price variance</div>
            <div>Hold rule: Escalate freight &gt; +2.0% to Controller</div>
          </div>
          <div
            style={{
              padding: "0.65rem 0.8rem",
              borderRadius: 6,
              background: evaluated ? "rgba(185, 220, 206, 0.16)" : "rgba(255, 255, 255, 0.06)",
              border: `1px solid ${evaluated ? "#B9DCCE" : "#30584E"}`,
              display: "flex",
              alignItems: "center",
              gap: "0.55rem",
              fontSize: "0.8125rem",
              fontWeight: 650,
              color: evaluated ? "#B9DCCE" : "#CBE0D6",
            }}
          >
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>
              {evaluated
                ? "142 / 144 evaluation cases accepted (98.6%)"
                : "Running evaluation cases…"}
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Sequential Composition */}
      <div className="ek-k-mobile-view">
        <div className="ek-k-mobile-stack">
          <div className="ek-k-mobile-node">
            <strong>1. Operating Procedure (SOP v4.1)</strong>
            <span>Marks objective, required fields, rules and exception gates directly in source text.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>2. Structured Strips</strong>
            <span>Extracts PO matching rules and +2.0% tolerance ceilings cleanly.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>3. Invoice matching (v2.4 · 98.6% eval)</strong>
            <span>Verified against 144 representative test cases before deployment.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
