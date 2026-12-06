"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, CheckCircle2, FileCheck2, ShieldCheck } from "lucide-react";
import { DriveMechanismExample } from "@/components/landing/ekarvo/editorial/DriveMechanismExample";

type TraceId = "supplier-po" | "subtotal" | "freight-gate";

const TRACES: readonly {
  id: TraceId;
  requirementTitle: string;
  policyRef: string;
  executionStep: string;
  executionTime: string;
  evidenceTitle: string;
  evidenceBody: string;
  isException: boolean;
}[] = [
  {
    id: "supplier-po",
    requirementTitle: "Verify Supplier GSTIN & PO reference",
    policyRef: "Invoice matching v3.2 · Rule §3.4",
    executionStep: "Cross-checked GSTIN 29AABCN1123F1ZK against vendor master for PO-8841.",
    executionTime: "09:14:03 IST · Clear",
    evidenceTitle: "PO #PO-8841 Registry Match",
    evidenceBody: "Confirmed exact match between supplier tax record and approved vendor schedule.",
    isException: false,
  },
  {
    id: "subtotal",
    requirementTitle: "Confirm unit rate & ₹48,000 base total",
    policyRef: "Invoice matching v3.2 · Rule §3.8",
    executionStep: "Compared 1 unit Transportation @ ₹48,000 against approved PO line item.",
    executionTime: "09:14:04 IST · 0.0% delta",
    evidenceTitle: "Line-Item Tolerance Log #VAL-8841",
    evidenceBody: "0.0% price variance within ±2.0% ceiling; base portion staged safely.",
    isException: false,
  },
  {
    id: "freight-gate",
    requirementTitle: "Hold unlisted ₹500 freight surcharge for L2 review",
    policyRef: "Invoice matching v3.2 · Rule §4.3",
    executionStep: "Detected unlisted ₹500 freight surcharge and paused ledger posting prior to approval.",
    executionTime: "09:14:05 IST · Paused at L2 gate",
    evidenceTitle: "Exception Dossier #INV-4082 + GRN-408",
    evidenceBody: "Carrier dispatch receipt GRN-408 attached for Financial Controller / Operations Lead review.",
    isException: true,
  },
] as const;

