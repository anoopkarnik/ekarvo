"use client";

import { useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { AlertTriangle, ArrowUpRight, CheckCircle2, FileText, ShieldCheck } from "lucide-react";
import { DriveMechanismExample } from "@/components/landing/ekarvo/editorial/DriveMechanismExample";

type TraceId = "supplier-po" | "subtotal" | "freight-gate";

const TRACES: readonly {
  id: TraceId;
  requirementTitle: string;
  requirementSub: string;
  observedTitle: string;
  observedSub: string;
  evidenceTitle: string;
  evidenceSub: string;
  isException: boolean;
}[] = [
  {
    id: "supplier-po",
    requirementTitle: "Match supplier",
    requirementSub: "Northstar Logistics",
    observedTitle: "Supplier verified",
    observedSub: "Matches purchase order",
    evidenceTitle: "Purchase order",
    evidenceSub: "PO-8841 · supplier field",
    isException: false,
  },
  {
    id: "subtotal",
    requirementTitle: "Match approved amount",
    requirementSub: "₹48,000",
    observedTitle: "Base amount verified",
    observedSub: "Invoice and PO agree",
    evidenceTitle: "Invoice + purchase order",
    evidenceSub: "Line-item amount comparison",
    isException: false,
  },
  {
    id: "freight-gate",
    requirementTitle: "Review unlisted freight",
    requirementSub: "₹500 additional charge",
    observedTitle: "Posting held",
    observedSub: "Awaiting authorized review",
    evidenceTitle: "Review decision",
    evidenceSub: "Pending · no posting receipt",
    isException: true,
  },
] as const;

export function DriveVerificationWorkspace() {
  const prefersReduced = Boolean(useReducedMotion());
  const [selectedId, setSelectedId] = useState<TraceId>("freight-gate");
  const [exceptionOpen, setExceptionOpen] = useState(true);
  const [resolution, setResolution] = useState<"pending" | "approved" | "returned">("pending");

  return (
    <section className="ek-band-ivory" id="verify-invoice" aria-labelledby="drive-verify-heading">
      <div className="ed-wrap" style={{ display: "grid", gap: "3.25rem" }}>
        {/* Connected 3-Column Traceability Matrix (Ref 10) */}
        <div style={{ display: "grid", gap: "1.65rem" }}>
          <div className="ed-detail-section-intro" style={{ marginBlockEnd: 0 }}>
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#0B6158" }}>
                OUTCOME ASSURANCE
              </span>
              <h2 id="drive-verify-heading" style={{ marginTop: "0.35rem" }}>
                Done is not the same as verified.
              </h2>
            </div>
            <p>
              Connect every outcome to its requirements, observed actions and supporting evidence. No accepted outcome until the required evidence exists.
            </p>
          </div>

          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 13,
              border: "1px solid #C5D4CC",
              boxShadow: "0 24px 60px rgba(13, 38, 34, 0.09)",
              overflow: "hidden",
            }}
          >
            {/* Dark-Emerald Card Header */}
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
              <strong style={{ fontSize: "0.98rem" }}>Invoice INV-4082 / Evidence review</strong>
              <span
                style={{
                  padding: "0.22rem 0.72rem",
                  borderRadius: 999,
                  background: resolution === "approved" ? "rgba(143, 226, 196, 0.2)" : "rgba(197, 126, 34, 0.3)",
                  color: resolution === "approved" ? "#8FE2C4" : "#F6D49B",
                  fontSize: "0.78rem",
                  fontWeight: 680,
                }}
              >
                {resolution === "approved"
                  ? "Approval previewed · receipt still required"
                  : resolution === "returned"
                    ? "Return previewed · posting held"
                    : "Approval pending"}
              </span>
            </div>

            <div style={{ padding: "clamp(1.1rem, 2.5vw, 1.55rem)", display: "grid", gap: "1rem", position: "relative" }}>
              {/* Desktop Flowing Optical Traceability Backdrop (Rows 1-2 Verified, Row 3 Held Amber) */}
              {!prefersReduced && (
                <svg
                  className="pd-desktop-only"
                  viewBox="0 0 900 190"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: "2%",
                    right: "2%",
                    top: "3.2rem",
                    width: "96%",
                    height: 175,
                    pointerEvents: "none",
                    zIndex: 0,
                  }}
                >
                  {[
                    { y: 28, color: "#0B6158", held: false, delay: "0s" },
                    { y: 92, color: "#0B6158", held: false, delay: "0.7s" },
                    { y: 156, color: "#C57E22", held: resolution === "pending", delay: "1.2s" },
                  ].map((line, i) => (
                    <g key={i}>
                      <line
                        x1="280"
                        y1={line.y}
                        x2="620"
                        y2={line.y}
                        stroke={line.color}
                        strokeOpacity="0.28"
                        strokeWidth="2"
                        strokeDasharray={line.held ? "5 5" : undefined}
                      />
                      <circle r="3.6" fill={line.color} cy={line.y}>
                        <animate
                          attributeName="cx"
                          values={line.held ? "290;460;290" : "290;610"}
                          dur={line.held ? "2.4s" : "2.1s"}
                          begin={line.delay}
                          repeatCount="indefinite"
                        />
                      </circle>
                    </g>
                  ))}
                </svg>
              )}

              {/* Column Headers (Desktop) */}
              <div
                className="pd-desktop-only"
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 48px 1fr 48px 1fr",
                  fontSize: "0.88rem",
                  fontWeight: 700,
                  color: "#0D2622",
                }}
              >
                <span>Business requirements</span>
                <span aria-hidden="true" />
                <span>Observed execution</span>
                <span aria-hidden="true" />
                <span>Supporting evidence</span>
              </div>

              {/* 3 Connected Traceability Rows */}
              <div style={{ display: "grid", gap: "0.7rem", position: "relative", zIndex: 1 }}>
                {TRACES.map((row) => {
                  const selected = row.id === selectedId;
                  const isAmber = row.isException && resolution === "pending";
                  const borderCol = isAmber ? "#C57E22" : selected ? "#0B6158" : "#C5D4CC";
                  const bgCol = isAmber ? "#F9ECD6" : selected ? "#E7F4EE" : "#EFF5F1";
                  const strokeCol = isAmber ? "#C57E22" : "#78A894";

                  return (
                    <div
                      key={row.id}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: "0.55rem",
                        alignItems: "center",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(row.id)}
                        aria-pressed={selected}
                        style={{
                          textAlign: "left",
                          padding: "0.78rem 0.9rem",
                          borderRadius: 9,
                          border: `1.5px solid ${borderCol}`,
                          background: bgCol,
                          cursor: "pointer",
                          display: "grid",
                          gap: "0.14rem",
                        }}
                      >
                        <strong style={{ fontSize: "0.88rem", color: "#0D2622" }}>{row.requirementTitle}</strong>
                        <span style={{ fontSize: "0.78rem", color: "#45584F" }}>{row.requirementSub}</span>
                      </button>

                      <div
                        style={{
                          padding: "0.78rem 0.9rem",
                          borderRadius: 9,
                          border: `1.5px solid ${borderCol}`,
                          background: bgCol,
                          display: "grid",
                          gap: "0.14rem",
                          position: "relative",
                        }}
                      >
                        <strong style={{ fontSize: "0.88rem", color: "#0D2622", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                          {isAmber ? (
                            <AlertTriangle size={14} color="#8A5311" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 size={14} color="#0B6158" aria-hidden="true" />
                          )}
                          <span>{row.observedTitle}</span>
                        </strong>
                        <span style={{ fontSize: "0.78rem", color: "#45584F" }}>{row.observedSub}</span>
                      </div>

                      <div
                        style={{
                          padding: "0.78rem 0.9rem",
                          borderRadius: 9,
                          border: `1.5px solid ${borderCol}`,
                          background: isAmber ? "#F9ECD6" : "#FFFFFF",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.65rem",
                          boxShadow: `inset 3px 0 0 ${strokeCol}`,
                        }}
                      >
                        <FileText size={18} color={isAmber ? "#8A5311" : "#0B6158"} style={{ flexShrink: 0 }} aria-hidden="true" />
                        <div>
                          <strong style={{ display: "block", fontSize: "0.88rem", color: "#0D2622" }}>{row.evidenceTitle}</strong>
                          <span style={{ fontSize: "0.78rem", color: "#45584F" }}>
                            {row.isException && resolution !== "pending"
                              ? resolution === "approved"
                                ? "Approval previewed · ledger receipt still required"
                                : "Return previewed · posting stays on hold"
                              : row.evidenceSub}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Interactive Exception Review Controls */}
              {exceptionOpen && (
                <div
                  style={{
                    padding: "0.9rem 1rem",
                    borderRadius: 9,
                    background: "#0D2622",
                    color: "#FFFFFF",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "0.75rem",
                  }}
                >
                  <div>
                    <strong style={{ display: "block", fontSize: "0.88rem", color: "#8FE2C4" }}>
                      Unresolved Exception · INV-4082 (+₹500 freight)
                    </strong>
                    <span style={{ fontSize: "0.78rem", color: "#C6D9D0" }}>
                      Carrier receipt GRN-408 supports the ₹500 dispatch fee under Rule §4.3.
                    </span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                    <button
                      type="button"
                      onClick={() => setResolution("approved")}
                      style={{
                        minHeight: 40,
                        padding: "0.42rem 0.85rem",
                        borderRadius: 6,
                        border: "none",
                        background: "#8FE2C4",
                        color: "#0D2622",
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {resolution === "approved" ? "Approval previewed" : "Preview approval"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setResolution("returned")}
                      style={{
                        minHeight: 40,
                        padding: "0.42rem 0.85rem",
                        borderRadius: 6,
                        border: "1px solid rgba(255,255,255,0.34)",
                        background: "transparent",
                        color: "#FFFFFF",
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {resolution === "returned" ? "Return previewed" : "Preview return"}
                    </button>
                  </div>
                </div>
              )}

              {resolution !== "pending" && (
                <div role="status" style={{ fontSize: "0.84rem", fontWeight: 680, color: "#0B6158" }}>
                  {resolution === "approved"
                    ? "An approval would allow posting. A matching ledger receipt would still be required."
                    : "A return would send the case back for an amended purchase order. Posting stays on hold."}
                </div>
              )}

              {/* Bottom Open Exception Status Bar */}
              <div
                style={{
                  padding: "0.78rem 1rem",
                  borderRadius: 8,
                  background: "#F4E9D7",
                  borderInlineStart: "3px solid #A46725",
                  color: "#543819",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.65rem",
                }}
              >
                <p style={{ margin: 0, fontSize: "0.88rem" }}>
                  <strong>2 of 3 requirements verified.</strong> The invoice remains open until an authorized decision is recorded.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId("freight-gate");
                    setExceptionOpen((o) => !o);
                  }}
                  style={{
                    minHeight: 40,
                    padding: "0.42rem 0.9rem",
                    borderRadius: 6,
                    border: "none",
                    background: "#0B6158",
                    color: "#FFFFFF",
                    fontSize: "0.82rem",
                    fontWeight: 650,
                    cursor: "pointer",
                  }}
                >
                  {exceptionOpen ? "Hide exception" : "Inspect exception →"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Governance Mechanism Selector (#capabilities preserved for E2E & unit test parity) */}
        <div
          className="ed-rule ed-example-split"
          id="capabilities"
          style={{ paddingTop: "2.5rem" }}
          aria-labelledby="mechanism-heading"
        >
          <div>
            <h2 id="mechanism-heading" style={{ fontSize: "clamp(1.65rem, 2.6vw, 2.2rem)" }}>
              Keep authority and accountability with the enterprise.
            </h2>
            <p>
              Every action follows explicit scope limits. Routine checks complete cleanly; exceptions pause for human approval and preserve verifiable receipts.
            </p>
            <div style={{ display: "grid", gap: "0.65rem", marginBlock: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#102F29", fontSize: "0.94rem", fontWeight: 600 }}>
                <CheckCircle2 size={18} color="#0B6158" aria-hidden="true" /> Named approver required above monetary threshold
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#102F29", fontSize: "0.94rem", fontWeight: 600 }}>
                <ShieldCheck size={18} color="#8A5311" aria-hidden="true" /> Ambiguous cases route immediately to supervisor review
              </div>
            </div>
            <Link className="ed-link" href="/landing/demo#execution">
              Run the report simulation <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <DriveMechanismExample />
        </div>
      </div>
    </section>
  );
}
