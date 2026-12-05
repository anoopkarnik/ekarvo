import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { MarketingShell } from "@/components/landing/ekarvo/marketing/MarketingShell";
import {
  PulseDecisionPreview,
  PulseSuiteExplorer,
} from "@/components/landing/ekarvo/products/PulseInteractiveExplorer";

const title = "Ekarvo Pulse — Operating Intelligence";
const seo = createSeoMetadata({
  title,
  description:
    "Anticipate operational risk, manage hybrid workforce capacity across seven connected suites, and link shift decisions directly to contract margin.",
  pathname: "/landing/products/operations-os",
});

export const metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

const ROLE_PERSPECTIVES = [
  {
    role: "Account & Practice Leadership",
    decision:
      "Detect SLA exposure weeks before invoice close and compare concession cost against cross-account buffer deployment.",
    outcome: "Protected account margin and zero end-of-month penalty surprises.",
  },
  {
    role: "Operations Leaders",
    decision:
      "Balance accredited supply across queues with overlap-safe leave deductions and verified handover thresholds.",
    outcome: "Reliable cutoff adherence without blanket emergency overtime.",
  },
  {
    role: "Senior Operators",
    decision:
      "Dispatch priority batches, isolate defect causes, and route targeted skill coaching where throughput diverges.",
    outcome: "Higher first-pass yield and structured escalation ownership.",
  },
  {
    role: "Operators",
    decision:
      "Operate with unambiguous queue assignments, visible quality standards, and transparent leave/shift scheduling.",
    outcome: "Less queue churn and fairer workload distribution without intrusive surveillance.",
  },
] as const;

