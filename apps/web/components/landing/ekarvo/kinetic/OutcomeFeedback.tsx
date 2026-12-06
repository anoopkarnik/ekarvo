"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

const STAGES: readonly SceneStageSpec[] = [
  { id: "planned", label: "Planned work", caption: "Eighteen scheduled work objects leave the operating plan.", at: 0 },
  { id: "executed", label: "Execution", caption: "Work progresses in Drive; one exception pauses for review.", at: 0.48 },
  { id: "updated", label: "Updated plan", caption: "Accepted results update Pulse capacity headroom.", at: 0.88 },
] as const;

const WORK_TILES = Array.from({ length: 18 }, (_, i) => ({
  id: `#${String(i + 1).padStart(2, "0")}`,
  color: i === 13 ? "#BD9254" : i % 3 === 0 ? "#176B61" : i % 3 === 1 ? "#2A7C6F" : "#4869BB",
  isException: i === 13,
}));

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
  const projectedYield = accepted ? 512 : 476;
  const residualGap = accepted ? 119 : 155;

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
            <p style={{ margin: 0, color: "#52645A" }}>
              See every item flow from the operating plan through Drive verification back into future staffing forecasts.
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

      {/* Horizontal 1,180px Operating Timeline directly on Sage (#DDE9E0 / #E3EEE8) */}
      <div className="ek-k-viewport--desktop-only">
        <svg
          viewBox="0 0 1180 280"
          width="100%"
          role="img"
          aria-label="Horizontal operating timeline showing 18 numbered work objects moving from Pulse planned work through Drive execution and returning to the updated Pulse operating plan"
          style={{ display: "block", maxWidth: 1180, marginInline: "auto", overflow: "visible" }}
        >
          {/* Continuous timeline baseline rail */}
          <line x1={30} y1={134} x2={1150} y2={134} stroke="#8FB0A2" strokeWidth={2.2} strokeDasharray="5 5" />

          {/* Left: Compact Pulse operating plan */}
          <g transform="translate(18, 22)">
            <rect x={0} y={0} width={250} height={190} rx={8} fill="#FFFFFF" stroke="#C5D3CB" strokeWidth={1.3} />
            <text x={18} y={30} fill="#176B61" fontSize={13} fontWeight={700}>Pulse operating plan</text>
            <text x={18} y={54} fill="#102F29" fontSize={15} fontWeight={700}>Forecast · 476 u batch</text>
            <rect x={18} y={76} width={214} height={14} rx={3} fill="#E6EFEA" />
            <rect x={18} y={76} width={174} height={14} rx={3} fill="#4869BB" />
            <text x={18} y={114} fill="#52645A" fontSize={13}>Initial residual: 155 u</text>
            <text x={18} y={138} fill="#102F29" fontSize={13} fontWeight={650}>18 work packets queued</text>
            <text x={18} y={168} fill="#176B61" fontSize={13}>Donor floor safe (103.6%)</text>
          </g>

          {/* Center: Drive execution surface */}
          <g transform="translate(465, 22)">
            <rect x={0} y={0} width={260} height={190} rx={8} fill="#0D2622" stroke="#176B61" strokeWidth={1.4} />
            <text x={18} y={30} fill="#B9DCCE" fontSize={13} fontWeight={700}>Drive execution</text>
            <text x={18} y={54} fill="#FFFFFF" fontSize={15} fontWeight={700}>17 verified · 1 exception</text>
            <rect x={18} y={74} width={224} height={42} rx={5} fill="#2A1D14" stroke="#BD9254" strokeWidth={1.2} />
            <text x={28} y={93} fill="#F2D5A9" fontSize={13} fontWeight={700}>Item #14 held for review</text>
            <text x={28} y={109} fill="#FFFFFF" fontSize={13}>Exception unresolved until sign-off</text>
            <text x={18} y={146} fill="#CBE0D6" fontSize={13}>Receipts attached to 17 packets</text>
          </g>

          {/* Right: Updated Pulse operating plan (updates only after accepted results return) */}
          <g transform="translate(912, 22)">
            <rect
              x={0}
              y={0}
              width={250}
              height={190}
              rx={8}
              fill="#FFFFFF"
              stroke={accepted ? "#176B61" : "#C5D3CB"}
              strokeWidth={accepted ? 1.8 : 1.3}
            />
            <text x={18} y={30} fill="#176B61" fontSize={13} fontWeight={700}>Updated Pulse plan</text>
            <text x={18} y={54} fill="#102F29" fontSize={15} fontWeight={700}>
              Capacity · {projectedYield} u
            </text>
            <rect x={18} y={76} width={214} height={14} rx={3} fill="#E6EFEA" />
            <rect x={18} y={76} width={accepted ? 198 : 174} height={14} rx={3} fill={accepted ? "#0E796E" : "#4869BB"} />
            <text x={18} y={114} fill="#102F29" fontSize={13} fontWeight={650}>
              Residual gap: {residualGap} u
            </text>
            <text x={18} y={138} fill="#52645A" fontSize={13}>
              {accepted ? "Updated after accepted results" : "Awaiting accepted results"}
            </text>
            <text x={18} y={168} fill="#7B5624" fontSize={13} fontWeight={600}>1 exception excluded cleanly</text>
          </g>

          {/* ~18 small work-record objects retaining IDs and colors along track */}
          {WORK_TILES.map((tile, idx) => {
            const startX = 276 + (idx % 6) * 26;
            const endX = tile.isException ? 580 : 755 + (idx % 6) * 24;
            const travel = accepted ? p : Math.min(0.45, p);
            const x = Math.round(startX + (endX - startX) * travel);
            const y = tile.isException ? 110 : idx < 6 ? 120 : idx < 12 ? 142 : 164;
            return (
              <g key={tile.id} transform={`translate(${x}, ${y})`}>
                <rect x={0} y={0} width={22} height={16} rx={3} fill={tile.color} />
                <text x={11} y={11.5} textAnchor="middle" fill="#FFFFFF" fontSize={9.5} fontWeight={700}>
                  {tile.id.slice(1)}
                </text>
              </g>
            );
          })}

          {/* Four exact small labels underneath timeline */}
          {[
            { x: 140, label: "Planned work" },
            { x: 595, label: "Execution" },
            { x: 820, label: "Accepted outcomes" },
            { x: 1038, label: "Updated plan" },
          ].map((item) => (
            <text key={item.label} x={item.x} y={248} textAnchor="middle" fill="#102F29" fontSize={13.5} fontWeight={650}>
              {item.label}
            </text>
          ))}
        </svg>
      </div>

      {/* Mobile Sequential Flow */}
      <div className="ek-k-mobile-view">
        <div className="ek-k-mobile-stack">
          <div className="ek-k-mobile-node">
            <strong>Planned work · 476 u batch</strong>
            <span>18 work objects scheduled in Pulse with 103.6% donor floor.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Execution &amp; Accepted outcomes</strong>
            <span>17 accepted cleanly in Drive; item #14 held for human review.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Updated plan · {projectedYield} u capacity</strong>
            <span>Residual backlog narrows to {residualGap} u after verified receipts return.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
