"use client";

import { useState } from "react";
import { Waveform } from "./ProductPrimitives";

export type PlatformModeId = "operations" | "execution" | "governance";

const MODES: Record<
  PlatformModeId,
  {
    label: string;
    description: string;
    topActive: readonly [boolean, boolean, boolean, boolean];
    midPulse: boolean;
    midRecord: boolean;
    midDrive: boolean;
    bottomActive: readonly [boolean, boolean, boolean, boolean, boolean, boolean];
    governanceHighlights: readonly string[];
  }
> = {
  operations: {
    label: "Operations",
    description: "Pulse connects conversational questions, workforce readiness, operating commitments and human teams around the shared work record.",
    topActive: [true, false, true, true],
    midPulse: true,
    midRecord: true,
    midDrive: false,
    bottomActive: [false, false, false, false, true, false],
    governanceHighlights: ["Current operating context"],
  },
  execution: {
    label: "Execution",
    description: "Reusable expertise routes work through Drive across applications, typed APIs, documents and live conversations.",
    topActive: [true, true, false, true],
    midPulse: false,
    midRecord: true,
    midDrive: true,
    bottomActive: [true, true, true, true, true, true],
    governanceHighlights: ["Work objective", "Relevant knowledge"],
  },
  governance: {
    label: "Governance",
    description: "Explicit business policy, permitted access scopes and verified completion requirements govern every interaction.",
    topActive: [false, false, true, true],
    midPulse: true,
    midRecord: true,
    midDrive: true,
    bottomActive: [true, true, false, false, true, false],
    governanceHighlights: ["Applicable business policy", "Required outcome"],
  },
};

