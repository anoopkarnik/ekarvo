"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

type PulseLensId = "exposure" | "simulation" | "commercial";

const PULSE_LENSES: Record<
  PulseLensId,
  {
    readonly label: string;
    readonly image: string;
    readonly alt: string;
    readonly objectPos: string;
    readonly focalNote: string;
    readonly focalMetric: string;
  }
> = {
  exposure: {
    label: "Portfolio Exposure",
    image: "/images/products/pulse-portfolio-live.png",
    alt: "Ekarvo Pulse Command Center showing 269.1 FTE projected capacity exposure across client accounts",
    objectPos: "52% 28%",
    focalNote: "Forecasts uncovered staffing pressure weeks ahead of delivery cutoffs.",
    focalMetric: "Peak exposure 269.1 FTE · 16-wk outlook",
  },
  simulation: {
    label: "Scenario Simulation",
    image: "/images/products/pulse-decision-lab-live.png",
    alt: "Ekarvo Pulse Decision Lab comparing baseline staffing gap against simulated internal redeployment",
    objectPos: "54% 38%",
    focalNote: "Prices internal team moves against overtime before a manager commits changes.",
    focalMetric: "Gap 631 -> 155 units · $3,344 modeled cost",
  },
  commercial: {
    label: "Commercial Impact",
    image: "/images/products/pulse-commercial-live.png",
    alt: "Ekarvo Pulse Contract and Margin view checking contribution margin before discount approval",
    objectPos: "54% 48%",
    focalNote: "Tests pricing concessions directly against live delivery costs and margin floors.",
    focalMetric: "Proposal margin 35.93% · Margin floor verified",
  },
};

export function PulseProductStage() {
  const [lens, setLens] = useState<PulseLensId>("exposure");
  const active = PULSE_LENSES[lens];

  return (
    <div className="ek-pulse-stage">
      <div className="ek-pulse-copy">
        <h2 style={{ color: "#ffffff", marginBottom: "1rem" }}>
          Ekarvo Pulse plans with commercial precision.
        </h2>
        <p style={{ color: "#b4c4c1", fontSize: "1.06rem", lineHeight: 1.6, marginBottom: "1.5rem" }}>
          See staffing pressure across client delivery centers, weigh real
          reallocation trade-offs, and protect contract margin before approving
          overtime or hiring.
        </p>

        {/* Precision Selector Rail */}
        <div className="ek-pulse-lenses" role="tablist" aria-label="Pulse workspace capabilities">
          {(Object.keys(PULSE_LENSES) as PulseLensId[]).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={lens === id}
              onClick={() => setLens(id)}
              className="ek-pulse-lens-btn"
            >
              <span>{PULSE_LENSES[id].label}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ))}
        </div>

        <div style={{ marginTop: "2rem" }}>
          <Link className="product-link ek-link-mint" href="/landing/products/operations-os">
            Explore Ekarvo Pulse <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Real Authentic @2x Pulse Product Composition (Cropped cleanly for crisp reading) */}
      <div className="ek-pulse-frame-shell">
        <div className="ek-pulse-crop">
          <img
            src={active.image}
            alt={active.alt}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: active.objectPos,
              display: "block",
            }}
          />
        </div>
        <div className="ek-pulse-meta">
          <span>{active.focalNote}</span>
          <strong className="ek-tabular" style={{ color: "#7ed3b2", whiteSpace: "nowrap" }}>
            {active.focalMetric}
          </strong>
        </div>
      </div>

      <style>{`
        .ek-pulse-stage {
          display: grid;
          grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.22fr);
          gap: 3.25rem;
          align-items: center;
        }
        .ek-pulse-lenses {
          display: grid;
          border-top: 1px solid rgba(255, 255, 255, 0.14);
        }
        .ek-pulse-lens-btn {
          min-height: 48px;
          background: transparent;
          border: 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.14);
          color: #a9bab7;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.65rem 0;
          font-size: 0.96rem;
          font-weight: 500;
          cursor: pointer;
          text-align: left;
          transition: color 150ms ease, padding-left 150ms ease;
        }
        .ek-pulse-lens-btn:hover {
          color: #ffffff;
        }
        .ek-pulse-lens-btn[aria-selected="true"] {
          color: #7ed3b2;
          font-weight: 600;
          padding-left: 0.4rem;
        }
        .ek-link-mint {
          color: #7ed3b2 !important;
          font-weight: 600;
        }
        .ek-pulse-frame-shell {
          background: #131e23;
          border: 1px solid #263940;
          border-radius: 12px;
          padding: 0.85rem;
          box-shadow: 0 32px 80px rgba(0, 0, 0, 0.45);
        }
        .ek-pulse-crop {
          height: 430px;
          border-radius: 8px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.08);
          background: #f6f4ee;
        }
        .ek-pulse-meta {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 0.75rem;
          padding: 0.85rem 0.4rem 0.15rem;
          font-size: 0.86rem;
          color: #b4c4c1;
        }
        @media (max-width: 980px) {
          .ek-pulse-stage {
            grid-template-columns: 1fr;
            gap: 2rem;
          }
          .ek-pulse-crop {
            height: 360px;
          }
        }
        @media (max-width: 600px) {
          .ek-pulse-crop {
            height: 250px;
          }
        }
      `}</style>
    </div>
  );
}

