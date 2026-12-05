import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { MarketingShell } from "@/components/landing/ekarvo/marketing/MarketingShell";

const title = "Company — Ekarvo";
const seo = createSeoMetadata({
  title,
  description:
    "Ekarvo is The Autonomous Execution Company—building India-first operational intelligence and governed execution infrastructure for Managed Services, BPO, BPM, and GCC enterprises.",
  pathname: "/landing/company",
});

export const metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

const CONVICTIONS = [
  [
    "01 · Built from operational depth, starting in India",
    "India powers the world's largest ecosystem of Managed Services, BPO, BPM, and Global Capability Centers. Ekarvo builds directly for the scale, shift complexity, commercial precision, and multi-client accountability these enterprises manage daily.",
  ],
  [
    "02 · Expertise should compound rather than walk out the door",
    "In most delivery centers, critical judgment lives in scattered spreadsheets and a handful of veteran leads. Capturing operating knowledge as reusable, governed skills turns tribal memory into durable infrastructure.",
  ],
  [
    "03 · Reliable engineering over AI-everywhere hype",
    "Not every workflow step wants an autonomous agent. Deterministic planning math, clear authorization boundaries, AI reasoning under ambiguity, and human sign-off each do what they do best.",
  ],
  [
    "04 · Hybrid human–AI operations with clear accountability",
    "The transition to autonomous execution happens workflow by workflow—proven with verifiable outcomes, controller discipline, and full respect for existing systems of record.",
  ],
] as const;

export default function CompanyPage() {
  return (
    <MarketingShell active="Company">
      <section className="ek-band ek-band--hero" style={{ paddingBlock: "2.85rem 3.25rem" }}>
        <div className="container">
          <div className="ek-grid-12" style={{ alignItems: "start" }}>
            <div className="ek-span-7">
              <p className="ek-spec-label" style={{ margin: "0 0 0.75rem" }}>
                THE AUTONOMOUS EXECUTION COMPANY
              </p>
              <h1>
                Infrastructure for enterprises transitioning to intelligent hybrid human–AI delivery.
              </h1>
            </div>
            <div className="ek-span-5" style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "1.15rem", paddingTop: "1.6rem" }}>
              <p className="lead" style={{ margin: 0 }}>
                The platform may coordinate capacity and execute within bounds.
                Accountability remains anchored to people and verifiable evidence.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                <Link className="button" href="/landing/contact?intent=demo">
                  Request private walkthrough <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <Link className="button secondary" href="/landing/products">
                  Explore products <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="ek-band ek-band--stone" style={{ paddingBlock: "3.25rem 4.25rem" }}>
        <div className="container">
          <div className="ek-grid-12" style={{ alignItems: "start" }}>
            <div className="ek-span-4">
              <h2>Why Ekarvo exists.</h2>
              <p style={{ marginTop: "1rem" }}>
                Enterprise service delivery does not suffer from a shortage of dashboards or chatbots.
                It lacks a single connected system turning operating signals and domain expertise into controlled, verifiable execution.
              </p>
            </div>
            <div className="ek-span-8">
              <div style={{ borderTop: "1px solid var(--ek-rule)" }}>
                {CONVICTIONS.map(([head, body]) => (
                  <div
                    key={head}
                    style={{
                      paddingBlock: "1.1rem",
                      borderBottom: "1px solid var(--ek-rule)",
                    }}
                  >
                    <h3 style={{ marginBottom: "0.4rem" }}>{head}</h3>
                    <p style={{ margin: 0 }}>{body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="ek-band ek-band--white" style={{ borderBottom: 0 }}>
        <div className="container">
          <div className="ek-grid-12" style={{ alignItems: "center" }}>
            <div className="ek-span-7">
              <h2 style={{ marginBottom: "0.75rem" }}>
                Two products grounded in one operational thesis.
              </h2>
              <p style={{ margin: 0 }}>
                Explore Ekarvo Pulse and Ekarvo Drive together, or schedule a private demonstration focused on one constrained delivery workflow.
              </p>
            </div>
            <div className="ek-span-5" style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem" }}>
              <Link className="button" href="/landing/contact?intent=demo">
                Request private walkthrough <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <Link className="button secondary" href="/landing/products">
                Explore product overview <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
