"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, CheckCircle2, RotateCcw, ShieldAlert } from "lucide-react";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

type SectionKey =
  | "overview"
  | "knowledge"
  | "expertise"
  | "workflows"
  | "execution"
  | "evaluations"
  | "connections";

type ExpertiseKey = "invoice" | "identity" | "claims";

const EXEC_STAGES: readonly SceneStageSpec[] = [
  { id: "extract", label: "Extract fields", caption: "Selected invoice fields load from #INV-4082.", at: 0 },
  { id: "match", label: "Compare PO", caption: "Vendor, PO #PO-8841 and ₹1,42,500 base subtotal verify cleanly.", at: 0.48 },
  { id: "hold", label: "Hold exception", caption: "Freight surcharge +2.8% exceeds 2.0% tolerance and holds for review.", at: 0.85 },
] as const;

const NAV_ITEMS: readonly { id: SectionKey; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "knowledge", label: "Knowledge" },
  { id: "expertise", label: "Expertise" },
  { id: "workflows", label: "Workflows" },
  { id: "execution", label: "Execution" },
  { id: "evaluations", label: "Evaluations" },
  { id: "connections", label: "Connections" },
] as const;

const EXPERTISE_RECORDS: Record<
  ExpertiseKey,
  {
    name: string;
    purpose: string;
    policies: string;
    workflows: string;
    evaluations: string;
    version: string;
    knowledge: string;
    requiredInfo: readonly string[];
    rules: string;
    exceptionHandling: string;
    acceptanceCriteria: string;
  }
> = {
  invoice: {
    name: "Invoice matching",
    purpose: "Reconcile supplier invoices against purchase orders and goods receipts prior to ledger approval.",
    policies: "Procurement Matching Guide v4.1 · ±2.0% freight tolerance",
    workflows: "Northstar Month-End AP Close · Vendor Freight Audit",
    evaluations: "18 / 18 sample scenarios matched rules",
    version: "v4.1",
    knowledge: "Procurement Matching Guide · Rev 4.1 (Sections 3.2 – 4.8)",
    requiredInfo: ["Invoice #INV-4082", "Approved PO #PO-8841", "Signed GRN-408", "Freight line delta"],
    rules: "Verify base quantity & unit rate cleanly up to ₹2,00,000 ledger ceiling.",
    exceptionHandling: "Hold freight variances exceeding +2.0% and route to Financial Controller.",
    acceptanceCriteria: "Matched voucher identifier paired with PO comparison receipt.",
  },
  identity: {
    name: "Customer identity verification",
    purpose: "Confirm signatory authority before applying commercial account adjustments.",
    policies: "Signatory Verification Charter v3.0",
    workflows: "Account Onboarding · Limit Reviews",
    evaluations: "12 / 12 sample checks passed",
    version: "v3.0",
    knowledge: "Corporate Registry Standard · Section 2.1",
    requiredInfo: ["Entity registration ID", "Authorized signatory note"],
    rules: "Cross-check active registration across two authoritative registries.",
    exceptionHandling: "Hold beneficial-ownership mismatches for compliance review.",
    acceptanceCriteria: "Timestamped registry confirmation stored beside account ID.",
  },
  claims: {
    name: "Claims follow-up",
    purpose: "Confirm filing windows and attach supporting EOB documentation prior to cutoff.",
    policies: "Payer Denial SOP v2.3 · 17:00 timely filing cutoff",
    workflows: "Meridian Denial Recovery · Appeals Desk",
    evaluations: "24 / 24 sample checks passed",
    version: "v2.3",
    knowledge: "Payer Denial Manual · Rev 2.3 (Appendix B)",
    requiredInfo: ["Claim ID", "EOB CARC code", "Filing cutoff timestamp"],
    rules: "Verify coverage window automatically; cap automated write-offs cleanly.",
    exceptionHandling: "Route ambiguous CARC reason combinations to Senior Claims Lead.",
    acceptanceCriteria: "Payer portal confirmation receipt saved on closed packet.",
  },
};

