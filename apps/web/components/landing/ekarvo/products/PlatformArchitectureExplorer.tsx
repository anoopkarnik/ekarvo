"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const PLATFORM_LAYERS = [
  {
    layer: "01 · Enterprise Experiences",
    title: "Workspace, Conversation, Voice & Embedded Assistance",
    purpose:
      "Role-scoped operating views (Enterprise Home, Frontline Desks, Experience Studio presenter links, and grounded Q&A) plus multimodal voice and desktop entry points.",
    howItConnects:
      "Each surface honors tenant grants and persona ceilings rather than exposing global admin controls.",
    boundary: "Audience presenter mode stays locked strictly to isolated synthetic scenarios.",
  },
  {
    layer: "02 · Pulse & Drive Applications",
    title: "Operating Intelligence & Governed Execution Suites",
    purpose:
      "Pulse provides multi-horizon capacity modeling, leave overlap fidelity, quality diagnostics, and commercial analysis; Drive turns captured operational skills into controlled workflows.",
    howItConnects:
      "Pulse proposals feed directly into Drive execution contracts with preserved decision IDs.",
    boundary: "Canonical server calculations remain consistent across demos, sandboxes, and production tenants.",
  },
  {
    layer: "03 · Shared Intelligence & Expertise",
    title: "Reusable Expertise, Context Engineering & Simulation",
    purpose:
      "Stores client playbooks, SLA constraints, skill qualification rules, operational memory deltas, and scenario evaluators independent of UI click-paths.",
    howItConnects:
      "Hydrates only context relevant to the active account, cutoff window, and permission scope.",
    boundary: "Proprietary weights, prompt instructions, and evaluation heuristics stay server-side.",
  },
  {
    layer: "04 · Governed Execution Capabilities",
    title: "Mechanism Routing, Approvals & Duty Separation",
    purpose:
      "Routes settled logic deterministically, pauses consequential interventions at the Decision Inbox, enforces Finance Controller vs Outcome Reviewer separation, and captures evidence receipts.",
    howItConnects:
      "Every state transition records actor, timestamp, rationale, and supporting verification artifact.",
    boundary: "Self-verification on COMPLETED -> VERIFIED transitions is blocked by server policy.",
  },
  {
    layer: "05 · Enterprise Connectivity",
    title: "APIs, Events, Data Ingestion & Approved Tooling",
    purpose:
      "Connects intake queues, attendance feeds, HR leave exports, quality audits, and rate cards into one relational context cleanly.",
    howItConnects:
      "Supports structured CSV/batch ingestion, REST webhooks, event streams, and scoped portal workflows where agreed.",
    boundary: "Read authority stays strictly separate from write authority per connector.",
  },
  {
    layer: "06 · Existing Customer Systems",
    title: "CRM, Ticketing, ERP, HRMS & Client Payer Portals",
    purpose:
      "Allows organizations to adopt Ekarvo around existing systems of record without costly multi-year core replacements.",
    howItConnects:
      "Source definitions and master IDs remain intact inside your underlying tools.",
    boundary: "Production connector scope is validated and agreed individually during onboarding.",
  },
] as const;

export function PlatformArchitectureExplorer() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = PLATFORM_LAYERS[selectedIdx] ?? PLATFORM_LAYERS[0]!;

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      {/* Stacked 6-Tier Infrastructure Strata */}
      <div
        role="group"
        aria-label="Platform architecture stack"
        style={{
          display: "grid",
          gap: "0.4rem",
          background: "#eeece5",
          border: "1px solid var(--ek-rule)",
          borderRadius: "8px",
          padding: "0.65rem",
        }}
      >
        {PLATFORM_LAYERS.map((item, idx) => {
          const isSelected = idx === selectedIdx;
          return (
            <button
              key={item.layer}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedIdx(idx)}
              style={{
                width: "100%",
                minHeight: "44px",
                display: "grid",
                gridTemplateColumns: "minmax(180px, 240px) minmax(0, 1fr) auto",
                alignItems: "center",
                gap: "0.85rem",
                padding: "0.6rem 1rem",
                textAlign: "left",
                borderRadius: "6px",
                border: isSelected ? "1px solid #0f5c57" : "1px solid #d7d4cb",
                background: isSelected ? "#0f1518" : "#ffffff",
                color: isSelected ? "#f3f5f4" : "#121619",
                cursor: "pointer",
                transition: "background-color 140ms ease, border-color 140ms ease",
              }}
              className="ek-strata-row"
            >
              <span
                className="ek-tabular"
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: isSelected ? "#7ed3b2" : "#0f5c57",
                }}
              >
                {item.layer}
              </span>
              <span
                style={{
                  fontWeight: 500,
                  fontSize: "0.93rem",
                  color: isSelected ? "#ffffff" : "#121619",
                }}
              >
                {item.title}
              </span>
              <ArrowRight
                size={15}
                aria-hidden="true"
                color={isSelected ? "#7ed3b2" : "#444c54"}
              />
            </button>
          );
        })}
      </div>

      {/* Selected Layer Horizontal Specification Strip */}
      <div
        className="ek-panel"
        role="region"
        aria-label="Selected platform layer details"
        style={{
          padding: "1.35rem 1.5rem",
          display: "grid",
          gap: "1rem",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "1rem",
            borderBottom: "1px solid var(--ek-rule)",
            paddingBottom: "0.9rem",
          }}
        >
          <div style={{ maxWidth: "48rem" }}>
            <div className="ek-spec-label" style={{ marginBottom: "0.35rem" }}>
              {current.layer}
            </div>
            <h2 style={{ fontSize: "1.38rem", marginBottom: "0.45rem" }}>{current.title}</h2>
            <p style={{ margin: 0, fontSize: "0.95rem" }}>{current.purpose}</p>
          </div>
          <Link className="product-link" href="/landing/contact?intent=architecture">
            Discuss deployment &amp; integration scope <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "1.25rem",
          }}
        >
          <div>
            <div style={{ fontSize: "0.74rem", fontWeight: 600, textTransform: "uppercase", color: "#444c54" }}>
              Integration Behavior
            </div>
            <div style={{ fontSize: "0.93rem", color: "#121619", marginTop: "0.25rem" }}>
              {current.howItConnects}
            </div>
          </div>
          <div>
            <div style={{ fontSize: "0.74rem", fontWeight: 600, textTransform: "uppercase", color: "#0f5c57" }}>
              Control &amp; Security Boundary
            </div>
            <div style={{ fontSize: "0.93rem", color: "#121619", marginTop: "0.25rem" }}>
              {current.boundary}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 720px) {
          .ek-strata-row {
            grid-template-columns: minmax(0, 1fr) auto !important;
          }
          .ek-strata-row > span:first-child {
            grid-column: 1 / 2;
          }
          .ek-strata-row > span:nth-child(2) {
            grid-column: 1 / 2;
          }
          .ek-strata-row > svg {
            grid-column: 2 / 3;
            grid-row: 1 / 3;
          }
        }
      `}</style>
    </div>
  );
}
