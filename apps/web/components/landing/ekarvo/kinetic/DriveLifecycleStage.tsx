"use client";

import { useState } from "react";
import { KineticScene, SkillModule } from "./primitives";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

const LIFECYCLE_STAGES: readonly SceneStageSpec[] = [
  { id: "capture", label: "Capture", caption: "Collect SOP-04 packet steps, policy ceiling and specialist notes.", at: 0 },
  { id: "simplify", label: "Simplify", caption: "Remove duplicate checks and state edge exceptions clearly.", at: 0.16 },
  { id: "compose", label: "Compose", caption: "Package objective, rules, constraints and eligibility into SKL-RCM-04.", at: 0.34 },
  { id: "evaluate", label: "Evaluate", caption: "Test candidate expertise against benchmark packets before release.", at: 0.52 },
  { id: "authorize", label: "Authorize", caption: "Lock read/write permissions and approval owner for workflow scope.", at: 0.68 },
  { id: "execute", label: "Execute", caption: "Run via API, software rules, voice/UI assist or human specialist.", at: 0.84 },
  { id: "verify", label: "Verify", caption: "Compare execution receipts against acceptance criteria before close.", at: 1 },
] as const;

const DETAILS: readonly {
  stage: string;
  artifactState: string;
  assembly: number;
  verified: boolean;
  bullets: readonly string[];
}[] = [
  {
    stage: "Capture",
    artifactState: "Raw SOP-04 + practitioner margin annotations",
    assembly: 0.2,
    verified: false,
    bullets: ["Inputs ingested: 14 claim steps + payer PDF table", "3 recurring specialist exceptions captured"],
  },
  {
    stage: "Simplify",
    artifactState: "Redundant manual re-keying pruned (−4 steps)",
    assembly: 0.35,
    verified: false,
    bullets: ["Duplicate portal check eliminated", "Clear branch defined for CARC mismatch"],
  },
  {
    stage: "Compose",
    artifactState: "SKL-RCM-04 structured into 5 versioned rings",
    assembly: 0.56,
    verified: false,
    bullets: ["Objective, constraints & eligibility bound cleanly", "Draft v2.3 ready for pre-release eval"],
  },
  {
    stage: "Evaluate",
    artifactState: "Eval Suite: 48/48 synthetic cases matched",
    assembly: 0.72,
    verified: true,
    bullets: ["Precision verified against baseline QA benchmark", "0 unauthorized adjustment proposals"],
  },
  {
    stage: "Authorize",
    artifactState: "Scoped write permission · Approval threshold ₹50K",
    assembly: 0.86,
    verified: true,
    bullets: ["Payer status lookups authorized", "Adjustments above ₹50K gated for lead review"],
  },
  {
    stage: "Execute",
    artifactState: "Dispatched onto CLM-408 across mixed mechanisms",
    assembly: 0.96,
    verified: true,
    bullets: ["448 checks completed deterministically + via API", "2 CARC exceptions routed to supervisor"],
  },
  {
    stage: "Verify",
    artifactState: "Receipt RCT-408 archived · Feedback queued",
    assembly: 1,
    verified: true,
    bullets: ["98.1% QA accuracy confirmed on closed sample", "Any rule refinement requires owner review"],
  },
];

export function DriveLifecycleStage() {
  const [activeIdx, setActiveIdx] = useState(2);
  const lifecycle = useSceneLifecycle({
    stages: LIFECYCLE_STAGES,
    autoPlay: false,
    initialStage: 2,
    forcedStage: activeIdx,
  });

  const info = DETAILS[activeIdx]!;

  return (
    <KineticScene
      label="Drive seven-stage expertise progression carrying module SKL-RCM-04"
      eyebrow="Expertise Progression"
      title="One module evolves from captured judgment to verified execution"
      lifecycle={lifecycle}
      theme="dark"
      controls={false}
    >
      <div style={{ padding: "clamp(1rem, 2.5vw, 1.75rem)", display: "grid", gap: "1.25rem" }}>
        {/* 7-stage horizontal selector strip */}
        <div
          role="group"
          aria-label="Drive lifecycle stages"
          style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}
        >
          {LIFECYCLE_STAGES.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              className="ek-k-stage-btn"
              aria-pressed={idx === activeIdx}
              onClick={() => setActiveIdx(idx)}
            >
              <span className="ek-k-stage-num">0{idx + 1}</span>
              <span>{st.label}</span>
            </button>
          ))}
        </div>

        {/* Continuous identity view of SKL-RCM-04 */}
        <div
          className="ek-k-pulse-showcase-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 0.9fr) minmax(0, 1.1fr)",
            gap: "1.25rem",
            alignItems: "center",
          }}
        >
          <svg viewBox="0 0 360 250" width="100%" role="img" aria-label={`SKL-RCM-04 state at stage ${info.stage}`}>
            <SkillModule
              x={180}
              y={128}
              code={`SKL-RCM-04 · ${info.stage.toUpperCase()}`}
              assembly={info.assembly}
              verified={info.verified}
            />
          </svg>

          <div
            style={{
              padding: "1.15rem",
              borderRadius: 7,
              background: "#0C241F",
              border: "1px solid #2A564B",
              display: "grid",
              gap: "0.65rem",
            }}
          >
            <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "#B9DCCE", letterSpacing: "0.08em", textTransform: "uppercase" }}>
              Stage 0{activeIdx + 1} · {info.stage}
            </span>
            <h4 style={{ margin: 0, fontSize: "1.2rem", color: "#FFFFFF" }}>
              {info.artifactState}
            </h4>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "#CDE3DA" }}>
              {LIFECYCLE_STAGES[activeIdx]!.caption}
            </p>
            <ul style={{ margin: 0, paddingInlineStart: "1.15rem", fontSize: "0.86rem", color: "#E4EFEA", display: "grid", gap: "0.3rem" }}>
              {info.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </KineticScene>
  );
}