export function DriveWorkspaceShowcase({
  initialSection = "execution",
}: {
  initialSection?: SectionKey;
}) {
  const [section, setSection] = useState<SectionKey>(initialSection);
  const [selectedExp, setSelectedExp] = useState<ExpertiseKey>("invoice");
  const [exceptionDecision, setExceptionDecision] = useState<"pending" | "approved">("pending");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    knowledge: true,
    required: true,
    rules: true,
    exceptions: true,
    acceptance: true,
  });

  const lifecycle = useSceneLifecycle({
    stages: EXEC_STAGES,
    durationMs: 4200,
    initialStage: 2,
  });

  const p = lifecycle.reducedMotion ? 1 : lifecycle.progress;
  const fieldsLoaded = p >= 0.25 || lifecycle.reducedMotion;
  const poVerified = p >= 0.55 || lifecycle.reducedMotion;
  const exceptionHeld = p >= 0.8 || lifecycle.reducedMotion;

  const rec = EXPERTISE_RECORDS[selectedExp];
  const toggleGroup = (k: string) =>
    setOpenGroups((prev) => ({ ...prev, [k]: !prev[k] }));

  return (
    <div
      ref={lifecycle.containerRef}
      style={{
        background: "#FFFFFF",
        color: "#102F29",
        borderRadius: 11,
        border: "1px solid #CFD9D3",
        boxShadow: "0 26px 64px rgba(16, 47, 41, 0.09)",
        overflow: "hidden",
        maxWidth: 1240,
      }}
      aria-label="Ekarvo Drive workspace interface"
    >
      {/* 54px Light Top Application Bar */}
      <div
        style={{
          minHeight: 54,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.35rem 0.75rem",
          padding: "0.55rem 1.15rem",
          background: "#F6F8F7",
          borderBottom: "1px solid #DFE7E1",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <strong style={{ fontSize: "0.9375rem", color: "#102F29" }}>Ekarvo Drive</strong>
          <span style={{ color: "#8A9B91" }}>/</span>
          <span style={{ fontSize: "0.875rem", color: "#52645A", fontWeight: 500 }}>
            Northstar Logistics · {NAV_ITEMS.find((n) => n.id === section)?.label}
          </span>
        </div>
        <span style={{ fontSize: "0.8125rem", fontWeight: 650, color: "#176B61" }}>
          {rec.name} ({rec.version})
        </span>
      </div>

      {/* Three-Region Desktop Shell: 210px Sidebar | Side-by-Side Workspace | 285px Expertise Inspector */}
      <div
        className="ek-drive-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "210px minmax(0, 1fr) 285px",
          minHeight: 556,
        }}
      >
        {/* Left Sidebar (210px) */}
        <aside
          aria-label="Drive workspace sections"
          style={{
            background: "#F8FAF8",
            borderRight: "1px solid #DFE7E1",
            padding: "0.85rem 0.65rem",
            display: "grid",
            gap: "0.28rem",
            alignContent: "start",
          }}
        >
          {NAV_ITEMS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setSection(item.id)}
                style={{
                  minHeight: 44,
                  minWidth: 44,
                  padding: "0.45rem 0.75rem",
                  borderRadius: 6,
                  border: 0,
                  background: active ? "#E2F2EB" : "transparent",
                  color: active ? "#102F29" : "#52645A",
                  fontSize: "0.875rem",
                  fontWeight: active ? 650 : 500,
                  textAlign: "left",
                  cursor: "pointer",
                  borderLeft: active ? "3px solid #176B61" : "3px solid transparent",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </aside>

        {/* Central Working Surfaces (Execution defaults to Left Invoice + Center PO Comparison side-by-side) */}
        <div style={{ padding: "1.15rem", background: "#FFFFFF", display: "grid", gap: "0.95rem", alignContent: "start" }}>
          {section === "execution" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ fontSize: "1.0625rem", fontWeight: 700, color: "#102F29" }}>
                  Invoice Reconciliation · Batch #INV-4082 (120 close items)
                </div>
                {!lifecycle.reducedMotion && (
                  <button
                    type="button"
                    onClick={lifecycle.replay}
                    style={{
                      minHeight: 44,
                      minWidth: 44,
                      padding: "0.35rem 0.75rem",
                      borderRadius: 999,
                      border: "1px solid #C6D4CC",
                      background: "#F8FAF9",
                      color: "#102F29",
                      fontSize: "0.8125rem",
                      fontWeight: 600,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      cursor: "pointer",
                    }}
                  >
                    <RotateCcw size={13} aria-hidden="true" /> Replay match
                  </button>
                )}
              </div>

              {/* Left Realistic Supplier Invoice Document + Center PO Comparison side-by-side */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.9rem" }} className="ek-split-2">
                {/* Left Surface: Realistic Invoice Document */}
                <div
                  style={{
                    background: "#FAFBFA",
                    border: "1px solid #CFD9D3",
                    borderRadius: 8,
                    padding: "0.9rem",
                    display: "grid",
                    gap: "0.55rem",
                    fontSize: "0.8125rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #DFE7E1", paddingBottom: "0.45rem" }}>
                    <div>
                      <strong style={{ display: "block", fontSize: "0.875rem", color: "#102F29" }}>TAX INVOICE</strong>
                      <span style={{ color: "#52645A" }}>Apex Logistics Ltd.</span>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <strong style={{ color: "#0E796E" }}>#INV-4082</strong>
                      <div style={{ color: "#52645A" }}>Ref: PO-8841</div>
                    </div>
                  </div>

                  {/* Readable Invoice Line Items with Highlighted Extracted Fields */}
                  <div style={{ display: "grid", gap: "0.32rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "0.28rem 0.42rem", borderRadius: 4, background: fieldsLoaded ? "#E5F3EC" : "transparent", transition: "background 400ms ease" }}>
                      <span>Logistics clearing (80 u @ ₹1,000)</span>
                      <strong>₹80,000</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "0.28rem 0.42rem", borderRadius: 4, background: fieldsLoaded ? "#E5F3EC" : "transparent", transition: "background 400ms ease" }}>
                      <span>Cold chain handling (40 u @ ₹1,562.50)</span>
                      <strong>₹62,500</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "0.28rem 0.42rem", borderRadius: 4, borderTop: "1px dashed #CBD6D0" }}>
                      <span style={{ color: "#52645A" }}>Base subtotal (120 units)</span>
                      <strong>₹1,42,500</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "0.28rem 0.42rem", borderRadius: 4, background: "#F5EDE0", borderLeft: "3px solid #BD9254", color: "#7B5624", fontWeight: 650 }}>
                      <span>Expedited freight surcharge (+2.8%)</span>
                      <span>₹3,990</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1.5px solid #102F29", paddingTop: "0.35rem", fontSize: "0.875rem" }}>
                      <strong>Invoice Total</strong>
                      <strong>₹1,46,490</strong>
                    </div>
                  </div>
                </div>

                {/* Center Surface: PO Comparison, Matched Checks & Exception Hold */}
                <div
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #CFD9D3",
                    borderRadius: 8,
                    padding: "0.9rem",
                    display: "grid",
                    gap: "0.55rem",
                    alignContent: "space-between",
                    fontSize: "0.8125rem",
                  }}
                >
                  <div style={{ display: "grid", gap: "0.42rem" }}>
                    <strong style={{ fontSize: "0.875rem", color: "#102F29" }}>PO #PO-8841 Comparison</strong>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.36rem 0.55rem", borderRadius: 5, background: poVerified ? "#EAF4EF" : "#F6F8F7" }}>
                      <span>Quantity match (120 = 120)</span>
                      <span style={{ color: "#0E796E", fontWeight: 650 }}>
                        {poVerified ? "Verified" : "Checking…"}
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.36rem 0.55rem", borderRadius: 5, background: poVerified ? "#EAF4EF" : "#F6F8F7" }}>
                      <span>Base subtotal (₹1,42,500)</span>
                      <span style={{ color: "#0E796E", fontWeight: 650 }}>
                        {poVerified ? "0.0% delta" : "Checking…"}
                      </span>
                    </div>
                    <div
                      style={{
                        padding: "0.52rem 0.65rem",
                        borderRadius: 6,
                        background: exceptionDecision === "approved" ? "#E3F2EC" : "#F5EDE0",
                        border: `1px solid ${exceptionDecision === "approved" ? "#0E796E" : "#BD9254"}`,
                        color: exceptionDecision === "approved" ? "#102F29" : "#7B5624",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontWeight: 700 }}>
                        {exceptionDecision === "approved" ? <CheckCircle2 size={15} color="#0E796E" /> : <ShieldAlert size={15} color="#7B5624" />}
                        <span>
                          {exceptionDecision === "approved"
                            ? "Local example exception cleared"
                            : exceptionHeld
                              ? "Exception held: +2.8% freight > 2.0%"
                              : "Evaluating freight ceiling…"}
                        </span>
                      </div>
                      <div style={{ marginTop: "0.2rem", color: "#52645A" }}>
                        {exceptionDecision === "approved"
                          ? "Simulated approval recorded locally."
                          : "Paused cleanly for Financial Controller approval."}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="ek-seg-btn ek-seg-btn--light"
                      onClick={() => setExceptionDecision(exceptionDecision === "approved" ? "pending" : "approved")}
                    >
                      {exceptionDecision === "approved" ? "Reset hold state" : "Record local review decision"}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {section === "expertise" && (
            <>
              <div>
                <div style={{ margin: "0 0 0.25rem", fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>
                  Reusable Expertise Library
                </div>
                <p style={{ margin: 0, fontSize: "0.875rem", color: "#52645A" }}>
                  Inspect approved policies, rule logic and evaluation checks for each capability record.
                </p>
              </div>
              <div style={{ border: "1px solid #DFE7E1", borderRadius: 8, overflow: "hidden" }}>
                <div
                  className="ek-drive-table-head"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1.3fr 1fr 0.85fr 0.45fr",
                    gap: "0.5rem",
                    padding: "0.55rem 0.85rem",
                    background: "#F6F8F7",
                    borderBottom: "1px solid #DFE7E1",
                    fontSize: "0.78rem",
                    fontWeight: 650,
                    color: "#52645A",
                  }}
                >
                  <span>Capability</span>
                  <span>Policies &amp; workflows</span>
                  <span>Checks</span>
                  <span>Ver.</span>
                </div>
                {(["invoice", "identity", "claims"] as const).map((key) => {
                  const row = EXPERTISE_RECORDS[key];
                  const isSel = selectedExp === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className="ek-drive-table-row"
                      onClick={() => setSelectedExp(key)}
                      style={{
                        width: "100%",
                        minHeight: 44,
                        display: "grid",
                        gridTemplateColumns: "1.3fr 1fr 0.85fr 0.45fr",
                        gap: "0.5rem",
                        padding: "0.78rem 0.85rem",
                        border: 0,
                        borderBottom: "1px solid #EDF1EE",
                        background: isSel ? "#EAF4EF" : "#FFFFFF",
                        textAlign: "left",
                        cursor: "pointer",
                        fontSize: "0.8125rem",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <strong style={{ display: "block", color: "#102F29" }}>{row.name}</strong>
                        <span style={{ color: "#52645A" }}>{row.purpose}</span>
                      </div>
                      <div style={{ color: "#102F29" }}>
                        <span style={{ display: "block", fontWeight: 600 }}>{row.policies.split(" · ")[0]}</span>
                        <span style={{ color: "#52645A" }}>{row.workflows.split(" · ")[0]}</span>
                      </div>
                      <span style={{ color: "#176B61", fontWeight: 650 }}>{row.evaluations}</span>
                      <span style={{ color: "#102F29", fontWeight: 600 }}>{row.version}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {section === "overview" && (
            <div style={{ display: "grid", gap: "1rem" }}>
              <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>Northstar Logistics · Month-End AP Summary</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.75rem" }} className="ek-split-2">
                {[
                  ["Active close batch", "120 invoices", "Matched to PO-8841 schedule"],
                  ["Verified inside tolerance", "118 invoices", "Zero rate or quantity delta"],
                  ["Exception hold", "2 invoices", "Freight surcharge > 2.0% ceiling"],
                ].map(([label, val, note]) => (
                  <div key={label} style={{ padding: "0.85rem", borderRadius: 7, background: "#F7F9F8", border: "1px solid #DFE7E1" }}>
                    <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>{label}</span>
                    <strong style={{ display: "block", fontSize: "1.15rem", color: "#102F29", marginTop: "0.2rem" }}>{val}</strong>
                    <span style={{ fontSize: "0.8125rem", color: "#176B61" }}>{note}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === "knowledge" && (
            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>Knowledge Library · Procurement Matching Guide v4.1</div>
              <div style={{ display: "grid", gap: "0.55rem", padding: "0.95rem", borderRadius: 8, background: "#F8FAF8", border: "1px solid #DFE7E1", fontSize: "0.875rem" }}>
                <div><strong>Section 3.2 — Scope:</strong> <span style={{ borderBottom: "2px solid #176B61" }}>Reconcile #INV-4082 lines against Purchase Order #PO-8841 and signed GRN.</span></div>
                <div><strong>Section 3.6 — Auto-clear threshold:</strong> <span style={{ borderBottom: "2px solid #3C6E71" }}>Auto-clear 0.0% base variance up to ₹2,00,000.</span></div>
                <div><strong>Section 4.3 — Freight escalation:</strong> <span style={{ borderBottom: "2px solid #BD9254" }}>Hold surcharges above 2.0% for Financial Controller review.</span></div>
              </div>
            </div>
          )}

          {section === "workflows" && (
            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>Workflow · AP Three-Way Reconciliation</div>
              <div style={{ display: "grid", gap: "0.5rem" }}>
                {[
                  ["1. Extract supplier invoice fields", "Document parser · Applied: Invoice matching v4.1"],
                  ["2. Query ERP Purchase Order #PO-8841", "ERP ledger check"],
                  ["3. Validate ±2.0% freight variance limit", "Policy tolerance check"],
                  ["4. Route +2.8% surcharges to Controller queue", "Human review boundary"],
                ].map(([step, note]) => (
                  <div key={step} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", padding: "0.7rem 0.85rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DFE7E1", fontSize: "0.875rem" }}>
                    <strong>{step}</strong>
                    <span style={{ color: "#176B61", fontWeight: 600 }}>{note}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === "evaluations" && (
            <div style={{ display: "grid", gap: "0.75rem" }}>
              <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>Evaluations · Northstar Invoice Checks</div>
              {[
                { id: "CASE-01", desc: "Exact PO & GRN line match (₹1,42,500)", observed: "Cleared cleanly", res: "Pass" },
                { id: "CASE-02", desc: "Partial receipt split across deliveries", observed: "Unreceived balance kept open", res: "Pass" },
                { id: "CASE-03", desc: "Freight surcharge +2.8% (> 2.0% rule)", observed: "Held at Controller gate", res: "Pass" },
              ].map((c) => (
                <div key={c.id} style={{ display: "grid", gridTemplateColumns: "0.6fr 1.2fr 1fr 0.5fr", gap: "0.5rem", padding: "0.65rem 0.8rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DFE7E1", fontSize: "0.8125rem", alignItems: "center" }} className="ek-drive-table-row">
                  <strong>{c.id}</strong>
                  <span>{c.desc}</span>
                  <span style={{ color: "#52645A" }}>{c.observed}</span>
                  <span style={{ color: "#176B61", fontWeight: 650 }}>{c.res}</span>
                </div>
              ))}
            </div>
          )}

          {section === "connections" && (
            <div style={{ display: "grid", gap: "0.75rem" }}>
              <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>Example Enterprise Connection Scope</div>
              <p style={{ margin: 0, fontSize: "0.875rem", color: "#52645A" }}>
                Example connection boundaries required for AP reconciliation (isolated local environment — no live systems attached):
              </p>
              {[
                ["ERP Purchase Ledger API", "Read-only PO #PO-8841 & GRN query + bounded voucher write"],
                ["Supplier Invoice Intake", "PDF document parsing with itemized total validation"],
                ["Financial Controller Approval Queue", "Named owner directory for variances above 2.0%"],
              ].map(([sys, role]) => (
                <div key={sys} style={{ padding: "0.7rem 0.85rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DFE7E1", fontSize: "0.8125rem" }}>
                  <strong style={{ display: "block", color: "#102F29" }}>{sys}</strong>
                  <span style={{ color: "#52645A" }}>{role}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Surface (285px Inspector): Business Expertise, Policy & Approval Requirements */}
        <aside
          aria-label="Capability details inspector"
          style={{
            background: "#F8FAF8",
            borderLeft: "1px solid #DFE7E1",
            padding: "0.95rem 0.9rem",
            display: "grid",
            gap: "0.55rem",
            alignContent: "start",
          }}
        >
          <div style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#176B61", marginBottom: "0.2rem" }}>
            Expertise &amp; Policy · {rec.name}
          </div>
          {(
            [
              { key: "knowledge", title: "Applicable knowledge", content: rec.knowledge },
              { key: "required", title: "Required information", content: rec.requiredInfo.join(" · ") },
              { key: "rules", title: "Business rules", content: rec.rules },
              { key: "exceptions", title: "Exception handling", content: rec.exceptionHandling },
              { key: "acceptance", title: "Acceptance criteria", content: rec.acceptanceCriteria },
            ] as const
          ).map((grp) => {
            const isOpen = openGroups[grp.key] ?? true;
            return (
              <div
                key={grp.key}
                style={{
                  borderRadius: 6,
                  background: "#FFFFFF",
                  border: "1px solid #DCE5DF",
                  overflow: "hidden",
                }}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleGroup(grp.key)}
                  style={{
                    width: "100%",
                    minHeight: 44,
                    minWidth: 44,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.45rem 0.7rem",
                    border: 0,
                    background: "transparent",
                    color: "#102F29",
                    fontSize: "0.8125rem",
                    fontWeight: 650,
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <span>{grp.title}</span>
                  {isOpen ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
                </button>
                {isOpen && (
                  <p style={{ margin: 0, padding: "0 0.7rem 0.65rem", fontSize: "0.8125rem", color: "#52645A", lineHeight: 1.45 }}>
                    {grp.content}
                  </p>
                )}
              </div>
            );
          })}
        </aside>
      </div>
    </div>
  );
}
