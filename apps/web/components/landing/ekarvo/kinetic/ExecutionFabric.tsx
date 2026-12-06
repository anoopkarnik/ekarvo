"use client";

import { useState } from "react";
import { SignalPath } from "./primitives";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

type ScenarioId = "customer" | "invoice" | "claim";

const STAGES: readonly SceneStageSpec[] = [
  { id: "record", label: "Work record", caption: "Central enterprise record initializes.", at: 0 },
  { id: "route", label: "Connect", caption: "Information routes to active operating surfaces.", at: 0.45 },
  { id: "return", label: "Update", caption: "Returned evidence updates the shared work record.", at: 0.85 },
] as const;

const SCENARIOS: readonly {
  id: ScenarioId;
  label: string;
  workId: string;
  title: string;
  status: string;
  owner: string;
  appQuery: string;
  appReturn: string;
  docTitle: string;
  docLines: readonly [string, string, string];
  docExtract: string;
  convoSpeaker: string;
  convoQuote: string;
  apiRecord: string;
  apiStatus: string;
  apiAmount: string;
  assistQuestion: string;
  assistGuidance: string;
  activeObjects: readonly [boolean, boolean, boolean, boolean, boolean];
}[] = [
  {
    id: "customer",
    label: "Resolve a customer request",
    workId: "CX-310",
    title: "Billing dispute & adjustment request",
    status: "Verified · Ready for operator send",
    owner: "Customer Ops · Tier 2",
    appQuery: "Search Account #AC-8824",
    appReturn: "Contract Tier: Outcome Retainer · Active",
    docTitle: "Statement #ST-09",
    docLines: ["Sep Billing · ₹48,000", "Duplicate line · ₹4,200", "SLA adjustment · Active"],
    docExtract: "Duplicate entry confirmed",
    convoSpeaker: "Customer Call · 02:14",
    convoQuote: "Our September statement still carries two identical support charges.",
    apiRecord: "Account #AC-8824",
    apiStatus: "Verified",
    apiAmount: "₹4,200 credit eligible",
    assistQuestion: "Is Tier-2 approval required before refunding?",
    assistGuidance: "Up to ₹5,000 approved by SOP. Attach credit receipt before closing.",
    activeObjects: [true, false, true, true, true],
  },
  {
    id: "invoice",
    label: "Reconcile an invoice",
    workId: "INV-912",
    title: "Three-way PO, GRN & tax schedule match",
    status: "Exception paused at +2.8% freight",
    owner: "Finance Ops · AP Close",
    appQuery: "Lookup PO #PO-8841",
    appReturn: "Received: 120 / 120 units (GRN-408)",
    docTitle: "Invoice #INV-912",
    docLines: ["120 units · ₹1,42,500", "Freight surcharge · +2.8%", "GST Schedule · 18%"],
    docExtract: "Freight line > 2.0% ceiling",
    convoSpeaker: "Vendor Note · Clarified",
    convoQuote: "Expedited courier charge applied for coastal storm reroute.",
    apiRecord: "Voucher #INV-912",
    apiStatus: "Hold for review",
    apiAmount: "₹1,46,490",
    assistQuestion: "Who approves a freight variance above 2%?",
    assistGuidance: "Route variance memo directly to Financial Controller approval queue.",
    activeObjects: [true, true, false, true, true],
  },
  {
    id: "claim",
    label: "Investigate a claim",
    workId: "CLM-408",
    title: "Payer denial adjudication & CARC audit",
    status: "Receipt attached · 448 batch complete",
    owner: "Healthcare Ops · Meridian",
    appQuery: "Query Payer Claim #408",
    appReturn: "Policy Active · Timely filing safe",
    docTitle: "EOB #EOB-408",
    docLines: ["CARC Code 16 · Missing info", "Billed · $1,240.00", "Filing Cutoff · 17:00"],
    docExtract: "Updated attachment matched",
    convoSpeaker: "Payer Portal Follow-up",
    convoQuote: "Secondary EOB addendum confirmed and queued for adjudication.",
    apiRecord: "Claim #CLM-408",
    apiStatus: "Verified receipt",
    apiAmount: "$1,240.00",
    assistQuestion: "Does this denial code require clinical review?",
    assistGuidance: "Submit missing EOB attachment via payer portal; retain receipt ID.",
    activeObjects: [true, true, false, true, true],
  },
] as const;

