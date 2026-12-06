import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { IndustryLandscape } from "@/components/landing/ekarvo/kinetic/IndustryLandscape";
import "@/components/landing/ekarvo/kinetic/kinetic.css";
import styles from "./industries.module.css";

export const metadata = createSeoMetadata({
  title: "Industries — Ekarvo",
  description:
    "Built for India's delivery economy. Organizations managing complex work, specialized expertise and demanding service commitments.",
  pathname: "/landing/industries",
});

const ORGANIZATION_ROWS = [
  {
    title: "Managed Services and BPM",
    challenge:
      "Manage overlapping client commitments, shared delivery talent pools and tight SLA cutoffs without letting one surge degrade sibling accounts.",
    visualTitle: "Multi-Client SLA Queues",
    visualItems: ["Account A · 17:00 Cutoff · 103.6%", "Account B · Protected donor floor", "Account C · Fixed-retainer margin tracked"],
  },
  {
    title: "Global Capability Centres",
    challenge:
      "Turn specialized regional judgment into standardized capabilities shared across finance, technology and operations hubs without re-authoring procedures repeatedly.",
    visualTitle: "Shared Cross-Hub Capabilities",
    visualItems: ["Three-Way Reconciliation v2.4", "Payer Denial SOP v2.3", "KYC Registry Standard v3.0"],
  },
  {
    title: "Enterprise Shared Services",
    challenge:
      "Coordinate peak closing windows, billing adjustments and document exceptions across core ERP, CRM and specialist review teams with clear audit evidence.",
    visualTitle: "Unified Service Environment",
    visualItems: ["ERP Ledger -> Verified Match", "Exception variance -> Controller Gate", "Completion receipt archived"],
  },
] as const;

const HEALTHCARE_RCM_STEPS = [
  { step: "1 · Work queue", detail: "476 denied payer claims entering before 17:00 filing cutoff" },
  { step: "2 · Pulse assessment", detail: "+2 certified staff allocated · Claims South stays at 103.6%" },
  { step: "3 · Drive procedure", detail: "Payer Denial SOP v2.3 supplies timely-filing and CARC checks" },
  { step: "4 · Authorized retrieval", detail: "Payer status feed returns EOB eligibility and addendum slot" },
  { step: "5 · Reviewed result", detail: "Standard claims close; 2 ambiguous CARC items pause for lead" },
  { step: "6 · Updated plan", detail: "Completed receipts update next-shift capacity forecast automatically" },
] as const;

export default function IndustriesPage() {
  return (
    <EditorialPage active="Industries">
      {/* P6.1 — Hero */}
      <EditorialHero
        title="Built for India’s delivery economy."
        lead="For organizations managing complex work, specialized expertise and demanding service commitments."
      />

      {/* P6.2 — Three Wide Editorial Rows (NOT three identical cards) */}
      <section className={styles.sectors} aria-labelledby="org-types-heading">
        <div className="ed-wrap ed-section" style={{ display: "grid", gap: "2rem" }}>
          <div style={{ maxWidth: "44rem" }}>
            <h2 id="org-types-heading" style={{ marginBottom: "0.5rem" }}>
              Delivery organization operating models.
            </h2>
            <p style={{ margin: 0, color: "#52645A" }}>
              Built for the SLA commitments, shared staffing structures and governance expectations of enterprise operations.
            </p>
          </div>

          <div style={{ display: "grid", gap: "1.25rem" }}>
            {ORGANIZATION_ROWS.map((row) => (
              <article
                key={row.title}
                className="ek-ind-row"
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1.05fr) minmax(0, 0.95fr)",
                  gap: "1.5rem 2.5rem",
                  padding: "1.65rem 0",
                  borderTop: "1px solid #C9D5CE",
                  alignItems: "center",
                }}
              >
                <div>
                  <h3 style={{ fontSize: "1.35rem", color: "#102F29", margin: "0 0 0.45rem" }}>{row.title}</h3>
                  <p style={{ margin: 0, color: "#52645A", fontSize: "1rem" }}>{row.challenge}</p>
                </div>

                {/* Right: Coded Graphical Representation */}
                <div
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #CFD9D3",
                    borderRadius: 9,
                    padding: "1rem 1.1rem",
                    display: "grid",
                    gap: "0.5rem",
                  }}
                >
                  <div style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#176B61" }}>
                    {row.visualTitle}
                  </div>
                  <div style={{ display: "grid", gap: "0.35rem" }}>
                    {row.visualItems.map((it) => (
                      <div
                        key={it}
                        style={{
                          padding: "0.42rem 0.65rem",
                          borderRadius: 5,
                          background: "#F6F8F7",
                          border: "1px solid #E1E9E3",
                          fontSize: "0.8125rem",
                          fontWeight: 600,
                          color: "#102F29",
                        }}
                      >
                        {it}
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* P6.3 — Functional Domain Explorer */}
      <section className="ek-band-forest" aria-labelledby="industries-explorer-heading">
        <div className="ed-wrap">
          <h2 id="industries-explorer-heading" className="sr-only">
            Functional domain explorer
          </h2>
          <IndustryLandscape />
        </div>
      </section>

      {/* P6.4 — End-to-End Healthcare RCM Operational Example */}
      <section className="ek-band-ivory" aria-labelledby="rcm-sequence-heading">
        <div className="ed-wrap" style={{ display: "grid", gap: "2rem" }}>
          <div style={{ maxWidth: "42rem" }}>
            <h2 id="rcm-sequence-heading" style={{ marginBottom: "0.6rem" }}>
              Designed for work where expertise,
              <br />
              quality and deadlines matter.
            </h2>
            <p style={{ margin: 0, color: "#52645A" }}>
              Follow one representative healthcare claims recovery cycle from incoming work queue through verified completion.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
              gap: "0.85rem",
              alignItems: "stretch",
            }}
          >
            {HEALTHCARE_RCM_STEPS.map((s, idx) => (
              <div
                key={s.step}
                style={{
                  background: idx === 1 || idx === 2 ? "#EAF4EF" : "#FFFFFF",
                  border: `1px solid ${idx === 1 || idx === 2 ? "#176B61" : "#CFD9D3"}`,
                  borderRadius: 9,
                  padding: "1rem",
                  display: "grid",
                  gap: "0.45rem",
                  alignContent: "start",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "0.875rem", color: "#176B61" }}>{s.step}</strong>
                  {idx < 5 && <ArrowRight size={14} color="#52645A" aria-hidden="true" />}
                </div>
                <p style={{ margin: 0, fontSize: "0.8125rem", color: "#102F29", lineHeight: 1.45 }}>
                  {s.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="ed-close">
        <div className="ed-wrap">
          <h2>Bring a commitment from your delivery operation.</h2>
          <Link className="ed-btn" href="/landing/contact">
            Discuss your delivery environment <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </EditorialPage>
  );
}