export function PlatformExplorer({
  forcedStage,
}: {
  forcedReducedMotion?: boolean;
  forcedStage?: number;
}) {
  const keys: readonly PlatformModeId[] = ["operations", "execution", "governance"];
  const [selected, setSelected] = useState<PlatformModeId>(
    forcedStage !== undefined ? keys[forcedStage % 3]! : "operations",
  );
  const mode = MODES[selected];

  const activeStyle = (on: boolean) => ({
    opacity: on ? 1 : 0.42,
    borderColor: on ? "#176B61" : "#CBD6D0",
    transition: "opacity 280ms ease, border-color 280ms ease",
  });

  return (
    <figure
      aria-label="Ekarvo three-region platform work surface"
      style={{ margin: 0, display: "grid", gap: "1.5rem" }}
    >
      {/* Controls & explanation above composition */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem" }}>
        <div role="group" aria-label="Explore platform mode" className="ek-seg-group">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              className="ek-seg-btn ek-seg-btn--light"
              aria-pressed={selected === k}
              onClick={() => setSelected(k)}
            >
              {MODES[k].label}
            </button>
          ))}
        </div>
        <p aria-live="polite" style={{ margin: 0, fontSize: "0.9375rem", color: "#52645A", maxWidth: "56ch" }}>
          {mode.description}
        </p>
      </div>

      {/* Desktop 1,280 x 650 Technical Editorial Work Surface */}
      <div
        className="ek-k-viewport--desktop-only"
        style={{
          position: "relative",
          maxWidth: 1280,
          minHeight: 610,
          background: "linear-gradient(180deg, #F8FAF8 0%, #EEF3EE 100%)",
          border: "1px solid #CFD9D3",
          borderRadius: 12,
          padding: "1.65rem 1.5rem",
          display: "grid",
          gridTemplateRows: "auto 28px auto 34px auto",
          gap: "0.45rem",
        }}
      >
        {/* TOP REGION: 4 Recognizable Software Surfaces (~210x130 each) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "1.15rem" }}>
          {[
            {
              idx: 0,
              title: "Conversational workspace",
              body: "“Can we accept 476 claims before cutoff?”",
              foot: "Scenario check ready",
              hasWave: false,
            },
            {
              idx: 1,
              title: "Voice interface",
              body: "Guided caller resolution & summary",
              foot: "Operator audio control",
              hasWave: true,
            },
            {
              idx: 2,
              title: "Pulse operating workspace",
              body: "Donor headroom 103.6% · 155 u gap",
              foot: "Shift allocation active",
              hasWave: false,
            },
            {
              idx: 3,
              title: "Employee assistance panel",
              body: "Rule 4.3 · Controller review > 2%",
              foot: "Live task guidance",
              hasWave: false,
            },
          ].map((card) => {
            const on = mode.topActive[card.idx]!;
            return (
              <div
                key={card.title}
                data-highlight={on ? "true" : "false"}
                style={{
                  background: "#FFFFFF",
                  border: "1.5px solid #CBD6D0",
                  borderRadius: 9,
                  padding: "0.85rem 0.95rem",
                  minHeight: 132,
                  display: "grid",
                  gap: "0.45rem",
                  alignContent: "space-between",
                  ...activeStyle(on),
                }}
              >
                <strong style={{ fontSize: "0.875rem", color: "#102F29" }}>{card.title}</strong>
                {card.hasWave ? <Waveform active={on} barCount={16} height={22} /> : <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>{card.body}</span>}
                <span style={{ fontSize: "0.78rem", color: "#176B61", fontWeight: 650 }}>{card.foot}</span>
              </div>
            );
          })}
        </div>

        {/* Fine Top -> Middle connecting lines */}
        <svg viewBox="0 0 1220 28" width="100%" height="28" aria-hidden="true">
          {[145, 455, 765, 1075].map((x, idx) => (
            <path
              key={x}
              d={`M ${x} 0 L ${x} 28`}
              stroke={mode.topActive[idx] ? "#176B61" : "#C6D3CC"}
              strokeWidth={mode.topActive[idx] ? 2 : 1.2}
              fill="none"
            />
          ))}
        </svg>

        {/* MIDDLE REGION: Compact Pulse + Continuous Horizontal Work Record + Compact Drive */}
        <div style={{ display: "grid", gridTemplateColumns: "185px 1fr 185px", gap: "0.95rem", alignItems: "stretch" }}>
          <div
            data-highlight={mode.midPulse ? "true" : "false"}
            style={{
              background: "#FFFFFF",
              border: "1.5px solid #CBD6D0",
              borderRadius: 9,
              padding: "0.85rem",
              display: "grid",
              gap: "0.35rem",
              ...activeStyle(mode.midPulse),
            }}
          >
            <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#176B61" }}>Pulse</span>
            <strong style={{ fontSize: "0.9375rem", color: "#102F29" }}>Operating context</strong>
            <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>Forecast, SLA headroom &amp; margin</span>
          </div>

          <div
            data-highlight={mode.midRecord ? "true" : "false"}
            style={{
              background: "#0D2622",
              color: "#FFFFFF",
              borderRadius: 10,
              border: "1.5px solid #176B61",
              padding: "0.9rem 1.05rem",
              display: "grid",
              gap: "0.65rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: "0.875rem", color: "#B9DCCE" }}>Shared Enterprise Work Record · #WR-408</strong>
              <span style={{ fontSize: "0.8125rem", color: "#CBE0D6" }}>Single operational state</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "0.55rem" }}>
              {[
                ["Work objective", "Reconcile 120 units"],
                ["Relevant knowledge", "PO Guide v4.1"],
                ["Current operating context", "T+2 cutoff window"],
                ["Applicable business policy", "Variance <= 2.0%"],
                ["Required outcome", "Verified ledger receipt"],
              ].map(([k, v]) => {
                const emph = mode.governanceHighlights.includes(k!);
                return (
                  <div
                    key={k}
                    style={{
                      padding: "0.55rem 0.6rem",
                      borderRadius: 6,
                      background: emph ? "#104038" : "#143831",
                      border: `1px solid ${emph ? "#B9DCCE" : "#244D44"}`,
                    }}
                  >
                    <span style={{ display: "block", fontSize: "0.75rem", color: "#B9DCCE" }}>{k}</span>
                    <strong style={{ fontSize: "0.8125rem", color: "#FFFFFF" }}>{v}</strong>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            data-highlight={mode.midDrive ? "true" : "false"}
            style={{
              background: "#FFFFFF",
              border: "1.5px solid #CBD6D0",
              borderRadius: 9,
              padding: "0.85rem",
              display: "grid",
              gap: "0.35rem",
              ...activeStyle(mode.midDrive),
            }}
          >
            <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#176B61" }}>Drive</span>
            <strong style={{ fontSize: "0.9375rem", color: "#102F29" }}>Reusable execution</strong>
            <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>Steps, rules &amp; acceptance gates</span>
          </div>
        </div>

        {/* Middle -> Bottom connecting lines */}
        <svg viewBox="0 0 1220 34" width="100%" height="34" aria-hidden="true">
          {[96, 302, 508, 712, 918, 1124].map((x, idx) => (
            <path
              key={x}
              d={`M ${610 + (x - 610) * 0.45} 0 C ${610 + (x - 610) * 0.45} 18, ${x} 16, ${x} 34`}
              stroke={mode.bottomActive[idx] ? "#176B61" : "#C6D3CC"}
              strokeWidth={mode.bottomActive[idx] ? 2 : 1.2}
              fill="none"
            />
          ))}
        </svg>

        {/* BOTTOM REGION: 6 Connected Physical or Software Objects */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: "0.75rem" }}>
          {[
            { idx: 0, name: "Enterprise application", sub: "ERP & core UI" },
            { idx: 1, name: "API exchange", sub: "Typed system calls" },
            { idx: 2, name: "Document", sub: "Invoices & EOB PDFs" },
            { idx: 3, name: "Business conversation", sub: "Calls & transcripts" },
            { idx: 4, name: "Human operator", sub: "Specialists & leads" },
            { idx: 5, name: "External software", sub: "Partner portals" },
          ].map((obj) => {
            const on = mode.bottomActive[obj.idx]!;
            return (
              <div
                key={obj.name}
                data-highlight={on ? "true" : "false"}
                style={{
                  background: "#FFFFFF",
                  border: "1.5px solid #CBD6D0",
                  borderRadius: 8,
                  padding: "0.75rem 0.8rem",
                  display: "grid",
                  gap: "0.25rem",
                  ...activeStyle(on),
                }}
              >
                <strong style={{ fontSize: "0.8125rem", color: "#102F29" }}>{obj.name}</strong>
                <span style={{ fontSize: "0.78rem", color: "#52645A" }}>{obj.sub}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile Sequential Composition */}
      <div className="ek-k-mobile-view">
        <div className="ek-k-mobile-stack">
          <div className="ek-k-mobile-node">
            <strong>Interaction surfaces</strong>
            <span>Conversational workspace, Voice, Pulse view &amp; Employee assistance</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Pulse + Work Record #WR-408 + Drive</strong>
            <span>Objective, knowledge, context, policy &amp; required outcome held together</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Connected environment</strong>
            <span>Applications, APIs, documents, conversations, human operators &amp; external software</span>
          </div>
        </div>
      </div>
    </figure>
  );
}