type DriveChannelId = "rules" | "api" | "human";

const DRIVE_PATHS: Record<
  DriveChannelId,
  {
    readonly label: string;
    readonly routeTitle: string;
    readonly ruleApplied: string;
    readonly guardCheck: string;
    readonly confirmation: string;
  }
> = {
  rules: {
    label: "Deterministic Policy Rules",
    routeTitle: "Clear intake & qualification check",
    ruleApplied: "Applies client contract terms automatically without probabilistic guesswork.",
    guardCheck: "Flags incomplete documentation before work enters execution.",
    confirmation: "Logged with versioned rule reference",
  },
  api: {
    label: "Authorized System Dispatch",
    routeTitle: "Updates shift & portal records directly",
    ruleApplied: "Writes scoped updates across ticketing and client systems within hard caps.",
    guardCheck: "Stops automatically if volume exceeds authorized threshold.",
    confirmation: "Confirmed by upstream system receipt",
  },
  human: {
    label: "Supervisor Sign-Off",
    routeTitle: "Keeps edge judgment with accountable leads",
    ruleApplied: "Presents synthesized context and margin impact when human sign-off is required.",
    guardCheck: "Separates proposer from final approver on cost-bearing moves.",
    confirmation: "Recorded with named owner decision",
  },
};

export function DriveProductStage() {
  const [channel, setChannel] = useState<DriveChannelId>("api");
  const info = DRIVE_PATHS[channel];

  return (
    <div className="ek-drive-stage">
      {/* Sculptural Governance Engine Graphic (Original Graphic #2) */}
      <div className="ek-drive-graphic-box" role="region" aria-label="Ekarvo Drive governed execution model">
        <svg
          className="ek-drive-svg-desktop"
          viewBox="0 0 660 340"
          width="100%"
          style={{ display: "block", width: "100%", height: "auto", aspectRatio: "660 / 340" }}
          aria-hidden="true"
        >
          {/* Left: Captured Playbook */}
          <rect x="20" y="96" width="164" height="148" rx="10" fill="#ffffff" stroke="#ccc7b8" strokeWidth="1.25" />
          <text x="38" y="130" fontSize="11" fontWeight="700" fill="#0f5c57" letterSpacing="1">
            EXPERTISE
          </text>
          <text x="38" y="156" fontSize="15" fontWeight="600" fill="#121619">
            Client SOPs
          </text>
          <text x="38" y="177" fontSize="15" fontWeight="600" fill="#121619">
            &amp; Guardrails
          </text>
          <text x="38" y="210" fontSize="12" fill="#475056">
            Defined once,
          </text>
          <text x="38" y="226" fontSize="12" fill="#475056">
            shared cleanly
          </text>

          {/* Center: Intelligent Mechanism Router */}
          <line x1="184" y1="170" x2="254" y2="170" stroke="#0f5c57" strokeWidth="2.5" />
          <rect x="254" y="114" width="152" height="112" rx="10" fill="#0b1316" />
          <text x="330" y="152" textAnchor="middle" fontSize="11" fontWeight="700" fill="#7ed3b2" letterSpacing="1">
            EKARVO DRIVE
          </text>
          <text x="330" y="176" textAnchor="middle" fontSize="14" fontWeight="600" fill="#ffffff">
            Selects Best Path
          </text>
          <text x="330" y="198" textAnchor="middle" fontSize="12" fill="#a9bab7">
            Ceiling &amp; policy check
          </text>

          {/* Branching paths to right mechanisms */}
          <path
            d="M 406 144 C 446 144, 456 64, 492 64"
            fill="none"
            stroke={channel === "rules" ? "#0f5c57" : "#c5c0b1"}
            strokeWidth={channel === "rules" ? "2.8" : "1.5"}
          />
          <line
            x1="406"
            y1="170"
            x2="492"
            y2="170"
            stroke={channel === "api" ? "#0f5c57" : "#c5c0b1"}
            strokeWidth={channel === "api" ? "2.8" : "1.5"}
          />
          <path
            d="M 406 196 C 446 196, 456 276, 492 276"
            fill="none"
            stroke={channel === "human" ? "#0f5c57" : "#c5c0b1"}
            strokeWidth={channel === "human" ? "2.8" : "1.5"}
          />

          {/* Three Mechanism Terminals */}
          {[
            { id: "rules", y: 34, label: "Policy Rules" },
            { id: "api", y: 140, label: "System APIs" },
            { id: "human", y: 246, label: "Human Sign-Off" },
          ].map((node) => {
            const active = channel === node.id;
            return (
              <g key={node.id}>
                <rect
                  x="492"
                  y={node.y}
                  width="148"
                  height="60"
                  rx="8"
                  fill={active ? "#0f5c57" : "#ffffff"}
                  stroke={active ? "#0f5c57" : "#ccc7b8"}
                  strokeWidth="1.25"
                />
                <text
                  x="566"
                  y={node.y + 35}
                  textAnchor="middle"
                  fontSize="13.5"
                  fontWeight="600"
                  fill={active ? "#ffffff" : "#121619"}
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Compact Mobile Vertical Vector Flow (< 600px) */}
        <svg
          className="ek-drive-svg-mobile"
          viewBox="0 0 340 280"
          width="100%"
          style={{ width: "100%", height: "auto", aspectRatio: "340 / 280" }}
          aria-hidden="true"
        >
          <rect x="20" y="10" width="300" height="58" rx="8" fill="#ffffff" stroke="#ccc7b8" strokeWidth="1.25" />
          <text x="170" y="34" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f5c57" letterSpacing="1">
            EXPERTISE
          </text>
          <text x="170" y="54" textAnchor="middle" fontSize="14" fontWeight="600" fill="#121619">
            Client SOPs &amp; Guardrails
          </text>
          <line x1="170" y1="68" x2="170" y2="96" stroke="#0f5c57" strokeWidth="2.5" />
          <rect x="20" y="96" width="300" height="66" rx="8" fill="#0b1316" />
          <text x="170" y="122" textAnchor="middle" fontSize="11" fontWeight="700" fill="#7ed3b2" letterSpacing="1">
            EKARVO DRIVE
          </text>
          <text x="170" y="144" textAnchor="middle" fontSize="14" fontWeight="600" fill="#ffffff">
            Selects Best Execution Path
          </text>
          <path d="M 170 162 L 64 202" fill="none" stroke={channel === "rules" ? "#0f5c57" : "#c5c0b1"} strokeWidth="2" />
          <line x1="170" y1="162" x2="170" y2="202" stroke={channel === "api" ? "#0f5c57" : "#c5c0b1"} strokeWidth="2" />
          <path d="M 170 162 L 276 202" fill="none" stroke={channel === "human" ? "#0f5c57" : "#c5c0b1"} strokeWidth="2" />
          {[
            { id: "rules", x: 14, label: "Policy Rules" },
            { id: "api", x: 120, label: "System APIs" },
            { id: "human", x: 226, label: "Sign-Off" },
          ].map((n) => (
            <g key={n.id}>
              <rect
                x={n.x}
                y="202"
                width="100"
                height="52"
                rx="6"
                fill={channel === n.id ? "#0f5c57" : "#ffffff"}
                stroke={channel === n.id ? "#0f5c57" : "#ccc7b8"}
              />
              <text
                x={n.x + 50}
                y="233"
                textAnchor="middle"
                fontSize="12.5"
                fontWeight="600"
                fill={channel === n.id ? "#ffffff" : "#121619"}
              >
                {n.label}
              </text>
            </g>
          ))}
        </svg>

        {/* Mechanism switcher + detail strip */}
        <div className="ek-drive-tabs" role="tablist" aria-label="Execution mechanism inspection">
          {(Object.keys(DRIVE_PATHS) as DriveChannelId[]).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={channel === id}
              onClick={() => setChannel(id)}
              className="ek-drive-tab"
            >
              {DRIVE_PATHS[id].label}
            </button>
          ))}
        </div>

        <div className="ek-drive-readout">
          <div>
            <strong style={{ color: "#121619", fontSize: "0.95rem" }}>{info.routeTitle}</strong>
            <p style={{ margin: "0.25rem 0 0", fontSize: "0.88rem", color: "#444c54" }}>
              {info.ruleApplied} {info.guardCheck}
            </p>
          </div>
          <span className="ek-drive-badge">{info.confirmation}</span>
        </div>
      </div>

      {/* Right Narrative */}
      <div>
        <h2 style={{ marginBottom: "1rem" }}>
          Ekarvo Drive turns expertise into controlled action.
        </h2>
        <p style={{ marginBottom: "1.5rem", fontSize: "1.05rem", lineHeight: 1.6 }}>
          Automation fails when every change runs through fragile scripts or
          unconstrained prompts. Drive selects the safest execution method for
          each step while holding budget and risk decisions with people.
        </p>
        <Link className="product-link" href="/landing/products/autonomous-execution">
          Explore Ekarvo Drive <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <style>{`
        .ek-drive-stage {
          display: grid;
          grid-template-columns: minmax(0, 1.22fr) minmax(0, 0.78fr);
          gap: 3.25rem;
          align-items: center;
        }
        .ek-drive-graphic-box {
          background: #f7f6f1;
          border: 1px solid #d5d0c3;
          border-radius: 12px;
          padding: 1.5rem;
        }
        .ek-drive-tabs {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0.5rem;
          margin-top: 1rem;
          border-top: 1px solid #d5d0c3;
          padding-top: 1rem;
        }
        .ek-drive-svg-mobile {
          display: none;
        }
        .ek-drive-tab {
          min-height: 44px;
          border-radius: 6px;
          border: 1px solid #cfc9ba;
          background: #ffffff;
          color: #121619;
          font-size: 0.84rem;
          font-weight: 500;
          padding: 0.5rem 0.65rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
        }
        .ek-drive-tab[aria-selected="true"] {
          background: #0f5c57;
          border-color: #0f5c57;
          color: #ffffff;
          font-weight: 600;
        }
        .ek-drive-readout {
          margin-top: 1rem;
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 0.75rem;
          padding-top: 0.85rem;
          border-top: 1px solid #dfdace;
        }
        .ek-drive-badge {
          font-size: 0.78rem;
          font-weight: 600;
          color: #0f5c57;
          background: #e3f0eb;
          padding: 0.35rem 0.7rem;
          border-radius: 4px;
        }
        @media (max-width: 980px) {
          .ek-drive-stage {
            grid-template-columns: 1fr;
            gap: 2rem;
          }
          .ek-drive-graphic-box {
            order: 2;
          }
        }
        @media (max-width: 600px) {
          .ek-drive-svg-desktop {
            display: none !important;
          }
          .ek-drive-svg-mobile {
            display: block !important;
          }
          .ek-drive-tabs {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
