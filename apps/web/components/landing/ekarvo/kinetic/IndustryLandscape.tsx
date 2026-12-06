"use client";

import { useState } from "react";
import { CheckCircle2, FileText, MessageSquare, ShieldAlert } from "lucide-react";

type DomainId =
  | "healthcare"
  | "finance"
  | "insurance"
  | "customer"
  | "procurement"
  | "knowledge";

const DOMAINS: readonly { id: DomainId; name: string; tag: string }[] = [
  { id: "healthcare", name: "Healthcare operations", tag: "Primary focus example" },
  { id: "finance", name: "Finance and accounting", tag: "Potential application" },
  { id: "insurance", name: "Insurance", tag: "Potential application" },
  { id: "customer", name: "Customer operations", tag: "Potential application" },
  { id: "procurement", name: "Procurement", tag: "Potential application" },
  { id: "knowledge", name: "Knowledge operations", tag: "Potential application" },
] as const;

export function IndustryLandscape() {
  const [selectedId, setSelectedId] = useState<DomainId>("healthcare");
  const cur = DOMAINS.find((d) => d.id === selectedId) ?? DOMAINS[0]!;

  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      <div>
        <h2 style={{ marginBottom: "0.5rem" }}>One platform. Different kinds of work.</h2>
        <p style={{ margin: 0, color: "#CBE0D6", maxWidth: "46ch" }}>
          Each operational function pairs domain-specific interfaces and controls with shared enterprise visibility.
        </p>
      </div>

      {/* Left 260px vertical navigation + Right 980px distinct interface layout per domain */}
      <div
        className="ek-domain-split"
        style={{
          display: "grid",
          gridTemplateColumns: "260px minmax(0, 1fr)",
          gap: "1.5rem",
          alignItems: "start",
        }}
      >
        <div role="tablist" aria-label="Select functional domain" style={{ display: "grid", gap: "0.4rem" }}>
          {DOMAINS.map((d) => {
            const active = d.id === selectedId;
            return (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedId(d.id)}
                style={{
                  minHeight: 46,
                  padding: "0.65rem 0.9rem",
                  borderRadius: 7,
                  border: `1px solid ${active ? "#B9DCCE" : "rgba(185, 220, 206, 0.22)"}`,
                  background: active ? "#B9DCCE" : "rgba(255, 255, 255, 0.04)",
                  color: active ? "#0D2622" : "#F3F1EB",
                  textAlign: "left",
                  fontSize: "0.9375rem",
                  fontWeight: active ? 650 : 500,
                  cursor: "pointer",
                }}
              >
                {d.name}
              </button>
            );
          })}
        </div>

        {/* Distinct Interface Layout Right Stage (~980px) */}
        <div
          key={selectedId}
          style={{
            background: "#FFFFFF",
            color: "#102F29",
            borderRadius: 11,
            border: "1px solid #355C53",
            padding: "1.4rem",
            minHeight: 360,
            display: "grid",
            gap: "1.1rem",
            alignContent: "start",
            animation: "ek-pulse-slide-in 320ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", borderBottom: "1px solid #E2EAE5", paddingBottom: "0.75rem" }}>
            <strong style={{ fontSize: "1.0625rem" }}>{cur.name}</strong>
            <span
              style={{
                fontSize: "0.8125rem",
                fontWeight: 650,
                padding: "0.2rem 0.6rem",
                borderRadius: 4,
                background: cur.id === "healthcare" ? "#E2F2EB" : "#EEF3EF",
                color: cur.id === "healthcare" ? "#102F29" : "#52645A",
              }}
            >
              {cur.tag}
            </span>
          </div>

          {selectedId === "healthcare" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.9rem" }} className="ek-split-2">
              <div style={{ padding: "0.9rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.4rem" }}>
                <strong style={{ fontSize: "0.875rem", color: "#176B61" }}>Claim Record · #CLM-408</strong>
                <span style={{ fontSize: "0.8125rem" }}>CARC Code 16 · Missing secondary info</span>
                <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>Amount: $1,240.00</span>
              </div>
              <div style={{ padding: "0.9rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.4rem" }}>
                <strong style={{ fontSize: "0.875rem", color: "#176B61" }}>Queue &amp; Service Deadline</strong>
                <span style={{ fontSize: "0.8125rem" }}>476 claims due before 17:00 cutoff</span>
                <span style={{ fontSize: "0.8125rem", fontWeight: 650, color: "#102F29" }}>Donor floor protected at 103.6%</span>
              </div>
              <div style={{ padding: "0.9rem", borderRadius: 8, background: "#EAF4EF", border: "1px solid #176B61", display: "grid", gap: "0.4rem" }}>
                <strong style={{ fontSize: "0.875rem", color: "#102F29" }}>EOB &amp; Verification Receipt</strong>
                <span style={{ fontSize: "0.8125rem" }}>Payer portal addendum verified</span>
                <span style={{ fontSize: "0.8125rem", color: "#176B61", fontWeight: 650 }}>2 CARC edge cases held for lead</span>
              </div>
            </div>
          )}

          {selectedId === "finance" && (
            <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: "1rem" }} className="ek-split-2">
              <div style={{ border: "1px solid #DCE5DF", borderRadius: 8, overflow: "hidden" }}>
                <div style={{ padding: "0.5rem 0.75rem", background: "#F6F8F7", fontSize: "0.8125rem", fontWeight: 700 }}>Three-Way Match Ledger</div>
                <div style={{ padding: "0.7rem 0.75rem", display: "grid", gap: "0.4rem", fontSize: "0.8125rem" }}>
                  <div>Invoice #INV-4082 · ₹1,42,500</div>
                  <div>PO #PO-8841 · 120 / 120 units received</div>
                  <div style={{ color: "#7B5624", fontWeight: 650 }}>Freight variance +2.8% exceeds 2.0% tolerance</div>
                </div>
              </div>
              <div style={{ padding: "0.9rem", borderRadius: 8, background: "#F5EDE0", border: "1px solid #BD9254", fontSize: "0.8125rem" }}>
                <ShieldAlert size={16} color="#7B5624" style={{ marginBottom: 4 }} />
                <strong style={{ display: "block", color: "#7B5624" }}>Controller Hold Gate</strong>
                <span>Pauses voucher posting until variance rationale is signed off by Financial Controller.</span>
              </div>
            </div>
          )}

          {selectedId === "insurance" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="ek-split-2">
              <div style={{ padding: "0.95rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.4rem", fontSize: "0.875rem" }}>
                <strong>Policy Endorsement #END-304</strong>
                <span style={{ color: "#52645A" }}>Coverage rider verification across regional underwriting rules</span>
                <span style={{ color: "#176B61", fontWeight: 650 }}>Mandatory KYC &amp; exclusion clauses matched</span>
              </div>
              <div style={{ padding: "0.95rem", borderRadius: 8, background: "#EAF4EF", border: "1px solid #176B61", display: "grid", gap: "0.4rem", fontSize: "0.875rem" }}>
                <strong>Underwriter Exception Review</strong>
                <span style={{ color: "#102F29" }}>Sub-limit modification above regional threshold held cleanly for licensed underwriter sign-off.</span>
              </div>
            </div>
          )}

          {selectedId === "customer" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="ek-split-2">
              <div style={{ padding: "0.95rem", borderRadius: 8, background: "#0D2622", color: "#F3F1EB", display: "grid", gap: "0.45rem", fontSize: "0.875rem" }}>
                <strong style={{ color: "#B9DCCE", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <MessageSquare size={15} /> Live Customer Inquiry #CX-310
                </strong>
                <span>“Two identical September charges appeared after plan change.”</span>
              </div>
              <div style={{ padding: "0.95rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.4rem", fontSize: "0.875rem" }}>
                <strong>Proposed Resolution &amp; Context</strong>
                <span style={{ color: "#52645A" }}>Account ledger confirms ₹4,200 duplicate entry; Tier-2 credit note prepared for operator confirmation.</span>
              </div>
            </div>
          )}

          {selectedId === "procurement" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.9rem" }} className="ek-split-2">
              <div style={{ padding: "0.85rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF", fontSize: "0.8125rem" }}>
                <strong>Purchase Order #607</strong>
                <p style={{ margin: "0.3rem 0 0", color: "#52645A" }}>3 supplier quotes extracted &amp; normalized on net payment terms.</p>
              </div>
              <div style={{ padding: "0.85rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF", fontSize: "0.8125rem" }}>
                <strong>Commercial Clauses</strong>
                <p style={{ margin: "0.3rem 0 0", color: "#52645A" }}>Warranty &amp; indemnification deviations flagged beside master MSA.</p>
              </div>
              <div style={{ padding: "0.85rem", borderRadius: 8, background: "#EAF4EF", border: "1px solid #176B61", fontSize: "0.8125rem" }}>
                <strong>Committee Approval</strong>
                <p style={{ margin: "0.3rem 0 0", color: "#102F29" }}>Single-source exception routed to procurement committee cleanly.</p>
              </div>
            </div>
          )}

          {selectedId === "knowledge" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="ek-split-2">
              <div style={{ padding: "0.95rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.4rem", fontSize: "0.875rem" }}>
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#176B61" }}>
                  <FileText size={15} /> Primary Source Corpus (14 Filings)
                </strong>
                <span style={{ color: "#52645A" }}>Quarterly statutory schedules and board disclosures indexed with exact page citations.</span>
              </div>
              <div style={{ padding: "0.95rem", borderRadius: 8, background: "#EAF4EF", border: "1px solid #176B61", display: "grid", gap: "0.4rem", fontSize: "0.875rem" }}>
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#102F29" }}>
                  <CheckCircle2 size={15} color="#176B61" /> Reviewed Brief Conclusion
                </strong>
                <span style={{ color: "#102F29" }}>Conflicting policy clauses flagged for senior analyst verification prior to client release.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
