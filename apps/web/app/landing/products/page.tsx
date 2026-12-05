import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { MarketingShell } from "@/components/landing/ekarvo/marketing/MarketingShell";
import { TwoEnvironmentSchematic } from "@/components/landing/ekarvo/products/TwoEnvironmentSchematic";
import {
  CapabilityLandscape,
  DisruptionWalkthrough,
} from "@/components/landing/ekarvo/products/ProductsExperienceSections";

const title = "Products — Ekarvo";
const seo = createSeoMetadata({
  title,
  description:
    "The operating intelligence and execution layer for enterprise work. Ekarvo Pulse and Ekarvo Drive turn enterprise expertise into governed outcomes.",
  pathname: "/landing/products",
});

export const metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

const ADOPTION_STEPS = [
  {
    step: "01",
    title: "Start with one constrained operation",
    body: "Select a delivery practice, shared-services queue, or commercial SLA commitment where rework or staffing volatility erodes margin.",
  },
  {
    step: "02",
    title: "Connect existing records of truth",
    body: "Ingest intake receipts, roster shifts, approved leave, and billing rates without replacing ticketing tools or core ERP suites.",
  },
  {
    step: "03",
    title: "Encode expertise inside clear guardrails",
    body: "Configure reusable execution skills and duty-separated sign-offs so deterministic rules automate safely while people own edge judgment.",
  },
  {
    step: "04",
    title: "Compound across adjacent workflows",
    body: "Feed verified operational deltas back into capacity models and replicate proven expertise across additional delivery centers.",
  },
] as const;

