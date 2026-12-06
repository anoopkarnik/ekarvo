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

        {/* Distinct Interface Layout Right Stage (~980px, >=80% filled with rich operational records) */}
        <div
          key={selectedId}
          style={{
            background: "#FFFFFF",
            color: "#102F29",
            borderRadius: 12,
            border: "1px solid #355C53",
            padding: "1.35rem 1.45rem",
            minHeight: 490,
            display: "grid",
            gridTemplateRows: "auto 1fr auto",
            gap: "1rem",
            animation: "ek-pulse-slide-in 320ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", borderBottom: "1px solid #E2EAE5", paddingBottom: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
              <strong style={{ fontSize: "1.0625rem" }}>{cur.name}</strong>
              <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>
                · Representative operational workspace
              </span>
            </div>
            <span
              style={{
                fontSize: "0.8125rem",
                fontWeight: 650,
                padding: "0.24rem 0.65rem",
                borderRadius: 5,
                background: cur.id === "healthcare" ? "#E2F2EB" : "#EEF3EF",
                color: cur.id === "healthcare" ? "#102F29" : "#3E5248",
              }}
            >
              {cur.tag}
            </span>
          </div>

          {selectedId === "healthcare" && (
            <div style={{ display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: "1rem", alignItems: "stretch" }} className="ek-split-2">
              <div style={{ padding: "1rem", borderRadius: 9, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.75rem", alignContent: "start" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #E2EAE5", paddingBottom: "0.5rem" }}>
                  <strong style={{ fontSize: "0.9375rem", color: "#102F29" }}>Denied Claim · #CLM-408</strong>
                  <span style={{ fontSize: "0.78rem", color: "#176B61", fontWeight: 700 }}>Payer Portal Linked</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.55rem", fontSize: "0.8125rem" }}>
                  <div style={{ padding: "0.55rem", background: "#FFFFFF", borderRadius: 6, border: "1px solid #E2EAE5" }}>
                    <span style={{ color: "#52645A", display: "block" }}>Denial Reason</span>
                    <strong>CARC 16 · Missing secondary info</strong>
                  </div>
                  <div style={{ padding: "0.55rem", background: "#FFFFFF", borderRadius: 6, border: "1px solid #E2EAE5" }}>
                    <span style={{ color: "#52645A", display: "block" }}>Billed Amount</span>
                    <strong>$1,240.00 · Filing Safe</strong>
                  </div>
                </div>
                <div style={{ padding: "0.65rem 0.75rem", borderRadius: 6, background: "#FFFFFF", border: "1px solid #DCE5DF", display: "grid", gap: "0.35rem", fontSize: "0.8125rem" }}>
                  <strong style={{ color: "#176B61" }}>SOP Check · Payer Denial v2.3</strong>
                  <span>• Verified primary EOB timestamp &amp; coordination-of-benefits code</span>
                  <span>• Retrieved secondary subscriber addendum via authorized feed</span>
                  <span>• Pre-filled payer resubmission packet for clinical lead review</span>
                </div>
              </div>
              <div style={{ display: "grid", gap: "0.75rem", alignContent: "start" }}>
                <div style={{ padding: "0.9rem 1rem", borderRadius: 9, background: "#FFFFFF", border: "1px solid #DCE5DF", display: "grid", gap: "0.55rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8125rem" }}>
                    <strong>17:00 Cutoff Recovery Queue (476 claims)</strong>
                    <span style={{ color: "#0E796E", fontWeight: 700 }}>103.6% donor safe</span>
                  </div>
                  {[
                    { id: "#CLM-408", desc: "CARC 16 · Secondary COB", state: "Ready for release" },
                    { id: "#CLM-409", desc: "CARC 97 · Bundled procedure", state: "Matched cleanly" },
                    { id: "#CLM-410", desc: "CARC 29 · Ambiguous filing date", state: "Held for lead" },
                    { id: "#CLM-411", desc: "CARC 16 · Coordination addendum", state: "Matched cleanly" },
                  ].map((r, i) => (
                    <div key={r.id} style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", padding: "0.42rem 0.6rem", borderRadius: 5, background: i === 2 ? "#F5EDE0" : "#F6F8F7", border: `1px solid ${i === 2 ? "#BD9254" : "#E1E9E3"}`, fontSize: "0.78rem" }}>
                      <span><strong>{r.id}</strong> · {r.desc}</span>
                      <span style={{ color: i === 2 ? "#7B5624" : "#0E796E", fontWeight: 650 }}>{r.state}</span>
                    </div>
                  ))}
                </div>
                <div style={{ padding: "0.75rem 0.9rem", borderRadius: 8, background: "#EAF4EF", border: "1px solid #176B61", fontSize: "0.8125rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span><strong>474 verified</strong> · 2 ambiguous CARC items held</span>
                  <strong style={{ color: "#176B61" }}>EOB archived</strong>
                </div>
              </div>
            </div>
          )}

          {selectedId === "finance" && (
            <div style={{ display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: "1rem", alignItems: "stretch" }} className="ek-split-2">
              <div style={{ border: "1px solid #DCE5DF", borderRadius: 9, overflow: "hidden", display: "grid", alignContent: "start" }}>
                <div style={{ padding: "0.65rem 0.9rem", background: "#F6F8F7", borderBottom: "1px solid #DCE5DF", display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
                  <strong>Three-Way Match Ledger · #INV-4082</strong>
                  <span style={{ color: "#176B61", fontWeight: 650 }}>PO #PO-8841</span>
                </div>
                <div style={{ padding: "0.85rem 0.9rem", display: "grid", gap: "0.55rem", fontSize: "0.8125rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "0.42rem 0.6rem", background: "#EAF4EF", borderRadius: 5 }}>
                    <span>Logistics clearing (80 u @ ₹1,000)</span>
                    <strong>₹80,000</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "0.42rem 0.6rem", background: "#EAF4EF", borderRadius: 5 }}>
                    <span>Cold chain handling (40 u @ ₹1,562.50)</span>
                    <strong>₹62,500</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "0.42rem 0.6rem", borderBottom: "1px dashed #CBD7CF" }}>
                    <span style={{ color: "#52645A" }}>Verified base subtotal (120 units)</span>
                    <strong>₹1,42,500</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "0.48rem 0.6rem", background: "#F5EDE0", border: "1px solid #BD9254", borderRadius: 5, color: "#7B5624", fontWeight: 650 }}>
                    <span>Expedited freight surcharge (+2.8%)</span>
                    <span>₹3,990</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "0.3rem 0.6rem", fontSize: "0.9rem" }}>
                    <strong>Invoice Total</strong>
                    <strong>₹1,46,490</strong>
                  </div>
                </div>
              </div>
              <div style={{ display: "grid", gap: "0.75rem", alignContent: "start" }}>
                <div style={{ padding: "0.95rem 1rem", borderRadius: 9, background: "#F5EDE0", border: "1px solid #BD9254", fontSize: "0.8125rem", display: "grid", gap: "0.4rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "#7B5624" }}>
                    <ShieldAlert size={16} aria-hidden="true" />
                    <strong>Controller Hold Gate · Policy v4.1</strong>
                  </div>
                  <span style={{ color: "#102F29" }}>Freight surcharge (+2.8%) exceeds 2.0% tolerance. Voucher posting paused cleanly for Financial Controller approval.</span>
                </div>
                <div style={{ padding: "0.9rem 1rem", borderRadius: 9, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.45rem", fontSize: "0.8125rem" }}>
                  <strong>Month-End Close Batch (Northstar Finance)</strong>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Standard 3-way matches posted</span>
                    <strong style={{ color: "#0E796E" }}>118 invoices</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Held on freight tolerance ceiling</span>
                    <strong style={{ color: "#7B5624" }}>2 invoices</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedId === "insurance" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", alignItems: "stretch" }} className="ek-split-2">
              <div style={{ padding: "1rem", borderRadius: 9, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.65rem", alignContent: "start", fontSize: "0.8125rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #E2EAE5", paddingBottom: "0.5rem" }}>
                  <strong style={{ fontSize: "0.9375rem" }}>Policy Endorsement · #END-304</strong>
                  <span style={{ color: "#176B61", fontWeight: 700 }}>Cargo &amp; Transit</span>
                </div>
                <div style={{ display: "grid", gap: "0.4rem" }}>
                  <div style={{ padding: "0.5rem 0.65rem", background: "#FFFFFF", borderRadius: 6, border: "1px solid #E2EAE5" }}>
                    <strong>Mandatory KYC &amp; Sanction Screening:</strong> Passed cleanly against master registry
                  </div>
                  <div style={{ padding: "0.5rem 0.65rem", background: "#FFFFFF", borderRadius: 6, border: "1px solid #E2EAE5" }}>
                    <strong>Exclusion Clauses:</strong> Regional Cold-Chain Rider #R-19 verified
                  </div>
                  <div style={{ padding: "0.5rem 0.65rem", background: "#F5EDE0", borderRadius: 6, border: "1px solid #BD9254", color: "#7B5624", fontWeight: 650 }}>
                    Requested sub-limit (+$1.8M) exceeds $1.0M desk delegation
                  </div>
                </div>
              </div>
              <div style={{ display: "grid", gap: "0.75rem", alignContent: "start", fontSize: "0.8125rem" }}>
                <div style={{ padding: "1rem", borderRadius: 9, background: "#EAF4EF", border: "1px solid #176B61", display: "grid", gap: "0.45rem" }}>
                  <strong style={{ fontSize: "0.9375rem", color: "#102F29" }}>Underwriter Authority Hold</strong>
                  <span>Pre-checked exclusion schedule and loss-run history assembled; issuance gated pending licensed underwriter signature.</span>
                </div>
                <div style={{ padding: "0.9rem 1rem", borderRadius: 9, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.4rem" }}>
                  <strong>Desk Workload · Endorsements Due Today</strong>
                  <span>194 standard riders cleared · 4 limit exceptions routed to senior authority</span>
                </div>
              </div>
            </div>
          )}

          {selectedId === "customer" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", alignItems: "stretch" }} className="ek-split-2">
              <div style={{ padding: "1rem", borderRadius: 9, background: "#0D2622", color: "#F3F1EB", display: "grid", gap: "0.65rem", alignContent: "start", fontSize: "0.8125rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(185,220,206,0.2)", paddingBottom: "0.5rem" }}>
                  <strong style={{ color: "#B9DCCE", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <MessageSquare size={15} aria-hidden="true" /> Live Customer Inquiry · #CX-310
                  </strong>
                  <span style={{ color: "#8FE2C4", fontWeight: 650 }}>SLA 04m 18s</span>
                </div>
                <div style={{ padding: "0.6rem 0.75rem", borderRadius: 6, background: "rgba(255,255,255,0.06)" }}>
                  “Two identical September charges appeared after plan change.”
                </div>
                <div style={{ display: "grid", gap: "0.35rem", color: "#CBE0D6" }}>
                  <div>• Sep 02 · Txn #8810 · ₹4,200 (Posted)</div>
                  <div>• Sep 02 · Txn #8811 · ₹4,200 (Duplicate detected)</div>
                </div>
              </div>
              <div style={{ display: "grid", gap: "0.75rem", alignContent: "start", fontSize: "0.8125rem" }}>
                <div style={{ padding: "1rem", borderRadius: 9, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.45rem" }}>
                  <strong style={{ fontSize: "0.9375rem" }}>Prepared Credit Resolution · #CR-819</strong>
                  <span style={{ color: "#52645A" }}>Billing ledger confirmed duplicate capture #8811 (`₹4,200`). Customer notification draft and refund instruction prepared.</span>
                </div>
                <div style={{ padding: "0.85rem 1rem", borderRadius: 8, background: "#EAF4EF", border: "1px solid #176B61", color: "#102F29", fontWeight: 600 }}>
                  Operator approval gate: One click releases ₹4,200 Tier-2 credit note into CRM &amp; gateway.
                </div>
              </div>
            </div>
          )}

          {selectedId === "procurement" && (
            <div style={{ display: "grid", gridTemplateColumns: "1.15fr 0.85fr", gap: "1rem", alignItems: "stretch" }} className="ek-split-2">
              <div style={{ border: "1px solid #DCE5DF", borderRadius: 9, overflow: "hidden", display: "grid", alignContent: "start" }}>
                <div style={{ padding: "0.65rem 0.9rem", background: "#F6F8F7", borderBottom: "1px solid #DCE5DF", fontSize: "0.875rem", fontWeight: 700 }}>
                  Purchase Order #607 · Normalized Supplier Quote Matrix
                </div>
                <div style={{ padding: "0.8rem 0.9rem", display: "grid", gap: "0.45rem", fontSize: "0.8125rem" }}>
                  {[
                    { s: "Apex Industrial", total: "₹48,20,000", terms: "Net 45 · 24 mo warranty", pick: "Recommended" },
                    { s: "Bharat Thermal", total: "₹49,00,000", terms: "Net 30 · 18 mo warranty", pick: "Clause delta" },
                    { s: "Eastern Cold", total: "₹51,40,000", terms: "Net 60 · 12 mo warranty", pick: "Above target" },
                  ].map((q, idx) => (
                    <div key={q.s} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", padding: "0.55rem 0.7rem", borderRadius: 6, background: idx === 0 ? "#EAF4EF" : "#F7F9F8", border: `1px solid ${idx === 0 ? "#176B61" : "#E1E9E3"}` }}>
                      <div>
                        <strong style={{ display: "block" }}>{q.s}</strong>
                        <span style={{ color: "#52645A" }}>{q.terms}</span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <strong style={{ display: "block" }}>{q.total}</strong>
                        <span style={{ color: idx === 0 ? "#176B61" : "#7B5624", fontWeight: 650 }}>{q.pick}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: "grid", gap: "0.75rem", alignContent: "start", fontSize: "0.8125rem" }}>
                <div style={{ padding: "0.95rem 1rem", borderRadius: 9, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.4rem" }}>
                  <strong>Commercial MSA Deviations</strong>
                  <span style={{ color: "#52645A" }}>Warranty indemnification cap aligned against master supply agreement §8.4.</span>
                </div>
                <div style={{ padding: "0.95rem 1rem", borderRadius: 9, background: "#EAF4EF", border: "1px solid #176B61", display: "grid", gap: "0.4rem" }}>
                  <strong>Committee Sign-off Package</strong>
                  <span>Single-source justification &amp; normalized bid comparison ready for committee sign-off.</span>
                </div>
              </div>
            </div>
          )}

          {selectedId === "knowledge" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", alignItems: "stretch" }} className="ek-split-2">
              <div style={{ padding: "1rem", borderRadius: 9, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.6rem", alignContent: "start", fontSize: "0.8125rem" }}>
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#176B61", fontSize: "0.9375rem" }}>
                  <FileText size={16} aria-hidden="true" /> Primary Source Corpus (14 Filings)
                </strong>
                {[
                  { src: "Annual Report · p. 42", detail: "Segment margin schedule reconciled to statutory accounts" },
                  { src: "Board Disclosure · §3.4", detail: "Related-party threshold updated to ₹50 Cr ceiling" },
                  { src: "Tax Schedule · Annex B", detail: "Deferred tax treatment cited with exact clause match" },
                ].map((c) => (
                  <div key={c.src} style={{ padding: "0.52rem 0.65rem", background: "#FFFFFF", borderRadius: 6, border: "1px solid #E1E9E3" }}>
                    <strong style={{ display: "block", color: "#102F29" }}>{c.src}</strong>
                    <span style={{ color: "#52645A" }}>{c.detail}</span>
                  </div>
                ))}
              </div>
              <div style={{ display: "grid", gap: "0.75rem", alignContent: "start", fontSize: "0.8125rem" }}>
                <div style={{ padding: "1rem", borderRadius: 9, background: "#EAF4EF", border: "1px solid #176B61", display: "grid", gap: "0.45rem" }}>
                  <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#102F29", fontSize: "0.9375rem" }}>
                    <CheckCircle2 size={16} color="#176B61" aria-hidden="true" /> Source-Grounded Brief
                  </strong>
                  <span>Every figure linked cleanly back to primary filing page numbers and clause dates.</span>
                </div>
                <div style={{ padding: "0.95rem 1rem", borderRadius: 9, background: "#F5EDE0", border: "1px solid #BD9254", color: "#7B5624", display: "grid", gap: "0.35rem" }}>
                  <strong>1 Policy Conflict Flagged</strong>
                  <span style={{ color: "#102F29" }}>Held for senior analyst verification before client distribution.</span>
                </div>
              </div>
            </div>
          )}

          <div style={{ borderTop: "1px solid #E2EAE5", paddingTop: "0.65rem", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", fontSize: "0.78rem", color: "#52645A" }}>
            <span>Governed SOP + system connections + approval holds unified across shared operations</span>
            <strong style={{ color: "#176B61" }}>Zero silent assumptions</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
