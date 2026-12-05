import React, { Suspense } from "react";
import { ArrowDown } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { MarketingShell } from "@/components/landing/ekarvo/marketing/MarketingShell";
import {
  ContactWorkflowEntry,
  ContactWorkflowForm,
} from "@/components/landing/ekarvo/marketing/ContactWorkflowForm";

const title = "Request Private Demonstration — Ekarvo";
const seo = createSeoMetadata({
  title,
  description:
    "Schedule an isolated Experience Studio walkthrough or enterprise discovery session covering Ekarvo Pulse and Ekarvo Drive.",
  pathname: "/landing/contact",
});

export const metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

export default function ContactPage() {
  return (
    <MarketingShell>
      <section className="ek-band ek-band--hero" style={{ borderBottom: 0, paddingBlock: "2.5rem 4rem" }}>
        <div className="container">
          <div className="ek-contact-grid">
            <div className="ek-contact-intro">
              <p className="ek-spec-label" style={{ margin: "0 0 0.75rem" }}>
                PRIVATE WALKTHROUGH &amp; DISCOVERY
              </p>
              <h1 style={{ fontSize: "clamp(2.1rem, 3.3vw, 2.9rem)", marginBottom: "1rem" }}>
                Experience Ekarvo on a real operational constraint.
              </h1>
              <p className="lead" style={{ margin: 0 }}>
                Demonstrations run in isolated Experience Studio environments tailored
                for delivery, operations, finance, or technology leadership.
              </p>
            </div>

            <div className="ek-contact-form">
              <Suspense fallback={<ContactWorkflowForm />}>
                <ContactWorkflowEntry />
              </Suspense>
            </div>

            <div className="ek-contact-notes">
              <div style={{ borderTop: "1px solid var(--ek-rule)", marginBottom: "1.25rem" }}>
                {[
                  ["Focused on one workflow", "Identify the delivery bottleneck, SLA exposure, or approval loop to evaluate."],
                  ["Protected synthetic evaluation", "Review canonical Pulse capacity modeling and Drive execution contracts without touching customer records."],
                  ["Local-first privacy", "Your discovery brief stays on this machine unless you choose to share it directly."],
                ].map(([head, detail]) => (
                  <div key={head} style={{ paddingBlock: "0.85rem", borderBottom: "1px solid var(--ek-rule)" }}>
                    <h2 style={{ fontSize: "1rem", marginBottom: "0.25rem" }}>{head}</h2>
                    <p style={{ margin: 0, fontSize: "0.91rem" }}>{detail}</p>
                  </div>
                ))}
              </div>

              <a className="product-link" href="/downloads/workflow-brief.txt" download>
                Download offline evaluation brief <ArrowDown size={15} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
        <style>{`
          .ek-contact-grid {
            display: grid;
            grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
            grid-template-rows: auto 1fr;
            column-gap: 2.5rem;
            row-gap: 1.5rem;
            align-items: start;
          }
          .ek-contact-intro {
            grid-column: 1 / 2;
            grid-row: 1 / 2;
          }
          .ek-contact-notes {
            grid-column: 1 / 2;
            grid-row: 2 / 3;
          }
          .ek-contact-form {
            grid-column: 2 / 3;
            grid-row: 1 / 3;
          }
          @media (max-width: 900px) {
            .ek-contact-grid {
              grid-template-columns: minmax(0, 1fr);
              grid-template-rows: auto;
            }
            .ek-contact-intro,
            .ek-contact-form,
            .ek-contact-notes {
              grid-column: 1 / -1;
              grid-row: auto;
            }
          }
        `}</style>
      </section>
    </MarketingShell>
  );
}
