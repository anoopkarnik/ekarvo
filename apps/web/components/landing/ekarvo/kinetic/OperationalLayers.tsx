"use client";

import { useMemo } from "react";
import {
  KineticScene,
  ReducedMotionScene,
  SceneControls,
  SceneViewport,
  WorkObject,
} from "./primitives";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

const STAGES: readonly SceneStageSpec[] = [
  {
    id: "separated",
    label: "Four layers",
    caption:
      "Demand, qualified capacity, service commitments and commercial economics operate as coupled layers.",
    at: 0,
  },
  {
    id: "intake",
    label: "Commitment arrives",
    caption:
      "Incoming commitment CLM-408 (+476 claims follow-up units) enters the Demand layer.",
    at: 0.2,
  },
  {
    id: "illuminate",
    label: "Relationships trace",
    caption:
      "Pulse checks qualified capacity, protects donor queue commitments and models $3,344 incremental cost.",
    at: 0.45,
  },
  {
    id: "aligned",
    label: "Model aligns",
    caption:
      "All four layers lock into one feasible operating plan with bounded donor-team exposure.",
    at: 0.7,
  },
  {
    id: "decision",
    label: "Dispatch to Drive",
    caption:
      "Approved operating decision DEC-77 is released to Drive with scope, skill eligibility and cutoff.",
    at: 0.88,
  },
] as const;

/** Isometric projection mapping local plane coords (u in [0..1], v in [0..1]) + plane height z. */
function iso(u: number, v: number, zPx: number) {
  const originX = 528;
  const originY = 74 + zPx;
  const widthX = 216;
  const depthY = 104;
  return {
    x: originX + (u - v) * widthX,
    y: originY + (u + v) * depthY * 0.56,
  };
}

