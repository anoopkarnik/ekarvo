"use client";

import React, { useState } from "react";

type ConnectionNodeId = "apis" | "voice" | "documents" | "humans" | "workflows";

interface NodeDetail {
  readonly id: ConnectionNodeId;
  readonly label: string;
  readonly role: string;
  readonly example: string;
  readonly cx: number;
  readonly cy: number;
}

const ENTERPRISE_NODES: readonly NodeDetail[] = [
  {
    id: "apis",
    label: "Authorized APIs",
    role: "Direct, permissioned read and write integration across ticketing, ERP, and finance cores.",
    example: "Pulls queue arrival counts from ServiceNow and posts approved shift changes without screen scraping.",
    cx: 185,
    cy: 112,
  },
  {
    id: "voice",
    label: "Voice & Speech",
    role: "Clarity-enhanced real-time voice guidance and conversational updates during high-volume service hours.",
    example: "Assists bilingual delivery desks with accent clarity and policy-checked call wrap notes.",
    cx: 860,
    cy: 112,
  },
  {
    id: "documents",
    label: "Document Intelligence",
    role: "Extracts structured meaning from claims packets, invoices, statements, and payer attachments.",
    example: "Validates missing evidence in benefit appeals before forwarding clean cases for human sign-off.",
    cx: 165,
    cy: 302,
  },
  {
    id: "humans",
    label: "Human Collaboration",
    role: "Keeps operations leads, delivery managers, and finance approvers directly inside exceptions that matter.",
    example: "Escalates margin-impacting shift transfers with full supporting context instead of raw spreadsheets.",
    cx: 875,
    cy: 302,
  },
  {
    id: "workflows",
    label: "Business Workflows",
    role: "Connects client web portals and legacy systems cleanly when no direct integration exists.",
    example: "Bridges external payer portals with internal rosters while preserving named responsibility and timestamps.",
    cx: 520,
    cy: 365,
  },
] as const;

