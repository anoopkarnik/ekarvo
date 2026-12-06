import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { MarketingShell } from "@/components/landing/ekarvo/marketing/MarketingShell";
import { DriveSkillPipeline } from "@/components/landing/ekarvo/products/DriveSkillPipeline";

const title = "Ekarvo Drive — Governed Execution";
const seo = createSeoMetadata({
  title,
  description:
    "Turn enterprise expertise into repeatable, governed execution. Reuse organizational knowledge with deterministic rules, human oversight, and verified outcomes.",
  pathname: "/landing/products/autonomous-execution",
});

export const metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

const NINE_PRACTICES = [
  ["01. Capture enterprise knowledge", "Encode operational playbooks, compliance conditions, and edge-case rules in structured form."],
  ["02. Configure reusable expertise", "Maintain modular organizational skills independently of fragile point scripts or client portals."],
  ["03. Compose workflows cleanly", "Connect multi-step delivery paths across intake, validation, execution, and handoff."],
  ["04. Connect target systems", "Route approved changes into existing ERP, ITSM, HRMS, or CRM environments via scoped adapters."],
  ["05. Select execution mechanisms", "Use deterministic logic for settled checks and AI reasoning only when ambiguity demands flexibility."],
  ["06. Collaborate with people", "Pause before material risk and route context-rich decisions straight into supervisor or controller queues."],
  ["07. Manage exceptions explicitly", "Quarantine unmatched or incomplete records with accountable human owners instead of failing silently."],
  ["08. Verify business outcomes", "Confirm completion against empirical receipts from source systems prior to closure."],
  ["09. Improve future execution", "Turn resolution feedback and exception history into sharper reusable skills."],
] as const;

const EXECUTION_MECHANISMS = [
  ["Deterministic APIs & Rules", "High reliability", "Ledger updates, roster mutations, pricing & eligibility checks", "Available core"],
  ["Human Approval Inbox", "Consequential control", "Budget overrides, staffing trade-offs & outcome attestation", "Available core"],
  ["Browser & Desktop Runners", "Legacy systems", "Client portals lacking direct write APIs", "Controlled preview"],
  ["Voice & Document Channels", "Multimodal intake", "Accent-enhanced calls, claim packets & verification scans", "Controlled preview"],
] as const;

