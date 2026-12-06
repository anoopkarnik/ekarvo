"use client";

import React, { useState } from "react";

interface HorizonStage {
  readonly id: string;
  readonly code: string;
  readonly label: string;
  readonly headline: string;
  readonly summary: string;
  readonly telemetry: readonly { label: string; value: string; emphasis?: boolean }[];
  readonly activeX: number;
}

const STAGES: readonly HorizonStage[] = [
  {
    id: "signal",
    code: "01",
    label: "Signal",
    headline: "Volume surges across Chennai & Pune queues (+38%)",
    summary:
      "Arrival rates climb ahead of next week's billing cutoff while three senior teams approach scheduled leave.",
    telemetry: [
      { label: "Queue Pressure", value: "31,730 units", emphasis: true },
      { label: "Cutoff Risk", value: "T-11 days" },
      { label: "Status", value: "Early signal captured" },
    ],
    activeX: 110,
  },
  {
    id: "forecast",
    code: "02",
    label: "Forecast",
    headline: "Pulse pinpoints a 269.1 FTE gap—and its margin cost",
    summary:
      "Multi-horizon planning surfaces exact staffing exposure and protects client commitments before SLAs fail.",
    telemetry: [
      { label: "Peak Exposure", value: "269.1 FTE", emphasis: true },
      { label: "Margin Impact", value: "30.0% -> 26.4%" },
      { label: "Window", value: "16-week horizon" },
    ],
    activeX: 345,
  },
  {
    id: "authority",
    code: "03",
    label: "Authority",
    headline: "Leaders compare trade-offs and set clear limits",
    summary:
      "A single simulation prices internal redeployment against overtime so leadership approves the safest path.",
    telemetry: [
      { label: "Gap Reduced", value: "631 -> 155 units", emphasis: true },
      { label: "Added Cost", value: "$3,344 modeled" },
      { label: "Approval", value: "Within budget floor" },
    ],
    activeX: 590,
  },
  {
    id: "drive",
    code: "04",
    label: "Drive",
    headline: "Drive applies captured expertise across systems",
    summary:
      "Company playbooks route work through direct rules, system APIs, portals, or human supervisors as needed.",
    telemetry: [
      { label: "Skill Active", value: "SLA Surge Rebalance", emphasis: true },
      { label: "Execution Path", value: "API + Lead sign-off" },
      { label: "Rule Drift", value: "Zero manual scripts" },
    ],
    activeX: 835,
  },
  {
    id: "outcome",
    code: "05",
    label: "Outcome",
    headline: "Work closes with proof—and sharpens tomorrow's plan",
    summary:
      "Verified service recovery updates operating forecasts automatically so institutional judgment compounds.",
    telemetry: [
      { label: "SLA Result", value: "99.1% delivered", emphasis: true },
      { label: "Verification", value: "Receipt confirmed" },
      { label: "Feedback", value: "Baseline updated" },
    ],
    activeX: 1070,
  },
] as const;

