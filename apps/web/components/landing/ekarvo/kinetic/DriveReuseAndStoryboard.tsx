"use client";

import { useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";

type DomainKey = "finance" | "customer" | "healthcare";

export function DriveReuseChapter() {
  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      <div style={{ maxWidth: "44rem" }}>
        <h2 style={{ marginBottom: "0.55rem" }}>
          One source of expertise.
          <br />
          Many ways to apply it.
        </h2>
        <p style={{ margin: 0, color: "#52645A" }}>
          Update a business rule once and reflect that exact logic across staff onboarding checklists, real-time operator guidance and automated checks.
        </p>
      </div>

      {/* Center-Top Source Expertise Document + Three Curved Paths -> Three 340x260 Surfaces */}
      <div style={{ display: "grid", gap: "0.5rem", justifyItems: "center" }}>
        <div
          style={{
            maxWidth: 520,
            width: "100%",
            background: "#FFFFFF",
            borderRadius: 10,
            border: "1.5px solid #176B61",
            boxShadow: "0 18px 42px rgba(16, 47, 41, 0.08)",
            padding: "1rem 1.25rem",
            display: "grid",
            gap: "0.45rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: "0.9375rem", color: "#102F29" }}>Invoice matching · Rule 4.3</strong>
            <span style={{ fontSize: "0.8125rem", color: "#176B61", fontWeight: 650 }}>Source expertise</span>
          </div>
          <p style={{ margin: 0, fontSize: "0.875rem", color: "#102F29", background: "#EAF4EF", padding: "0.5rem 0.7rem", borderRadius: 6, borderLeft: "3px solid #176B61" }}>
            “Freight surcharges exceeding 2.0% of matched Purchase Order value must hold for Financial Controller sign-off.”
          </p>
        </div>

        {/* Three thin connecting paths */}
        <svg viewBox="0 0 1080 68" width="100%" height="68" aria-hidden="true" className="ek-k-viewport--desktop-only" style={{ maxWidth: 1080 }}>
          <path d="M 540 4 C 540 34, 180 28, 180 64" fill="none" stroke="#176B61" strokeWidth={2} />
          <path d="M 540 4 L 540 64" fill="none" stroke="#176B61" strokeWidth={2} />
          <path d="M 540 4 C 540 34, 900 28, 900 64" fill="none" stroke="#176B61" strokeWidth={2} />
        </svg>

        {/* Three 340 x 260 Surfaces */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "1.5rem",
            width: "100%",
          }}
        >
          {/* Surface 1: Employee Training */}
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 10,
              border: "1px solid #CFD9D3",
              padding: "1.1rem",
              minHeight: 240,
              display: "grid",
              gap: "0.65rem",
              alignContent: "start",
            }}
          >
            <strong style={{ fontSize: "0.9375rem", color: "#176B61" }}>Employee training</strong>
            <div style={{ fontSize: "0.875rem", fontWeight: 650, color: "#102F29" }}>
              Scenario check: Supplier adds +2.8% courier surcharge on ₹1,42,500 PO. What do you do?
            </div>
            <div style={{ padding: "0.6rem 0.75rem", borderRadius: 6, background: "#EAF4EF", border: "1px solid #B9DCCE", fontSize: "0.8125rem", color: "#102F29" }}>
              <strong>Expected response:</strong> Hold voucher and route to Controller (+2.8% &gt; 2.0% ceiling).
            </div>
          </div>

          {/* Surface 2: Real-Time Work Assistance */}
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 10,
              border: "1px solid #CFD9D3",
              padding: "1.1rem",
              minHeight: 240,
              display: "grid",
              gap: "0.65rem",
              alignContent: "start",
            }}
          >
            <strong style={{ fontSize: "0.9375rem", color: "#176B61" }}>Real-time work assistance</strong>
            <div style={{ padding: "0.5rem 0.65rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DCE5DF", fontSize: "0.8125rem", color: "#52645A" }}>
              Open record: INV-4082 · Freight line +2.8%
            </div>
            <div style={{ padding: "0.6rem 0.75rem", borderRadius: 6, background: "#F5EDE0", border: "1px solid #BD9254", fontSize: "0.8125rem", color: "#7B5624" }}>
              <strong>Guidance:</strong> Rule 4.3 requires Controller approval before posting to AP ledger.
            </div>
          </div>

          {/* Surface 3: Workflow Execution */}
          <div
            style={{
              background: "#0D2622",
              color: "#F3F1EB",
              borderRadius: 10,
              border: "1px solid #1E443C",
              padding: "1.1rem",
              minHeight: 240,
              display: "grid",
              gap: "0.65rem",
              alignContent: "start",
            }}
          >
            <strong style={{ fontSize: "0.9375rem", color: "#B9DCCE" }}>Workflow execution</strong>
            <div style={{ fontSize: "0.8125rem", color: "#D6E5DE" }}>
              Configured validation step: Compare PO_FREIGHT_PCT &le; 0.02
            </div>
            <div style={{ padding: "0.6rem 0.75rem", borderRadius: 6, background: "#2A1D14", border: "1px solid #BD9254", fontSize: "0.8125rem", color: "#F2D5A9" }}>
              <strong>Step result:</strong> +0.028 observed · Halted and dispatched Controller review task.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const STORYBOARD_DOMAINS: Record<
  DomainKey,
  {
    label: string;
    leftTitle: string;
    leftDetail: readonly string[];
    centerTitle: string;
    centerDetail: readonly string[];
    rightTitle: string;
    rightDetail: readonly string[];
    exceptionText: string;
  }