export function DriveVerificationWorkspace() {
  const [selectedId, setSelectedId] = useState<TraceId>("freight-gate");
  const [exceptionOpen, setExceptionOpen] = useState(true);
  const [resolution, setResolution] = useState<"pending" | "approved" | "returned">("pending");

  const activeTrace = TRACES.find((t) => t.id === selectedId) ?? TRACES[2]!;

  return (
    <section className="ek-band-ivory" id="verify-invoice" aria-labelledby="drive-verify-heading">
      <div className="ed-wrap" style={{ display: "grid", gap: "3.25rem" }}>
        {/* Three-Pane Traceability Workspace */}
        <div style={{ display: "grid", gap: "1.65rem" }}>
          <div className="ed-detail-section-intro" style={{ marginBlockEnd: 0 }}>
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#0B6158" }}>
                VERIFICATION &amp; AUDIT TRAIL
              </span>
              <h2 id="drive-verify-heading" style={{ marginTop: "0.35rem" }}>
                Intelligence that verifies its work.
              </h2>
            </div>
            <p>
              Select a requirement to see how it was checked and what evidence supports it. This example has no posting receipt.
            </p>
          </div>

          <div className="pd-three-pane">
            {/* Pane 1: Business Requirement */}
            <div style={{ background: "#FFFFFF", borderRadius: 11, border: "1px solid #C5D4CC", padding: "1rem", display: "grid", gap: "0.6rem", alignContent: "start" }}>
              <strong style={{ fontSize: "0.875rem", color: "#0B6158", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                1 · Business requirement
              </strong>
              {TRACES.map((t) => {
                const active = t.id === selectedId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    aria-pressed={active}
                    style={{
                      textAlign: "left",
                      padding: "0.75rem 0.85rem",
                      borderRadius: 8,
                      border: `1.5px solid ${active ? "#0B6158" : "#DCE4DE"}`,
                      background: active ? "#ECF5F1" : "#FAFBF9",
                      cursor: "pointer",
                      display: "grid",
                      gap: "0.18rem",
                    }}
                  >
                    <strong style={{ fontSize: "0.85rem", color: "#0D2622" }}>{t.requirementTitle}</strong>
                    <span style={{ fontSize: "0.75rem", color: "#45584F" }}>{t.policyRef}</span>
                  </button>
                );
              })}
            </div>

            {/* Pane 2: Observed Execution */}
            <div style={{ background: "#FFFFFF", borderRadius: 11, border: "1px solid #C5D4CC", padding: "1rem", display: "grid", gap: "0.75rem", alignContent: "start" }}>
              <strong style={{ fontSize: "0.875rem", color: "#0B6158", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                2 · Observed execution
              </strong>
              <div style={{ padding: "0.9rem", borderRadius: 9, background: activeTrace.isException && resolution === "pending" ? "#FDF4E4" : "#FAFBF9", border: `1px solid ${activeTrace.isException && resolution === "pending" ? "#C57E22" : "#DCE4DE"}`, display: "grid", gap: "0.45rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.82rem", fontWeight: 700, color: activeTrace.isException && resolution === "pending" ? "#7D4B10" : "#0B6158" }}>
                  {activeTrace.isException && resolution === "pending" ? (
                    <AlertTriangle size={15} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={15} aria-hidden="true" />
                  )}
                  <span>{activeTrace.executionTime}</span>
                </div>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "#0D2622", lineHeight: 1.45 }}>
                  {activeTrace.executionStep}
                </p>
              </div>

              {activeTrace.isException && (
                <div style={{ borderTop: "1px solid #E5ECE8", paddingTop: "0.65rem", display: "grid", gap: "0.55rem" }}>
                  <button
                    type="button"
                    onClick={() => setExceptionOpen((o) => !o)}
                    style={{
                      width: "fit-content",
                      padding: "0.42rem 0.8rem",
                      borderRadius: 6,
                      border: "1px solid #C57E22",
                      background: "#FDF4E4",
                      color: "#7D4B10",
                      fontSize: "0.8rem",
                      fontWeight: 650,
                      cursor: "pointer",
                    }}
                  >
                    {exceptionOpen ? "Hide exception inspector" : "Inspect unresolved ₹500 exception"}
                  </button>

                  {exceptionOpen && (
                    <div style={{ padding: "0.85rem", borderRadius: 8, background: "#0D2622", color: "#FFFFFF", display: "grid", gap: "0.55rem" }}>
                      <strong style={{ fontSize: "0.85rem", color: "#8FE2C4" }}>Exception Review Options · INV-4082</strong>
                      <span style={{ fontSize: "0.78rem", color: "#C6D9D0" }}>
                        Carrier receipt GRN-408 supports the ₹500 dispatch fee under Rule §4.3.
                      </span>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                        <button
                          type="button"
                          onClick={() => setResolution("approved")}
                          style={{
                            padding: "0.38rem 0.72rem",
                            borderRadius: 6,
                            border: "none",
                            background: "#8FE2C4",
                            color: "#0D2622",
                            fontSize: "0.78rem",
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
                            padding: "0.38rem 0.72rem",
                            borderRadius: 6,
                            border: "1px solid rgba(255,255,255,0.3)",
                            background: "transparent",
                            color: "#FFFFFF",
                            fontSize: "0.78rem",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {resolution === "returned" ? "Return previewed" : "Preview return"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Pane 3: Supporting Evidence */}
            <div style={{ background: "#FFFFFF", borderRadius: 11, border: "1px solid #C5D4CC", padding: "1rem", display: "grid", gap: "0.75rem", alignContent: "start" }}>
              <strong style={{ fontSize: "0.875rem", color: "#0B6158", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                3 · Supporting evidence
              </strong>
              <div style={{ padding: "0.9rem", borderRadius: 9, background: "#ECF5F1", border: "1px solid #0B6158", display: "grid", gap: "0.45rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontWeight: 700, color: "#0D2622", fontSize: "0.9rem" }}>
                  <FileCheck2 size={16} color="#0B6158" aria-hidden="true" />
                  <span>{activeTrace.evidenceTitle}</span>
                </div>
                <p style={{ margin: 0, fontSize: "0.84rem", color: "#102F29", lineHeight: 1.45 }}>
                  {activeTrace.evidenceBody}
                </p>
                {activeTrace.isException && resolution !== "pending" && (
                  <div role="status" style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0B6158", borderTop: "1px solid #BFD0C6", paddingTop: "0.4rem" }}>
                    {resolution === "approved" ? "An approval would allow posting. A matching ledger receipt would still be required." : "A return would send the case back for an amended purchase order. Posting stays on hold."}
                  </div>
                )}
              </div>
            </div>
          </div>
          <p style={{ padding: "0.75rem 1rem", margin: 0, borderInlineStart: "3px solid #a46725", background: "#f4e9d7", color: "#543819" }}>
            <strong>2 of 3 requirements verified.</strong> The freight exception stays open pending an authorized decision and matching evidence.
          </p>
        </div>

        {/* Preserved Governance Mechanism Selector (#capabilities for E2E parity) */}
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
