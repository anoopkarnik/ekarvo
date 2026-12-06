"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

const STAGES: readonly SceneStageSpec[] = [
  { id: "planned", label: "Planned work", caption: "1,200 weekly invoices scheduled across manual staff, reallocation and Drive.", at: 0 },
  { id: "executed", label: "Execution", caption: "Drive matches eligible batches cleanly and holds 2 freight variances.", at: 0.48 },
  { id: "updated", label: "Updated plan", caption: "1,198 accepted outcomes return to update next week's Pulse plan.", at: 0.88 },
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
              See Pulse’s combined plan progress through Drive verification and return as accepted outcomes on the same operating commitment.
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

      {/* Horizontal 1,180px Reconciled Operating Timeline (1,000 + 120 + 80 = 1,200 -> 1,198 accepted + 2 held) */}
      <div className="ek-k-viewport--desktop-only">
        <svg
          viewBox="0 0 1180 280"
          width="100%"
          role="img"
          aria-label="Horizontal operating timeline showing 1,200 planned invoices moving through Drive execution to return 1,198 accepted outcomes and 2 held freight variances"
          style={{ display: "block", maxWidth: 1180, marginInline: "auto", overflow: "visible" }}
        >
          <line x1={30} y1={134} x2={1150} y2={134} stroke="#8FB0A2" strokeWidth={2.2} strokeDasharray="5 5" />

          {/* Left: Pulse Approved Operating Plan */}
          <g transform="translate(18, 22)">
            <rect x={0} y={0} width={250} height={190} rx={8} fill="#FFFFFF" stroke="#C5D3CB" strokeWidth={1.3} />
            <text x={18} y={30} fill="#176B61" fontSize={13} fontWeight={700}>Pulse operating plan</text>
            <text x={18} y={54} fill="#102F29" fontSize={15} fontWeight={700}>Scope · 1,200 invoices</text>
            <rect x={18} y={76} width={214} height={14} rx={3} fill="#E6EFEA" />
            <rect x={18} y={76} width={178} height={14} rx={3} fill="#102F29" />
            <rect x={196} y={76} width={22} height={14} rx={2} fill="#176B61" />
            <rect x={218} y={76} width={14} height={14} rx={2} fill="#4D9E8B" />
            <text x={18} y={114} fill="#495B51" fontSize={12.5}>1,000 base + 120 + 80</text>
            <text x={18} y={138} fill="#102F29" fontSize={13} fontWeight={650}>Donor floor ≥ 102% intact</text>
            <text x={18} y={168} fill="#176B61" fontSize={12.5}>80 automated sent to Drive</text>
          </g>

          {/* Center: Drive Execution Surface */}
          <g transform="translate(465, 22)">
            <rect x={0} y={0} width={260} height={190} rx={8} fill="#0D2622" stroke="#176B61" strokeWidth={1.4} />
            <text x={18} y={30} fill="#B9DCCE" fontSize={13} fontWeight={700}>Drive execution</text>
            <text x={18} y={54} fill="#FFFFFF" fontSize={15} fontWeight={700}>78 verified · 2 held</text>
            <rect x={18} y={74} width={224} height={42} rx={5} fill="#2A1D14" stroke="#BD9254" strokeWidth={1.2} />
            <text x={28} y={93} fill="#F2D5A9" fontSize={12.5} fontWeight={700}>INV-4082 · ₹500 freight held</text>
            <text x={28} y={109} fill="#FFFFFF" fontSize={12}>Exception paused until sign-off</text>
            <text x={18} y={146} fill="#CBE0D6" fontSize={12.5}>Receipts attached to cleared batches</text>
          </g>

          {/* Right: Updated Pulse Capacity Outlook */}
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
              Accepted · {acceptedCount.toLocaleString()} inv.
            </text>
            <rect x={18} y={76} width={214} height={14} rx={3} fill="#E6EFEA" />
            <rect x={18} y={76} width={accepted ? 210 : 186} height={14} rx={3} fill={accepted ? "#0E796E" : "#364C45"} />
            <text x={18} y={114} fill="#102F29" fontSize={13} fontWeight={650}>
              Held for review: {residualHeld} inv.
            </text>
            <text x={18} y={138} fill="#495B51" fontSize={12.5}>
              {accepted ? "Updated after accepted results" : "Awaiting accepted results"}
            </text>
            <text x={18} y={168} fill="#7B5624" fontSize={12.5} fontWeight={600}>Unapproved variances excluded</text>
          </g>

          {WORK_TILES.map((tile, idx) => {
            const startX = 276 + (idx % 6) * 26;
            const endX = tile.isException ? 580 : 755 + (idx % 6) * 24;
            const travel = accepted ? p : Math.min(0.45, p);
            const x = Math.round(startX + (endX - startX) * travel);
            const y = tile.isException ? 174 : idx < 6 ? 120 : idx < 12 ? 142 : 164;
            return (
              <g key={tile.id} transform={`translate(${x}, ${y})`}>
                <rect x={0} y={0} width={22} height={16} rx={3} fill={tile.color} />
                <text x={11} y={11.5} textAnchor="middle" fill="#FFFFFF" fontSize={9.5} fontWeight={700}>
                  {tile.id.slice(1)}
                </text>
              </g>
            );
          })}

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
            <strong>Planned work · 1,200 invoices</strong>
            <span>1,000 manual + 120 reallocation + 80 automated in Pulse with donor floor ≥ 102%.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Execution &amp; Accepted outcomes</strong>
            <span>1,198 accepted cleanly across teams &amp; Drive; 2 freight variances held on INV-4082.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Updated plan · {acceptedCount.toLocaleString()} accepted</strong>
            <span>Residual open items drop to {residualHeld} after verified receipts return.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
