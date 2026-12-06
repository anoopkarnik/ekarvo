"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { RotateCcw } from "lucide-react";

const PASSAGES = [
  {
    id: "objective",
    category: "Business objective",
    page: "p. 12 · §3.1",
    color: "#0B6158",
    sourceText:
      "Reconcile every supplier invoice against its approved purchase order and signed carrier receipt before closing the monthly ledger.",
    structuredValue: "Three-way Invoice, PO & GRN reconciliation",
    yStart: 70,
    yEnd: 46,
  },
  {
    id: "required",
    category: "Required information",
    page: "p. 12 · §3.4",
    color: "#315C73",
    sourceText:
      "Capture Supplier GSTIN, Invoice ID, Purchase Order reference, itemized quantities, base subtotal and freight line items.",
    structuredValue: "INV-4082 · PO-8841 · 1 unit · ₹48,000 + freight",
    yStart: 138,
    yEnd: 112,
  },
  {
    id: "rules",
    category: "Applicable rules",
    page: "p. 12 · §3.8",
    color: "#0D2622",
    sourceText:
      "Approve vouchers with exact supplier, quantity and unit-rate match up to the ₹2,00,000 ledger posting ceiling.",
    structuredValue: "Exact PO match <= ₹2,00,000 posting ceiling",
    yStart: 206,
    yEnd: 178,
  },
  {
    id: "exception",
    category: "Exception handling",
    page: "p. 13 · §4.3",
    color: "#8A5311",
    sourceText:
      "Freight surcharges absent from the purchase order or exceeding +2.0% must halt execution and route for Operations Lead review.",
    structuredValue: "Freight variance -> Halt & route to L2 approver",
    yStart: 92,
    yEnd: 244,
  },
  {
    id: "actions",
    category: "Permitted actions",
    page: "p. 13 · §4.5",
    color: "#1B5E4A",
    sourceText:
      "Matched items may stage ERP journal updates directly; held items may only request reviewer sign-off and attach GRN receipts.",
    structuredValue: "Stage ERP journal · Queue L2 approval task",
    yStart: 164,
    yEnd: 310,
  },
  {
    id: "acceptance",
    category: "Acceptance criteria",
    page: "p. 13 · §4.8",
    color: "#0B6158",
    sourceText:
      "Final posting requires verified PO match confirmation paired with stored reviewer approval and carrier receipt evidence.",
    structuredValue: "Stored approval ID + verified ledger receipt",
    yStart: 234,
    yEnd: 376,
  },
] as const;