> = {
  finance: {
    label: "Finance operations",
    leftTitle: "Invoice #INV-4082 PDF",
    leftDetail: ["120 service units", "Rate: ₹1,187.50 · Tax: 18%", "Freight surcharge: ₹3,990 (+2.8%)"],
    centerTitle: "Purchase Order Comparison",
    centerDetail: ["PO #PO-8841 quantity: 120 = 120", "Unit rate match: 0.0% delta", "Tolerance check: Freight +2.8% > 2.0%"],
    rightTitle: "Reconciliation Outcome",
    rightDetail: ["Base lines matched", "Exception routed to Controller", "Receipt audit held until sign-off"],
    exceptionText: "Freight +2.8% flagged for Financial Controller sign-off",
  },
  customer: {
    label: "Customer operations",
    leftTitle: "Conversation Transcript",
    leftDetail: ["Call #CX-310 (02:14)", "Caller: Duplicate Sept support fee", "Statement line: ₹4,200"],
    centerTitle: "Policy & Account Context",
    centerDetail: ["Account: Outcome Retainer Tier-2", "Duplicate billing verified in ledger", "Rule: Tier-2 ceiling <= ₹5,000"],
    rightTitle: "Proposed Resolution",
    rightDetail: ["Draft itemized credit memo", "Citation linked to policy clause", "Awaiting supervisor review above cap"],
    exceptionText: "Credits > ₹5,000 route automatically to Team Lead review",
  },
  healthcare: {
    label: "Healthcare operations",
    leftTitle: "Claim Record #CLM-408",
    leftDetail: ["CARC Code 16 · Missing attachment", "Billed amount: $1,240.00", "Cutoff: 17:00 today"],
    centerTitle: "Authorized API Retrieval",
    centerDetail: ["Payer status: Open addendum slot", "Secondary EOB verified", "Coverage window active"],
    rightTitle: "Reviewed Claim Status",
    rightDetail: ["Resubmission receipt stored", "448 / 450 cleared automatically", "2 CARC ambiguities held for lead"],
    exceptionText: "2 ambiguous CARC combinations routed to Senior Claims Lead",
  },
};

export function DriveExecutionStoryboard() {
  const [domain, setDomain] = useState<DomainKey>("finance");
  const cur = STORYBOARD_DOMAINS[domain];

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
        <div>
          <h2 style={{ marginBottom: "0.55rem" }}>Choose the right way to get work done.</h2>
          <p style={{ margin: 0, color: "#CBE0D6", maxWidth: "46ch" }}>
            Combine document parsing, system lookups, conversation context and human review inside one sequence.
          </p>
        </div>

        <div className="ek-seg-group" role="tablist" aria-label="Select execution domain">
          {(["finance", "customer", "healthcare"] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={domain === key}
              className="ek-seg-btn"
              onClick={() => setDomain(key)}
            >
              {STORYBOARD_DOMAINS[key].label}
            </button>
          ))}
        </div>
      </div>

      {/* Panoramic 1,200 x ~380 Execution Storyboard directly on Forest */}
      <div
        key={domain}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "1.25rem",
          animation: "ek-pulse-slide-in 380ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {[
          { step: "Step 1 · Input", title: cur.leftTitle, items: cur.leftDetail, dark: false },
          { step: "Step 2 · Verification", title: cur.centerTitle, items: cur.centerDetail, dark: false },
          { step: "Step 3 · Outcome", title: cur.rightTitle, items: cur.rightDetail, dark: true },
        ].map((card) => (
          <div
            key={card.title}
            style={{
              background: card.dark ? "#12342E" : "#FFFFFF",
              color: card.dark ? "#F3F1EB" : "#102F29",
              borderRadius: 10,
              border: `1px solid ${card.dark ? "#4D8074" : "#CFD9D3"}`,
              padding: "1.15rem",
              display: "grid",
              gap: "0.65rem",
              alignContent: "start",
            }}
          >
            <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: card.dark ? "#B9DCCE" : "#176B61" }}>
              {card.step}
            </span>
            <strong style={{ fontSize: "1.0625rem" }}>{card.title}</strong>
            <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.875rem", color: card.dark ? "#CBE0D6" : "#52645A", display: "grid", gap: "0.35rem" }}>
              {card.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div
        style={{
          padding: "0.85rem 1.1rem",
          borderRadius: 8,
          background: "#2A1D14",
          border: "1px solid #BD9254",
          color: "#F2D5A9",
          display: "flex",
          alignItems: "center",
          gap: "0.65rem",
          fontSize: "0.9375rem",
          fontWeight: 600,
        }}
      >
        <ShieldAlert size={18} aria-hidden="true" />
        <span>Human escalation surface: {cur.exceptionText}</span>
      </div>
    </div>
  );
}