export function HeroOperatingHorizon() {
  const [activeIndex, setActiveIndex] = useState(1);
  const current = STAGES[activeIndex] ?? STAGES[1]!;

  return (
    <div
      className="ek-hero-horizon"
      role="region"
      aria-label="Operating intelligence to governed execution horizon"
    >
      {/* Integrated unbordered telemetry scrubber rail */}
      <div className="ek-horizon-rail" role="tablist" aria-label="Operating flow stages">
        {STAGES.map((stage, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={stage.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveIndex(idx)}
              className="ek-horizon-step"
            >
              <span className="ek-tabular ek-horizon-code">{stage.code}</span>
              <span className="ek-horizon-name">{stage.label}</span>
            </button>
          );
        })}
      </div>

      {/* Continuous Vector Signal Conduit (Original Graphic #1) */}
      <div className="ek-horizon-svg-wrap" aria-hidden="true">
        <svg viewBox="0 0 1180 112" width="100%" style={{ display: "block", height: "auto" }} preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="ek-conduit-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1e7a56" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#52d1a2" stopOpacity="1" />
              <stop offset="100%" stopColor="#7ed3b2" stopOpacity="0.85" />
            </linearGradient>
          </defs>

          {/* Architectural vertical alignment ticks */}
          {STAGES.map((stage) => (
            <line
              key={`tick-${stage.id}`}
              x1={stage.activeX}
              y1="22"
              x2={stage.activeX}
              y2="90"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />
          ))}

          {/* Background base architecture track */}
          <line x1="70" y1="56" x2="1110" y2="56" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" />
          <path
            d="M 110 56 C 220 18, 480 18, 590 56 C 700 94, 960 94, 1070 56"
            fill="none"
            stroke="rgba(126,211,178,0.22)"
            strokeWidth="1.25"
            strokeDasharray="4 4"
          />

          {/* Active energized progress arc up to current stage */}
          <line
            x1="110"
            y1="56"
            x2={current.activeX}
            y2="56"
            stroke="url(#ek-conduit-grad)"
            strokeWidth="3"
            className="ek-horizon-progress"
          />

          {/* Subtle ambient traveling flow pulse along horizontal conduit */}
          <circle r="3.5" fill="#a8ebd0" className="ek-horizon-pulse">
            <animateMotion dur="4.5s" repeatCount="indefinite" path="M 110 56 L 1070 56" />
          </circle>

          {/* Return learning arc from Outcome -> Signal */}
          <path
            d="M 1070 64 C 900 104, 280 104, 110 64"
            fill="none"
            stroke={activeIndex === 4 ? "#52d1a2" : "rgba(126,211,178,0.14)"}
            strokeWidth={activeIndex === 4 ? "2" : "1"}
          />

          {STAGES.map((stage, idx) => {
            const reached = idx <= activeIndex;
            const focused = idx === activeIndex;
            return (
              <g key={stage.id}>
                {focused && (
                  <circle
                    cx={stage.activeX}
                    cy={56}
                    r={18}
                    fill="rgba(82,209,162,0.16)"
                    stroke="rgba(82,209,162,0.45)"
                    strokeWidth="1"
                  />
                )}
                <circle
                  cx={stage.activeX}
                  cy={56}
                  r={focused ? 7.5 : 5}
                  fill={focused ? "#ffffff" : reached ? "#52d1a2" : "#1c2a30"}
                  stroke={reached ? "#52d1a2" : "rgba(255,255,255,0.28)"}
                  strokeWidth={focused ? 3 : 1.5}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Integrated Architectural Telemetry Strip (No bordered cards) */}
      <div className="ek-horizon-readout">
        <div className="ek-horizon-narrative">
          <p className="ek-horizon-headline">{current.headline}</p>
          <p className="ek-horizon-summary">{current.summary}</p>
        </div>

        <div className="ek-horizon-metrics">
          {current.telemetry.map((item) => (
            <div key={item.label} className="ek-horizon-metric">
              <div className="ek-horizon-metric-label">{item.label}</div>
              <div
                className="ek-tabular ek-horizon-metric-val"
                style={{ color: item.emphasis ? "#7ed3b2" : "#f3f5f4" }}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .ek-hero-horizon {
          background: #0b1316;
          border: 1px solid #1e2d33;
          border-radius: 12px;
          padding: 1.5rem 2rem 1.75rem;
          color: #f3f5f4;
          box-shadow: 0 28px 70px rgba(11, 19, 22, 0.14);
        }
        .ek-horizon-rail {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          padding-bottom: 0.75rem;
          gap: 0.5rem;
        }
        .ek-horizon-step {
          min-height: 44px;
          background: transparent;
          border: 0;
          border-bottom: 2px solid transparent;
          padding: 0.4rem 0.25rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: #93a6a3;
          cursor: pointer;
          font-size: 0.88rem;
          font-weight: 500;
          text-align: left;
          transition: color 160ms ease, border-color 160ms ease;
        }
        .ek-horizon-step:hover {
          color: #ffffff;
        }
        .ek-horizon-step[aria-selected="true"] {
          color: #ffffff;
          border-bottom-color: #52d1a2;
        }
        .ek-horizon-code {
          font-size: 0.72rem;
          color: #52d1a2;
          font-weight: 600;
          letter-spacing: 0.08em;
        }
        .ek-horizon-svg-wrap {
          margin: 0.4rem 0 0.25rem;
        }
        .ek-horizon-readout {
          display: grid;
          grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
          gap: 2rem;
          align-items: center;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          padding-top: 1.15rem;
        }
        .ek-horizon-headline {
          margin: 0 0 0.35rem;
          color: #ffffff !important;
          font-size: 1.15rem !important;
          font-weight: 500;
          line-height: 1.3 !important;
        }
        .ek-horizon-summary {
          margin: 0;
          color: #a9bab7 !important;
          font-size: 0.92rem !important;
          line-height: 1.5 !important;
        }
        .ek-horizon-metrics {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 1rem;
          border-left: 1px solid rgba(255, 255, 255, 0.1);
          padding-left: 1.5rem;
        }
        .ek-horizon-metric-label {
          font-size: 0.72rem;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #93a6a3;
          margin-bottom: 0.2rem;
        }
        .ek-horizon-metric-val {
          font-size: 0.98rem;
          font-weight: 600;
          line-height: 1.25;
        }
        @media (prefers-reduced-motion: reduce) {
          .ek-horizon-pulse {
            display: none;
          }
          .ek-horizon-step {
            transition: none;
          }
        }
        @media (max-width: 900px) {
          .ek-hero-horizon {
            padding: 1.15rem;
          }
          .ek-horizon-rail {
            grid-template-columns: repeat(5, minmax(0, 1fr));
            overflow-x: auto;
          }
          .ek-horizon-readout {
            grid-template-columns: 1fr;
            gap: 1.15rem;
          }
          .ek-horizon-metrics {
            border-left: 0;
            border-top: 1px solid rgba(255, 255, 255, 0.1);
            padding-left: 0;
            padding-top: 1rem;
          }
        }
        @media (max-width: 600px) {
          .ek-horizon-rail {
            display: flex;
            flex-wrap: wrap;
            gap: 0.35rem 0.85rem;
          }
          .ek-horizon-step {
            flex: 0 0 auto;
          }
          .ek-horizon-metrics {
            grid-template-columns: 1fr;
            gap: 0.75rem;
          }
        }
      `}</style>
    </div>
  );
}
