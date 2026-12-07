"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

const STAGES: readonly SceneStageSpec[] = [
  { id: "planned", label: "Planned work", caption: "1,200 weekly invoices scheduled across manual staff, reallocation and Drive.", at: 0 },
  { id: "executed", label: "Execution", caption: "Drive verifies eligible invoices cleanly and pauses 2 freight variances.", at: 0.45 },
  { id: "updated", label: "Updated plan", caption: "1,198 accepted outcomes stream back into Pulse to update next week's outlook.", at: 0.85 },
] as const;

const STREAM_BATCHES = [
  { label: "01", lane: "upper", color: "#102F29" },
  { label: "02", lane: "mid", color: "#176B61" },
  { label: "03", lane: "low", color: "#4D9E8B" },
  { label: "04", lane: "upper", color: "#102F29" },
  { label: "05", lane: "mid", color: "#176B61" },
  { label: "06", lane: "low", color: "#4D9E8B" },
  { label: "EX", lane: "hold", color: "#BD9254" },
  { label: "07", lane: "upper", color: "#176B61" },
  { label: "08", lane: "mid", color: "#4D9E8B" },
] as const;

export function OutcomeFeedback({
  showHeader = true,
  forcedReducedMotion,
  forcedStage,
}: {
  showHeader?: boolean;
  forcedReducedMotion?: boolean;
  forcedStage?: number;
}) {
  const [applied, setApplied] = useState(true);
  const lifecycle = useSceneLifecycle({
    stages: STAGES,
    durationMs: 6500,
    initialStage: 2,
    forcedReducedMotion,
    forcedStage,
  });

  const p = lifecycle.reducedMotion ? 1 : lifecycle.progress;
  const accepted = applied && (lifecycle.stageIndex >= 2 || lifecycle.reducedMotion);
  const acceptedCount = accepted ? 1198 : 1120;
  const residualHeld = accepted ? 2 : 80;

  return (
    <div ref={lifecycle.containerRef} style={{ display: "grid", gap: "1.75rem" }}>
      {showHeader && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: "1.5rem",
          }}
        >
          <div style={{ maxWidth: "42rem" }}>
            <h2 style={{ marginBottom: "0.55rem" }}>
              Better decisions begin with better evidence.
            </h2>
            <p style={{ margin: 0, color: "#495B51" }}>
              Follow one continuous operating stream from Pulse’s 1,200-invoice plan through Drive verification back into live capacity.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <button
              type="button"
              className="ek-seg-btn ek-seg-btn--light"
              aria-pressed={applied}
              onClick={() => setApplied((v) => !v)}
            >
              {applied ? "Updated operating plan" : "Pre-execution forecast"}
            </button>
            {!lifecycle.reducedMotion && (
              <button
                type="button"
                aria-label="Replay operating timeline"
                onClick={lifecycle.replay}
                style={{
                  minWidth: 44,
                  minHeight: 44,
                  borderRadius: 999,
                  border: "1px solid #BAC7C0",
                  background: "#FFFFFF",
                  color: "#102F29",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Continuous Animated Stream: Plan -> Drive Verification Gate -> Accepted Return Loop -> Pulse */}
      <div className="ek-k-viewport--desktop-only">
        <svg
          viewBox="0 0 1200 315"
          width="100%"
          role="img"
          aria-label="Continuous operating stream flowing 1,200 planned invoices from Pulse through Drive verification into 1,198 accepted outcomes and 2 held freight variances"
          style={{ display: "block", maxWidth: 1200, marginInline: "auto", overflow: "visible" }}
        >
          <defs>
            <linearGradient id="ek-stream-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#102F29" stopOpacity="0.12" />
              <stop offset="48%" stopColor="#176B61" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#0E796E" stopOpacity="0.14" />
            </linearGradient>
          </defs>

          {/* Continuous Stream Ribbon Floor + Feedback Return Conduit */}
          <path
            d="M 245 112 C 380 112, 405 124, 520 124 L 680 124 C 790 124, 830 112, 955 112 L 955 196 C 830 196, 790 184, 680 184 L 520 184 C 405 184, 380 196, 245 196 Z"
            fill="url(#ek-stream-grad)"
          />
          <path d="M 245 130 L 955 130" fill="none" stroke="#8FB0A2" strokeWidth={1.6} strokeDasharray="6 5" />
          <path d="M 245 154 L 955 154" fill="none" stroke="#176B61" strokeWidth={2.2} />
          <path d="M 245 178 L 955 178" fill="none" stroke="#4D9E8B" strokeWidth={1.6} strokeDasharray="6 5" />

          {/* Upper Continuous Feedback Loop Returning Verified Receipts Back Into Pulse */}
          <path
            d="M 1035 88 C 1035 28, 165 28, 165 88"
            fill="none"
            stroke="#176B61"
            strokeWidth={2}
            strokeDasharray={accepted ? undefined : "6 5"}
          />
          <text x={600} y={32} textAnchor="middle" fill="#176B61" fontSize={12.5} fontWeight={700}>
            Verified receipts feed next-week Pulse staffing &amp; automation headroom
          </text>

          {/* Exception Bypass Branch (2 invoices paused above 2% freight rule) */}
          <path d="M 600 184 C 600 228, 600 232, 600 248" fill="none" stroke="#BD9254" strokeWidth={2} />
          <g transform="translate(465, 248)">
            <rect x={0} y={0} width={270} height={46} rx={7} fill="#FDF6E9" stroke="#BD9254" strokeWidth={1.3} />
            <text x={135} y={20} textAnchor="middle" fill="#7B5624" fontSize={12.5} fontWeight={700}>
              2 Held · INV-4082 ₹500 freight &gt; 2%
            </text>
            <text x={135} y={37} textAnchor="middle" fill="#495B51" fontSize={11.5}>
              Paused cleanly for Financial Controller approval
            </text>
          </g>

          {/* Left Anchor: Pulse Planned Scope (1,200) */}
          <g transform="translate(20, 88)">
            <rect x={0} y={0} width={225} height={134} rx={10} fill="#FFFFFF" stroke="#C5D3CB" strokeWidth={1.5} />
            <text x={18} y={28} fill="#176B61" fontSize={12.5} fontWeight={700}>Pulse Operating Plan</text>
            <text x={18} y={54} fill="#102F29" fontSize={17} fontWeight={700}>1,200 planned</text>
            <rect x={18} y={68} width={189} height={12} rx={3} fill="#E6EFEA" />
            <rect x={18} y={68} width={157} height={12} rx={3} fill="#102F29" />
            <rect x={175} y={68} width={20} height={12} rx={2} fill="#176B61" />
            <rect x={195} y={68} width={12} height={12} rx={2} fill="#4D9E8B" />
            <text x={18} y={102} fill="#495B51" fontSize={12}>1,000 base + 120 + 80</text>
            <text x={18} y={120} fill="#0B5E54" fontSize={12} fontWeight={650}>Donor SLA ≥ 102% protected</text>
          </g>

          {/* Center Gateway: Drive Verification Gate */}
          <g transform="translate(490, 92)">
            <rect x={0} y={0} width={220} height={126} rx={10} fill="#0D2622" stroke="#176B61" strokeWidth={1.6} />
            <text x={18} y={28} fill="#8FE2C4" fontSize={12.5} fontWeight={700}>Drive Execution Gate</text>
            <text x={18} y={54} fill="#FFFFFF" fontSize={16} fontWeight={700}>PO &amp; Policy Check</text>
            <text x={18} y={80} fill="#CBE0D6" fontSize={12}>1,198 clear verification</text>
            <text x={18} y={100} fill="#F2D5A9" fontSize={12} fontWeight={650}>2 exceptions diverted cleanly</text>
          </g>

          {/* Right Anchor: Updated Pulse Plan (1,198 accepted, 2 held) */}
          <g transform="translate(955, 88)">
            <rect
              x={0}
              y={0}
              width={225}
              height={134}
              rx={10}
              fill="#FFFFFF"
              stroke={accepted ? "#176B61" : "#C5D3CB"}
              strokeWidth={accepted ? 2 : 1.5}
            />
            <text x={18} y={28} fill="#176B61" fontSize={12.5} fontWeight={700}>Updated Pulse Outlook</text>
            <text x={18} y={54} fill="#102F29" fontSize={17} fontWeight={700}>
              {acceptedCount.toLocaleString()} inv. accepted
            </text>
            <rect x={18} y={68} width={189} height={12} rx={3} fill="#E6EFEA" />
            <rect x={18} y={68} width={accepted ? 186 : 162} height={12} rx={3} fill={accepted ? "#0E796E" : "#364C45"} />
            <text x={18} y={102} fill="#102F29" fontSize={12.5} fontWeight={650}>
              {residualHeld} held for review
            </text>
            <text x={18} y={120} fill="#495B51" fontSize={12}>
              {accepted ? "Receipts archived · Headroom live" : "Awaiting acceptance receipts"}
            </text>
          </g>

          {/* Animated Continuous Work Stream Tokens */}
          {STREAM_BATCHES.map((b, i) => {
            const offset = ((p + i * 0.11) % 1);
            const isHold = b.lane === "hold";
            const x = isHold
              ? 600
              : Math.round(265 + (925 - 265) * (accepted ? offset : Math.min(0.42, offset)));
            const y = isHold
              ? Math.round(192 + 42 * (accepted ? p : 0.35))
              : b.lane === "upper"
                ? 121
                : b.lane === "mid"
                  ? 145
                  : 169;
            return (
              <g key={b.label} transform={`translate(${x - 13}, ${y})`}>
                <rect x={0} y={0} width={26} height={18} rx={4} fill={b.color} stroke="#FFFFFF" strokeWidth={0.8} />
                <text x={13} y={12.5} textAnchor="middle" fill="#FFFFFF" fontSize={9.5} fontWeight={700}>
                  {b.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Mobile Sequential Flow */}
      <div className="ek-k-mobile-view">
        <div className="ek-k-mobile-stack">
          <div className="ek-k-mobile-node">
            <strong>Planned work · 1,200 invoices</strong>
            <span>1,000 manual + 120 reallocation + 80 automated in Pulse with donor floor ≥ 102%.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Execution &amp; Accepted outcomes</strong>
            <span>1,198 accepted cleanly across teams &amp; Drive; 2 freight variances held on INV-4082.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Updated plan · {acceptedCount.toLocaleString()} inv.</strong>
            <span>Residual open items drop to {residualHeld} after verified receipts return.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