function planePolygon(zPx: number) {
  const p0 = iso(0, 0, zPx);
  const p1 = iso(1, 0, zPx);
  const p2 = iso(1, 1, zPx);
  const p3 = iso(0, 1, zPx);
  return `${p0.x},${p0.y} ${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

export function OperationalLayers({
  forcedReducedMotion,
  forcedStage,
}: {
  forcedReducedMotion?: boolean;
  forcedStage?: number;
}) {
  const lifecycle = useSceneLifecycle({
    stages: STAGES,
    durationMs: 8400,
    initialStage: 2,
    forcedReducedMotion,
    forcedStage,
  });

  const p = lifecycle.progress;
  const stageIdx = lifecycle.stageIndex;

  // Compute smooth layer compression when converging (stage 3 -> 4)
  const alignT = Math.max(0, Math.min(1, (p - 0.65) / 0.2));
  const gapY = lerp(112, 86, alignT);
  const zPositions = useMemo(
    () => [0, gapY, gapY * 2, gapY * 3],
    [gapY],
  );

  const commitmentVisible = stageIdx >= 1;
  const traceActive = stageIdx >= 2;
  const aligned = stageIdx >= 3;
  const dispatched = stageIdx >= 4;

  // Compute tracked work object intersection coordinates on each layer
  const clmPos = useMemo(() => {
    const enterT = stageIdx >= 1 ? Math.min(1, Math.max(0.25, (p - 0.16) / 0.18)) : 0;
    const u = stageIdx === 0 ? 0.28 : lerp(0.14, 0.56, enterT);
    const v = 0.52;
    return [0, 1, 2, 3].map((layer) => iso(u, v, zPositions[layer]!));
  }, [p, stageIdx, zPositions]);

  const layerSpecs = [
    {
      idx: 0,
      name: "1 · Demand & work",
      detail: "+476 claims follow-up before 17:00 cutoff",
      fill: "#143D35",
      stroke: "#68B49E",
    },
    {
      idx: 1,
      name: "2 · Capacity & expertise",
      detail: "9 eligible flex operators · donor protected",
      fill: "#11332C",
      stroke: "#489886",
    },
    {
      idx: 2,
      name: "3 · Service & quality",
      detail: "Gap closes 631 → 155 · QA guard 98%",
      fill: "#0E2A24",
      stroke: "#2D8A7B",
    },
    {
      idx: 3,
      name: "4 · Commercial economics",
      detail: "+$3,344 incremental cost · 26.4% margin",
      fill: "#0B211D",
      stroke: "#B9DCCE",
    },
  ] as const;

  const arrivalBars = [0.42, 0.64, 0.52, 0.78, 0.92, 0.85, 0.61, 0.48];

  const mobileFallback = (
    <div className="ek-k-mobile-stack">
      {layerSpecs.map((layer) => (
        <div
          key={layer.name}
          className="ek-k-mobile-node"
          data-active={traceActive || layer.idx === 0 ? "true" : "false"}
        >
          <strong>{layer.name}</strong>
          <span>{layer.detail}</span>
        </div>
      ))}
      {dispatched && (
        <div className="ek-k-mobile-node" data-active="true">
          <strong>DEC-77 released to Drive</strong>
          <span>CLM-408 scope, skill SKL-RCM-04 & verification rules attached.</span>
        </div>
      )}
    </div>
  );

  return (
    <KineticScene
      label="Pulse four-layer isometric operational intelligence model"
      eyebrow="Pulse Intelligence"
      title="Four operational layers in one commitment decision"
      lifecycle={lifecycle}
      theme="dark"
      controls={false}
    >
      <SceneViewport
        viewBox="0 0 1000 620"
        ariaTitle="Isometric four-plane diagram showing Demand, Capacity, Service Commitments, and Commercial Economics aligning around commitment CLM-408"
        mobileFallback={mobileFallback}
      >
        <defs>
          <linearGradient id="ek-iso-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B9DCCE" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#176B61" stopOpacity="0.3" />
          </linearGradient>
        </defs>

        {/* Subtle structural backdrop grid */}
        <g opacity={0.14} stroke="#B9DCCE" strokeWidth={0.8}>
          {[140, 260, 380, 500].map((y) => (
            <line key={y} x1={40} y1={y} x2={960} y2={y} strokeDasharray="3 7" />
          ))}
        </g>

        {/* Render planes bottom-to-top for natural isometric depth */}
        {[3, 2, 1, 0].map((idx) => {
          const z = zPositions[idx]!;
          const spec = layerSpecs[idx]!;
          const leftAnchor = iso(0, 0.85, z);
          const rightAnchor = iso(0.96, 0.55, z);

          return (
            <g key={spec.name}>
              {/* Plane base & crisp isometric edge */}
              <polygon
                points={planePolygon(z)}
                fill={spec.fill}
                fillOpacity={aligned ? 0.94 : 0.84}
                stroke={traceActive ? spec.stroke : "#295349"}
                strokeWidth={traceActive ? 1.8 : 1.2}
              />

              {/* Layer-specific procedural geometry */}
              {idx === 0 && (
                <g>
                  {/* Arrival distribution stems along demand plane */}
                  {arrivalBars.map((val, i) => {
                    const u = 0.14 + i * 0.095;
                    const basePt = iso(u, 0.24, z);
                    const h = val * (stageIdx >= 1 ? 30 : 20);
                    return (
                      <line
                        key={i}
                        x1={basePt.x}
                        y1={basePt.y}
                        x2={basePt.x}
                        y2={basePt.y - h}
                        stroke={i >= 4 && stageIdx >= 1 ? "#E7BA78" : "#B9DCCE"}
                        strokeWidth={5}
                        strokeLinecap="round"
                        opacity={0.85}
                      />
                    );
                  })}
                  {/* Baseline queue node */}
                  {(() => {
                    const q = iso(0.24, 0.65, z);
                    return (
                      <circle
                        cx={q.x}
                        cy={q.y}
                        r={8}
                        fill="#176B61"
                        stroke="#B9DCCE"
                        strokeWidth={1.4}
                      />
                    );
                  })()}
                </g>
              )}

              {idx === 1 && (
                <g>
                  {/* Eligible workforce nodes & flex pool bridge */}
                  {[0.24, 0.42, 0.6, 0.78].map((u, i) => {
                    const nodePt = iso(u, 0.34, z);
                    const lit = traceActive && i !== 3;
                    return (
                      <g key={i}>
                        <circle
                          cx={nodePt.x}
                          cy={nodePt.y}
                          r={8.5}
                          fill={lit ? "#B9DCCE" : "#18463D"}
                          stroke={i === 3 ? "#D28A2B" : "#B9DCCE"}
                          strokeWidth={1.5}
                        />
                        {lit && (
                          <path
                            d={`M${nodePt.x - 3} ${nodePt.y} L${nodePt.x} ${nodePt.y + 3} L${nodePt.x + 4} ${nodePt.y - 3}`}
                            fill="none"
                            stroke="#102F29"
                            strokeWidth={1.6}
                          />
                        )}
                      </g>
                    );
                  })}
                  {/* Donor protection bar */}
                  {(() => {
                    const d1 = iso(0.24, 0.76, z);
                    const d2 = iso(0.74, 0.76, z);
                    return (
                      <line
                        x1={d1.x}
                        y1={d1.y}
                        x2={d2.x}
                        y2={d2.y}
                        stroke={traceActive ? "#2D8A7B" : "#355E54"}
                        strokeWidth={4}
                        strokeLinecap="round"
                      />
                    );
                  })()}
                </g>
              )}

              {idx === 2 && (
                <g>
                  {/* SLA commitment arc + QA threshold markers */}
                  {(() => {
                    const sStart = iso(0.18, 0.45, z);
                    const sMid = iso(0.55, 0.24, z);
                    const sEnd = iso(0.84, 0.45, z);
                    return (
                      <path
                        d={`M${sStart.x} ${sStart.y} Q${sMid.x} ${sMid.y - 12} ${sEnd.x} ${sEnd.y}`}
                        fill="none"
                        stroke={traceActive ? "#B9DCCE" : "#386358"}
                        strokeWidth={2.5}
                        strokeDasharray={aligned ? undefined : "4 4"}
                      />
                    );
                  })()}
                  {(() => {
                    const riskPt = iso(0.76, 0.72, z);
                    return (
                      <circle
                        cx={riskPt.x}
                        cy={riskPt.y}
                        r={7}
                        fill={aligned ? "#176B61" : "#B44C2E"}
                        stroke="#F3F1EB"
                        strokeWidth={1.3}
                      />
                    );
                  })()}
                </g>
              )}

              {idx === 3 && (
                <g>
                  {/* Economic contribution stepped bars */}
                  {[0.25, 0.48, 0.7].map((u, i) => {
                    const ePt = iso(u, 0.45, z);
                    const barH = i === 0 ? 22 : i === 1 ? 14 : 26;
                    return (
                      <line
                        key={i}
                        x1={ePt.x}
                        y1={ePt.y}
                        x2={ePt.x}
                        y2={ePt.y - barH}
                        stroke={i === 1 ? "#D28A2B" : "#B9DCCE"}
                        strokeWidth={7}
                        strokeLinecap="round"
                      />
                    );
                  })}
                </g>
              )}

              {/* Crisp external left annotation label with leader line */}
              <line
                x1={274}
                y1={leftAnchor.y}
                x2={leftAnchor.x - 6}
                y2={leftAnchor.y}
                stroke="#68B49E"
                strokeOpacity={0.55}
                strokeWidth={1.1}
              />
              <circle cx={leftAnchor.x} cy={leftAnchor.y} r={3} fill="#B9DCCE" />
              <text
                x={28}
                y={leftAnchor.y - 4}
                fill="#F3F1EB"
                fontSize={13}
                fontWeight={650}
              >
                {spec.name}
              </text>
              <text x={28} y={leftAnchor.y + 13} fill="#9EC6B6" fontSize={11}>
                {spec.detail}
              </text>

              {/* Right alignment connector when unified */}
              {aligned && (
                <circle
                  cx={rightAnchor.x}
                  cy={rightAnchor.y}
                  r={3.5}
                  fill="#B9DCCE"
                />
              )}
            </g>
          );
        })}

        {/* Vertical causal relationship column linking CLM-408 through all 4 planes */}
        {traceActive && (
          <g>
            <line
              x1={clmPos[0]!.x}
              y1={clmPos[0]!.y}
              x2={clmPos[3]!.x}
              y2={clmPos[3]!.y}
              stroke="url(#ek-iso-beam)"
              strokeWidth={3}
              strokeDasharray="6 4"
            />
            {[1, 2, 3].map((i) => (
              <circle
                key={i}
                cx={clmPos[i]!.x}
                cy={clmPos[i]!.y}
                r={5.5}
                fill="#F3F1EB"
                stroke="#176B61"
                strokeWidth={2}
              />
            ))}
          </g>
        )}

        {/* Persistent Work Object CLM-408 retaining identity across stages */}
        {commitmentVisible && (
          <WorkObject
            x={clmPos[0]!.x}
            y={clmPos[0]!.y - 26}
            idLabel="CLM-408"
            sublabel={dispatched ? "Approved · +476u" : "Intake · +476u"}
            tone={dispatched ? "sage" : "amber"}
          />
        )}

        {/* Stage 5 output decision object exported toward Drive */}
        <g
          transform="translate(772, 210)"
          style={{
            opacity: dispatched ? 1 : 0.26,
            transition: "opacity 320ms ease",
          }}
        >
          <line
            x1={-128}
            y1={42}
            x2={0}
            y2={42}
            stroke={dispatched ? "#B9DCCE" : "#355E54"}
            strokeWidth={2.2}
            strokeDasharray={dispatched ? undefined : "4 4"}
          />
          <rect
            x={0}
            y={0}
            width={204}
            height={118}
            rx={6}
            fill={dispatched ? "#174A3F" : "#0D2621"}
            stroke={dispatched ? "#B9DCCE" : "#2D564D"}
            strokeWidth={1.8}
          />
          <text
            x={16}
            y={25}
            fill="#B9DCCE"
            fontSize={10.5}
            fontWeight={700}
            letterSpacing="0.08em"
          >
            DECISION EXPORT → DRIVE
          </text>
          <text x={16} y={49} fill="#FFFFFF" fontSize={14} fontWeight={650}>
            DEC-77 · Claims Recovery
          </text>
          <text x={16} y={71} fill="#D6E9E1" fontSize={11.5}>
            • 2 flex operators + 1h OT
          </text>
          <text x={16} y={89} fill="#D6E9E1" fontSize={11.5}>
            • Donor coverage 103.6% safe
          </text>
          <text x={16} y={106} fill="#9EC6B6" fontSize={11}>
            • Gap 631 → 155 · Est. $3,344
          </text>
        </g>

        {lifecycle.reducedMotion && (
          <text x={760} y={352} fill="#9EC6B6" fontSize={11}>
            Reduced motion: static view active
          </text>
        )}
      </SceneViewport>

      <SceneControls
        stages={STAGES}
        lifecycle={lifecycle}
        caption={lifecycle.stage.caption}
      />

      {lifecycle.reducedMotion && (
        <div style={{ padding: "0 1.5rem 1.25rem" }}>
          <ReducedMotionScene
            summary="Model summary for reduced motion and screen readers:"
            items={layerSpecs.map((l) => ({ label: l.name, detail: l.detail }))}
          />
        </div>
      )}
    </KineticScene>
  );
}
