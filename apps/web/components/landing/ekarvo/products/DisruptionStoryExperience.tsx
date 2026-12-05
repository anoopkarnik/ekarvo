"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

interface StoryFrame {
  readonly step: string;
  readonly shortLabel: string;
  readonly title: string;
  readonly summary: string;
  readonly backlogPct: number;
  readonly capacityPct: number;
  readonly marginValue: string;
  readonly statusColor: string;
  readonly tokenPosPct: number;
  readonly sealState: string;
  readonly learningLoopActive: boolean;
}

const STORY_FRAMES: readonly StoryFrame[] = [
  {
    step: "01",
    shortLabel: "Disruption",
    title: "Unexpected arrival spike hits morning operations.",
    summary: "Priority healthcare claims arrive 38% above forecast across two delivery centers ahead of cutoff.",
    backlogPct: 86,
    capacityPct: 52,
    marginValue: "26.1% at risk",
    statusColor: "#9a4a04",
    tokenPosPct: 8,
    sealState: "Unresolved surge",
    learningLoopActive: false,
  },
  {
    step: "02",
    shortLabel: "Constraint",
    title: "Pulse isolates the exact staffing shortfall.",
    summary: "Accounts for active rosters and planned team leave simultaneously—pinpointing where qualified reserve capacity sits.",
    backlogPct: 86,
    capacityPct: 52,
    marginValue: "26.1% exposed",
    statusColor: "#92400e",
    tokenPosPct: 26,
    sealState: "Shortfall scoped",
    learningLoopActive: false,
  },
  {
    step: "03",
    shortLabel: "Options",
    title: "Candidate responses are ranked against client margin.",
    summary: "Competing trade-offs—redeploying flexible capacity versus paid overtime—are priced before any action runs.",
    backlogPct: 68,
    capacityPct: 74,
    marginValue: "30.4% protected",
    statusColor: "#0f5c57",
    tokenPosPct: 45,
    sealState: "Option selected",
    learningLoopActive: false,
  },
  {
    step: "04",
    shortLabel: "Execution",
    title: "Drive dispatches the approved playbook cleanly.",
    summary: "Roster systems, intake prioritization, and team leads receive synchronized updates within pre-set budget bounds.",
    backlogPct: 42,
    capacityPct: 84,
    marginValue: "30.4% holding",
    statusColor: "#0f5c57",
    tokenPosPct: 64,
    sealState: "In governed execution",
    learningLoopActive: false,
  },
  {
    step: "05",
    shortLabel: "Verification",
    title: "Results are confirmed before the case closes.",
    summary: "Completion requires matching confirmations from downstream delivery systems rather than assuming success.",
    backlogPct: 18,
    capacityPct: 88,
    marginValue: "31.2% realized",
    statusColor: "#1e7a56",
    tokenPosPct: 83,
    sealState: "Outcome confirmed",
    learningLoopActive: false,
  },
  {
    step: "06",
    shortLabel: "Learning",
    title: "Verified performance calibrates the next cycle.",
    summary: "Measured clearance speed and true recovery cost strengthen future predictions automatically.",
    backlogPct: 14,
    capacityPct: 92,
    marginValue: "31.5% baseline",
    statusColor: "#1e7a56",
    tokenPosPct: 96,
    sealState: "Model calibrated",
    learningLoopActive: true,
  },
] as const;