export function ExecutionFabric({
  showHeader = true,
  forcedReducedMotion,
  forcedStage,
}: {
  showHeader?: boolean;
  forcedReducedMotion?: boolean;
  forcedStage?: number;
}) {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("customer");
  const sc = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0]!;

  const lifecycle = useSceneLifecycle({
    stages: STAGES,
    durationMs: 4200,
    initialStage: 2,
    forcedReducedMotion,
    forcedStage,
  });

  const selectScenario = (id: ScenarioId) => {
    setScenarioId(id);
    lifecycle.replay();
  };

  const p = lifecycle.reducedMotion ? 1 : lifecycle.progress;
  const activeOp = (idx: number) => (sc.activeObjects[idx] ? 1 : 0.55);

  return (
    <div ref={lifecycle.containerRef} style={{ display: "grid", gap: "1.75rem" }}>
      {showHeader && (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          <div style={{ maxWidth: "46rem" }}>
            <h2 style={{ marginBottom: "0.65rem" }}>
              Work happens everywhere.
              <br />
              Intelligence should too.
            </h2>
            <p style={{ margin: 0, maxWidth: "46ch", color: "#CBE0D6" }}>
              Across applications, documents, conversations and the people who keep your operation moving.
            </p>
          </div>
          <div className="ek-seg-group" role="group" aria-label="Select business scenario">
            {SCENARIOS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="ek-seg-btn"
                aria-pressed={item.id === sc.id}
                onClick={() => selectScenario(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {!showHeader && (
        <div className="ek-seg-group" role="group" aria-label="Select business scenario">
          {SCENARIOS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="ek-seg-btn"
              aria-pressed={item.id === sc.id}
              onClick={() => selectScenario(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* Desktop 1180 x 450 open forest surface directly on #0D2622 */}
      <div className="ek-k-viewport--desktop-only">
        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: 1180,
            minHeight: 450,
            marginInline: "auto",
          }}
        >
          {/* Connecting pathways between central work record (610, 238) and 5 surrounding objects */}
          <svg
            viewBox="0 0 1180 450"
            width="100%"
            height="450"
            aria-hidden="true"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          >
            <SignalPath d="M 520 218 C 425 218, 395 142, 325 138" active={sc.activeObjects[0]} tone="sage" strokeWidth={2} pulseOffset={p * 2.5} />
            <SignalPath d="M 578 175 C 578 135, 535 128, 490 128" active={sc.activeObjects[1]} tone="sage" strokeWidth={2} pulseOffset={p * 2.5} />
            <SignalPath d="M 700 218 C 770 218, 800 135, 855 135" active={sc.activeObjects[2]} tone="teal" strokeWidth={2} pulseOffset={p * 2.5} />
            <SignalPath d="M 520 262 C 420 262, 390 335, 325 335" active={sc.activeObjects[3]} tone="teal" strokeWidth={2} pulseOffset={p * 2.5} />
            <SignalPath d="M 700 262 C 760 262, 785 335, 825 335" active={sc.activeObjects[4]} tone="sage" strokeWidth={2} pulseOffset={p * 2.5} />
          </svg>

          {/* Object 1 — Application window (x=45, y=50, 280x175) */}
          <div
            style={{
              position: "absolute",
              left: 45,
              top: 50,
              width: 280,
              height: 175,
              background: "#FFFFFF",
              color: "#102F29",
              borderRadius: 8,
              border: `1.5px solid ${sc.activeObjects[0] ? "#B9DCCE" : "#355C53"}`,
              opacity: activeOp(0),
              overflow: "hidden",
              transition: "opacity 350ms ease, border-color 350ms ease",
            }}
          >
            <div style={{ padding: "0.42rem 0.65rem", background: "#EEF4F0", borderBottom: "1px solid #D7E2DC", fontSize: "0.8125rem", fontWeight: 700 }}>
              Enterprise Application
            </div>
            <div style={{ padding: "0.65rem", display: "grid", gap: "0.45rem", fontSize: "0.8125rem" }}>
              <div style={{ padding: "0.3rem 0.5rem", borderRadius: 4, background: "#F5F8F6", border: "1px solid #DCE5DF", color: "#52645A" }}>
                {sc.appQuery}
              </div>
              <div style={{ color: "#102F29", fontWeight: 650 }}>{sc.appReturn}</div>
              <div style={{ color: "#176B61", fontSize: "0.8125rem" }}>Source record loaded</div>
            </div>
          </div>

          {/* Object 2 — Document with extracted fields (x=400, y=35, 180x240) */}
          <div
            style={{
              position: "absolute",
              left: 400,
              top: 35,
              width: 180,
              height: 240,
              background: "#FFFFFF",
              color: "#102F29",
              borderRadius: 7,
              border: `1.5px solid ${sc.activeObjects[1] ? "#B9DCCE" : "#355C53"}`,
              opacity: activeOp(1),
              padding: "0.68rem",
              display: "grid",
              gap: "0.42rem",
              alignContent: "start",
              transition: "opacity 350ms ease, border-color 350ms ease",
            }}
          >
            <strong style={{ fontSize: "0.8125rem", borderBottom: "1px solid #E5ECE7", paddingBottom: "0.3rem" }}>
              {sc.docTitle}
            </strong>
            {sc.docLines.map((line, i) => (
              <div
                key={line}
                style={{
                  fontSize: "0.8125rem",
                  lineHeight: 1.3,
                  padding: "0.18rem 0.3rem",
                  borderRadius: 3,
                  background: i === 1 && sc.activeObjects[1] ? "#E6F4ED" : "#F7F9F8",
                  borderLeft: i === 1 && sc.activeObjects[1] ? "2.5px solid #176B61" : "2.5px solid transparent",
                }}
              >
                {line}
              </div>
            ))}
            <div style={{ marginTop: "auto", fontSize: "0.8125rem", fontWeight: 650, color: "#176B61" }}>
              {sc.docExtract}
            </div>
          </div>

          {/* Object 3 — Conversation (x=855, y=50, 280x170) */}
          <div
            style={{
              position: "absolute",
              left: 855,
              top: 50,
              width: 280,
              height: 170,
              background: "#12342E",
              color: "#FFFFFF",
              borderRadius: 8,
              border: `1.5px solid ${sc.activeObjects[2] ? "#B9DCCE" : "#2D524A"}`,
              opacity: activeOp(2),
              padding: "0.7rem 0.85rem",
              display: "grid",
              gap: "0.45rem",
              transition: "opacity 350ms ease, border-color 350ms ease",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: "0.8125rem", color: "#B9DCCE" }}>{sc.convoSpeaker}</strong>
              <svg viewBox="0 0 64 18" width="64" height="18" aria-hidden="true">
                {[5, 11, 16, 8, 14, 17, 9, 13, 6].map((h, i) => (
                  <rect key={i} x={i * 7} y={(18 - h) / 2} width={3.5} height={h} rx={1.5} fill={sc.activeObjects[2] ? "#B9DCCE" : "#4D8074"} />
                ))}
              </svg>
            </div>
            <p style={{ margin: 0, fontSize: "0.8125rem", color: "#E6F0EC", lineHeight: 1.4 }}>
              “{sc.convoQuote}”
            </p>
          </div>

          {/* Central Object — Shared Enterprise Work Record (x=520, y=175, 180x125) */}
          <div
            style={{
              position: "absolute",
              left: 520,
              top: 175,
              width: 180,
              minHeight: 125,
              background: "#102F29",
              color: "#FFFFFF",
              borderRadius: 9,
              border: "1.5px solid #B9DCCE",
              padding: "0.7rem 0.78rem",
              display: "grid",
              gap: "0.3rem",
              boxShadow: "0 18px 42px rgba(0, 0, 0, 0.28)",
              zIndex: 3,
            }}
          >
            <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#B9DCCE" }}>{sc.workId}</span>
            <strong style={{ fontSize: "0.875rem", lineHeight: 1.25 }}>{sc.title}</strong>
            <span style={{ fontSize: "0.8125rem", color: "#E9F5F0", marginTop: "0.2rem" }}>{sc.status}</span>
          </div>

          {/* Object 4 — API Exchange (x=55, y=280, 270x110) */}
          <div
            style={{
              position: "absolute",
              left: 55,
              top: 280,
              width: 270,
              height: 110,
              background: "#12342E",
              color: "#F3F1EB",
              borderRadius: 8,
              border: `1.5px solid ${sc.activeObjects[3] ? "#B9DCCE" : "#2D524A"}`,
              opacity: activeOp(3),
              padding: "0.65rem 0.85rem",
              display: "grid",
              gap: "0.3rem",
              fontSize: "0.8125rem",
              transition: "opacity 350ms ease, border-color 350ms ease",
            }}
          >
            <strong style={{ color: "#B9DCCE" }}>Authorized API Exchange</strong>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#CBE0D6" }}>Record</span>
              <strong>{sc.apiRecord}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#CBE0D6" }}>Status · Amount</span>
              <strong>{sc.apiStatus} · {sc.apiAmount}</strong>
            </div>
          </div>

          {/* Object 5 — Employee Assistance (x=825, y=270, 310x145) */}
          <div
            style={{
              position: "absolute",
              left: 825,
              top: 270,
              width: 310,
              height: 145,
              background: "#FFFFFF",
              color: "#102F29",
              borderRadius: 8,
              border: `1.5px solid ${sc.activeObjects[4] ? "#B9DCCE" : "#355C53"}`,
              opacity: activeOp(4),
              padding: "0.7rem 0.85rem",
              display: "grid",
              gap: "0.38rem",
              transition: "opacity 350ms ease, border-color 350ms ease",
            }}
          >
            <strong style={{ fontSize: "0.8125rem", color: "#176B61" }}>Employee Assistance · {sc.owner}</strong>
            <div style={{ fontSize: "0.8125rem", fontWeight: 650 }}>{sc.assistQuestion}</div>
            <div style={{ fontSize: "0.8125rem", color: "#52645A", lineHeight: 1.35 }}>{sc.assistGuidance}</div>
          </div>
        </div>
      </div>

      {/* Mobile Sequential Vertical Composition */}
      <div className="ek-k-mobile-view">
        <div className="ek-k-mobile-stack">
          <div className="ek-k-mobile-node">
            <strong>{sc.workId} · {sc.title}</strong>
            <span>{sc.status}</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Application &amp; API</strong>
            <span>{sc.appReturn} · {sc.apiStatus}</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>{sc.docTitle}</strong>
            <span>{sc.docExtract}</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Employee assistance</strong>
            <span>{sc.assistGuidance}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
