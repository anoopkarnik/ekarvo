import React from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { MarketingShell } from "@/components/landing/ekarvo/marketing/MarketingShell";
import { ApproachLifecycleInteractive } from "@/components/landing/ekarvo/products/ApproachLifecycleInteractive";

const title = "Our approach — Ekarvo";
const seo = createSeoMetadata({
  title,
  description:
    "How Ekarvo replaces brittle task automation with captured expertise, reliable execution selection, human authority, and empirical verification.",
  pathname: "/landing/approach",
});

export const metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

export default function ApproachPage() {
  return (
    <MarketingShell active="Approach">
      {/* EDITORIAL HERO + SIDE-BY-SIDE COMPARISON */}
      <section className="ek-band ek-band--hero" style={{ paddingBlock: "3.25rem 4rem" }}>
        <div className="container">
          <div className="ek-grid-12" style={{ marginBottom: "2.25rem", alignItems: "start" }}>
            <div className="ek-span-7">
              <h1>
                Done is more than a status. Execution needs authority and proof.
              </h1>
            </div>
            <div className="ek-span-5" style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "1.15rem" }}>
              <p className="lead" style={{ margin: 0 }}>
                Enterprise service delivery breaks down when business judgment is
                rebuilt separately inside every queue, script, and tool. Ekarvo
                captures operating expertise once and governs how work runs to verified completion.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                <a className="button" href="#operating-lifecycle">
                  Inspect operating lifecycle <ArrowRight size={16} aria-hidden="true" />
                </a>
                <Link className="button secondary" href="/landing/trust">
                  Review Trust Center <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <div className="ek-grid-12" style={{ gap: "1.5rem", alignItems: "stretch" }}>
            <div className="ek-span-6">
              <div
                className="ek-panel"
                style={{
                  height: "100%",
                  background: "#eeece5",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div className="ek-spec-label" style={{ color: "#444c54", marginBottom: "0.55rem" }}>
                    THE CONVENTIONAL APPROACH
                  </div>
                  <h2 style={{ fontSize: "1.4rem", marginBottom: "1rem" }}>
                    Fragmented scripts and duplicated context.
                  </h2>
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.65rem" }}>
                  {[
                    "Teams rebuild automations independently for individual tasks",
                    "SLA logic, exception rules, and staffing assumptions drift across spreadsheets",
                    "Unclear handoffs blur who approved spend versus who checks completion",
                  ].map((item) => (
                    <li
                      key={item}
                      style={{
                        borderTop: "1px solid var(--ek-rule)",
                        paddingTop: "0.65rem",
                        fontSize: "0.94rem",
                        color: "#444c54",
                        minHeight: "3.1rem",
                      }}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="ek-span-6">
              <div
                className="ek-panel"
                style={{
                  height: "100%",
                  borderColor: "#0f5c57",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div className="ek-spec-label" style={{ marginBottom: "0.55rem" }}>
                    THE EKARVO APPROACH
                  </div>
                  <h2 style={{ fontSize: "1.4rem", marginBottom: "1rem" }}>
                    Reusable expertise inside one accountable loop.
                  </h2>
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.65rem" }}>
                  {[
                    "Capture procedures and policy boundaries once across queues and systems",
                    "Deterministic calculations govern capacity, leave overlap, and financials",
                    "Humans retain explicit authorization while receipts prove business closure",
                  ].map((item) => (
                    <li
                      key={item}
                      style={{
                        borderTop: "1px solid var(--ek-rule)",
                        paddingTop: "0.65rem",
                        fontSize: "0.94rem",
                        color: "#121619",
                        fontWeight: 500,
                        minHeight: "3.1rem",
                      }}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE OPERATING LIFECYCLE */}
      <section className="ek-band ek-band--obsidian" id="operating-lifecycle">
        <div className="container">
          <div style={{ maxWidth: "46rem", marginBottom: "2.25rem" }}>
            <h2 style={{ marginBottom: "0.75rem" }}>
              Detect → Understand → Decide → Execute → Verify → Learn.
            </h2>
            <p style={{ margin: 0 }}>
              Every stage assigns responsibility transparently between deterministic code,
              contextual reasoning, and human decision owners.
            </p>
          </div>
          <ApproachLifecycleInteractive />
        </div>
      </section>

      {/* CONTROL PRINCIPLES & EXAMPLE CONTRACT */}
      <section className="ek-band ek-band--white" id="outcome-contract" style={{ borderBottom: 0 }}>
        <div className="container">
          <div className="ek-grid-12" style={{ alignItems: "start" }}>
            <div className="ek-span-5">
              <h2 style={{ marginBottom: "1rem" }}>
                Make the distinction that protects margin and auditability.
              </h2>
              <p style={{ marginBottom: "1.5rem" }}>
                An approved plan is not a measured improvement. An executed job
                is not a verified outcome. Keeping execution boundaries explicit
                lets teams delegate routine volume safely.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "center" }}>
                <Link className="button" href="/landing/contact?intent=demo">
                  Request private walkthrough <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <a className="product-link" href="/downloads/outcome-contract.txt" download>
                  Download contract structure <ArrowDown size={16} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="ek-span-7">
              <div style={{ borderTop: "1px solid var(--ek-rule)" }}>
                {[
                  ["Deterministic computation stays deterministic", "Arrival math, merged leave intervals, shift capacity, and margin formulas never rely on probabilistic LLM guesses."],
                  ["AI handles ambiguity inside hard bounds", "Document parsing, intake clustering, and recommendation framing operate within defined ceilings."],
                  ["Human judgment holds authority at risk gates", "Staff reallocations, overtime costs, and unmatched exceptions pause for named owners."],
                  ["Verification requires external evidence", "An owner or approver cannot self-certify completion; independent validation closes the loop."],
                ].map(([head, detail]) => (
                  <div
                    key={head}
                    style={{
                      paddingBlock: "1.25rem",
                      borderBottom: "1px solid var(--ek-rule)",
                      display: "grid",
                      gap: "0.35rem",
                    }}
                  >
                    <h3>{head}</h3>
                    <p style={{ margin: 0, fontSize: "0.95rem" }}>{detail}</p>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: "1.5rem" }}>
                <Link className="product-link" href="/landing/trust">
                  Review security &amp; trust controls <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