export function DisruptionStoryExperience() {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPlaying(false);
      return;
    }
    const id = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % STORY_FRAMES.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [playing]);

  const current = STORY_FRAMES[idx] ?? STORY_FRAMES[0]!;

  return (
    <div className="ek-story-shell" role="region" aria-label="Interactive disruption-to-verification narrative">
      {/* Unified 6-Stage Hairline Track */}
      <div className="ek-story-rail" role="tablist" aria-label="Operational journey stages">
        {STORY_FRAMES.map((frame, frameIdx) => (
          <button
            key={frame.step}
            type="button"
            role="tab"
            aria-selected={idx === frameIdx}
            onClick={() => {
              setPlaying(false);
              setIdx(frameIdx);
            }}
            className="ek-story-tab"
          >
            <span className="ek-tabular ek-story-step-num">{frame.step}</span>
            <span>{frame.shortLabel}</span>
          </button>
        ))}
      </div>

      {/* Persistent Transformation Canvas — Same Objects Morphing Smoothly */}
      <div className="ek-story-canvas">
        <div className="ek-story-copy-col">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginBottom: "1rem" }}>
            <span className="ek-tabular" style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0f5c57", letterSpacing: "0.08em" }}>
              STAGE {current.step} OF 06
            </span>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="ek-story-play-btn"
              aria-label={playing ? "Pause progression" : "Auto-advance progression"}
            >
              {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
              <span>{playing ? "Pause" : "Play sequence"}</span>
            </button>
          </div>
          <h3 style={{ fontSize: "1.65rem", lineHeight: 1.2, marginBottom: "0.85rem" }}>
            {current.title}
          </h3>
          <p style={{ margin: 0, fontSize: "1.02rem", color: "#444c54" }}>
            {current.summary}
          </p>
        </div>

        {/* Continuous Object State Visual (Original Graphic #3) */}
        <div className="ek-story-objects">
          {/* Object 1: Continuous Progress Conduit + Travelling Token */}
          <div className="ek-obj-conduit">
            <div className="ek-obj-track">
              <div
                className="ek-obj-fill"
                style={{ width: `${current.tokenPosPct}%`, background: current.statusColor }}
              />
              <div
                className="ek-obj-token"
                style={{ left: `${current.tokenPosPct}%`, borderColor: current.statusColor }}
              />
            </div>
            <div className="ek-obj-conduit-labels">
              <span>Disruption</span>
              <span style={{ color: current.statusColor, fontWeight: 600 }}>{current.sealState}</span>
              <span>Calibrated</span>
            </div>
          </div>

          {/* Object 2 & 3: Morphing Demand vs Available Capacity Bars */}
          <div className="ek-obj-meters">
            <div>
              <div className="ek-obj-meter-head">
                <span>Active Queue Load</span>
                <span className="ek-tabular">{current.backlogPct}% of peak</span>
              </div>
              <div className="ek-obj-bar-bg">
                <div
                  className="ek-obj-bar-fill"
                  style={{ width: `${current.backlogPct}%`, background: "#121619" }}
                />
              </div>
            </div>

            <div>
              <div className="ek-obj-meter-head">
                <span>Covered Staffing Capacity</span>
                <span className="ek-tabular">{current.capacityPct}% covered</span>
              </div>
              <div className="ek-obj-bar-bg">
                <div
                  className="ek-obj-bar-fill"
                  style={{ width: `${current.capacityPct}%`, background: current.statusColor }}
                />
              </div>
            </div>
          </div>

          {/* Object 4: Commercial Margin + Feedback Indicator */}
          <div className="ek-obj-footer">
            <div>
              <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "#444c54" }}>
                Contribution Margin State
              </div>
              <div className="ek-tabular" style={{ fontSize: "1.25rem", fontWeight: 600, color: current.statusColor }}>
                {current.marginValue}
              </div>
            </div>

            <div
              className="ek-obj-feedback"
              style={{
                borderColor: current.learningLoopActive ? "#1e7a56" : "#c5c0b1",
                color: current.learningLoopActive ? "#0f5c57" : "#444c54",
                background: current.learningLoopActive ? "#e3f0eb" : "#ffffff",
              }}
            >
              {current.learningLoopActive
                ? "Forecast weights recalibrated"
                : "Awaiting confirmed close"}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .ek-story-shell {
          background: #ffffff;
          border: 1px solid #d7d4cb;
          border-radius: 12px;
          overflow: hidden;
        }
        .ek-story-rail {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          border-bottom: 1px solid #d7d4cb;
          background: #f7f6f2;
        }
        .ek-story-tab {
          min-height: 52px;
          border: 0;
          border-right: 1px solid #e4e0d6;
          background: transparent;
          padding: 0.75rem 0.9rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.88rem;
          font-weight: 500;
          color: #444c54;
          cursor: pointer;
          text-align: left;
          transition: background-color 150ms ease, color 150ms ease;
        }
        .ek-story-tab:last-child {
          border-right: 0;
        }
        .ek-story-tab[aria-selected="true"] {
          background: #0f5c57;
          color: #ffffff;
          font-weight: 600;
        }
        .ek-story-step-num {
          font-size: 0.72rem;
          color: inherit;
        }
        .ek-story-canvas {
          padding: 2.25rem;
          display: grid;
          grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
          gap: 3rem;
          align-items: center;
        }
        .ek-story-play-btn {
          min-height: 44px;
          padding: 0.45rem 0.9rem;
          border-radius: 6px;
          border: 1px solid #c5c0b1;
          background: #f7f6f2;
          color: #121619;
          font-size: 0.84rem;
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          cursor: pointer;
        }
        .ek-story-objects {
          background: #f7f6f2;
          border: 1px solid #e0dcd1;
          border-radius: 10px;
          padding: 1.5rem;
          display: grid;
          gap: 1.35rem;
        }
        .ek-obj-track {
          position: relative;
          height: 8px;
          background: #dedad0;
          border-radius: 999px;
        }
        .ek-obj-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 420ms cubic-bezier(0.22, 1, 0.36, 1), background-color 300ms ease;
        }
        .ek-obj-token {
          position: absolute;
          top: 50%;
          width: 18px;
          height: 18px;
          border-radius: 999px;
          background: #ffffff;
          border: 3px solid #0f5c57;
          transform: translate(-50%, -50%);
          transition: left 420ms cubic-bezier(0.22, 1, 0.36, 1), border-color 300ms ease;
        }
        .ek-obj-conduit-labels {
          margin-top: 0.5rem;
          display: flex;
          justify-content: space-between;
          font-size: 0.78rem;
          color: #444c54;
        }
        .ek-obj-meters {
          display: grid;
          gap: 0.9rem;
        }
        .ek-obj-meter-head {
          display: flex;
          justify-content: space-between;
          font-size: 0.84rem;
          font-weight: 500;
          color: #121619;
          margin-bottom: 0.35rem;
        }
        .ek-obj-bar-bg {
          height: 10px;
          border-radius: 999px;
          background: #dedad0;
          overflow: hidden;
        }
        .ek-obj-bar-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 420ms cubic-bezier(0.22, 1, 0.36, 1), background-color 300ms ease;
        }
        .ek-obj-footer {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 0.75rem;
          border-top: 1px solid #d7d4cb;
          padding-top: 1rem;
        }
        .ek-obj-feedback {
          font-size: 0.82rem;
          font-weight: 600;
          padding: 0.45rem 0.75rem;
          border: 1px solid;
          border-radius: 6px;
          background: #ffffff;
          transition: opacity 260ms ease, border-color 260ms ease;
        }
        @media (prefers-reduced-motion: reduce) {
          .ek-obj-fill,
          .ek-obj-token,
          .ek-obj-bar-fill,
          .ek-obj-feedback {
            transition: none;
          }
        }
        @media (max-width: 960px) {
          .ek-story-rail {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
          .ek-story-tab {
            border-bottom: 1px solid #e4e0d6;
          }
          .ek-story-canvas {
            grid-template-columns: 1fr;
            gap: 1.75rem;
            padding: 1.5rem;
          }
        }
        @media (max-width: 560px) {
          .ek-story-rail {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
      `}</style>
    </div>
  );
}
