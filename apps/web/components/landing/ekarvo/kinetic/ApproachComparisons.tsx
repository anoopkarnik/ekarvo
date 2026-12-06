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

const TOTAL_MINUTES = 40;

type PacketZone = "prepare" | "queue" | "review" | "complete";

interface PacketSimState {
  id: string;
  zone: PacketZone;
  queueIndex: number;
  completeIndex: number;
}

/** Deterministic discrete-time queueing model over T = 0..40 min for 18 identical work packets. */
function simulateApproach(
  elapsedMin: number,
  options: { prepDur: number; reviewDur: number; wipCap?: number },
): { packets: PacketSimState[]; completeCount: number; queueCount: number } {
  const { prepDur, reviewDur, wipCap } = options;
  const arrivalRate = 2.0; // 1 new packet enters every 2.0 minutes (last arrives at t=34)
  let prevPrepEnd = 0;
  let prevReviewEnd = 0;
  const results: Omit<PacketSimState, "queueIndex" | "completeIndex">[] = [];
  const revEndTimes: number[] = [];

  for (let i = 0; i < EIGHTEEN_ITEMS.length; i++) {
    const arrival = i * arrivalRate;
    const wipGate =
      wipCap && i >= wipCap ? (revEndTimes[i - wipCap] ?? arrival) : arrival;
    const prepStart = Math.max(arrival, wipGate, prevPrepEnd);
    const prepEnd = prepStart + prepDur * (wipCap ? 1 : 0.72);
    prevPrepEnd = prepStart + 1.0; // single preparation lane cadence
    const revStart = Math.max(prepEnd, prevReviewEnd);
    const revEnd = revStart + reviewDur;
    prevReviewEnd = revEnd;
    revEndTimes.push(revEnd);

    let zone: PacketZone = "prepare";
    if (elapsedMin >= revEnd) {
      zone = "complete";
    } else if (elapsedMin >= revStart) {
      zone = "review";
    } else if (elapsedMin >= prepEnd) {
      zone = "queue";
    } else {
      zone = "prepare";
    }
    results.push({ id: EIGHTEEN_ITEMS[i]!.id, zone });
  }

  let qIdx = 0;
  let cIdx = 0;
  const packets: PacketSimState[] = results.map((r) => ({
    ...r,
    queueIndex: r.zone === "queue" ? qIdx++ : -1,
    completeIndex: r.zone === "complete" ? cIdx++ : -1,
  }));
  return { packets, completeCount: cIdx, queueCount: qIdx };
}

