"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, CheckCircle2, ShieldAlert } from "lucide-react";

type SectionKey =
  | "overview"
  | "knowledge"
  | "expertise"
  | "workflows"
  | "execution"
  | "evaluations"
  | "connections";

type ExpertiseKey = "invoice" | "identity" | "claims";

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
    purpose: "Reconcile supplier invoices against purchase orders and goods receipts before ledger approval.",
    policies: "Procurement Matching Guide v4.1 · ±2.0% freight tolerance",
    workflows: "AP Month-End Reconciliation · Vendor Freight Audit",
    evaluations: "98.6% pass (142 / 144 test cases)",
    version: "v2.4",
    knowledge: "Procurement Matching Guide · Rev 4.1 (Sections 3.2 – 4.8)",
    requiredInfo: ["Invoice PDF line schedule", "Approved PO #PO-8841", "Goods Receipt Note", "GST rate code"],
    rules: "Match unit price and quantity cleanly; auto-clear zero variance up to ₹2,00,000.",
    exceptionHandling: "Route unapproved freight surcharges > 2.0% directly to Financial Controller review.",
    acceptanceCriteria: "Matched voucher identifier plus linked document extract fields stored in audit record.",
  },
  identity: {
    name: "Customer identity verification",
    purpose: "Confirm signatory identity and account authorization before applying commercial changes.",
    policies: "KYC & Signatory Charter v3.0 · Dual-factor match",
    workflows: "Account Onboarding · Credit Limit Adjustments",
    evaluations: "99.1% pass (118 / 119 test cases)",
    version: "v1.9",
    knowledge: "Corporate Registry Validation Standard · Section 2.1",
    requiredInfo: ["Entity PAN / GSTIN", "Authorized signatory board note", "Registered domain verification"],
    rules: "Verify registration status and match signatory name across two authoritative records.",
    exceptionHandling: "Pause processing whenever beneficial ownership differs from CRM hierarchy.",
    acceptanceCriteria: "Timestamped registry check response and matched authorization level.",
  },
  claims: {
    name: "Claims follow-up",
    purpose: "Check payer claim status, validate denial reason codes and prepare appeal packets before cutoff.",
    policies: "Payer Denial SOP v2.3 · 17:00 timely filing gate",
    workflows: "Meridian Health Denial Recovery · Payer Appeals Desk",
    evaluations: "98.1% pass (148 / 151 test cases)",
    version: "v2.3",
    knowledge: "Payer Denial Follow-up Manual · Rev 2.3 (Appendix B)",
    requiredInfo: ["Claim identifier", "EOB denial CARC code", "Original filing date", "Payer status feed"],
    rules: "Retrieve EOB status automatically; block write-offs exceeding ₹50,000 without lead approval.",
    exceptionHandling: "Escalate ambiguous CARC / RARC combinations to Senior Claims Specialist.",
    acceptanceCriteria: "Updated claim adjudication status accompanied by payer confirmation receipt.",
  },
};

