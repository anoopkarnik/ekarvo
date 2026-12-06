"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

const STAGES: readonly SceneStageSpec[] = [
  { id: "start", label: "Intake starts", caption: "Eighteen work packets enter both systems.", at: 0 },
  { id: "mid", label: "Elapsed T+2", caption: "Top stream overloads Review; bottom releases according to Review capacity.", at: 0.55 },
  { id: "end", label: "Comparison settled", caption: "Queue builds under local task speedup; balanced flow protects delivery.", at: 0.9 },
] as const;

const EIGHTEEN_ITEMS = Array.from({ length: 18 }, (_, i) => ({
  id: String(i + 1).padStart(2, "0"),
}));

/** P4.2 — Stacked 1,180 x 150 streams comparing Optimize individual tasks vs. Optimize the operation. */
export function ApproachSystemFlowComparison({
  forcedReducedMotion,
}: {
  forcedReducedMotion?: boolean;
}) {
  const [compared, setCompared] = useState(true);
  const lifecycle = useSceneLifecycle({
    stages: STAGES,
    durationMs: 6000,
    initialStage: 2,
    forcedReducedMotion,
  });

  const p = lifecycle.reducedMotion ? 1 : compared ? lifecycle.progress : 0.12;

  return (
    <div ref={lifecycle.containerRef} style={{ display: "grid", gap: "1.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#B9DCCE", display: "block", marginBottom: "0.35rem" }}>
            System capacity &amp; queue comparison (elapsed T+2 hrs)
          </span>
          <p style={{ margin: 0, color: "#CBE0D6", maxWidth: "56ch", fontSize: "1rem" }}>
            Both models begin with 18 work packets and the same Review station capacity (8 packets/hr). Speeding up only Preparation creates congestion ahead of Review.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button
            type="button"
            className="ek-seg-btn"
            aria-pressed={compared}
            onClick={() => {
              setCompared(true);
              lifecycle.replay();
            }}
          >
            Compare approaches
          </button>
          {!lifecycle.reducedMotion && (
            <button
              type="button"
              aria-label="Replay simulation"
              onClick={lifecycle.replay}
              className="ek-seg-btn"
              style={{ minWidth: 44, paddingInline: "0.65rem" }}
            >
              <RotateCcw size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Desktop Stacked 1,180 x 150 Streams */}
      <div className="ek-k-viewport--desktop-only" style={{ display: "grid", gap: "1.25rem", maxWidth: 1180 }}>
        {/* Top Stream: Optimize individual tasks */}
        <div style={{ background: "#12342E", border: "1px solid #355C53", borderRadius: 9, padding: "1rem 1.15rem", display: "grid", gap: "0.55rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
            <strong style={{ color: "#FFFFFF" }}>Optimize individual tasks.</strong>
            <span style={{ color: "#F2D5A9", fontWeight: 650 }}>Prepare 2x faster · Review unchanged &rarr; Queue accumulates</span>
          </div>
          <svg viewBox="0 0 1140 124" width="100%" height="124" role="img" aria-label="Top stream shows amber queue accumulating between Prepare and Review stations">
            {[
              { x: 30, label: "Prepare (2x)", w: 180 },
              { x: 520, label: "Review (8/hr)", w: 180 },
              { x: 930, label: "Complete", w: 180 },
            ].map((st) => (
              <g key={st.label} transform={`translate(${st.x}, 10)`}>
                <rect x={0} y={0} width={st.w} height={104} rx={7} fill="#0D2622" stroke="#4D8074" strokeWidth={1.3} />
                <text x={st.w / 2} y={24} textAnchor="middle" fill="#CBE0D6" fontSize={13} fontWeight={650}>{st.label}</text>
              </g>
            ))}
            {EIGHTEEN_ITEMS.map((item, idx) => {
              const completed = idx < Math.round(5 * p);
              const queued = !completed && idx < 5 + Math.round(11 * p);
              const x = completed ? 948 + idx * 30 : queued ? 245 + (idx - 5) * 23 : 42 + (idx % 3) * 32;
              const y = completed ? 58 : queued ? 34 + (idx % 2) * 34 : 58;
              return (
                <g key={item.id} transform={`translate(${x}, ${y})`}>
                  <rect x={0} y={0} width={20} height={22} rx={3} fill={queued ? "#BD9254" : completed ? "#176B61" : "#4869BB"} />
                  <text x={10} y={14.5} textAnchor="middle" fill="#FFFFFF" fontSize={9.5} fontWeight={700}>{item.id}</text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Bottom Stream: Optimize the operation */}
        <div style={{ background: "#12342E", border: "1.5px solid #B9DCCE", borderRadius: 9, padding: "1rem 1.15rem", display: "grid", gap: "0.55rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
            <strong style={{ color: "#FFFFFF" }}>Optimize the operation.</strong>
            <span style={{ color: "#B9DCCE", fontWeight: 650 }}>Paced release matches Review capacity &rarr; Balanced flow to Complete</span>
          </div>
          <svg viewBox="0 0 1140 124" width="100%" height="124" role="img" aria-label="Bottom stream paces intake to Review capacity and completes work cleanly">
            {[
              { x: 30, label: "Prepare (paced)", w: 180 },
              { x: 520, label: "Review (+protected)", w: 180 },
              { x: 930, label: "Complete", w: 180 },
            ].map((st) => (
              <g key={st.label} transform={`translate(${st.x}, 10)`}>
                <rect x={0} y={0} width={st.w} height={104} rx={7} fill="#0D2622" stroke="#B9DCCE" strokeWidth={1.3} />
                <text x={st.w / 2} y={24} textAnchor="middle" fill="#FFFFFF" fontSize={13} fontWeight={650}>{st.label}</text>
              </g>
            ))}
            {EIGHTEEN_ITEMS.map((item, idx) => {
              const completed = idx < Math.round(12 * p);
              const inReview = !completed && idx < Math.round(15 * p);
              const x = completed ? 938 + (idx % 6) * 26 : inReview ? 536 + (idx % 3) * 42 : 42 + (idx % 3) * 32;
              const y = completed ? (idx < 6 ? 46 : 74) : 60;
              return (
                <g key={item.id} transform={`translate(${x}, ${y})`}>
                  <rect x={0} y={0} width={20} height={22} rx={3} fill={completed ? "#176B61" : "#2D7A6E"} stroke="#B9DCCE" strokeWidth={0.8} />
                  <text x={10} y={14.5} textAnchor="middle" fill="#FFFFFF" fontSize={9.5} fontWeight={700}>{item.id}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Mobile Comparison Summary */}
      <div className="ek-k-mobile-view">
        <div className="ek-k-mobile-stack">
          <div className="ek-k-mobile-node">
            <strong>Optimize individual tasks</strong>
            <span>Faster preparation backs up 11 work tiles in amber ahead of fixed Review capacity.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Optimize the operation</strong>
            <span>Release aligns to downstream Review headroom, moving completed tiles steadily through.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** P4.4 — Stop rebuilding the same business knowledge: 4 workflows converging duplicate strips into 1 shared document. */
export function ApproachReuseVisual({
  forcedReducedMotion,
}: {
  forcedReducedMotion?: boolean;
}) {
  const lifecycle = useSceneLifecycle({
    stages: STAGES,
    durationMs: 5500,
    initialStage: 2,
    forcedReducedMotion,
  });

  const converged = lifecycle.stageIndex >= 1 || lifecycle.reducedMotion;
  const workflows = ["Claims Intake SOP", "Payer Follow-up Guide", "Invoice Reconciliation", "Vendor Audit Runbook"];

  return (
    <div ref={lifecycle.containerRef} style={{ display: "grid", gap: "1.5rem" }}>
      <div className="ek-k-viewport--desktop-only">
        <div style={{ maxWidth: 1180, marginInline: "auto", display: "grid", gap: "0.75rem" }}>
          {/* 4 Workflow Documents Across the Page */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "1rem" }}>
            {workflows.map((wf) => (
              <div
                key={wf}
                style={{
                  background: "#FFFFFF",
                  borderRadius: 9,
                  border: "1px solid #C6D4CC",
                  padding: "0.9rem",
                  display: "grid",
                  gap: "0.45rem",
                }}
              >
                <strong style={{ fontSize: "0.875rem", color: "#102F29" }}>{wf}</strong>
                <div style={{ fontSize: "0.78rem", color: "#52645A" }}>Local step sequence</div>
                <div
                  style={{
                    padding: "0.38rem 0.55rem",
                    borderRadius: 5,
                    background: converged ? "#EAF4EF" : "#F5EDE0",
                    borderLeft: `3px solid ${converged ? "#176B61" : "#BD9254"}`,
                    fontSize: "0.78rem",
                    fontWeight: 650,
                    color: converged ? "#176B61" : "#7B5624",
                    transition: "all 450ms ease",
                  }}
                >
                  {converged ? "Linked to shared rule" : "Duplicated approval rule"}
                </div>
              </div>
            ))}
          </div>

          {/* Converging Lines */}
          <svg viewBox="0 0 1180 64" width="100%" height="64" aria-hidden="true">
            {[140, 440, 740, 1040].map((x) => (
              <path
                key={x}
                d={`M ${x} 0 C ${x} 32, 590 26, 590 64`}
                fill="none"
                stroke="#176B61"
                strokeWidth={converged ? 2.2 : 1.2}
                strokeDasharray={converged ? undefined : "4 4"}
              />
            ))}
          </svg>

          {/* Common Reusable Document */}
          <div
            style={{
              maxWidth: 520,
              marginInline: "auto",
              background: "#0D2622",
              color: "#FFFFFF",
              borderRadius: 10,
              border: "1.5px solid #176B61",
              padding: "1rem 1.25rem",
              display: "grid",
              gap: "0.35rem",
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#B9DCCE" }}>
              Single Shared Capability · Authority &amp; Tolerance Policy v4.1
            </span>
            <strong style={{ fontSize: "1rem" }}>
              Updated once, inherited across all four connected workflows
            </strong>
          </div>
        </div>
      </div>

      <div className="ek-k-mobile-view">
        <div className="ek-k-mobile-stack">
          <div className="ek-k-mobile-node">
            <strong>4 Separate Workflow Documents</strong>
            <span>Previously maintained duplicated threshold and sign-off rules in each SOP.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>1 Reusable Capability Record</strong>
            <span>Single source connects back to all 4 active workflows cleanly.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
