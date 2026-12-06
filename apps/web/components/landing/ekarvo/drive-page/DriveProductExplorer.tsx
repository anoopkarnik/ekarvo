"use client";

import Link from "next/link";
import { ArrowUpRight, Database, FileCheck2, LockKeyhole, ShieldCheck } from "lucide-react";

const BOUNDARIES = [
  {
    title: "ERP General Ledger",
    scope: "Scoped read + staged journal draft",
    guardrail: "Posting blocked without verified PO match or recorded controller approval.",
    Icon: Database,
  },
  {
    title: "Document Intake Vault",
    scope: "Invoice PDF & carrier GRN parser",
    guardrail: "Every extracted field retains page-level citation back to the source document.",
    Icon: FileCheck2,
  },
  {
    title: "Approval & Audit Ledger",
    scope: "Named L1 / L2 escalation authority",
    guardrail: "Every exception decision stores actor, policy version and supporting receipt.",
    Icon: LockKeyhole,
  },
] as const;

export function DriveProductExplorer() {
  return (
    <section id="explore-drive" className="ek-band-sage" aria-labelledby="drive-explorer-heading">
      <div className="ed-wrap" style={{ display: "grid", gap: "1.65rem" }}>
        <div className="ed-detail-section-intro" style={{ marginBlockEnd: 0 }}>
          <div>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#0B6158" }}>
              SCOPED ARCHITECTURE
            </span>
            <h2 id="drive-explorer-heading" style={{ marginTop: "0.35rem" }}>
              Connected to enterprise systems within explicit boundaries.
            </h2>
          </div>
          <p>
            Drive reads records, validates policies and stages outcomes without bypassing existing financial or compliance controls.
          </p>
        </div>

        <div className="pd-three-pane">
          {BOUNDARIES.map(({ title, scope, guardrail, Icon }) => (
            <div
              key={title}
              style={{
                background: "#FFFFFF",
                borderRadius: 11,
                border: "1px solid #C5D4CC",
                padding: "1.15rem",
                display: "grid",
                gap: "0.55rem",
                alignContent: "start",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#ECF5F1",
                    display: "grid",
                    placeItems: "center",
                    color: "#0B6158",
                  }}
                >
                  <Icon size={16} aria-hidden="true" />
                </span>
                <span style={{ fontSize: "0.74rem", fontWeight: 680, color: "#0B6158" }}>
                  Scoped boundary
                </span>
              </div>
              <strong style={{ fontSize: "1.02rem", color: "#0D2622" }}>{title}</strong>
              <span style={{ fontSize: "0.8rem", fontWeight: 620, color: "#0B6158" }}>{scope}</span>
              <p style={{ margin: 0, fontSize: "0.84rem", color: "#45584F", lineHeight: 1.48 }}>{guardrail}</p>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "center" }}>
          <Link className="ed-btn" href="/landing/trust">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Review trust &amp; authorization controls</span>
          </Link>
          <Link className="ed-link" href="/landing/demo#execution">
            Run the interactive report demo <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
