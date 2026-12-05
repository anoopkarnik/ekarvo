"use client";

import React, { useState } from "react";

type WorkflowLens = "claims" | "billing" | "staffing" | "audit";

const WORKFLOW_LENSES: Record<
  WorkflowLens,
  {
    readonly label: string;
    readonly skillTitle: string;
    readonly surfaceNote: string;
    readonly outputs: readonly [string, string, string, string];
  }
> = {
  claims: {
    label: "Claims Triage",
    skillTitle: "Benefit Exception Skill",
    surfaceNote: "Same policy logic reads attachments, checks coverage rules, and flags edge approvals.",
    outputs: ["Payer Portals", "Document Intake", "API Dispatch", "Lead Approval"],
  },
  billing: {
    label: "Billing Disputes",
    skillTitle: "Commercial Concession Skill",
    surfaceNote: "Evaluates invoice history, SLA penalties, and approval limits consistently across clients.",
    outputs: ["ERP Systems", "Ticket Desks", "Voice Escalation", "Finance Sign-Off"],
  },
  staffing: {
    label: "Shift Coverage",
    skillTitle: "Roster Rebalance Skill",
    surfaceNote: "Matches certified specialists to surge windows without duplicating manual shift spreadsheets.",
    outputs: ["HR Rosters", "Queue Routing", "Supervisor Desk", "Outcome Check"],
  },
  audit: {
    label: "Audit Preparation",
    skillTitle: "Compliance Proof Skill",
    surfaceNote: "Assembles source confirmations and exception logs identically across regional hubs.",
    outputs: ["Evidence Vault", "Client Reports", "Policy Registry", "Quality Lead"],
  },
};