export function DriveEvaluationWorkspace() {
  const [inspectOpen, setInspectOpen] = useState(false);
  const [decision, setDecision] = useState<"pending" | "approved" | "returned">("pending");

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
        <div>
          <h2 style={{ marginBottom: "0.55rem" }}>Know what good work looks like.</h2>
          <p style={{ margin: 0, color: "#52645A", maxWidth: "44ch" }}>
            Measure real behavior against explicit test cases and inspect every edge exception before changing rules.
          </p>
        </div>
        <button
          type="button"
          className="ek-seg-btn ek-seg-btn--light"
          aria-expanded={inspectOpen}
          onClick={() => setInspectOpen((v) => !v)}
        >
          {inspectOpen ? "Hide exception inspector" : "Review exception"}
        </button>
      </div>

      {/* Three-column evaluation workspace */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "1rem",
        }}
      >
        <div style={{ background: "#FFFFFF", border: "1px solid #CFD9D3", borderRadius: 9, padding: "1.1rem", display: "grid", gap: "0.5rem" }}>
          <strong style={{ fontSize: "0.875rem", color: "#176B61" }}>1. Representative test cases</strong>
          {["CASE-01 · Exact three-way PO match", "CASE-02 · Partial delivery split", "CASE-03 · +2.8% freight variance"].map((t, i) => (
            <div key={t} style={{ padding: "0.48rem 0.65rem", borderRadius: 5, background: i === 2 ? "#F5EDE0" : "#F7F9F8", fontSize: "0.8125rem", fontWeight: 600, color: i === 2 ? "#7B5624" : "#102F29" }}>
              {t}
            </div>
          ))}
        </div>

        <div style={{ background: "#FFFFFF", border: "1px solid #CFD9D3", borderRadius: 9, padding: "1.1rem", display: "grid", gap: "0.5rem" }}>
          <strong style={{ fontSize: "0.875rem", color: "#176B61" }}>2. Expected vs. observed outcomes</strong>
          <div style={{ fontSize: "0.875rem", color: "#102F29" }}>
            <strong>142 / 144 matched expected business rules.</strong>
          </div>
          <p style={{ margin: 0, fontSize: "0.8125rem", color: "#52645A" }}>
            Two exceptions exceeding the 2.0% freight threshold paused accurately prior to ERP ledger write.
          </p>
        </div>

        <div style={{ background: "#FFFFFF", border: "1.5px solid #BD9254", borderRadius: 9, padding: "1.1rem", display: "grid", gap: "0.55rem" }}>
          <strong style={{ fontSize: "0.875rem", color: "#7B5624" }}>3. Exception requiring review</strong>
          <div style={{ fontSize: "0.875rem", color: "#102F29", fontWeight: 650 }}>
            INV-4082 · Surcharge +2.8% vs 2.0% ceiling
          </div>
          <div style={{ fontSize: "0.8125rem", color: "#52645A" }}>
            Status:{" "}
            {decision === "pending"
              ? "Paused for local review"
              : decision === "approved"
                ? "Approved in local review"
                : "Returned to vendor in local example"}
          </div>
        </div>
      </div>

      {inspectOpen && (
        <div
          style={{
            background: "#F7F9F8",
            border: "1.5px solid #176B61",
            borderRadius: 10,
            padding: "1.15rem",
            display: "grid",
            gap: "0.75rem",
          }}
        >
          <strong style={{ color: "#102F29" }}>Exception Inspector · CASE-03 (Local Example State)</strong>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.75rem", fontSize: "0.875rem" }}>
            <div><strong>Applicable rule:</strong> Hold freight &gt; 2.0% above PO schedule</div>
            <div><strong>Observed result:</strong> +2.8% surcharge detected on carrier line</div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
            <button type="button" className="ek-seg-btn ek-seg-btn--light" onClick={() => setDecision("approved")}>
              <CheckCircle2 size={15} aria-hidden="true" /> Approve local override
            </button>
            <button type="button" className="ek-seg-btn ek-seg-btn--light" onClick={() => setDecision("returned")}>
              Return exception to sender
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