export default function ProductsPage() {
  return (
    <MarketingShell active="Products">
      {/* SECTION 1 — EDITORIAL HERO & TWO-ENVIRONMENT SCHEMATIC */}
      <section className="ek-band ek-band--hero">
        <div className="container">
          <div className="ek-grid-12" style={{ marginBottom: "2.75rem", alignItems: "start" }}>
            <div className="ek-span-7">
              <h1>
                The operating intelligence and execution layer for enterprise work.
              </h1>
            </div>
            <div className="ek-span-5">
              <p className="lead" style={{ marginBottom: "1.5rem" }}>
                Your best operating practices should not live in spreadsheets,
                static SOPs, and the heads of a few experienced leads. Ekarvo
                connects operational decisions, reusable expertise, and
                governed execution across people, AI, and existing systems.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                <Link className="button" href="/landing/contact?intent=demo">
                  Request private walkthrough <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <a className="button secondary" href="#flagship-products">
                  Compare Pulse and Drive <ArrowRight size={16} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <TwoEnvironmentSchematic />
        </div>
      </section>

      {/* SECTION 2A — EKARVO PULSE (OPERATING INTELLIGENCE) */}
      <section className="ek-band ek-band--stone" id="flagship-products">
        <div className="container">
          <div className="ek-grid-12" style={{ alignItems: "center" }}>
            <div className="ek-span-5">
              <p className="ek-spec-label" style={{ margin: "0 0 0.75rem" }}>
                01 · EKARVO PULSE
              </p>
              <h2 style={{ marginBottom: "1.25rem" }}>
                Forecast service risk and evaluate cost before committing resources.
              </h2>
              <p style={{ marginBottom: "1rem" }}>
                BPM, BPO, and shared-services leaders often discover capacity
                shortfalls or margin erosion weeks after a shift change. Pulse
                reads queue intake, accredited staff capacity, leave overlap,
                and contract economics together.
              </p>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "1.25rem 0 1.75rem",
                  borderTop: "1px solid var(--ek-rule)",
                }}
              >
                {[
                  "Demand, accredited skill availability & deduplicated leave math",
                  "Cross-queue rebalance scenarios with donor-team SLA visibility",
                  "Separated Finance Controller close & Outcome Reviewer verification",
                ].map((line) => (
                  <li
                    key={line}
                    style={{
                      paddingBlock: "0.75rem",
                      borderBottom: "1px solid var(--ek-rule)",
                      color: "#121619",
                      fontSize: "0.95rem",
                    }}
                  >
                    {line}
                  </li>
                ))}
              </ul>
              <Link className="button" href="/landing/products/operations-os">
                Explore Ekarvo Pulse <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            {/* Sanitized Pulse Product Interface Excerpt */}
            <div className="ek-span-7">
              <div
                className="ek-panel"
                aria-label="Sanitized Ekarvo Pulse capacity and portfolio excerpt"
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid var(--ek-rule)",
                    paddingBottom: "0.9rem",
                    marginBottom: "1rem",
                  }}
                >
                  <div>
                    <div className="ek-spec-label">PULSE · PORTFOLIO &amp; CAPACITY EXCERPT</div>
                    <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#121619", marginTop: "0.2rem" }}>
                      Week 49 Commitment Horizon · Sanitized Practice View
                    </div>
                  </div>
                  <span style={{ fontSize: "0.78rem", color: "#0f5c57", fontWeight: 600 }}>
                    Synthetic Reference
                  </span>
                </div>

                {[
                  {
                    account: "Meridian Prior Auth",
                    demand: "17,850 units",
                    supply: "1,352 net hrs",
                    status: "-194h Deficit",
                    tone: "#92510a",
                  },
                  {
                    account: "Apex Claims Appeals",
                    demand: "9,400 units",
                    supply: "812 net hrs",
                    status: "+38h Reallocatable",
                    tone: "#1e7a56",
                  },
                  {
                    account: "Provider Data Ops",
                    demand: "12,110 units",
                    supply: "940 net hrs",
                    status: "99.1% Projected SLA",
                    tone: "#121619",
                  },
                ].map((row) => (
                  <div className="ek-ledger-row" key={row.account}>
                    <div>
                      <div style={{ fontWeight: 600, color: "#121619", fontSize: "0.95rem" }}>
                        {row.account}
                      </div>
                      <div className="ek-tabular" style={{ fontSize: "0.84rem", color: "#444c54" }}>
                        {row.demand} · {row.supply} (overlap-safe)
                      </div>
                    </div>
                    <div className="ek-tabular" style={{ fontWeight: 600, fontSize: "0.9rem", color: row.tone }}>
                      {row.status}
                    </div>
                  </div>
                ))}

                <div
                  style={{
                    marginTop: "1rem",
                    padding: "0.85rem 1rem",
                    background: "#e3f0eb",
                    borderRadius: "6px",
                    fontSize: "0.86rem",
                    color: "#0b3b36",
                  }}
                >
                  <strong>Intervention comparison:</strong> Reallocating 120 accredited
                  hours resolves Meridian backlog while holding Apex above 98% SLA and
                  avoiding ₹31.4L in penalty exposure.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2B — EKARVO DRIVE (GOVERNED EXECUTION) */}
      <section className="ek-band ek-band--obsidian">
        <div className="container">
          <div className="ek-grid-12" style={{ alignItems: "center" }}>
            {/* Sanitized Drive Skill-First Execution Composition */}
            <div className="ek-span-7">
              <div
                className="ek-panel"
                aria-label="Sanitized Ekarvo Drive skill-first execution flow"
              >
                <div
                  style={{
                    borderBottom: "1px solid var(--ek-obsidian-rule)",
                    paddingBottom: "0.9rem",
                    marginBottom: "1.1rem",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span className="ek-spec-label">DRIVE · SKILL-FIRST EXECUTION CONTRACT</span>
                  <span style={{ fontSize: "0.78rem", color: "#b7c4c2" }}>Governed Blueprint</span>
                </div>

                {[
                  {
                    index: "01",
                    step: "REUSABLE EXPERTISE",
                    head: "Captured SOP, exception matrix & payer rules",
                    detail: "Defined once by delivery architects; versioned independently of UI scripts.",
                  },
                  {
                    index: "02",
                    step: "CONTEXT HYDRATION",
                    head: "Live SLA state, queue rules & user authority",
                    detail: "Selects deterministic rules where settled, AI reasoning where documents vary.",
                  },
                  {
                    index: "03",
                    step: "BOUNDED DISPATCH",
                    head: "API connector -> Supervisor gate -> Desktop fallback",
                    detail: "Enforces quantitative ceilings; stops automatically upon scope drift.",
                  },
                  {
                    index: "04",
                    step: "VERIFIED OUTCOME",
                    head: "Upstream receipt required before close",
                    detail: "Missing or unmatched confirmations stay visible as owned exceptions.",
                  },
                ].map((tier) => (
                  <div className="ek-ledger-row" key={tier.step}>
                    <div>
                      <div className="ek-spec-label" style={{ fontSize: "0.68rem", marginBottom: "0.2rem" }}>
                        {tier.step}
                      </div>
                      <div style={{ fontWeight: 600, color: "#ffffff", fontSize: "0.95rem" }}>
                        {tier.head}
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "#b7c4c2" }}>{tier.detail}</div>
                    </div>
                    <span className="ek-tabular" style={{ fontWeight: 600, fontSize: "0.82rem", color: "#7ed3b2" }}>
                      {tier.index}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="ek-span-5">
              <p className="ek-spec-label" style={{ margin: "0 0 0.75rem" }}>
                02 · EKARVO DRIVE
              </p>
              <h2 style={{ marginBottom: "1.25rem" }}>
                Teach the platform how your business works. Reuse that expertise across workflows.
              </h2>
              <p style={{ marginBottom: "1rem" }}>
                Automation fails in enterprise service delivery when business
                logic is trapped inside fragile task scripts or isolated agents.
                Drive packages institutional expertise into governed skills that
                choose the right execution path per situation.
              </p>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "1.25rem 0 1.75rem",
                  borderTop: "1px solid var(--ek-obsidian-rule)",
                }}
              >
                {[
                  "Configurable skills & policy constraints applied consistently across clients",
                  "Intelligent mechanism selection: deterministic code, API, human sign-off, or AI reasoning",
                  "Exception escalation and empirical completion receipts built into every contract",
                ].map((line) => (
                  <li
                    key={line}
                    style={{
                      paddingBlock: "0.75rem",
                      borderBottom: "1px solid var(--ek-obsidian-rule)",
                      color: "#d4dedc",
                      fontSize: "0.95rem",
                    }}
                  >
                    {line}
                  </li>
                ))}
              </ul>
              <Link className="button" href="/landing/products/autonomous-execution">
                Explore Ekarvo Drive <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — INTERACTIVE OPERATIONAL DISRUPTION WALKTHROUGH */}
      <section className="ek-band ek-band--obsidian" style={{ borderTop: "1px solid var(--ek-obsidian-rule)" }}>
        <div className="container">
          <div style={{ maxWidth: "46rem", marginBottom: "2.5rem" }}>
            <h2 style={{ marginBottom: "0.9rem" }}>
              Follow an unexpected operational disruption from alert to verified recovery.
            </h2>
            <p style={{ margin: 0 }}>
              Inspect how Pulse isolates the constraint and Drive carries approved
              interventions across systems without handing blank-check autonomy to an LLM.
            </p>
          </div>
          <DisruptionWalkthrough />
        </div>
      </section>

      {/* SECTION 4 — ENTERPRISE CAPABILITIES LANDSCAPE */}
      <section className="ek-band">
        <div className="container">
          <div style={{ maxWidth: "46rem", marginBottom: "2.5rem" }}>
            <h2 style={{ marginBottom: "0.9rem" }}>
              Unified operating infrastructure across people, workflows, and channels.
            </h2>
            <p style={{ margin: 0 }}>
              Voice AI, document intelligence, accent translation, and connectors
              serve operational outcomes inside shared governance rather than as
              disconnected tools.
            </p>
          </div>
          <CapabilityLandscape />
        </div>
      </section>

      {/* SECTION 5 — PHASED ADOPTION & PRIVATE WALKTHROUGH CTA */}
      <section className="ek-band ek-band--white" style={{ borderBottom: 0 }}>
        <div className="container">
          <div className="ek-grid-12" style={{ marginBottom: "2.5rem", alignItems: "start" }}>
            <div className="ek-span-7">
              <h2>
                Connect decisions to execution without replacing the systems you already trust.
              </h2>
            </div>
            <div className="ek-span-5" style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "0.9rem" }}>
              <p style={{ margin: 0, fontSize: "0.95rem" }}>
                Walk through a live delivery desk mapping with our product and engineering team—scoped to your SLAs and compliance requirements.
              </p>
              <Link className="button" href="/landing/contact?intent=demo">
                Request a private demonstration <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
              gap: "1.5rem",
              borderTop: "1px solid var(--ek-rule)",
              paddingTop: "2rem",
            }}
          >
            {ADOPTION_STEPS.map((item) => (
              <div key={item.step}>
                <div className="ek-spec-label" style={{ marginBottom: "0.5rem" }}>
                  PHASE {item.step}
                </div>
                <h3 style={{ marginBottom: "0.6rem" }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: "0.94rem" }}>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
