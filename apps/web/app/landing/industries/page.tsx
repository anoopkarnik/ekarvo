import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, ShieldAlert } from "lucide-react";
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

type OrgVisualKind = "bpm" | "gcc" | "shared";

const ORGANIZATION_ROWS: readonly {
  title: string;
  challenge: string;
  kind: OrgVisualKind;
}[] = [
  {
    title: "Managed Services and BPM",
    challenge:
      "Manage overlapping client commitments, shared delivery talent pools and tight SLA cutoffs without letting one surge degrade sibling accounts.",
    kind: "bpm",
  },
  {
    title: "Global Capability Centres",
    challenge:
      "Turn specialized regional judgment into standardized capabilities shared across finance, technology and operations hubs without re-authoring procedures repeatedly.",
    kind: "gcc",
  },
  {
    title: "Enterprise Shared Services",
    challenge:
      "Coordinate peak closing windows, billing adjustments and document exceptions across core ERP, CRM and specialist review teams with clear audit evidence.",
    kind: "shared",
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
                    borderRadius: 10,
                    padding: "1rem 1.15rem",
                    display: "grid",
                    gap: "0.65rem",
                    boxShadow: "0 10px 24px rgba(16, 47, 41, 0.04)",
                  }}
                >
                  {row.kind === "bpm" && (
                    <>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.78rem" }}>
                        <strong style={{ color: "#176B61" }}>Multi-Client Delivery Portfolio</strong>
                        <span style={{ color: "#52645A", fontWeight: 600 }}>Donor floor protected</span>
                      </div>
                      <div style={{ display: "grid", gap: "0.45rem" }}>
                        {[
                          { acct: "Meridian Health", queue: "476 claims · 17:00", load: 96, status: "103.6% · Safe", ok: true },
                          { acct: "Northstar Logistics", queue: "120 close invoices", load: 92, status: "+24 Drive · Cutoff met", ok: true },
                          { acct: "Atlas Underwriting", queue: "194 endorsements", load: 78, status: "108% · Headroom", ok: false },
                        ].map((c) => (
                          <div key={c.acct} style={{ padding: "0.52rem 0.7rem", borderRadius: 6, background: c.ok ? "#F4FAF7" : "#F6F8F7", border: `1px solid ${c.ok ? "#B7D8C9" : "#E1E9E3"}`, display: "grid", gap: "0.3rem", fontSize: "0.78rem" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                              <strong style={{ color: "#102F29" }}>{c.acct}</strong>
                              <span style={{ color: "#0E796E", fontWeight: 650 }}>{c.status}</span>
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 110px", gap: "0.6rem", alignItems: "center" }}>
                              <span style={{ color: "#52645A" }}>{c.queue}</span>
                              <div style={{ height: 6, borderRadius: 999, background: "#E1E9E3", overflow: "hidden" }}>
                                <div style={{ width: `${c.load}%`, height: "100%", background: c.ok ? "#176B61" : "#4869BB" }} />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {row.kind === "gcc" && (
                    <>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.78rem" }}>
                        <strong style={{ color: "#176B61" }}>Shared Functional Capabilities Across Hubs</strong>
                        <span style={{ color: "#52645A", fontWeight: 600 }}>3 hubs · 1 standard</span>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.45rem" }}>
                        {[
                          { hub: "Finance Close", city: "Bengaluru", cap: "Invoice Matching v4.1" },
                          { hub: "Claims Review", city: "Chennai", cap: "Payer Denial v2.3" },
                          { hub: "Customer Ops", city: "Pune", cap: "Credit Note v3.0" },
                        ].map((h) => (
                          <div key={h.hub} style={{ padding: "0.52rem 0.6rem", borderRadius: 6, background: "#F6F8F7", border: "1px solid #DCE5DF", display: "grid", gap: "0.25rem", fontSize: "0.75rem" }}>
                            <span style={{ color: "#52645A", fontWeight: 600 }}>{h.city}</span>
                            <strong style={{ color: "#102F29" }}>{h.hub}</strong>
                            <span style={{ color: "#176B61", fontWeight: 650 }}>{h.cap}</span>
                          </div>
                        ))}
                      </div>
                      <div style={{ padding: "0.48rem 0.7rem", borderRadius: 6, background: "#EAF4EF", border: "1px solid #176B61", fontSize: "0.78rem", color: "#102F29", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                        <strong>Shared Governance &amp; System Adapters</strong>
                        <span style={{ color: "#176B61", fontWeight: 650 }}>ERP · EHR · CRM</span>
                      </div>
                    </>
                  )}

                  {row.kind === "shared" && (
                    <>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.78rem" }}>
                        <strong style={{ color: "#176B61" }}>Integrated Service Intake to Verified Close</strong>
                        <span style={{ color: "#52645A", fontWeight: 600 }}>Audit receipts attached</span>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr auto 1fr", gap: "0.4rem", alignItems: "center" }}>
                        <div style={{ padding: "0.55rem 0.6rem", borderRadius: 6, background: "#F6F8F7", border: "1px solid #DCE5DF", fontSize: "0.76rem" }}>
                          <strong style={{ display: "block", color: "#102F29" }}>Incoming Work</strong>
                          <span style={{ color: "#52645A" }}>Invoices, disputes &amp; close entries</span>
                        </div>
                        <ArrowRight size={14} color="#176B61" aria-hidden="true" />
                        <div style={{ padding: "0.55rem 0.6rem", borderRadius: 6, background: "#F5EDE0", border: "1px solid #BD9254", fontSize: "0.76rem" }}>
                          <strong style={{ display: "flex", alignItems: "center", gap: "0.25rem", color: "#7B5624" }}>
                            <ShieldAlert size={13} aria-hidden="true" /> Policy Check
                          </strong>
                          <span style={{ color: "#102F29" }}>PO &amp; ceiling rules enforced</span>
                        </div>
                        <ArrowRight size={14} color="#176B61" aria-hidden="true" />
                        <div style={{ padding: "0.55rem 0.6rem", borderRadius: 6, background: "#EAF4EF", border: "1px solid #176B61", fontSize: "0.76rem" }}>
                          <strong style={{ display: "flex", alignItems: "center", gap: "0.25rem", color: "#102F29" }}>
                            <CheckCircle2 size={13} color="#176B61" aria-hidden="true" /> Verified Receipt
                          </strong>
                          <span style={{ color: "#176B61" }}>Posted or held for review</span>
                        </div>
                      </div>
                    </>
                  )}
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
