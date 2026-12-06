"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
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
  const [section, setSection] = useState<SectionId>("knowledge");
  const [expandedClause, setExpandedClause] = useState<string>("4.3");
  const [selectedRuleKey, setSelectedRuleKey] = useState<number>(2);
  const [workflowNode, setWorkflowNode] = useState<number>(3);
  const [exceptionApproved, setExceptionApproved] = useState<boolean>(false);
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
            Follow Northstar Logistics invoice INV-4082. Inspect the source policy, try the approval choices and see what evidence is still required.
          </p>
        </div>

        {/* Single Persistent Application Environment */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0.92, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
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
              padding: "0.82rem 1.2rem",
              background: "#0D2622",
              color: "#FFFFFF",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
              <Activity size={16} color="#8FE2C4" aria-hidden="true" />
              <strong style={{ fontSize: "0.95rem" }}>Drive / {SECTIONS.find((s) => s.id === section)?.label}</strong>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", fontSize: "0.8rem" }}>
              <span style={{ color: "#B9DCCE" }}>Northstar Logistics · INV-4082</span>
              <span
                style={{
                  padding: "0.16rem 0.52rem",
                  borderRadius: 5,
                  background: exceptionApproved ? "rgba(143,226,196,0.18)" : "rgba(242,213,169,0.18)",
                  color: exceptionApproved ? "#8FE2C4" : "#F2D5A9",
                  fontWeight: 650,
                }}
              >
                {exceptionApproved ? "Reconciled" : "Awaiting L2 exception sign-off"}
              </span>
            </div>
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
                alignContent: "start",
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

            {/* Dynamic Connected Inspector Workspace */}
            <div style={{ padding: "clamp(1.1rem, 2.5vw, 1.65rem)", minHeight: 440 }}>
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
                          ["Processed cleanly", exceptionApproved ? "119 / 120 items" : "118 / 120 items"],
                          ["Pending L2 review", exceptionApproved ? "0 exceptions held" : "INV-4082 (+₹500 freight)"],
                          ["Evidence coverage", "100% receipt trail"],
                        ].map(([k, v]) => (
                          <div key={k} style={{ padding: "0.85rem", borderRadius: 8, background: "#FAFBF9", border: "1px solid #DCE4DE" }}>
                            <span style={{ fontSize: "0.75rem", color: "#45584F" }}>{k}</span>
                            <strong style={{ display: "block", marginTop: "0.2rem", fontSize: "1.05rem", color: "#0D2622" }}>{v}</strong>
                          </div>
                        ))}
                      </div>
                      <button type="button" onClick={() => setSection("knowledge")} style={{ width: "fit-content", padding: "0.52rem 0.95rem", borderRadius: 7, border: "1px solid #0B6158", background: "#ECF5F1", color: "#0D2622", fontWeight: 650, cursor: "pointer" }}>
                        Inspect Source Policy in Knowledge →
                      </button>
                    </>
                  )}

                  {section === "knowledge" && (
                    <>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                        <div>
                          <h3 style={{ margin: 0, color: "#0D2622" }}>Procurement Matching Guide · Rev 4.1</h3>
                          <span style={{ fontSize: "0.8rem", color: "#45584F" }}>Expand any policy section below to inspect extracted Drive bindings</span>
                        </div>
                        <button type="button" onClick={() => setSection("expertise")} style={{ padding: "0.45rem 0.85rem", borderRadius: 7, border: "1px solid #0B6158", background: "#ECF5F1", color: "#0D2622", fontWeight: 650, fontSize: "0.82rem", cursor: "pointer" }}>
                          Open Compiled Expertise v3.2 →
                        </button>
                      </div>

                      <div style={{ display: "grid", gap: "0.55rem" }}>
                        {[
                          {
                            id: "3.4",
                            title: "Section 3.4 · Header & Entity Validation",
                            body: "Confirm Supplier GSTIN and Purchase Order reference match approved ERP vendor records prior to line comparison.",
                            binding: "Mapped to Expertise Rule 1",
                          },
                          {
                            id: "3.8",
                            title: "Section 3.8 · Line Rate & Quantity Matching",
                            body: "Vouchers within 0.0% base variance and under ₹2,00,000 ledger authority stage automatically for posting.",
                            binding: "Mapped to Expertise Rule 2",
                          },
                          {
                            id: "4.3",
                            title: "Section 4.3 · Unlisted Freight & Surcharge Tolerance",
                            body: "Any ancillary freight line absent from PO-8841 or exceeding +2.0% must halt posting and route to Operations Lead review alongside GRN receipt proof.",
                            binding: "Mapped to Expertise Rule 3 (Triggered on INV-4082)",
                          },
                        ].map((sec) => {
                          const open = expandedClause === sec.id;
                          return (
                            <div key={sec.id} style={{ borderRadius: 9, border: `1.5px solid ${open ? "#0B6158" : "#DCE4DE"}`, background: open ? "#F7FAF8" : "#FFFFFF", overflow: "hidden" }}>
                              <button
                                type="button"
                                onClick={() => setExpandedClause(open ? "" : sec.id)}
                                aria-expanded={open}
                                style={{
                                  width: "100%",
                                  padding: "0.75rem 0.95rem",
                                  background: "transparent",
                                  border: "none",
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  cursor: "pointer",
                                  fontWeight: 680,
                                  fontSize: "0.88rem",
                                  color: "#0D2622",
                                }}
                              >
                                <span>{sec.title}</span>
                                {open ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
                              </button>
                              {open && (
                                <div style={{ padding: "0 0.95rem 0.85rem", fontSize: "0.83rem", color: "#354940", display: "grid", gap: "0.35rem" }}>
                                  <p style={{ margin: 0, lineHeight: 1.48 }}>{sec.body}</p>
                                  <strong style={{ color: "#0B6158", fontSize: "0.76rem" }}>{sec.binding}</strong>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {section === "expertise" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Expertise / Invoice matching v3.2</h3>
                      <div className="pd-split-sidebar">
                        <div style={{ display: "grid", gap: "0.45rem" }}>
                          {[
                            ["Rule 1 · Header Check", "Supplier GSTIN & PO-8841 match"],
                            ["Rule 2 · Listed base price tolerance", "0.0% variance against the 2% ceiling"],
                            ["Rule 3 · Freight Gate", "Hold unlisted >2% for L2"],
                          ].map(([r, desc], idx) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => setSelectedRuleKey(idx)}
                              style={{
                                textAlign: "left",
                                padding: "0.72rem 0.85rem",
                                borderRadius: 8,
                                border: `1.5px solid ${selectedRuleKey === idx ? "#0B6158" : "#DCE4DE"}`,
                                background: selectedRuleKey === idx ? "#ECF5F1" : "#FAFBF9",
                                cursor: "pointer",
                              }}
                            >
                              <strong style={{ display: "block", fontSize: "0.85rem", color: "#0D2622" }}>{r}</strong>
                              <span style={{ fontSize: "0.76rem", color: "#45584F" }}>{desc}</span>
                            </button>
                          ))}
                        </div>
                        <div style={{ padding: "0.95rem", borderRadius: 9, border: "1px solid #C5D4CC", background: "#FAFBF9", display: "grid", gap: "0.5rem" }}>
                          <strong style={{ color: "#0B6158", fontSize: "0.85rem" }}>Compiled Rule Inspector</strong>
                          <div style={{ fontSize: "0.84rem", color: "#0D2622" }}>
                            {selectedRuleKey === 0
                              ? "Source: §3.4 · Cross-references Northstar Logistics tax identifier against active ERP supplier schedule."
                              : selectedRuleKey === 1
                                ? "Source: §3.8 · Compares Transportation ₹48,000 against approved PO line amount cleanly."
                                : "Source: §4.3 · Intercepts unlisted ₹500 freight fee and attaches GRN-408 prior to Controller queue."}
                          </div>
                          <button type="button" onClick={() => setSection("workflows")} style={{ width: "fit-content", padding: "0.45rem 0.85rem", borderRadius: 7, border: "1px solid #0B6158", background: "#FFFFFF", color: "#0D2622", fontWeight: 650, cursor: "pointer" }}>
                            Trace Workflow Progression →
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  {section === "workflows" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Workflows / Northstar AP Close Graph</h3>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))", gap: "0.55rem" }}>
                        {["1. Ingest PDF", "2. Three-way Match", "3. Tolerance Gate", "4. L2 Exception", "5. ERP Post"].map((step, i) => {
                          const selected = workflowNode === i;
                          return (
                            <button
                              key={step}
                              type="button"
                              onClick={() => setWorkflowNode(i)}
                              style={{
                                padding: "0.75rem",
                                borderRadius: 8,
                                border: `1.5px solid ${selected ? "#0D2622" : i === 3 && !exceptionApproved ? "#C57E22" : "#0B6158"}`,
                                background: i === 3 && !exceptionApproved ? "#FDF4E4" : selected ? "#0D2622" : "#ECF5F1",
                                color: i === 3 && !exceptionApproved ? "#7D4B10" : selected ? "#FFFFFF" : "#0D2622",
                                fontSize: "0.82rem",
                                fontWeight: 650,
                                cursor: "pointer",
                              }}
                            >
                              {step}
                            </button>
                          );
                        })}
                      </div>
                      <div style={{ padding: "0.85rem 1rem", borderRadius: 8, border: "1px solid #C5D4CC", background: "#FAFBF9", fontSize: "0.84rem", color: "#102F29" }}>
                        <b>Selected Node Status:</b>{" "}
                        {workflowNode < 3
                          ? "Completed cleanly on INV-4082 with full extraction & PO checksum."
                          : workflowNode === 3
                            ? exceptionApproved
                              ? "Approved by L2 Operations Lead · Passed to ERP Post."
                              : "Paused safely at L2 review gate for ₹500 freight surcharge."
                            : exceptionApproved
                              ? "ERP Ledger Journal #JE-4082 posted with verified receipt."
                              : "Waiting behind Step 4 exception gate."}
                      </div>
                      <button type="button" onClick={() => setSection("execution")} style={{ width: "fit-content", padding: "0.48rem 0.9rem", borderRadius: 7, border: "1px solid #0B6158", background: "#ECF5F1", color: "#0D2622", fontWeight: 650, cursor: "pointer" }}>
                        Observe Execution INV-4082 →
                      </button>
                    </>
                  )}

                  {section === "execution" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Execution / Work item INV-4082</h3>
                      <div style={{ padding: "1rem", borderRadius: 9, background: exceptionApproved ? "#ECF5F1" : "#FDF4E4", border: `1px solid ${exceptionApproved ? "#0B6158" : "#C57E22"}`, display: "grid", gap: "0.65rem" }}>
                        <div style={{ display: "flex", gap: "0.55rem", alignItems: "flex-start" }}>
                          {exceptionApproved ? (
                            <CheckCircle2 size={18} color="#0B6158" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                          ) : (
                            <AlertTriangle size={18} color="#8A5311" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                          )}
                          <div style={{ fontSize: "0.85rem", color: exceptionApproved ? "#0D2622" : "#6D4110" }}>
                            <strong>{exceptionApproved ? "Exception resolved & posted:" : "Human exception review required:"}</strong>{" "}
                            {exceptionApproved
                              ? "Operations Lead approved the ₹500 freight fee alongside GRN-408. ERP Journal #JE-4082 recorded."
                              : "The ₹48,000 transport line matches. Rule §4.3 holds the ₹500 charge because freight is not listed on the purchase order."}
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            onClick={() => setExceptionApproved((v) => !v)}
                            style={{
                              padding: "0.44rem 0.9rem",
                              borderRadius: 7,
                              border: "none",
                              background: exceptionApproved ? "#FFFFFF" : "#0D2622",
                              color: exceptionApproved ? "#0D2622" : "#FFFFFF",
                              fontWeight: 650,
                              fontSize: "0.82rem",
                              cursor: "pointer",
                            }}
                          >
                            {exceptionApproved ? "Reset exception hold" : "Approve ₹500 freight & post"}
                          </button>
                          <button type="button" onClick={() => setSection("evaluations")} style={{ padding: "0.44rem 0.9rem", borderRadius: 7, border: "1px solid #0B6158", background: "#FFFFFF", color: "#0D2622", fontWeight: 650, fontSize: "0.82rem", cursor: "pointer" }}>
                            Inspect Evaluation Evidence →
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  {section === "evaluations" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Evaluations / Policy &amp; Receipt Assertions</h3>
                      <div style={{ border: "1px solid #DCE4DE", borderRadius: 9, overflow: "hidden" }}>
                        {[
                          ["PO-8841 three-way supplier & subtotal match", "24 / 24 scenarios pass", "Verified ✓"],
                          ["Unlisted freight tolerance hold gate (§4.3)", "Zero premature ERP writes", exceptionApproved ? "Approved L2 ✓" : "Hold Active ✓"],
                          ["Supporting carrier docket linking (GRN-408)", "100% citation trace", "Attached ✓"],
                        ].map(([testCase, metric, st], idx) => (
                          <div key={testCase} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", padding: "0.75rem 0.95rem", borderTop: idx === 0 ? "none" : "1px solid #E5ECE8", background: "#FFFFFF", fontSize: "0.84rem" }}>
                            <div>
                              <strong style={{ color: "#0D2622" }}>{testCase}</strong>
                              <span style={{ display: "block", fontSize: "0.76rem", color: "#45584F" }}>{metric}</span>
                            </div>
                            <strong style={{ color: "#0B6158" }}>{st}</strong>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {section === "connections" && (
                    <>
                      <h3 style={{ margin: 0, color: "#0D2622" }}>Connections / Scoped Enterprise Endpoints</h3>
                      <div className="pd-three-pane">
                        {[
                          ["ERP General Ledger", "Scoped read + gated journal draft", "Healthy"],
                          ["Document Intake Vault", "Invoice PDF & carrier GRN parser", "Active"],
                          ["Supplier Help Desk", "Contextual call & mail draft assistance", "Connected"],
                        ].map(([sys, role, st]) => (
                          <div key={sys} style={{ padding: "0.9rem", borderRadius: 9, background: "#FAFBF9", border: "1px solid #DCE4DE", display: "grid", gap: "0.3rem" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <Database size={15} color="#0B6158" aria-hidden="true" />
                              <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#0B6158" }}>● {st}</span>
                            </div>
                            <strong style={{ fontSize: "0.9rem", color: "#0D2622" }}>{sys}</strong>
                            <span style={{ fontSize: "0.78rem", color: "#45584F" }}>{role}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