export default function PulseProductPage() {
  return (
    <MarketingShell active="Products">
      {/* HERO — CURATED PORTFOLIO & CAPACITY INTERFACE EXCERPT */}
      <section className="ek-band ek-band--hero">
        <div className="container">
          <div className="ek-grid-12" style={{ alignItems: "center" }}>
            <div className="ek-span-5">
              <p className="ek-spec-label" style={{ margin: "0 0 0.9rem" }}>
                EKARVO PULSE
              </p>
              <h1 style={{ marginBottom: "1.25rem" }}>
                See service risk and unit economics before cutoffs slip.
              </h1>
              <p className="lead" style={{ marginBottom: "1.75rem" }}>
                Pulse models hybrid workforce capacity, accredited skills,
                leave collisions, quality leakage, and commercial exposure across
                seven connected suites.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                <Link className="button" href="/landing/contact?product=operations-os&intent=demo">
                  Request a Pulse walkthrough <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <a className="button secondary" href="#seven-suites">
                  Explore seven suites <ArrowRight size={16} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="ek-span-7">
              <div
                className="ek-panel"
                aria-label="Sanitized Pulse Portfolio Risk & Capacity Excerpt"
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid var(--ek-rule)",
                    paddingBottom: "0.85rem",
                    marginBottom: "1rem",
                  }}
                >
                  <div>
                    <div className="ek-spec-label">PULSE · PORTFOLIO &amp; CAPACITY EXCERPT</div>
                    <strong style={{ color: "#121619", fontSize: "0.96rem" }}>
                      Multi-Center Practice · 16-Week Exposure Horizon
                    </strong>
                  </div>
                  <span style={{ fontSize: "0.76rem", color: "#444c54" }}>Sanitized public view</span>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                    gap: "0.85rem",
                    marginBottom: "1rem",
                  }}
                >
                  {[
                    ["Practices at Risk", "2 of 8", "14-day cutoff window"],
                    ["Overlap-Safe Leave", "214 hrs", "+64h recovered vs unmerged leave"],
                    ["Net Delivery Margin", "26.8%", "+140 bps post-rebalance"],
                  ].map(([k, v, n]) => (
                    <div
                      key={k}
                      style={{
                        background: "#f7f6f2",
                        border: "1px solid var(--ek-rule)",
                        borderRadius: "6px",
                        padding: "0.8rem",
                      }}
                    >
                      <div style={{ fontSize: "0.74rem", color: "#444c54" }}>{k}</div>
                      <div className="ek-tabular" style={{ fontSize: "1.2rem", fontWeight: 600, color: "#121619" }}>
                        {v}
                      </div>
                      <div style={{ fontSize: "0.74rem", color: "#0f5c57" }}>{n}</div>
                    </div>
                  ))}
                </div>

                {[
                  ["Telecom Billing Dispute Desk", "Demand 14,620 · Supply 1,180h", "-142h gap"],
                  ["Benefit Appeals · Tier 2", "Demand 8,340 · Supply 796h", "+44h buffer"],
                  ["F&A Month-End Close", "Demand 6,950 · Supply 640h", "99.3% SLA"],
                ].map(([q, metrics, badge]) => (
                  <div className="ek-ledger-row" key={q}>
                    <div>
                      <div style={{ fontWeight: 600, color: "#121619", fontSize: "0.92rem" }}>{q}</div>
                      <div className="ek-tabular" style={{ fontSize: "0.82rem", color: "#444c54" }}>{metrics}</div>
                    </div>
                    <span className="ek-tabular" style={{ fontWeight: 600, fontSize: "0.86rem", color: "#121619" }}>
                      {badge}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SEVEN CONNECTED SUITES */}
      <section className="ek-band ek-band--stone" id="seven-suites">
        <div className="container">
          <div style={{ maxWidth: "46rem", marginBottom: "2.25rem" }}>
            <h2 style={{ marginBottom: "0.75rem" }}>
              Seven capability suites linked across one shared operating truth.
            </h2>
            <p style={{ margin: 0 }}>
              Every capacity edit immediately updates staffing feasibility, quality
              readiness, and contract economics—replacing manual reconciliation across spreadsheets.
            </p>
          </div>
          <PulseSuiteExplorer />
        </div>
      </section>

      {/* ROLE-BASED VALUE */}
      <section className="ek-band">
        <div className="container">
          <div style={{ maxWidth: "44rem", marginBottom: "2.25rem" }}>
            <h2 style={{ marginBottom: "0.75rem" }}>
              One operating intelligence, scoped to the decisions each role owns.
            </h2>
            <p style={{ margin: 0 }}>
              Financial close authority and independent outcome verification remain
              separated by role grant inside Pulse workspaces.
            </p>
          </div>

          <div style={{ borderTop: "1px solid var(--ek-rule)" }}>
            {ROLE_PERSPECTIVES.map((item) => (
              <div
                key={item.role}
                className="ek-grid-12"
                style={{
                  paddingBlock: "1.5rem",
                  borderBottom: "1px solid var(--ek-rule)",
                  alignItems: "start",
                  gap: "1.5rem",
                }}
              >
                <div className="ek-span-4">
                  <h3 style={{ fontSize: "1.12rem" }}>{item.role}</h3>
                </div>
                <div className="ek-span-5">
                  <p style={{ margin: 0, fontSize: "0.95rem" }}>{item.decision}</p>
                </div>
                <div className="ek-span-4" style={{ gridColumn: "span 3" }}>
                  <p style={{ margin: 0, fontSize: "0.9rem", color: "#0f5c57", fontWeight: 500 }}>
                    {item.outcome}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SIGNATURE DECISION PREVIEW */}
      <section className="ek-band ek-band--obsidian" style={{ borderBottom: 0 }}>
        <div className="container">
          <div className="ek-grid-12" style={{ marginBottom: "2rem", alignItems: "end" }}>
            <div className="ek-span-8">
              <h2 style={{ marginBottom: "0.65rem" }}>
                Walk through an operational decision from signal to independent verification.
              </h2>
              <p style={{ margin: 0 }}>
                Sanitized public excerpt. Interactive multi-account scenarios and
                controller close ledgers are demonstrated in private Experience Studio sessions.
              </p>
            </div>
            <div className="ek-span-4" style={{ display: "flex", justifyContent: "flex-start" }}>
              <Link className="button" href="/landing/contact?product=operations-os&intent=demo">
                Book a private session <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <PulseDecisionPreview />
        </div>
      </section>
    </MarketingShell>
  );
}