export function DriveWorkspaceShowcase() {
  const [section, setSection] = useState<SectionKey>("expertise");
  const [selectedExp, setSelectedExp] = useState<ExpertiseKey>("invoice");
  const [exceptionApproved, setExceptionApproved] = useState<boolean | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    knowledge: true,
    required: true,
    rules: true,
    exceptions: true,
    acceptance: false,
  });

  const rec = EXPERTISE_RECORDS[selectedExp];
  const toggleGroup = (k: string) =>
    setOpenGroups((prev) => ({ ...prev, [k]: !prev[k] }));

  return (
    <div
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
      {/* 54px Light Enterprise Top Navigation */}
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
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <strong style={{ fontSize: "0.9375rem", color: "#102F29" }}>Ekarvo Drive</strong>
          <span style={{ color: "#8A9B91" }}>/</span>
          <span style={{ fontSize: "0.875rem", color: "#52645A", fontWeight: 500 }}>
            Finance Operations · {NAV_ITEMS.find((n) => n.id === section)?.label}
          </span>
        </div>
        <span style={{ fontSize: "0.8125rem", fontWeight: 650, color: "#176B61" }}>
          {rec.name} ({rec.version})
        </span>
      </div>

      {/* Main 3-Column Fixed-Height Product Shell (210px | flex | 285px) */}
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

        {/* Central Workspace */}
        <div style={{ padding: "1.2rem 1.35rem", background: "#FFFFFF", display: "grid", gap: "1rem", alignContent: "start" }}>
          {section === "expertise" && (
            <>
              <div>
                <div style={{ margin: "0 0 0.25rem", fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>
                  Reusable Expertise Library
                </div>
                <p style={{ margin: 0, fontSize: "0.875rem", color: "#52645A" }}>
                  Select a capability record to inspect its underlying policies, rules and evaluation evidence.
                </p>
              </div>
              <div style={{ border: "1px solid #DFE7E1", borderRadius: 8, overflow: "hidden" }}>
                <div
                  className="ek-drive-table-head"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1.3fr 1fr 0.75fr 0.5fr",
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
                  <span>Evaluations</span>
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
                        gridTemplateColumns: "1.3fr 1fr 0.75fr 0.5fr",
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
                      <span style={{ color: "#176B61", fontWeight: 650 }}>{row.evaluations.split(" (")[0]}</span>
                      <span style={{ color: "#102F29", fontWeight: 600 }}>{row.version}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {section === "overview" && (
            <div style={{ display: "grid", gap: "1rem" }}>
              <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>Finance Operations · Capability Overview</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.75rem" }}>
                {[
                  ["Active capabilities", "3 verified", "Shared across month-end close"],
                  ["Evaluation pass rate", "98.6%", "142 / 144 acceptance checks"],
                  ["Exception escalations", "Guided hold", "Controller sign-off above 2%"],
                ].map(([label, val, note]) => (
                  <div key={label} style={{ padding: "0.85rem", borderRadius: 7, background: "#F7F9F8", border: "1px solid #DFE7E1" }}>
                    <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>{label}</span>
                    <strong style={{ display: "block", fontSize: "1.2rem", color: "#102F29", marginTop: "0.2rem" }}>{val}</strong>
                    <span style={{ fontSize: "0.8125rem", color: "#176B61" }}>{note}</span>
                  </div>
                ))}
              </div>
              <p style={{ margin: 0, fontSize: "0.9375rem", color: "#52645A" }}>
                Select <strong>Knowledge</strong>, <strong>Expertise</strong>, <strong>Workflows</strong>, <strong>Execution</strong>, <strong>Evaluations</strong> or <strong>Connections</strong> to follow the same finance-operations context across each layer.
              </p>
            </div>
          )}

          {section === "knowledge" && (
            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>Knowledge Library · Procurement Matching Guide v4.1</div>
              <div style={{ display: "grid", gap: "0.55rem", padding: "0.95rem", borderRadius: 8, background: "#F8FAF8", border: "1px solid #DFE7E1", fontSize: "0.875rem" }}>
                <div><strong>Section 3.2 — Purpose:</strong> <span style={{ borderBottom: "2px solid #176B61" }}>Validate supplier invoice charges against Purchase Order and signed Goods Receipt prior to close.</span></div>
                <div><strong>Section 3.6 — Tolerance rule:</strong> <span style={{ borderBottom: "2px solid #3C6E71" }}>Auto-reconcile line items within 0.0% price variance and ₹2,00,000 ledger ceiling.</span></div>
                <div><strong>Section 4.3 — Exceptions:</strong> <span style={{ borderBottom: "2px solid #BD9254" }}>Any unapproved freight surcharge &gt; 2.0% must halt and route to Financial Controller approval.</span></div>
              </div>
            </div>
          )}

          {section === "workflows" && (
            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>Workflow · AP Three-Way Reconciliation</div>
              <div style={{ display: "grid", gap: "0.5rem" }}>
                {[
                  ["1. Extract supplier invoice schedule", "Document extraction · Applied: Invoice matching v2.4"],
                  ["2. Compare against PO #PO-8841 & GRN", "Enterprise ledger lookup"],
                  ["3. Apply 2% freight variance check", "Policy rule validation"],
                  ["4. Route variances to Controller queue", "Human review boundary"],
                ].map(([step, note]) => (
                  <div key={step} style={{ display: "flex", justifyContent: "space-between", padding: "0.7rem 0.85rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DFE7E1", fontSize: "0.875rem" }}>
                    <strong>{step}</strong>
                    <span style={{ color: "#176B61", fontWeight: 600 }}>{note}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === "execution" && (
            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>Transaction Execution · Batch INV-4082</div>
                <span style={{ fontSize: "0.8125rem", fontWeight: 650, padding: "0.2rem 0.55rem", borderRadius: 4, background: exceptionApproved === true ? "#E2F2EB" : "#F5EDE0", color: exceptionApproved === true ? "#102F29" : "#7B5624" }}>
                  {exceptionApproved === true ? "Approved locally" : "Exception requires review"}
                </span>
              </div>
              <div style={{ padding: "0.85rem", borderRadius: 7, background: "#F7F9F8", border: "1px solid #DFE7E1", display: "grid", gap: "0.45rem", fontSize: "0.875rem" }}>
                <div><CheckCircle2 size={15} color="#176B61" style={{ verticalAlign: "middle", marginRight: 6 }} /> <strong>Line quantities &amp; base rates:</strong> 120 units match PO #PO-8841 cleanly.</div>
                <div><ShieldAlert size={15} color="#BD9254" style={{ verticalAlign: "middle", marginRight: 6 }} /> <strong>Freight surcharge variance:</strong> +2.8% exceeds 2.0% policy tolerance. Paused before posting.</div>
              </div>
              <div style={{ display: "flex", gap: "0.65rem" }}>
                <button type="button" className="ek-seg-btn ek-seg-btn--light" onClick={() => setExceptionApproved(true)}>
                  Record sample review decision
                </button>
                {exceptionApproved !== null && (
                  <button type="button" className="ek-seg-btn ek-seg-btn--light" onClick={() => setExceptionApproved(null)}>
                    Reset
                  </button>
                )}
              </div>
            </div>
          )}

          {section === "evaluations" && (
            <div style={{ display: "grid", gap: "0.75rem" }}>
              <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>Evaluations · Invoice Matching v2.4</div>
              {[
                { id: "CASE-01", desc: "Exact PO & GRN line match", expected: "Reconcile cleanly", observed: "Reconciled · Receipt matched", pass: true },
                { id: "CASE-02", desc: "Partial delivery split receipt", expected: "Hold unreceived balance", observed: "Open balance preserved", pass: true },
                { id: "CASE-03", desc: "Unapproved +2.8% freight fee", expected: "Escalate to Controller", observed: "Held at boundary cleanly", pass: true },
              ].map((c) => (
                <div key={c.id} style={{ display: "grid", gridTemplateColumns: "0.6fr 1.2fr 1fr 0.7fr", gap: "0.5rem", padding: "0.65rem 0.8rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DFE7E1", fontSize: "0.8125rem", alignItems: "center" }}>
                  <strong>{c.id}</strong>
                  <span>{c.desc}</span>
                  <span style={{ color: "#52645A" }}>{c.observed}</span>
                  <span style={{ color: "#176B61", fontWeight: 650 }}>Accepted</span>
                </div>
              ))}
            </div>
          )}

          {section === "connections" && (
            <div style={{ display: "grid", gap: "0.75rem" }}>
              <div style={{ fontSize: "1.125rem", fontWeight: 700, color: "#102F29" }}>Example Enterprise Connection Requirements</div>
              <p style={{ margin: 0, fontSize: "0.875rem", color: "#52645A" }}>
                Representative system requirements for the finance reconciliation example (no live systems connected in this view):
              </p>
              {[
                ["ERP Purchase Ledger API", "Read-only PO/GRN query + bounded voucher write after verification"],
                ["Document Intake Queue", "PDF invoice extraction with line-item bounding coordinates"],
                ["Controller Approval Directory", "Named role directory for tolerance exceptions"],
              ].map(([sys, role]) => (
                <div key={sys} style={{ padding: "0.7rem 0.85rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DFE7E1", fontSize: "0.8125rem" }}>
                  <strong style={{ display: "block", color: "#102F29" }}>{sys}</strong>
                  <span style={{ color: "#52645A" }}>{role}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Inspector (285px) with Collapsible Groups */}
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
            Inspector · {rec.name}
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
