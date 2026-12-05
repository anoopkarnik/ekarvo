import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { MarketingShell } from "@/components/landing/ekarvo/marketing/MarketingShell";
import { Disclosure } from "@/components/landing/ekarvo/marketing/Disclosure";

const title = "Trust Center — Ekarvo";
const seo = createSeoMetadata({
  title,
  description:
    "Data protection, scoped permissions, AI governance, human oversight, outcome evidence, privacy, and operational resilience across the Ekarvo platform.",
  pathname: "/landing/trust",
});

export const metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

const TRUST_DOMAINS = [
  {
    name: "Data Protection",
    summary:
      "Strict logical tenant isolation separates customer operational ledgers, synthetic Experience Studio sandboxes, and public websites.",
    guarantee: "Encrypted in transit & at rest; synthetic evaluation workspaces never touch client accounts.",
  },
  {
    name: "Scoped Permissions",
    summary:
      "Every UI route, planning view, and execution dispatch passes central policy verification scoped by organization, account, queue team, and user role.",
    guarantee: "Every API endpoint enforces server-side role and organization grant verification.",
  },
  {
    name: "AI Governance",
    summary:
      "Deterministic computations—arrival load, merged leave intervals, shift hours, and margin math—stay deterministic rather than delegated to generative guesses.",
    guarantee: "Preview evaluation features remain clearly separated from live production execution controls.",
  },
  {
    name: "Human Oversight",
    summary:
      "Consequential budget moves, overtime allocations, and unmatched exceptions pause inside named approval queues with separated duties.",
    guarantee: "Action owners and approvers are blocked from self-verifying closed outcomes.",
  },
  {
    name: "Outcome Evidence",
    summary:
      "Completion transitions distinguish executed instructions from verified business results tied to empirical source receipts.",
    guarantee: "Immutable transition trails capture timestamp, actor, and supporting reference.",
  },
  {
    name: "Privacy",
    summary:
      "Evaluation workflows minimize personal data collection and support receipt-based deletion control directly from our published privacy portal.",
    guarantee: "No third-party data resale; synthetic scenarios never use real customer PII.",
  },
  {
    name: "Resilience",
    summary:
      "Idempotent batch ingestion, schema-validated mutations, and explicit exception states ensure partial failures remain inspectable rather than silent.",
    guarantee: "Unknown external side effects lock retries until reconciled by an owner.",
  },
] as const;

const AUTHORITY_GRADES = [
  ["Grade 1 · Read within scope", "Inspect only records authorized for the specific queue, period, and account."],
  ["Grade 2 · Recommend options", "Model interventions and surface trade-offs while humans hold approval authority."],
  ["Grade 3 · Execute after sign-off", "Dispatch exact approved instructions inside explicit numeric and temporal bounds."],
  ["Grade 4 · Coordinate inside policy", "Run repeatable multi-step skills within pre-agreed contract ceilings, escalating drift immediately."],
  ["Grade 5 · Verify independently", "Confirm empirical completion against source evidence before closing outcome ledgers."],
] as const;

export default function TrustPage() {
  return (
    <MarketingShell active="Trust">
      <section className="ek-band ek-band--hero">
        <div className="container">
          <div className="ek-grid-12" style={{ alignItems: "end", marginBottom: "3rem" }}>
            <div className="ek-span-7">
              <p className="ek-spec-label" style={{ margin: "0 0 0.9rem" }}>
                EKARVO TRUST CENTER
              </p>
              <h1>
                Autonomy without clarity creates operational liability.
              </h1>
            </div>
            <div className="ek-span-5">
              <p className="lead" style={{ marginBottom: "1.25rem" }}>
                Enterprise operators need straight answers to three operational
                questions before delegating any work: who may authorize an action,
                what hard boundaries constrain it, and what evidence proves completion.
              </p>
              <Link className="product-link" href="/landing/contact?intent=security">
                Request security &amp; architecture briefing <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div
            style={{
              borderTop: "1px solid var(--ek-rule)",
              display: "grid",
              gap: 0,
            }}
          >
            {TRUST_DOMAINS.map((domain) => (
              <div
                key={domain.name}
                className="ek-grid-12"
                style={{
                  paddingBlock: "1.45rem",
                  borderBottom: "1px solid var(--ek-rule)",
                  alignItems: "start",
                  gap: "1.5rem",
                }}
              >
                <div className="ek-span-4">
                  <h2 style={{ fontSize: "1.25rem" }}>{domain.name}</h2>
                </div>
                <div className="ek-span-5">
                  <p style={{ margin: 0, fontSize: "0.95rem" }}>{domain.summary}</p>
                </div>
                <div className="ek-span-4" style={{ gridColumn: "span 3" }}>
                  <p style={{ margin: 0, fontSize: "0.88rem", color: "#0f5c57", fontWeight: 500 }}>
                    {domain.guarantee}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="ek-band ek-band--obsidian">
        <div className="container">
          <div className="ek-grid-12" style={{ alignItems: "start" }}>
            <div className="ek-span-5">
              <h2 style={{ marginBottom: "1rem" }}>
                Graduated permission tied to operational certainty.
              </h2>
              <p style={{ marginBottom: "1.5rem" }}>
                Ekarvo never grants blanket autonomy across enterprise environments.
                Authority scales per workflow strictly alongside verification maturity.
              </p>
              <Link className="button" href="/landing/contact?intent=security">
                Review architecture controls <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="ek-span-7">
              <div className="ek-panel" style={{ padding: "0.5rem 1.5rem" }}>
                {AUTHORITY_GRADES.map(([grade, desc]) => (
                  <div className="ek-ledger-row" key={grade}>
                    <div>
                      <div style={{ fontWeight: 600, color: "#ffffff", fontSize: "0.95rem" }}>{grade}</div>
                      <div style={{ fontSize: "0.9rem", color: "#b7c4c2", marginTop: "0.2rem" }}>{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              <p style={{ marginTop: "1rem", fontSize: "0.84rem" }}>
                Controls documented here describe implemented platform architecture.
                Engagement-specific security reviews, hosting boundaries, and formal
                compliance evaluations are confirmed during enterprise onboarding.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="ek-band ek-band--white" style={{ borderBottom: 0 }}>
        <div className="container">
          <div className="ek-grid-12" style={{ alignItems: "start" }}>
            <div className="ek-span-5">
              <h2 style={{ marginBottom: "0.85rem" }}>Operational boundary questions.</h2>
              <p style={{ margin: 0 }}>
                Specific failure-mode handling when exceptions, scope edits, or urgent pauses occur mid-flight.
              </p>
            </div>
            <div className="ek-span-7 faq">
              <Disclosure
                id="missing-evidence"
                question="What happens when completion evidence is missing?"
              >
                <p>
                  Completion cannot be marked verified. The item remains open, surfaces the exact missing receipt, and assigns remediation to a named operational owner.
                </p>
              </Disclosure>
              <Disclosure
                id="stopping-actions"
                question="Can an in-flight execution always be halted cleanly?"
              >
                <p>
                  Pausing immediately halts any pending downstream dispatches or queued retries. Steps already acknowledged by an external API enter explicit reconciliation prior to re-running.
                </p>
              </Disclosure>
              <Disclosure
                id="scope-changes"
                question="What happens when operational scope or budgets change mid-window?"
              >
                <p>
                  Existing authorizations apply exclusively to their approved parameters. Exceeding overtime caps or shifting target queues triggers a fresh authorization decision.
                </p>
              </Disclosure>
            </div>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
