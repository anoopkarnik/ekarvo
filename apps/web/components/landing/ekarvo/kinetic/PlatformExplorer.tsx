"use client";

import { useState } from "react";
import { Waveform } from "./ProductPrimitives";

export type PlatformModeId = "operations" | "execution" | "governance";

const MODES: Record<
  PlatformModeId,
  {
    label: string;
    description: string;
    activeIndices: readonly number[];
  }
> = {
  operations: {
    label: "Operations",
    description: "Pulse aligns incoming invoice volume, shift capacity and team assistance around close cutoff #WR-4082.",
    activeIndices: [0, 2, 4, 8],
  },
  execution: {
    label: "Execution",
    description: "Drive connects invoice extraction, ERP PO checks, structured APIs and live voice context around #WR-4082.",
    activeIndices: [1, 3, 4, 5, 6, 7],
  },
  governance: {
    label: "Governance",
    description: "Explicit policy ceilings, authorized ERP scopes and Controller exception holds verify every change on #WR-4082.",
    activeIndices: [2, 3, 4, 5, 6, 8],
  },
};

/** §7 — 1280 x 650 Open Architectural Canvas with 9 Genuine UI Objects + Fine Field Connections (Northstar #INV-4082) */
export function PlatformExplorer({
  forcedStage,
}: {
  forcedReducedMotion?: boolean;
  forcedStage?: number;
}) {
  const keys: readonly PlatformModeId[] = ["operations", "execution", "governance"];
  const [selected, setSelected] = useState<PlatformModeId>(
    forcedStage !== undefined ? keys[forcedStage % 3]! : "operations",
  );
  const mode = MODES[selected];
  const isHi = (idx: number) => mode.activeIndices.includes(idx);

  return (
    <figure
      aria-label="Ekarvo three-region platform work surface"
      style={{ margin: 0, display: "grid", gap: "1.5rem" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem" }}>
        <div role="group" aria-label="Explore platform mode" className="ek-seg-group">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              className="ek-seg-btn ek-seg-btn--light"
              aria-pressed={selected === k}
              onClick={() => setSelected(k)}
            >
              {MODES[k].label}
            </button>
          ))}
        </div>
        <p aria-live="polite" style={{ margin: 0, fontSize: "0.9375rem", color: "#52645A", maxWidth: "56ch" }}>
          {mode.description}
        </p>
      </div>

      {/* Desktop 1280 x 650 Open Canvas (no outer bordered architecture table!) */}
      <div
        className="ek-k-viewport--desktop-only"
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 1280,
          minHeight: 650,
          marginInline: "auto",
        }}
      >
        {/* Fine Curved Paths Connecting Actual Fields Across All 9 Objects Around Center Work Record */}
        <svg
          viewBox="0 0 1280 650"
          width="100%"
          height="650"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
        >
          {/* Upper row -> Center Work Record (640, 325) */}
          <path d="M 210 175 C 210 230, 560 220, 580 265" fill="none" stroke={isHi(0) ? "#176B61" : "#CFD9D3"} strokeWidth={isHi(0) ? 2.2 : 1.2} />
          <path d="M 640 175 L 640 265" fill="none" stroke={isHi(1) ? "#176B61" : "#CFD9D3"} strokeWidth={isHi(1) ? 2.2 : 1.2} />
          <path d="M 1070 175 C 1070 230, 720 220, 700 265" fill="none" stroke={isHi(2) ? "#176B61" : "#CFD9D3"} strokeWidth={isHi(2) ? 2.2 : 1.2} />

          {/* Center-Left Document & Center-Right Drive -> Center Work Record */}
          <path d="M 380 325 L 480 325" fill="none" stroke={isHi(3) ? "#176B61" : "#CFD9D3"} strokeWidth={isHi(3) ? 2.2 : 1.2} />
          <path d="M 800 325 L 900 325" fill="none" stroke={isHi(5) ? "#176B61" : "#CFD9D3"} strokeWidth={isHi(5) ? 2.2 : 1.2} />

          {/* Center Work Record -> Lower Row */}
          <path d="M 580 388 C 560 440, 210 420, 210 475" fill="none" stroke={isHi(6) ? "#176B61" : "#CFD9D3"} strokeWidth={isHi(6) ? 2.2 : 1.2} />
          <path d="M 640 388 L 640 475" fill="none" stroke={isHi(7) ? "#176B61" : "#CFD9D3"} strokeWidth={isHi(7) ? 2.2 : 1.2} />
          <path d="M 700 388 C 720 440, 1070 420, 1070 475" fill="none" stroke={isHi(8) ? "#176B61" : "#CFD9D3"} strokeWidth={isHi(8) ? 2.2 : 1.2} />
        </svg>

        {/* UPPER LEFT: Enterprise Chat Workspace */}
        <div
          data-highlight={isHi(0) ? "true" : "false"}
          style={{
            position: "absolute",
            left: "1.55%",
            top: 20,
            width: "28.5%",
            height: 155,
            background: isHi(0) ? "#FFFFFF" : "#F6F9F7",
            borderRadius: 9,
            border: `1.5px solid ${isHi(0) ? "#176B61" : "#D3DDD7"}`,
            boxShadow: isHi(0) ? "0 12px 28px rgba(16, 47, 41, 0.1)" : "none",
            padding: "0.75rem 0.9rem",
            display: "grid",
            gap: "0.42rem",
          }}
        >
          <strong style={{ fontSize: "0.8125rem", color: "#176B61" }}>Enterprise Chat · AP Close</strong>
          <div style={{ padding: "0.38rem 0.55rem", borderRadius: 6, background: "#102F29", color: "#FFFFFF", fontSize: "0.8125rem" }}>
            Why is INV-4082 held before close?
          </div>
          <div style={{ fontSize: "0.8125rem", color: "#4B5D53" }}>
            Freight surcharge +2.8% exceeds 2.0% PO ceiling.
          </div>
        </div>

        {/* UPPER CENTER: Voice Waveform & Transcript */}
        <div
          data-highlight={isHi(1) ? "true" : "false"}
          style={{
            position: "absolute",
            left: "34.8%",
            top: 20,
            width: "30.4%",
            height: 155,
            background: isHi(1) ? "#FFFFFF" : "#F6F9F7",
            borderRadius: 9,
            border: `1.5px solid ${isHi(1) ? "#176B61" : "#D3DDD7"}`,
            boxShadow: isHi(1) ? "0 12px 28px rgba(16, 47, 41, 0.1)" : "none",
            padding: "0.75rem 0.9rem",
            display: "grid",
            gap: "0.45rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: "0.8125rem", color: "#176B61" }}>Vendor Call Transcript</strong>
            <Waveform active={isHi(1)} barCount={16} height={22} />
          </div>
          <p style={{ margin: 0, fontSize: "0.8125rem", color: "#102F29", lineHeight: 1.4 }}>
            “Apex Logistics confirmed coastal reroute courier charge of ₹3,990 on INV-4082.”
          </p>
        </div>

        {/* UPPER RIGHT: Authentic Pulse Workspace Excerpt */}
        <div
          data-highlight={isHi(2) ? "true" : "false"}
          style={{
            position: "absolute",
            left: "70%",
            top: 20,
            width: "28.5%",
            height: 155,
            background: isHi(2) ? "#FFFFFF" : "#F6F9F7",
            borderRadius: 9,
            border: `1.5px solid ${isHi(2) ? "#176B61" : "#D3DDD7"}`,
            boxShadow: isHi(2) ? "0 12px 28px rgba(16, 47, 41, 0.1)" : "none",
            padding: "0.75rem 0.9rem",
            display: "grid",
            gap: "0.4rem",
          }}
        >
          <strong style={{ fontSize: "0.8125rem", color: "#0E796E" }}>Ekarvo Pulse · Close Queue</strong>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.45rem", fontSize: "0.8125rem" }}>
            <div style={{ padding: "0.4rem 0.55rem", background: "#EAF4EF", borderRadius: 5 }}>
              <span style={{ color: "#4B5D53", display: "block" }}>Batch volume</span>
              <strong>120 inv. (118 clear)</strong>
            </div>
            <div style={{ padding: "0.4rem 0.55rem", background: "#F5EDE0", borderRadius: 5 }}>
              <span style={{ color: "#7B5624", display: "block" }}>Hold queue</span>
              <strong style={{ color: "#7B5624" }}>2 variances</strong>
            </div>
          </div>
        </div>

        {/* CENTER LEFT: Realistic Business Document */}
        <div
          data-highlight={isHi(3) ? "true" : "false"}
          style={{
            position: "absolute",
            left: "1.55%",
            top: 235,
            width: "28.1%",
            height: 185,
            background: isHi(3) ? "#FFFFFF" : "#F6F9F7",
            borderRadius: 9,
            border: `1.5px solid ${isHi(3) ? "#176B61" : "#D3DDD7"}`,
            boxShadow: isHi(3) ? "0 12px 28px rgba(16, 47, 41, 0.1)" : "none",
            padding: "0.78rem 0.9rem",
            display: "grid",
            gap: "0.35rem",
            fontSize: "0.8125rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #E5ECE7", paddingBottom: "0.3rem" }}>
            <strong>TAX INVOICE #INV-4082</strong>
            <span style={{ color: "#176B61", fontWeight: 650 }}>PO-8841</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Base units (120)</span><strong>₹1,42,500</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", background: "#F5EDE0", padding: "0.2rem 0.35rem", borderRadius: 4, color: "#7B5624", fontWeight: 650 }}>
            <span>Freight surcharge (+2.8%)</span><span>₹3,990</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #102F29", paddingTop: "0.25rem" }}>
            <strong>Total</strong><strong>₹1,46,490</strong>
          </div>
        </div>

        {/* CENTER: Selected Enterprise Work Record #WR-4082 */}
        <div
          data-highlight={isHi(4) ? "true" : "false"}
          style={{
            position: "absolute",
            left: "37.5%",
            top: 248,
            width: "25%",
            height: 158,
            background: "#0D2622",
            color: "#FFFFFF",
            borderRadius: 10,
            border: "2px solid #176B61",
            boxShadow: "0 20px 48px rgba(13, 38, 34, 0.22)",
            padding: "0.85rem 1rem",
            display: "grid",
            gap: "0.38rem",
            fontSize: "0.8125rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ color: "#B9DCCE" }}>Work Record · #WR-4082</strong>
            <span style={{ fontSize: "0.75rem", background: "#143A32", padding: "0.14rem 0.45rem", borderRadius: 4, color: "#B9DCCE" }}>Held cleanly</span>
          </div>
          <div>Invoice: <strong>INV-4082</strong> · PO: <strong>PO-8841</strong></div>
          <div>Rule: <strong>Procurement SOP v4.1</strong></div>
          <div style={{ color: "#F2D5A9", fontWeight: 650 }}>Outcome: Controller sign-off requested</div>
        </div>

        {/* CENTER RIGHT: Drive Execution Surface */}
        <div
          data-highlight={isHi(5) ? "true" : "false"}
          style={{
            position: "absolute",
            left: "70.3%",
            top: 235,
            width: "28.1%",
            height: 185,
            background: isHi(5) ? "#FFFFFF" : "#F6F9F7",
            borderRadius: 9,
            border: `1.5px solid ${isHi(5) ? "#176B61" : "#D3DDD7"}`,
            boxShadow: isHi(5) ? "0 12px 28px rgba(16, 47, 41, 0.1)" : "none",
            padding: "0.78rem 0.9rem",
            display: "grid",
            gap: "0.42rem",
            fontSize: "0.8125rem",
          }}
        >
          <strong style={{ color: "#176B61" }}>Drive · Three-Way Check</strong>
          <div style={{ padding: "0.32rem 0.5rem", background: "#EAF4EF", color: "#102F29", borderRadius: 4 }}>PO Qty &amp; Base Rate &rarr; Verified</div>
          <div style={{ padding: "0.32rem 0.5rem", background: "#F5EDE0", borderRadius: 4, color: "#7B5624", fontWeight: 650 }}>
            Freight +2.8% &rarr; Blocked at 2.0% ceiling
          </div>
          <span style={{ color: "#4B5D53" }}>Routed directly to Financial Controller</span>
        </div>

        {/* LOWER LEFT: Enterprise Application Window (ERP) */}
        <div
          data-highlight={isHi(6) ? "true" : "false"}
          style={{
            position: "absolute",
            left: "1.55%",
            top: 475,
            width: "28.5%",
            height: 152,
            background: isHi(6) ? "#FFFFFF" : "#F6F9F7",
            borderRadius: 9,
            border: `1.5px solid ${isHi(6) ? "#176B61" : "#D3DDD7"}`,
            boxShadow: isHi(6) ? "0 12px 28px rgba(16, 47, 41, 0.1)" : "none",
            overflow: "hidden",
            fontSize: "0.8125rem",
          }}
        >
          <div style={{ padding: "0.45rem 0.8rem", background: "#EEF3F0", borderBottom: "1px solid #DFE7E1", fontWeight: 700, color: "#102F29" }}>
            ERP Purchase Ledger · PO #PO-8841
          </div>
          <div style={{ padding: "0.7rem 0.85rem", display: "grid", gap: "0.32rem" }}>
            <div>Signed GRN: <strong>GRN-408 (120 / 120 units)</strong></div>
            <div>Authorized ceiling: <strong>₹1,42,500 + 2.0% freight max</strong></div>
          </div>
        </div>

        {/* LOWER CENTER: Structured API Exchange */}
        <div
          data-highlight={isHi(7) ? "true" : "false"}
          style={{
            position: "absolute",
            left: "34.8%",
            top: 475,
            width: "30.4%",
            height: 152,
            background: "#12342E",
            color: "#FFFFFF",
            borderRadius: 9,
            border: `1.5px solid ${isHi(7) ? "#B9DCCE" : "#355C53"}`,
            boxShadow: isHi(7) ? "0 12px 28px rgba(13, 38, 34, 0.2)" : "none",
            padding: "0.75rem 0.9rem",
            display: "grid",
            gap: "0.35rem",
            fontSize: "0.8125rem",
          }}
        >
          <strong style={{ color: "#B9DCCE" }}>Structured ERP Record Exchange</strong>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span>record</span><strong>INV-4082</strong></div>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span>status</span><strong>HOLD_APPROVAL</strong></div>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span>variance</span><strong style={{ color: "#F2D5A9" }}>+2.8% (₹3,990)</strong></div>
        </div>

        {/* LOWER RIGHT: Employee Assistance Workspace */}
        <div
          data-highlight={isHi(8) ? "true" : "false"}
          style={{
            position: "absolute",
            left: "70%",
            top: 475,
            width: "28.5%",
            height: 152,
            background: isHi(8) ? "#FFFFFF" : "#F6F9F7",
            borderRadius: 9,
            border: `1.5px solid ${isHi(8) ? "#176B61" : "#D3DDD7"}`,
            boxShadow: isHi(8) ? "0 12px 28px rgba(16, 47, 41, 0.1)" : "none",
            padding: "0.75rem 0.9rem",
            display: "grid",
            gap: "0.35rem",
            fontSize: "0.8125rem",
          }}
        >
          <strong style={{ color: "#176B61" }}>Employee Assistance · Controller Queue</strong>
          <div style={{ color: "#102F29", fontWeight: 600 }}>Approve +₹3,990 expedited coastal surcharge?</div>
          <span style={{ color: "#4B5D53" }}>Vendor note attached · ERP write stays locked until signed off.</span>
        </div>
      </div>

      {/* Mobile Sequential Composition */}
      <div className="ek-k-mobile-view">
        <div className="ek-k-mobile-stack">
          <div className="ek-k-mobile-node">
            <strong>Chat, Voice &amp; Pulse Context</strong>
            <span>Ask about held AP invoices and inspect batch SLA capacity (120 total / 118 cleared / 2 held).</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Work Record #WR-4082 + Document + Drive</strong>
            <span>Invoice #INV-4082 verified against PO #PO-8841; +2.8% freight routed to Controller review.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>ERP Ledger, API &amp; Employee Assistance</strong>
            <span>Controller approves or returns variance without bypassing ERP write controls.</span>
          </div>
        </div>
      </div>
    </figure>
  );
}