export function DriveKnowledgeToExpertise() {
  const prefersReduced = useReducedMotion() ?? false;
  const [selectedId, setSelectedId] = useState<string>("exception");
  const [seqKey, setSeqKey] = useState(0);
  const [extracted, setExtracted] = useState(true);

  useEffect(() => {
    if (prefersReduced) {
      setExtracted(true);
      return;
    }
    setExtracted(false);
    const t = window.setTimeout(() => setExtracted(true), 220);
    return () => window.clearTimeout(t);
  }, [prefersReduced, seqKey]);

  const activeItem = PASSAGES.find((p) => p.id === selectedId) ?? PASSAGES[3];

  return (
    <section
      id="capture"
      className="ek-band-sage"
      aria-labelledby="drive-k2e-heading"
    >
      <div className="ed-wrap" style={{ display: "grid", gap: "1.75rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
          <div style={{ maxWidth: "46rem" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#0B6158" }}>
              KNOWLEDGE TRACEABILITY
            </span>
            <h2 id="drive-k2e-heading" style={{ marginTop: "0.35rem", marginBottom: "0.45rem" }}>
              From knowledge to reusable expertise.
            </h2>
            <p style={{ margin: 0, color: "#45584F" }}>
              Passages leave the approved operating procedure directly and structure into versioned Drive fields. Select any field on the right—or passage on the left—to trace its exact source.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSeqKey((k) => k + 1)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              minHeight: 44,
              padding: "0.5rem 0.95rem",
              borderRadius: 8,
              border: "1px solid #9EB3A7",
              background: "#FFFFFF",
              color: "#0D2622",
              fontSize: "0.875rem",
              fontWeight: 620,
              cursor: "pointer",
            }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Replay extraction</span>
          </button>
        </div>

        {/* Wide Desktop Three-Stage Transformation Canvas */}
        <motion.div
          className="pd-desktop-only"
          initial={prefersReduced ? false : { opacity: 0.9, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div
            key={seqKey}
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(340px, 430px) 220px minmax(340px, 1fr)",
              alignItems: "stretch",
              gap: 0,
              maxWidth: 1240,
              marginInline: "auto",
            }}
          >
            {/* Stage 1: Realistic Two-Page Operating Procedure Spread */}
            <div
              style={{
                background: "#FFFFFF",
                borderRadius: 11,
                border: "1px solid #BFD0C6",
                boxShadow: "0 22px 52px rgba(13, 38, 34, 0.09)",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                overflow: "hidden",
              }}
            >
              <div style={{ padding: "1rem 0.85rem", borderRight: "1.5px solid #DFE7E1", display: "grid", gap: "0.55rem", alignContent: "start" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#45584F", fontWeight: 700 }}>
                  <span>AP POLICY · REV 4.1</span>
                  <span>p. 12</span>
                </div>
                {PASSAGES.slice(0, 3).map((item) => {
                  const active = item.id === selectedId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      style={{
                        textAlign: "left",
                        padding: "0.42rem 0.5rem",
                        borderRadius: 6,
                        border: `1.5px solid ${active ? item.color : "transparent"}`,
                        background: active ? "#EAF4EF" : "#FAFBF9",
                        cursor: "pointer",
                        display: "grid",
                        gap: "0.18rem",
                      }}
                    >
                      <span style={{ fontSize: "0.68rem", fontWeight: 700, color: item.color }}>{item.page}</span>
                      <span style={{ fontSize: "0.73rem", lineHeight: 1.4, color: "#102F29" }}>{item.sourceText}</span>
                    </button>
                  );
                })}
              </div>

              <div style={{ padding: "1rem 0.85rem", background: "#FCFDFC", display: "grid", gap: "0.55rem", alignContent: "start" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#45584F", fontWeight: 700 }}>
                  <span>NORTHSTAR AP</span>
                  <span>p. 13</span>
                </div>
                {PASSAGES.slice(3, 6).map((item) => {
                  const active = item.id === selectedId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      style={{
                        textAlign: "left",
                        padding: "0.42rem 0.5rem",
                        borderRadius: 6,
                        border: `1.5px solid ${active ? item.color : "transparent"}`,
                        background: active ? "#FDF4E4" : "#FAFBF9",
                        cursor: "pointer",
                        display: "grid",
                        gap: "0.18rem",
                      }}
                    >
                      <span style={{ fontSize: "0.68rem", fontWeight: 700, color: item.color }}>{item.page}</span>
                      <span style={{ fontSize: "0.73rem", lineHeight: 1.4, color: "#102F29" }}>{item.sourceText}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stage 2: Curved Bezier Trajectories & Physically Moving Strips (No Particles) */}
            <div style={{ position: "relative", display: "grid", alignItems: "center" }}>
              <svg viewBox="0 0 220 420" width="220" height="420" aria-hidden="true" style={{ width: "100%", height: "100%" }}>
                {PASSAGES.map((item, idx) => {
                  const active = item.id === selectedId;
                  const yTarget = 42 + idx * 66;
                  const d = `M 4 ${item.yStart + 38} C 95 ${item.yStart + 38}, 125 ${yTarget}, 216 ${yTarget}`;
                  return (
                    <motion.path
                      key={item.id}
                      d={d}
                      fill="none"
                      stroke={item.color}
                      strokeWidth={active ? 2.8 : 1.3}
                      strokeOpacity={active ? 1 : 0.28}
                      initial={{ pathLength: prefersReduced ? 1 : 0 }}
                      animate={{ pathLength: extracted ? 1 : 0 }}
                      transition={{ duration: 0.65, delay: idx * 0.11, ease: [0.22, 1, 0.36, 1] }}
                    />
                  );
                })}
              </svg>

              {/* Recognizable extracted clause badge positioned cleanly over middle stream */}
              <motion.div
                key={activeItem.id}
                initial={prefersReduced ? false : { x: -26, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: "absolute",
                  left: 16,
                  right: 16,
                  top: "42%",
                  padding: "0.52rem 0.68rem",
                  borderRadius: 7,
                  background: "#FFFFFF",
                  border: `1.5px solid ${activeItem.color}`,
                  boxShadow: "0 12px 28px rgba(13, 38, 34, 0.16)",
                  fontSize: "0.73rem",
                  color: "#0D2622",
                  lineHeight: 1.35,
                }}
              >
                <strong style={{ display: "block", fontSize: "0.68rem", color: activeItem.color, marginBottom: "0.15rem" }}>
                  Extracted from {activeItem.page}
                </strong>
                {activeItem.sourceText.slice(0, 74)}…
              </motion.div>
            </div>

            {/* Stage 3: Versioned Drive Expertise Record */}
            <div
              style={{
                background: "#FFFFFF",
                borderRadius: 11,
                border: "1px solid #0B6158",
                boxShadow: "0 22px 52px rgba(13, 38, 34, 0.11)",
                overflow: "hidden",
                display: "grid",
                gridTemplateRows: "auto 1fr",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.72rem 1rem",
                  background: "#0D2622",
                  color: "#FFFFFF",
                  fontSize: "0.875rem",
                }}
              >
                <strong>Drive Expertise · Invoice matching</strong>
                <span style={{ padding: "0.12rem 0.48rem", borderRadius: 5, background: "rgba(143, 226, 196, 0.16)", color: "#8FE2C4", fontSize: "0.75rem", fontWeight: 650 }}>
                  v3.2
                </span>
              </div>

              <div style={{ padding: "0.85rem", display: "grid", gap: "0.45rem" }}>
                {PASSAGES.map((item, idx) => {
                  const active = item.id === selectedId;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      aria-pressed={active}
                      initial={prefersReduced ? false : { opacity: 0.4, x: 16 }}
                      animate={{ opacity: extracted ? 1 : 0.4, x: extracted ? 0 : 16 }}
                      transition={{ duration: 0.42, delay: idx * 0.09, ease: [0.22, 1, 0.36, 1] }}
                      style={{
                        padding: "0.52rem 0.72rem",
                        borderRadius: 7,
                        border: `1.5px solid ${active ? item.color : "#DCE4DE"}`,
                        background: active ? "#ECF5F1" : "#FAFBF9",
                        textAlign: "left",
                        cursor: "pointer",
                        display: "grid",
                        gap: "0.14rem",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.72rem" }}>
                        <strong style={{ color: item.color }}>{item.category}</strong>
                        <span style={{ color: "#45584F" }}>Source: {item.page}</span>
                      </div>
                      <div style={{ fontSize: "0.8125rem", fontWeight: 600, color: "#0D2622" }}>
                        {item.structuredValue}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Mobile Clean Traceability Stack */}
        <div
          className="pd-mobile-card"
          style={{
            background: "#FFFFFF",
            borderRadius: 12,
            border: "1px solid #BFD0C6",
            padding: "1rem",
          }}
        >
          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0B6158" }}>
            Select expertise field to inspect SOP source
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            {PASSAGES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                style={{
                  minHeight: 40,
                  padding: "0.35rem 0.65rem",
                  borderRadius: 6,
                  border: `1px solid ${p.id === selectedId ? "#0D2622" : "#C5D4CC"}`,
                  background: p.id === selectedId ? "#0D2622" : "#FAFBF9",
                  color: p.id === selectedId ? "#FFFFFF" : "#0D2622",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                }}
              >
                {p.category}
              </button>
            ))}
          </div>
          <div style={{ padding: "0.75rem", borderRadius: 8, background: "#FAFBF9", border: "1px solid #DCE4DE", display: "grid", gap: "0.45rem" }}>
            <strong style={{ fontSize: "0.78rem", color: activeItem.color }}>
              Source passage ({activeItem.page})
            </strong>
            <p style={{ margin: 0, fontSize: "0.82rem", color: "#102F29" }}>{activeItem.sourceText}</p>
            <strong style={{ fontSize: "0.82rem", color: "#0B6158" }}>→ {activeItem.structuredValue}</strong>
          </div>
        </div>
      </div>
    </section>
  );
}
