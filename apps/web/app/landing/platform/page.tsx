import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { MarketingShell } from "@/components/landing/ekarvo/marketing/MarketingShell";
import { PlatformArchitectureExplorer } from "@/components/landing/ekarvo/products/PlatformArchitectureExplorer";

const title = "The platform — Ekarvo";
const seo = createSeoMetadata({
  title,
  description:
    "Six architectural layers connecting enterprise experiences, Pulse, Drive, shared expertise, connectivity adapters, and existing customer systems.",
  pathname: "/landing/platform",
});

export const metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

const CONNECTIVITY_PATHS = [
  [
    "API & Webhook Integration",
    "Scoped synchronous or asynchronous calls connecting queues, tickets, and roster updates cleanly.",
    "Standard adapter pattern",
  ],
  [
    "Event & Webhook Streams",
    "Listen to SLA drift, batch handoffs, or approval callbacks without continuous polling overhead.",
    "Idempotent ingestion",
  ],
  [
    "Structured Data Ingestion",
    "Validated ledger, shift roster, attendance, QA audit, and rate-card imports preserving source keys.",
    "Verified core",
  ],
  [
    "Approved Application Interaction",
    "Structured browser or desktop workflows for legacy client portals that do not expose APIs.",
    "Configured per engagement",
  ],
] as const;

export default function PlatformPage() {
  return (
    <MarketingShell active="Platform">
      <section className="ek-band ek-band--hero" style={{ paddingBlock: "2.75rem 3.5rem" }}>
        <div className="container">
          <div className="ek-grid-12" style={{ marginBottom: "1.85rem", alignItems: "start" }}>
            <div className="ek-span-7">
              <p className="ek-spec-label" style={{ margin: "0 0 0.7rem" }}>
                SHARED ENTERPRISE PLATFORM
              </p>
              <h1 style={{ fontSize: "clamp(2.2rem, 3.4vw, 3.25rem)" }}>
                Shared enterprise infrastructure built to layer cleanly over existing systems.
              </h1>
            </div>
            <div className="ek-span-5" style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "1rem" }}>
              <p className="lead" style={{ margin: 0 }}>
                Intelligence, governance, reusable expertise, and connectivity stay
                unified beneath Pulse and Drive—so every tier operates on the same canonical logic.
              </p>
              <Link className="button" href="/landing/contact?intent=architecture">
                Schedule architecture briefing <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <PlatformArchitectureExplorer />
        </div>
      </section>

      <section className="ek-band ek-band--stone" style={{ borderBottom: 0 }}>
        <div className="container">
          <div className="ek-grid-12" style={{ marginBottom: "2.5rem", alignItems: "end" }}>
            <div className="ek-span-8">
              <h2 style={{ marginBottom: "0.65rem" }}>
                How Ekarvo connects without forcing a rip-and-replace program.
              </h2>
              <p style={{ margin: 0 }}>
                Supported connectivity paths depend on each client's system landscape;
                no undocumented connector claims are promised ahead of technical validation.
              </p>
            </div>
            <div className="ek-span-4" style={{ display: "flex", justifyContent: "flex-start" }}>
              <Link className="button" href="/landing/contact?intent=architecture">
                Request architecture briefing <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div
            className="ek-panel"
            tabIndex={0}
            role="region"
            aria-label="Enterprise connectivity methods table"
            style={{ padding: 0, overflowX: "auto" }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.94rem" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--ek-rule)", background: "#f7f6f2" }}>
                  <th style={{ padding: "0.95rem 1.25rem", color: "#121619" }}>Integration Method</th>
                  <th style={{ padding: "0.95rem 1.25rem", color: "#121619" }}>Operational Role</th>
                  <th style={{ padding: "0.95rem 1.25rem", color: "#121619" }}>Validation Basis</th>
                </tr>
              </thead>
              <tbody>
                {CONNECTIVITY_PATHS.map(([method, desc, status]) => (
                  <tr key={method} style={{ borderBottom: "1px solid var(--ek-rule)" }}>
                    <td style={{ padding: "0.95rem 1.25rem", fontWeight: 600, color: "#121619" }}>{method}</td>
                    <td style={{ padding: "0.95rem 1.25rem", color: "#444c54" }}>{desc}</td>
                    <td style={{ padding: "0.95rem 1.25rem", fontWeight: 600, color: "#0f5c57" }}>{status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