export function ExpertisePrismGraphic() {
  const [lens, setLens] = useState<WorkflowLens>("claims");
  const [compareMode, setCompareMode] = useState<"ekarvo" | "siloed">("ekarvo");
  const current = WORKFLOW_LENSES[lens];

  return (
    <div className="ek-prism-wrap" role="region" aria-label="Reusable enterprise expertise model">
      {/* Architecture Comparison + Workflow Context Switcher */}
      <div className="ek-prism-controls">
        <div className="ek-prism-mode" role="group" aria-label="Operating approach comparison">
          <button
            type="button"
            aria-pressed={compareMode === "ekarvo"}
            onClick={() => setCompareMode("ekarvo")}
            className="ek-prism-toggle"
          >
            One Reusable Skill Infrastructure
          </button>
          <button
            type="button"
            aria-pressed={compareMode === "siloed"}
            onClick={() => setCompareMode("siloed")}
            className="ek-prism-toggle"
          >
            Separate Agents per Task
          </button>
        </div>

        <div className="ek-prism-workflows" role="tablist" aria-label="Example workflows sharing one skill">
          {(Object.keys(WORKFLOW_LENSES) as WorkflowLens[]).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={lens === id}
              onClick={() => {
                setCompareMode("ekarvo");
                setLens(id);
              }}
              className="ek-prism-chip"
            >
              {WORKFLOW_LENSES[id].label}
            </button>
          ))}
        </div>
      </div>

      {/* Original Signature Ekarvo Graphic #4 */}
      <div className="ek-prism-canvas">
        <svg
          className="ek-prism-svg-desktop"
          viewBox="0 0 1120 340"
          width="100%"
          style={{ display: "block", width: "100%", height: "auto", aspectRatio: "1120 / 340" }}
          aria-hidden="true"
        >
          {/* LEFT: Four Pillars of Institutional Knowledge */}
          {[
            { y: 42, text: "Documented SOPs" },
            { y: 114, text: "Client SLA Rules" },
            { y: 186, text: "Cost & Risk Bounds" },
            { y: 258, text: "Veteran Judgment" },
          ].map((input, idx) => (
            <g key={input.text}>
              <rect
                x="24"
                y={input.y}
                width="220"
                height="48"
                rx="6"
                fill="#141e22"
                stroke="rgba(255,255,255,0.16)"
              />
              <text x="42" y={input.y + 29} fontSize="13.5" fontWeight="500" fill="#e5ecea">
                {input.text}
              </text>
              {compareMode === "ekarvo" ? (
                <path
                  d={`M 244 ${input.y + 24} C 340 ${input.y + 24}, 370 170, 455 170`}
                  fill="none"
                  stroke="#52d1a2"
                  strokeOpacity={0.55 + idx * 0.12}
                  strokeWidth="2"
                />
              ) : (
                <path
                  d={`M 244 ${input.y + 24} C 350 ${input.y + 10}, 420 ${input.y + 40}, 845 ${input.y + 24}`}
                  fill="none"
                  stroke="#d97706"
                  strokeOpacity="0.65"
                  strokeDasharray="6 5"
                  strokeWidth="1.75"
                />
              )}
            </g>
          ))}

          {/* CENTER: Optical Reusable Skill Prism vs Siloed Chaos */}
          {compareMode === "ekarvo" ? (
            <g>
              <polygon
                points="455,170 560,64 665,170 560,276"
                fill="#0f3d39"
                stroke="#52d1a2"
                strokeWidth="2"
              />
              <text x="560" y="156" textAnchor="middle" fontSize="11" fontWeight="700" fill="#7ed3b2" letterSpacing="1.2">
                SHARED SKILL
              </text>
              <text x="560" y="179" textAnchor="middle" fontSize="14.5" fontWeight="600" fill="#ffffff">
                {current.skillTitle}
              </text>
              <text x="560" y="200" textAnchor="middle" fontSize="11.5" fill="#b4c4c1">
                Captured once
              </text>
            </g>
          ) : (
            <g>
              {[
                { y: 42, label: "Isolated Bot #1 (Drifted SOP)" },
                { y: 114, label: "Isolated Bot #2 (Stale SLA)" },
                { y: 186, label: "Custom Script #3 (No Escalation)" },
                { y: 258, label: "Ad-hoc Wrapper #4 (Duplicated)" },
              ].map((silo) => (
                <g key={silo.label}>
                  <rect
                    x="410"
                    y={silo.y}
                    width="300"
                    height="48"
                    rx="6"
                    fill="#1f1713"
                    stroke="#d97706"
                    strokeWidth="1.25"
                  />
                  <text x="560" y={silo.y + 29} textAnchor="middle" fontSize="13" fill="#fcd34d">
                    {silo.label}
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* RIGHT: Simultaneous Clean Execution Environments */}
          {current.outputs.map((outLabel, idx) => {
            const y = [42, 114, 186, 258][idx]!;
            return (
              <g key={outLabel}>
                {compareMode === "ekarvo" && (
                  <path
                    d={`M 665 170 C 750 170, 770 ${y + 24}, 850 ${y + 24}`}
                    fill="none"
                    stroke="#7ed3b2"
                    strokeWidth="2"
                  />
                )}
                <rect
                  x="850"
                  y={y}
                  width="244"
                  height="48"
                  rx="6"
                  fill={compareMode === "ekarvo" ? "#112422" : "#181c1e"}
                  stroke={compareMode === "ekarvo" ? "#52d1a2" : "rgba(255,255,255,0.14)"}
                />
                <text
                  x="972"
                  y={y + 29}
                  textAnchor="middle"
                  fontSize="13.5"
                  fontWeight="600"
                  fill={compareMode === "ekarvo" ? "#ffffff" : "#93a6a3"}
                >
                  {outLabel}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Mobile Legible Vertical Architecture View (< 640px) */}
        <div className="ek-prism-mobile-flow" aria-hidden="true">
          <div className="ek-prism-mobile-group">
            {["Documented SOPs", "Client SLA Rules", "Cost & Risk Bounds", "Veteran Judgment"].map((label) => (
              <div key={label} className="ek-prism-mobile-pill">
                {label}
              </div>
            ))}
          </div>
          <div className="ek-prism-mobile-connector" />
          <div
            className="ek-prism-mobile-core"
            style={{
              borderColor: compareMode === "ekarvo" ? "#52d1a2" : "#d97706",
              background: compareMode === "ekarvo" ? "#0f3d39" : "#1f1713",
            }}
          >
            <div style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.08em", color: compareMode === "ekarvo" ? "#7ed3b2" : "#fcd34d" }}>
              {compareMode === "ekarvo" ? "SHARED SKILL CORE" : "FRAGMENTED TASK SILOS"}
            </div>
            <div style={{ fontSize: "1rem", fontWeight: 600, color: "#ffffff", marginTop: "0.2rem" }}>
              {compareMode === "ekarvo" ? current.skillTitle : "4 Isolated Bots & Ad-Hoc Scripts"}
            </div>
          </div>
          <div className="ek-prism-mobile-connector" />
          <div className="ek-prism-mobile-group">
            {current.outputs.map((outLabel) => (
              <div
                key={outLabel}
                className="ek-prism-mobile-pill"
                style={{
                  borderColor: compareMode === "ekarvo" ? "#52d1a2" : "rgba(255,255,255,0.16)",
                  color: compareMode === "ekarvo" ? "#ffffff" : "#93a6a3",
                }}
              >
                {outLabel}
              </div>
            ))}
          </div>
        </div>

        <div className="ek-prism-caption">
          <strong style={{ color: compareMode === "ekarvo" ? "#7ed3b2" : "#fcd34d" }}>
            {compareMode === "ekarvo"
              ? `${current.label}: One shared rule set governs every surface.`
              : "Fragmented Agents: Policy changes require updating dozens of brittle tasks separately."}
          </strong>
          <span style={{ color: "#b4c4c1", fontSize: "0.9rem" }}>
            {compareMode === "ekarvo"
              ? current.surfaceNote
              : "Business logic forks, approvals disconnect, and operational teams return to spreadsheets."}
          </span>
        </div>
      </div>

      <style>{`
        .ek-prism-wrap {
          display: grid;
          gap: 1.25rem;
        }
        .ek-prism-controls {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 1rem;
        }
        .ek-prism-mode,
        .ek-prism-workflows {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }
        .ek-prism-toggle,
        .ek-prism-chip {
          min-height: 44px;
          border-radius: 6px;
          padding: 0.5rem 0.95rem;
          font-size: 0.86rem;
          font-weight: 500;
          cursor: pointer;
          border: 1px solid #2b3c42;
          background: #121c20;
          color: #b4c4c1;
        }
        .ek-prism-toggle[aria-pressed="true"] {
          background: #f7f6f2;
          border-color: #f7f6f2;
          color: #0b1316;
          font-weight: 600;
        }
        .ek-prism-chip[aria-selected="true"] {
          background: #52d1a2;
          border-color: #52d1a2;
          color: #0b1316;
          font-weight: 600;
        }
        .ek-prism-canvas {
          background: #0e171b;
          border: 1px solid #223238;
          border-radius: 12px;
          padding: 1.5rem;
          overflow: visible;
        }
        .ek-prism-mobile-flow {
          display: none;
        }
        .ek-prism-caption {
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          margin-top: 1rem;
          padding-top: 1rem;
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 0.5rem 1.5rem;
        }
        @media (max-width: 640px) {
          .ek-prism-canvas {
            padding: 1.1rem;
          }
          .ek-prism-svg-desktop {
            display: none !important;
          }
          .ek-prism-mobile-flow {
            display: grid;
            gap: 0.5rem;
          }
          .ek-prism-mobile-group {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0.45rem;
          }
          .ek-prism-mobile-pill {
            padding: 0.55rem 0.65rem;
            border-radius: 6px;
            background: #141e22;
            border: 1px solid rgba(255, 255, 255, 0.16);
            font-size: 0.82rem;
            font-weight: 500;
            color: #e5ecea;
            text-align: center;
          }
          .ek-prism-mobile-connector {
            width: 2px;
            height: 16px;
            background: #52d1a2;
            margin: 0 auto;
          }
          .ek-prism-mobile-core {
            padding: 0.85rem 1rem;
            border-radius: 8px;
            border: 1.5px solid;
            text-align: center;
          }
        }
      `}</style>
    </div>
  );
}