export default function DriveProductPage() {
  return (
    <MarketingShell active="Products">
      {/* OBSIDIAN HERO */}
      <section className="ek-band ek-band--hero ek-band--obsidian">
        <div className="container">
          <div className="ek-grid-12" style={{ alignItems: "center" }}>
            <div className="ek-span-7">
              <p className="ek-spec-label" style={{ margin: "0 0 0.9rem" }}>
                EKARVO DRIVE
              </p>
              <h1 style={{ marginBottom: "1.25rem" }}>
                Turn enterprise expertise into repeatable, governed execution.
              </h1>
              <p className="lead" style={{ marginBottom: "1.75rem" }}>
                Capture how your operation validates, routes, escalates, and closes
                work once—and apply that expertise consistently across people,
                systems, and channels.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                <Link className="button" href="/landing/contact?product=autonomous-execution&intent=demo">
                  Request a Drive walkthrough <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <a className="button secondary" href="#skill-pipeline">
                  Inspect skill pipeline <ArrowRight size={16} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="ek-span-5">
              <div className="ek-panel" aria-label="Sanitized Drive Outcome Contract Excerpt">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.5rem",
                    borderBottom: "1px solid var(--ek-obsidian-rule)",
                    paddingBottom: "0.75rem",
                    marginBottom: "0.9rem",
                  }}
                >
                  <span className="ek-spec-label">OUTCOME CONTRACT · PREVIEW</span>
                  <span className="ek-tabular" style={{ fontSize: "0.78rem", color: "#b7c4c2" }}>
                    PAYER-RESYNC-14
                  </span>
                </div>
                <p style={{ color: "#ffffff", fontSize: "1rem", marginBottom: "0.9rem", fontWeight: 500 }}>
                  Intelligence selects the right mechanism for every step—without handing
                  blank-check autonomy to an LLM loop.
                </p>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "0.75rem",
                    borderTop: "1px solid var(--ek-obsidian-rule)",
                    borderBottom: "1px solid var(--ek-obsidian-rule)",
                    paddingBlock: "0.75rem",
                    marginBottom: "0.85rem",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "0.72rem", color: "#b7c4c2" }}>Scope Ceiling</div>
                    <div className="ek-tabular" style={{ fontSize: "0.95rem", fontWeight: 600, color: "#7ed3b2" }}>
                      &lt;= 80 hrs / batch
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: "0.72rem", color: "#b7c4c2" }}>Escalation Owner</div>
                    <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#ffffff" }}>
                      Delivery Lead
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: "0.83rem", color: "#d4dedc" }}>
                  Deterministic check &rarr; API dispatch &rarr; Supervisor gate &rarr; Upstream receipt
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE SKILL-FIRST PIPELINE VISUAL */}
      <section className="ek-band" id="skill-pipeline">
        <div className="container">
          <div style={{ maxWidth: "46rem", marginBottom: "2.25rem" }}>
            <h2 style={{ marginBottom: "0.75rem" }}>
              From documented procedure to verified business completion.
            </h2>
            <p style={{ margin: 0 }}>
              Step through the five stages connecting institutional SOPs, context,
              execution mechanisms, and evidence checks.
            </p>
          </div>
          <DriveSkillPipeline />
        </div>
      </section>

      {/* NINE CAPABILITY DISCIPLINES */}
      <section className="ek-band ek-band--stone">
        <div className="container">
          <div className="ek-grid-12">
            <div className="ek-span-4">
              <h2 style={{ marginBottom: "0.85rem" }}>
                Execution governed from intent to close.
              </h2>
              <p style={{ margin: 0 }}>
                Designed so enterprise operations scale repeatable expertise rather
                than maintaining brittle one-off automations.
              </p>
            </div>
            <div className="ek-span-8">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                  gap: "1.25rem",
                }}
              >
                {NINE_PRACTICES.map(([head, detail]) => (
                  <div
                    key={head}
                    style={{
                      borderTop: "1px solid var(--ek-rule)",
                      paddingTop: "1rem",
                    }}
                  >
                    <h3 style={{ fontSize: "1.02rem", marginBottom: "0.4rem" }}>{head}</h3>
                    <p style={{ margin: 0, fontSize: "0.92rem" }}>{detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SUPPORTING EXECUTION MECHANISMS & MATURITY */}
      <section className="ek-band ek-band--white" style={{ borderBottom: 0 }}>
        <div className="container">
          <div className="ek-grid-12" style={{ marginBottom: "2rem", alignItems: "end" }}>
            <div className="ek-span-7">
              <h2 style={{ marginBottom: "0.65rem" }}>
                Execution channels serve reliability, not hype.
              </h2>
              <p style={{ margin: 0 }}>
                API, browser, desktop, voice, and human workflows act as selectable
                mechanisms underneath unified outcome contracts. Unattended cross-ERP
                autonomous writes remain conceptual roadmap items evaluated per engagement.
              </p>
            </div>
            <div className="ek-span-5" style={{ display: "flex", justifyContent: "flex-start" }}>
              <Link className="button" href="/landing/contact?product=autonomous-execution&intent=demo">
                Evaluate for your workflow <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div
            className="ek-panel"
            tabIndex={0}
            role="region"
            aria-label="Execution mechanisms table"
            style={{ padding: 0, overflowX: "auto" }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.93rem" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--ek-rule)", background: "#f7f6f2" }}>
                  <th style={{ padding: "0.9rem 1.25rem", color: "#121619" }}>Mechanism</th>
                  <th style={{ padding: "0.9rem 1.25rem", color: "#121619" }}>Role</th>
                  <th style={{ padding: "0.9rem 1.25rem", color: "#121619" }}>Typical Enterprise Use</th>
                  <th style={{ padding: "0.9rem 1.25rem", color: "#121619" }}>Maturity</th>
                </tr>
              </thead>
              <tbody>
                {EXECUTION_MECHANISMS.map(([mech, role, useCase, status]) => (
                  <tr key={mech} style={{ borderBottom: "1px solid var(--ek-rule)" }}>
                    <td style={{ padding: "0.9rem 1.25rem", fontWeight: 600, color: "#121619" }}>{mech}</td>
                    <td style={{ padding: "0.9rem 1.25rem", color: "#444c54" }}>{role}</td>
                    <td style={{ padding: "0.9rem 1.25rem", color: "#444c54" }}>{useCase}</td>
                    <td style={{ padding: "0.9rem 1.25rem", fontWeight: 600, color: status === "Available core" ? "#1e7a56" : "#0f5c57" }}>
                      {status}
                    </td>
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