export function ConnectedEnterpriseMap() {
  const [selectedId, setSelectedId] = useState<ConnectionNodeId>("apis");
  const active = ENTERPRISE_NODES.find((n) => n.id === selectedId) ?? ENTERPRISE_NODES[0]!;

  return (
    <div className="ek-connected-wrap" role="region" aria-label="Connected enterprise infrastructure">
      {/* Coherent Environmental Composition (Original Graphic #5) */}
      <div className="ek-connected-canvas">
        <svg
          className="ek-connected-svg-desktop"
          viewBox="0 0 1040 420"
          width="100%"
          style={{ display: "block", width: "100%", height: "auto", aspectRatio: "1040 / 420" }}
          aria-hidden="true"
        >
          {/* Concentric Orbital Context Rings */}
          <ellipse cx="520" cy="205" rx="370" ry="155" fill="none" stroke="#d9d4c6" strokeWidth="1" strokeDasharray="4 4" />
          <ellipse cx="520" cy="205" rx="225" ry="105" fill="none" stroke="#cfc9b9" strokeWidth="1" />

          {/* Connection conduits linking every surround node to the existing systems core */}
          {ENTERPRISE_NODES.map((node) => {
            const isSelected = node.id === selectedId;
            return (
              <line
                key={node.id}
                x1={node.cx}
                y1={node.cy}
                x2={520}
                y2={205}
                stroke={isSelected ? "#0f5c57" : "#c7c1b2"}
                strokeWidth={isSelected ? "2.75" : "1.5"}
              />
            );
          })}

          {/* Center Core: Customer's Existing Systems — Never Replaced */}
          <rect x="355" y="138" width="330" height="134" rx="14" fill="#0b1316" stroke="#0f5c57" strokeWidth="2" />
          <text x="520" y="173" textAnchor="middle" fontSize="11" fontWeight="700" fill="#7ed3b2" letterSpacing="1.2">
            YOUR EXISTING SYSTEMS
          </text>
          <text x="520" y="198" textAnchor="middle" fontSize="15" fontWeight="600" fill="#ffffff">
            CRM · ERP · HRMS · Client Portals
          </text>
          <text x="520" y="224" textAnchor="middle" fontSize="12" fill="#a9bab7">
            Ekarvo orchestrates around production records
          </text>
          <text x="520" y="242" textAnchor="middle" fontSize="12" fill="#7ed3b2">
            without forcing a core platform replacement
          </text>

          {/* Surrounding Coherent Enterprise Nodes */}
          {ENTERPRISE_NODES.map((node) => {
            const isSelected = node.id === selectedId;
            const bx = node.cx - 102;
            const by = node.cy - 25;
            return (
              <g key={node.id}>
                <rect
                  x={bx}
                  y={by}
                  width="204"
                  height="50"
                  rx="8"
                  fill={isSelected ? "#0f5c57" : "#ffffff"}
                  stroke={isSelected ? "#0f5c57" : "#c7c1b2"}
                  strokeWidth="1.5"
                />
                <text
                  x={node.cx}
                  y={node.cy + 5}
                  textAnchor="middle"
                  fontSize="13.5"
                  fontWeight="600"
                  fill={isSelected ? "#ffffff" : "#121619"}
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Mobile Legible Connected Hub Composition (< 640px) */}
        <div className="ek-connected-mobile-hub" aria-hidden="true">
          <div className="ek-connected-mobile-core">
            <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#7ed3b2", letterSpacing: "0.08em" }}>
              YOUR EXISTING SYSTEMS
            </div>
            <div style={{ fontSize: "1rem", fontWeight: 600, color: "#ffffff", marginTop: "0.2rem" }}>
              CRM · ERP · HRMS · Client Portals
            </div>
            <div style={{ fontSize: "0.82rem", color: "#a9bab7", marginTop: "0.25rem" }}>
              Orchestrated in place—zero core replacements
            </div>
          </div>
        </div>

        {/* Accessible Interaction Rail for All Surrounding Modalities */}
        <div className="ek-connected-tabs" role="tablist" aria-label="Enterprise connection capabilities">
          {ENTERPRISE_NODES.map((node) => (
            <button
              key={node.id}
              type="button"
              role="tab"
              aria-selected={selectedId === node.id}
              onClick={() => setSelectedId(node.id)}
              className="ek-connected-btn"
            >
              {node.label}
            </button>
          ))}
        </div>

        <div className="ek-connected-detail">
          <div style={{ maxWidth: "46rem" }}>
            <strong style={{ color: "#121619", fontSize: "1.05rem" }}>{active.label}</strong>
            <p style={{ margin: "0.3rem 0 0", fontSize: "0.95rem", color: "#444c54" }}>
              {active.role}
            </p>
          </div>
          <div style={{ borderLeft: "2px solid #0f5c57", paddingLeft: "1rem", maxWidth: "28rem", fontSize: "0.88rem", color: "#121619" }}>
            <strong>Operational example:</strong> {active.example}
          </div>
        </div>
      </div>

      <style>{`
        .ek-connected-canvas {
          background: #ffffff;
          border: 1px solid #d7d4cb;
          border-radius: 12px;
          padding: 1.5rem;
        }
        .ek-connected-tabs {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 0.5rem;
          border-top: 1px solid #dedad0;
          padding-top: 1.15rem;
          margin-top: 0.75rem;
        }
        .ek-connected-btn {
          min-height: 44px;
          border-radius: 6px;
          border: 1px solid #cfc9ba;
          background: #f7f6f2;
          color: #121619;
          font-size: 0.85rem;
          font-weight: 500;
          padding: 0.45rem 0.65rem;
          cursor: pointer;
        }
        .ek-connected-btn[aria-selected="true"] {
          background: #0f5c57;
          border-color: #0f5c57;
          color: #ffffff;
          font-weight: 600;
        }
        .ek-connected-detail {
          margin-top: 1.15rem;
          padding-top: 1.15rem;
          border-top: 1px solid #e7e3d9;
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 1.25rem;
          align-items: center;
        }
        .ek-connected-mobile-hub {
          display: none;
        }
        @media (max-width: 900px) {
          .ek-connected-tabs {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 640px) {
          .ek-connected-svg-desktop {
            display: none !important;
          }
          .ek-connected-mobile-hub {
            display: block;
            margin-bottom: 0.75rem;
          }
          .ek-connected-mobile-core {
            background: #0b1316;
            border: 1.5px solid #0f5c57;
            border-radius: 10px;
            padding: 1rem;
            text-align: center;
          }
        }
        @media (max-width: 560px) {
          .ek-connected-tabs {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