/** P4.2 — Stacked 1,180 x 150 discrete-time queueing streams comparing Optimize individual tasks vs. Optimize the operation. */
export function ApproachSystemFlowComparison({
  forcedReducedMotion,
}: {
  forcedReducedMotion?: boolean;
}) {
  const [compared, setCompared] = useState(true);
  const lifecycle = useSceneLifecycle({
    stages: STAGES,
    durationMs: 6500,
    initialStage: 2,
    forcedReducedMotion,
  });

  const p = lifecycle.reducedMotion ? 1 : compared ? lifecycle.progress : 0.2;
  const elapsedMin = Math.round(p * TOTAL_MINUTES);
  const topSim = simulateApproach(elapsedMin, { prepDur: 1.5, reviewDur: 4.0 });
  const bottomSim = simulateApproach(elapsedMin, { prepDur: 1.8, reviewDur: 2.45, wipCap: 2 });

  return (
    <div ref={lifecycle.containerRef} style={{ display: "grid", gap: "1.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#B9DCCE", display: "block", marginBottom: "0.35rem" }}>
            System capacity &amp; queue simulation (T = {elapsedMin} / {TOTAL_MINUTES} min · 18 identical packets)
          </span>
          <p style={{ margin: 0, color: "#CBE0D6", maxWidth: "58ch", fontSize: "1rem" }}>
            Packets arrive every 2.0 min. Speeding up only Preparation fills the Review backlog ahead of a fixed 4.0 min/packet Review station. Coordinating WIP release and Review capacity protects flow.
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
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", fontSize: "0.875rem" }}>
            <div>
              <strong style={{ color: "#FFFFFF" }}>Optimize individual tasks.</strong>{" "}
              <span style={{ color: "#CBE0D6", fontSize: "0.8125rem" }}>
                (Prepare 1.5m/pkt · Review fixed 4.0m/pkt)
              </span>
            </div>
            <span style={{ color: "#F2D5A9", fontWeight: 650 }}>
              Completed: {topSim.completeCount} · Waiting in Review queue: {topSim.queueCount}
            </span>
          </div>
          <svg viewBox="0 0 1140 132" width="100%" height="132" role="img" aria-label="Top stream shows amber queue accumulating between Prepare and Review stations">
            {[
              { x: 24, label: "Prepare (1.5m)", w: 175, stroke: "#4D8074" },
              { x: 224, label: `Review Backlog (${topSim.queueCount})`, w: 280, stroke: "#BD9254" },
              { x: 528, label: "Review (4.0m/pkt)", w: 195, stroke: "#4D8074" },
              { x: 750, label: `Complete (${topSim.completeCount})`, w: 366, stroke: "#4D8074" },
            ].map((st, idx) => (
              <g key={st.label} transform={`translate(${st.x}, 10)`}>
                <rect x={0} y={0} width={st.w} height={112} rx={7} fill={idx === 1 ? "#241E15" : "#0D2622"} stroke={st.stroke} strokeWidth={1.3} strokeDasharray={idx === 1 ? "4 3" : undefined} />
                <text x={14} y={24} fill={idx === 1 ? "#F2D5A9" : "#CBE0D6"} fontSize={12.5} fontWeight={650}>{st.label}</text>
              </g>
            ))}
            {topSim.packets.map((pkt, idx) => {
              const x =
                pkt.zone === "complete"
                  ? 764 + (pkt.completeIndex % 10) * 34
                  : pkt.zone === "review"
                    ? 544 + (idx % 4) * 36
                    : pkt.zone === "queue"
                      ? 238 + (pkt.queueIndex % 9) * 28
                      : 38 + (idx % 4) * 34;
              const y =
                pkt.zone === "complete"
                  ? pkt.completeIndex < 10 ? 48 : 80
                  : pkt.zone === "queue"
                    ? pkt.queueIndex < 9 ? 48 : 80
                    : 64;
              return (
                <g key={pkt.id} transform={`translate(${x}, ${y})`}>
                  <rect x={0} y={0} width={22} height={22} rx={3.5} fill={pkt.zone === "queue" ? "#BD9254" : pkt.zone === "complete" ? "#176B61" : "#4869BB"} />
                  <text x={11} y={14.5} textAnchor="middle" fill="#FFFFFF" fontSize={9.5} fontWeight={700}>{pkt.id}</text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Bottom Stream: Optimize the operation */}
        <div style={{ background: "#12342E", border: "1.5px solid #B9DCCE", borderRadius: 9, padding: "1rem 1.15rem", display: "grid", gap: "0.55rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", fontSize: "0.875rem" }}>
            <div>
              <strong style={{ color: "#FFFFFF" }}>Optimize the operation.</strong>{" "}
              <span style={{ color: "#CBE0D6", fontSize: "0.8125rem" }}>
                (WIP cap 2 · Review strengthened 2.45m/pkt)
              </span>
            </div>
            <span style={{ color: "#B9DCCE", fontWeight: 650 }}>
              Completed: {bottomSim.completeCount} · Waiting in Review queue: {bottomSim.queueCount}
            </span>
          </div>
          <svg viewBox="0 0 1140 132" width="100%" height="132" role="img" aria-label="Bottom stream paces intake to Review capacity and completes work cleanly">
            {[
              { x: 24, label: "Prepare (WIP cap 2)", w: 175, stroke: "#B9DCCE" },
              { x: 224, label: `Buffer (${bottomSim.queueCount})`, w: 280, stroke: "#4D8074" },
              { x: 528, label: "Review (2.45m/pkt)", w: 195, stroke: "#B9DCCE" },
              { x: 750, label: `Complete (${bottomSim.completeCount})`, w: 366, stroke: "#B9DCCE" },
            ].map((st, idx) => (
              <g key={st.label} transform={`translate(${st.x}, 10)`}>
                <rect x={0} y={0} width={st.w} height={112} rx={7} fill="#0D2622" stroke={st.stroke} strokeWidth={1.3} strokeDasharray={idx === 1 ? "4 3" : undefined} />
                <text x={14} y={24} fill="#FFFFFF" fontSize={12.5} fontWeight={650}>{st.label}</text>
              </g>
            ))}
            {bottomSim.packets.map((pkt, idx) => {
              const x =
                pkt.zone === "complete"
                  ? 764 + (pkt.completeIndex % 10) * 34
                  : pkt.zone === "review"
                    ? 544 + (idx % 4) * 36
                    : pkt.zone === "queue"
                      ? 238 + pkt.queueIndex * 32
                      : 38 + (idx % 4) * 34;
              const y =
                pkt.zone === "complete"
                  ? pkt.completeIndex < 10 ? 48 : 80
                  : 64;
              return (
                <g key={pkt.id} transform={`translate(${x}, ${y})`}>
                  <rect x={0} y={0} width={22} height={22} rx={3.5} fill={pkt.zone === "complete" ? "#176B61" : pkt.zone === "queue" ? "#BD9254" : "#2D7A6E"} stroke="#B9DCCE" strokeWidth={0.8} />
                  <text x={11} y={14.5} textAnchor="middle" fill="#FFFFFF" fontSize={9.5} fontWeight={700}>{pkt.id}</text>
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
