"use client";

import { useState } from "react";
import { ConnectedHeroScene } from "./ConnectedHeroScene";
import { ExecutionFabric } from "./ExecutionFabric";
import { ExpertiseAssembly } from "./ExpertiseAssembly";
import { MultimodalWorkspace } from "./MultimodalWorkspace";
import { OperationalLayers } from "./OperationalLayers";
import { OutcomeFeedback } from "./OutcomeFeedback";
import { PlatformExplorer } from "./PlatformExplorer";
import type { SceneId } from "./types";
import "./kinetic.css";

const SCENES: readonly { id: SceneId; label: string; stages: number }[] = [
  { id: "operational-layers", label: "Signature A · Operational Layers", stages: 5 },
  { id: "expertise-assembly", label: "Signature B · Expertise Assembly", stages: 5 },
  { id: "execution-fabric", label: "Signature C · Execution Fabric", stages: 5 },
  { id: "multimodal-workspace", label: "Signature D · Multimodal Workspace", stages: 4 },
  { id: "outcome-feedback", label: "Signature E · Outcome Feedback", stages: 4 },
  { id: "platform-architecture", label: "Platform · 5-Layer Explorer", stages: 3 },
  { id: "connected-hero", label: "Products · Connected Hero", stages: 3 },
] as const;

const VIEWPORTS = [
  { id: "1440", label: "Desktop 1440px", width: "1440px" },
  { id: "1280", label: "Laptop 1280px", width: "1280px" },
  { id: "768", label: "Tablet 768px", width: "768px" },
  { id: "390", label: "Mobile 390px", width: "390px" },
] as const;

export function KineticGalleryClient() {
  const [sceneId, setSceneId] = useState<SceneId>("operational-layers");
  const [forcedStage, setForcedStage] = useState<number | undefined>(undefined);
  const [forcedReducedMotion, setForcedReducedMotion] = useState(false);
  const [viewportWidth, setViewportWidth] = useState("1440px");

  const activeMeta = SCENES.find((s) => s.id === sceneId) ?? SCENES[0]!;

  return (
    <div
      className="ek-k-gallery"
      style={{
        minHeight: "100vh",
        background: "#F3F1EB",
        color: "#202824",
        padding: "1.5rem",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <header style={{ maxWidth: 1440, margin: "0 auto 1.25rem", display: "grid", gap: "0.75rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          <div>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#176B61" }}>
              Development QA Harness · Not Exposed in Production
            </span>
            <h1 style={{ margin: "0.2rem 0 0", fontSize: "1.6rem", color: "#102F29" }}>
              Ekarvo Kinetic Scene Gallery
            </h1>
          </div>
          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", fontWeight: 600, minHeight: 44 }}>
            <input
              type="checkbox"
              checked={forcedReducedMotion}
              onChange={(e) => setForcedReducedMotion(e.target.checked)}
            />
            Simulate prefers-reduced-motion
          </label>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }} role="group" aria-label="Select scene">
          {SCENES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSceneId(s.id);
                setForcedStage(undefined);
              }}
              aria-pressed={sceneId === s.id}
              style={{
                minHeight: 44,
                padding: "0.5rem 0.9rem",
                borderRadius: 5,
                border: "1px solid #102F29",
                background: sceneId === s.id ? "#102F29" : "#FFFFFF",
                color: sceneId === s.id ? "#FFFFFF" : "#102F29",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "center" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }} role="group" aria-label="Stage override">
            <button
              type="button"
              onClick={() => setForcedStage(undefined)}
              aria-pressed={forcedStage === undefined}
              style={{ minHeight: 44, padding: "0.4rem 0.8rem", borderRadius: 5, border: "1px solid #7D978C" }}
            >
              Auto play
            </button>
            {Array.from({ length: activeMeta.stages }, (_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setForcedStage(idx)}
                aria-pressed={forcedStage === idx}
                style={{
                  minHeight: 44,
                  padding: "0.4rem 0.8rem",
                  borderRadius: 5,
                  border: "1px solid #7D978C",
                  background: forcedStage === idx ? "#B9DCCE" : "#FFFFFF",
                }}
              >
                Stage {idx + 1}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }} role="group" aria-label="Viewport width">
            {VIEWPORTS.map((vp) => (
              <button
                key={vp.id}
                type="button"
                onClick={() => setViewportWidth(vp.width)}
                aria-pressed={viewportWidth === vp.width}
                style={{
                  minHeight: 44,
                  padding: "0.4rem 0.8rem",
                  borderRadius: 5,
                  border: "1px solid #7D978C",
                  background: viewportWidth === vp.width ? "#176B61" : "#FFFFFF",
                  color: viewportWidth === vp.width ? "#FFFFFF" : "#102F29",
                }}
              >
                {vp.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div
        style={{
          width: `min(100%, ${viewportWidth})`,
          marginInline: "auto",
          border: "1px dashed #9CB2A9",
          padding: "0.5rem",
        }}
      >
        {sceneId === "operational-layers" && (
          <OperationalLayers forcedReducedMotion={forcedReducedMotion} forcedStage={forcedStage} />
        )}
        {sceneId === "expertise-assembly" && (
          <ExpertiseAssembly forcedReducedMotion={forcedReducedMotion} forcedStage={forcedStage} />
        )}
        {sceneId === "execution-fabric" && (
          <ExecutionFabric forcedReducedMotion={forcedReducedMotion} forcedStage={forcedStage} />
        )}
        {sceneId === "multimodal-workspace" && (
          <MultimodalWorkspace forcedReducedMotion={forcedReducedMotion} forcedStage={forcedStage} />
        )}
        {sceneId === "outcome-feedback" && (
          <OutcomeFeedback forcedReducedMotion={forcedReducedMotion} forcedStage={forcedStage} />
        )}
        {sceneId === "platform-architecture" && (
          <PlatformExplorer forcedReducedMotion={forcedReducedMotion} forcedStage={forcedStage} />
        )}
        {sceneId === "connected-hero" && (
          <ConnectedHeroScene forcedReducedMotion={forcedReducedMotion} forcedStage={forcedStage} />
        )}
      </div>
    </div>
  );
}
