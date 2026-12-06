"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  GitBranch,
  Home,
  Layers,
  Play,
  Plug,
  ShieldCheck,
} from "lucide-react";

type SectionId =
  | "overview"
  | "knowledge"
  | "expertise"
  | "workflows"
  | "execution"
  | "evaluations"
  | "connections";

const SECTIONS: readonly { id: SectionId; label: string; Icon: typeof Home }[] = [
  { id: "overview", label: "Overview", Icon: Home },
  { id: "knowledge", label: "Knowledge", Icon: BookOpen },
  { id: "expertise", label: "Expertise", Icon: Layers },
  { id: "workflows", label: "Workflows", Icon: GitBranch },
  { id: "execution", label: "Execution", Icon: Play },
  { id: "evaluations", label: "Evaluations", Icon: ShieldCheck },
  { id: "connections", label: "Connections", Icon: Plug },
] as const;

export function DriveProductExplorer() {
  const [section, setSection] = useState<SectionId>("overview");
  const prefersReduced = useReducedMotion() ?? false;

  return (
    <section className="ek-band-sage" aria-labelledby="drive-explorer-heading">
      <div className="ed-wrap" style={{ display: "grid", gap: "1.75rem" }}>
        <div className="ed-detail-section-intro" style={{ marginBlockEnd: 0 }}>
          <div>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#0B6158" }}>
              INSIDE EKARVO DRIVE
            </span>
            <h2 id="drive-explorer-heading" style={{ marginTop: "0.35rem" }}>
              Explore Drive itself.
            </h2>
          </div>
          <p>
            Follow the same Northstar Logistics close from uploaded source policy through expertise rules, execution gates, evaluation runs and ERP connections.
          </p>
        </div>

        {/* Single Persistent Application Environment */}
        <div
          style={{
            maxWidth: 1240,
            width: "100%",
            marginInline: "auto",
            borderRadius: 13,
            border: "1px solid #BFD0C6",
            background: "#FFFFFF",
            boxShadow: "0 26px 64px rgba(13, 38, 34, 0.11)",
            overflow: "hidden",
          }}
        >
          {/* App Top Bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.5rem 1rem",
              padding: "0.8rem 1.2rem",
              background: "#0D2622",
              color: "#FFFFFF",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
              <Activity size={16} color="#8FE2C4" aria-hidden="true" />
              <strong style={{ fontSize: "0.95rem" }}>Drive / {SECTIONS.find((s) => s.id === section)?.label}</strong>
            </div>
            <span style={{ fontSize: "0.8125rem", color: "#B9DCCE" }}>
              Northstar Logistics · Invoice matching v3.2 · INV-4082
            </span>
          </div>

          <div className="pd-split-sidebar" style={{ gap: 0 }}>
            {/* Persistent Left Application Navigation */}
            <div
              role="tablist"
              aria-label="Explore Drive application views"
              style={{
                background: "#F5F8F6",
                borderRight: "1px solid #DCE4DE",
                padding: "0.95rem 0.75rem",
                display: "grid",
                gap: "0.28rem",
              }}
            >
              {SECTIONS.map((s) => {
                const Icon = s.Icon;
                const active = s.id === section;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSection(s.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.55rem",
                      minHeight: 42,
                      padding: "0.5rem 0.75rem",
                      borderRadius: 7,
                      border: `1px solid ${active ? "#0B6158" : "transparent"}`,
                      background: active ? "#0D2622" : "transparent",
                      color: active ? "#FFFFFF" : "#102F29",
                      fontSize: "0.875rem",
                      fontWeight: active ? 650 : 520,
                      textAlign: "left",
                      cursor: "pointer",
                    }}
                  >
                    <Icon size={15} color={active ? "#8FE2C4" : "#0B6158"} aria-hidden="true" />
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Dynamic Context Inspector Workspace */}
            <div style={{ padding: "clamp(1rem, 2.5vw, 1.55rem)", minHeight: 370 }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={section}
                  initial={prefersReduced ? false : { opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, x: -8 }}
                  transition={{ duration: 0.28 }}
                  style={{ display: "grid", gap: "1rem" }}
                >
                  {section === "overview" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Northstar Logistics · Month-End AP Operations</h3>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "0.75rem" }}>
                        {[
                          ["Active Expertise", "Invoice matching v3.2"],
                          ["Processed cleanly", "118 / 120 items"],
                          ["Pending L2 review", "INV-4082 (+₹500 freight)"],
                          ["Evidence coverage", "100% receipt trail"],
                        ].map(([k, v]) => (
                          <div key={k} style={{ padding: "0.85rem", borderRadius: 8, background: "#FAFBF9", border: "1px solid #DCE4DE" }}>
                            <span style={{ fontSize: "0.75rem", color: "#45584F" }}>{k}</span>
                            <strong style={{ display: "block", marginTop: "0.2rem", fontSize: "1.05rem", color: "#0D2622" }}>{v}</strong>
                          </div>
                        ))}
                      </div>
                      <button type="button" onClick={() => setSection("knowledge")} style={{ width: "fit-content", padding: "0.5rem 0.9rem", borderRadius: 7, border: "1px solid #0B6158", background: "#ECF5F1", color: "#0D2622", fontWeight: 650, cursor: "pointer" }}>
                        Inspect Knowledge Source →
                      </button>
                    </>
                  )}

                  {section === "knowledge" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Knowledge / Procurement Matching Guide Rev 4.1</h3>
                      <p style={{ margin: 0, color: "#45584F" }}>
                        Uploaded PDF manual (pp. 12–13) parsed into indexed clauses with paragraph-level checksums.
                      </p>
                      <div style={{ padding: "0.95rem", borderRadius: 9, background: "#FAFBF9", border: "1px solid #C5D4CC", display: "grid", gap: "0.45rem", fontSize: "0.85rem" }}>
                        <strong>Clause §4.3 — Unlisted Freight &amp; Ancillary Charges</strong>
                        <span>“Base supplier, quantity and line-rate matches up to ₹2,00,000 may clear; unlisted freight fees exceeding 2.0% require Operations Lead approval alongside carrier receipt GRN.”</span>
                      </div>
                      <button type="button" onClick={() => setSection("expertise")} style={{ width: "fit-content", padding: "0.5rem 0.9rem", borderRadius: 7, border: "1px solid #0B6158", background: "#ECF5F1", color: "#0D2622", fontWeight: 650, cursor: "pointer" }}>
                        View Compiled Expertise v3.2 →
                      </button>
                    </>
                  )}

                  {section === "expertise" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Expertise / Invoice matching v3.2</h3>
                      <div style={{ display: "grid", gap: "0.5rem" }}>
                        {[
                          ["Rule 1", "Match Supplier GSTIN & Purchase Order header (PO-8841)"],
                          ["Rule 2", "Verify ₹48,000 line subtotal against PO tolerance ceiling (<= 2%)"],
                          ["Rule 3", "Hold unlisted freight lines for Operations Lead L2 sign-off"],
                        ].map(([r, txt]) => (
                          <div key={r} style={{ padding: "0.65rem 0.85rem", borderRadius: 8, background: "#FAFBF9", border: "1px solid #DCE4DE", fontSize: "0.85rem" }}>
                            <strong style={{ color: "#0B6158" }}>{r}:</strong> {txt}
                          </div>
                        ))}
                      </div>
                      <button type="button" onClick={() => setSection("workflows")} style={{ width: "fit-content", padding: "0.5rem 0.9rem", borderRadius: 7, border: "1px solid #0B6158", background: "#ECF5F1", color: "#0D2622", fontWeight: 650, cursor: "pointer" }}>
                        Inspect Workflow Graph →
                      </button>
                    </>
                  )}

                  {section === "workflows" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Workflows / Northstar AP Close Pipeline</h3>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "0.55rem" }}>
                        {["1. Ingest PDF", "2. Three-way Match", "3. Tolerance Gate", "4. L2 Exception", "5. ERP Post"].map((step, i) => (
                          <div key={step} style={{ padding: "0.75rem", borderRadius: 8, background: i === 3 ? "#FDF4E4" : "#ECF5F1", border: `1px solid ${i === 3 ? "#C57E22" : "#0B6158"}`, fontSize: "0.82rem", fontWeight: 650, color: "#0D2622" }}>
                            {step}
                          </div>
                        ))}
                      </div>
                      <button type="button" onClick={() => setSection("execution")} style={{ width: "fit-content", padding: "0.5rem 0.9rem", borderRadius: 7, border: "1px solid #0B6158", background: "#ECF5F1", color: "#0D2622", fontWeight: 650, cursor: "pointer" }}>
                        Open Active Execution INV-4082 →
                      </button>
                    </>
                  )}

                  {section === "execution" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Execution / Work item INV-4082</h3>
                      <div style={{ padding: "0.9rem", borderRadius: 9, background: "#FDF4E4", border: "1px solid #C57E22", display: "flex", gap: "0.65rem", alignItems: "flex-start" }}>
                        <AlertTriangle size={18} color="#8A5311" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                        <div style={{ fontSize: "0.85rem", color: "#6D4110" }}>
                          <strong>Paused at step 3 (Review gate):</strong> ₹48,000 transportation cleared cleanly; ₹500 freight surcharge awaits Operations Lead approval alongside carrier receipt GRN-408.
                        </div>
                      </div>
                      <button type="button" onClick={() => setSection("evaluations")} style={{ width: "fit-content", padding: "0.5rem 0.9rem", borderRadius: 7, border: "1px solid #0B6158", background: "#ECF5F1", color: "#0D2622", fontWeight: 650, cursor: "pointer" }}>
                        Review Evaluations &amp; Evidence →
                      </button>
                    </>
                  )}

                  {section === "evaluations" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Evaluations / Policy &amp; Receipt Assertions</h3>
                      <div style={{ display: "grid", gap: "0.5rem" }}>
                        {[
                          "24 / 24 invoice test cases match Procurement Policy v4.1 cleanly",
                          "Zero unapproved ERP journal writes during active freight holds",
                          "100% receipt citation linking across AP close batch",
                        ].map((chk) => (
                          <div key={chk} style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.85rem", color: "#0D2622" }}>
                            <CheckCircle2 size={16} color="#0B6158" aria-hidden="true" />
                            <span>{chk}</span>
                          </div>
                        ))}
                      </div>
                      <button type="button" onClick={() => setSection("connections")} style={{ width: "fit-content", padding: "0.5rem 0.9rem", borderRadius: 7, border: "1px solid #0B6158", background: "#ECF5F1", color: "#0D2622", fontWeight: 650, cursor: "pointer" }}>
                        View Connected Systems →
                      </button>
                    </>
                  )}

                  {section === "connections" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Connections / Scoped Enterprise Surface Links</h3>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.75rem" }}>
                        {[
                          ["ERP General Ledger", "Scoped read + gated journal draft"],
                          ["Document Intake Vault", "Invoice PDF & carrier GRN parser"],
                          ["Supplier Help Desk", "Contextual call & mail draft assistance"],
                        ].map(([sys, role]) => (
                          <div key={sys} style={{ padding: "0.85rem", borderRadius: 8, background: "#FAFBF9", border: "1px solid #DCE4DE" }}>
                            <strong style={{ display: "block", fontSize: "0.9rem", color: "#0D2622" }}>{sys}</strong>
                            <span style={{ fontSize: "0.8rem", color: "#45584F" }}>{role}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
