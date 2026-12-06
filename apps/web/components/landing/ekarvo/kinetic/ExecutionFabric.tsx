"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Cpu, FileText, Globe, Headphones, MessageSquare, Sparkles } from "lucide-react";
import { SignalPath } from "./primitives";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

type ScenarioId = "customer" | "invoice" | "claim";

const STAGES: readonly SceneStageSpec[] = [
  { id: "record", label: "Work record", caption: "Central enterprise record initializes.", at: 0 },
  { id: "route", label: "Connect", caption: "Information routes across active operating surfaces.", at: 0.45 },
  { id: "return", label: "Update", caption: "Verified evidence updates the shared work record.", at: 0.85 },
] as const;

const SCENARIOS: readonly {
  id: ScenarioId;
  label: string;
  workId: string;
  title: string;
  status: string;
  owner: string;
  appName: string;
  appQuery: string;
  appReturn: string;
  docTitle: string;
  docMeta: string;
  docLines: readonly [string, string, string];
  docExtract: string;
  convoSpeaker: string;
  convoMeta: string;
  convoQuote: string;
  apiEndpoint: string;
  apiRecord: string;
  apiStatus: string;
  apiAmount: string;
  assistRule: string;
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
    appName: "CRM · Customer Ledger",
    appQuery: "Account C-44821",
    appReturn: "Contract Tier: Outcome Retainer · Active",
    docTitle: "SRF-7842.pdf",
    docMeta: "2 pages · Extracted",
    docLines: ["Sep Billing · ₹48,000", "Duplicate line · ₹4,200", "SLA credit rule · Active"],
    docExtract: "Duplicate entry confirmed",
    convoSpeaker: "Customer call · 02:14",
    convoMeta: "Accent-adapted transcript",
    convoQuote: "Our September statement still carries two identical support charges.",
    apiEndpoint: "POST /customer/resolve",
    apiRecord: "Account #AC-8824",
    apiStatus: "200 OK · Verified",
    apiAmount: "₹4,200 credit eligible",
    assistRule: "Credit Controls v3.1",
    assistQuestion: "Suggested response ready",
    assistGuidance: "Up to ₹5,000 approved by SOP. Attach credit receipt before closing.",
    activeObjects: [true, true, true, true, true],
  },
  {
    id: "invoice",
    label: "Reconcile an invoice",
    workId: "INV-912",
    title: "Three-way PO, GRN & tax schedule match",
    status: "Exception paused at +₹500 freight",
    owner: "Finance Ops · AP Close",
    appName: "SAP ERP · Purchase Ledger",
    appQuery: "PO #PO-8841",
    appReturn: "Received: 120 / 120 units (GRN-408)",
    docTitle: "Invoice #INV-912",
    docMeta: "PDF · Line items verified",
    docLines: ["Transportation · ₹48,000", "Freight surcharge · +₹500", "GST Schedule · 18%"],
    docExtract: "Freight line > 2.0% ceiling",
    convoSpeaker: "Vendor call · Clarified",
    convoMeta: "Regional dialect clarity",
    convoQuote: "Expedited courier surcharge applied for coastal storm reroute.",
    apiEndpoint: "POST /reconcile",
    apiRecord: "Voucher #INV-912",
    apiStatus: "200 OK · Hold for review",
    apiAmount: "₹48,500",
    assistRule: "AP Controls v4.1",
    assistQuestion: "Apply AP controls v4.1",
    assistGuidance: "Route freight surcharge exception directly to Financial Controller queue.",
    activeObjects: [true, true, true, true, true],
  },
  {
    id: "claim",
    label: "Investigate a claim",
    workId: "CLM-408",
    title: "Payer denial adjudication & CARC audit",
    status: "Receipt attached · 448 batch complete",
    owner: "Healthcare Ops · Meridian",
    appName: "EHR · Payer Claims Desk",
    appQuery: "Payer Claim #408",
    appReturn: "Policy Active · Timely filing safe",
    docTitle: "EOB #EOB-408",
    docMeta: "Adjudication · Addendum matched",
    docLines: ["CARC Code 16 · Missing info", "Billed · $1,240.00", "Filing Cutoff · 17:00"],
    docExtract: "Updated attachment matched",
    convoSpeaker: "Payer portal · Follow-up",
    convoMeta: "Live status verification",
    convoQuote: "Secondary EOB addendum confirmed and queued for adjudication.",
    apiEndpoint: "POST /claims/adjudicate",
    apiRecord: "Claim #CLM-408",
    apiStatus: "200 OK · Verified receipt",
    apiAmount: "$1,240.00",
    assistRule: "Payer Denial v2.3",
    assistQuestion: "Confirm EOB attachment",
    assistGuidance: "Submit missing EOB attachment via payer portal and store receipt ID.",
    activeObjects: [true, true, true, true, true],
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
  const prefersReduced = useReducedMotion();
  const [scenarioId, setScenarioId] = useState<ScenarioId>("customer");
  const sc = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0]!;

  const lifecycle = useSceneLifecycle({
    stages: STAGES,
    durationMs: 4200,
    initialStage: 2,
    forcedReducedMotion: Boolean(forcedReducedMotion || prefersReduced),
    forcedStage,
  });

  const selectScenario = (id: ScenarioId) => {
    setScenarioId(id);
    lifecycle.replay();
  };

  const p = lifecycle.reducedMotion ? 1 : lifecycle.progress;

  return (
    <div ref={lifecycle.containerRef} style={{ display: "grid", gap: "1.85rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
        {showHeader && (
          <div style={{ maxWidth: "42rem" }}>
            <h2 style={{ marginBottom: "0.6rem" }}>
              Work happens everywhere.
              <br />
              Intelligence should too.
            </h2>
            <p style={{ margin: 0, maxWidth: "46ch", color: "#CBE0D6" }}>
              Across applications, APIs, documents, conversations and the people who keep your operation moving.
            </p>
          </div>
        )}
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

      {/* Desktop Asymmetric Open Forest Canvas (no outer bordered architecture table!) */}
      <div className="ek-k-viewport--desktop-only">
        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: 1220,
            minHeight: 470,
            marginInline: "auto",
            background:
              "radial-gradient(circle at 50% 48%, rgba(23, 107, 97, 0.24) 0%, rgba(13, 38, 34, 0) 62%)",
          }}
        >
          {/* Ambient Topographic Contour Waves & Signal Pathways */}
          <svg
            viewBox="0 0 1220 470"
            width="100%"
            height="470"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          >
            <path d="M 0 385 Q 310 340 610 390 T 1220 355" fill="none" stroke="rgba(185,220,206,0.08)" strokeWidth={1.2} />
            <path d="M 0 420 Q 340 375 640 425 T 1220 395" fill="none" stroke="rgba(185,220,206,0.06)" strokeWidth={1.2} />
            <SignalPath d="M 495 235 C 395 235, 375 125, 305 125" active={sc.activeObjects[0]} tone="sage" strokeWidth={2} pulseOffset={p * 2.5} />
            <SignalPath d="M 595 162 C 595 110, 560 95, 515 95" active={sc.activeObjects[1]} tone="sage" strokeWidth={2} pulseOffset={p * 2.5} />
            <SignalPath d="M 725 235 C 790 235, 815 125, 895 125" active={sc.activeObjects[2]} tone="teal" strokeWidth={2} pulseOffset={p * 2.5} />
            <SignalPath d="M 495 275 C 395 275, 375 355, 305 355" active={sc.activeObjects[3]} tone="teal" strokeWidth={2} pulseOffset={p * 2.5} />
            <SignalPath d="M 725 275 C 790 275, 815 360, 895 360" active={sc.activeObjects[4]} tone="sage" strokeWidth={2} pulseOffset={p * 2.5} />
          </svg>

          {/* 1. UPPER LEFT: Enterprise Application */}
          <div
            style={{
              position: "absolute",
              left: "2%",
              top: 32,
              width: "24.5%",
              minHeight: 162,
              background: "#12342E",
              color: "#FFFFFF",
              borderRadius: 10,
              border: "1.5px solid #4D8074",
              boxShadow: "0 16px 36px rgba(0, 0, 0, 0.24)",
              overflow: "hidden",
            }}
          >
            <div style={{ padding: "0.48rem 0.75rem", background: "#0A1E1B", borderBottom: "1px solid #264B43", fontSize: "0.78rem", fontWeight: 700, color: "#B9DCCE", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Globe size={13} aria-hidden="true" /> {sc.appName}
            </div>
            <div style={{ padding: "0.72rem", display: "grid", gap: "0.42rem", fontSize: "0.8125rem" }}>
              <div style={{ padding: "0.32rem 0.5rem", borderRadius: 5, background: "#0D2622", border: "1px solid #2E5950", color: "#E6F0EC" }}>
                {sc.appQuery}
              </div>
              <div style={{ color: "#FFFFFF", fontWeight: 650 }}>{sc.appReturn}</div>
              <div style={{ color: "#8FE2C4", fontSize: "0.75rem", fontWeight: 600 }}>● Source record synchronized</div>
            </div>
          </div>

          {/* 2. TOP CENTER: Extracted Business Document */}
          <div
            style={{
              position: "absolute",
              left: "37.5%",
              top: 16,
              width: "22%",
              minHeight: 148,
              background: "#FFFFFF",
              color: "#102F29",
              borderRadius: 9,
              border: "1.5px solid #B9DCCE",
              boxShadow: "0 16px 36px rgba(0, 0, 0, 0.22)",
              padding: "0.72rem 0.85rem",
              display: "grid",
              gap: "0.34rem",
              alignContent: "start",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #E5ECE7", paddingBottom: "0.28rem" }}>
              <strong style={{ fontSize: "0.8125rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                <FileText size={13} color="#176B61" aria-hidden="true" /> {sc.docTitle}
              </strong>
              <span style={{ fontSize: "0.72rem", color: "#495B51" }}>{sc.docMeta}</span>
            </div>
            {sc.docLines.map((line, i) => (
              <div
                key={line}
                style={{
                  fontSize: "0.78rem",
                  lineHeight: 1.3,
                  padding: "0.2rem 0.35rem",
                  borderRadius: 4,
                  background: i === 1 ? "#E6F4ED" : "#F7F9F8",
                  borderLeft: i === 1 ? "2.5px solid #176B61" : "2.5px solid transparent",
                }}
              >
                {line}
              </div>
            ))}
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0B5E54" }}>
              {sc.docExtract}
            </div>
          </div>

          {/* 3. UPPER RIGHT: Voice AI / Conversation Waveform */}
          <div
            style={{
              position: "absolute",
              left: "72.5%",
              top: 32,
              width: "25.5%",
              minHeight: 162,
              background: "#12342E",
              color: "#FFFFFF",
              borderRadius: 10,
              border: "1.5px solid #4D8074",
              boxShadow: "0 16px 36px rgba(0, 0, 0, 0.24)",
              padding: "0.75rem 0.88rem",
              display: "grid",
              gap: "0.45rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#8FE2C4", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <Headphones size={13} aria-hidden="true" /> {sc.convoSpeaker}
              </span>
              <svg viewBox="0 0 64 18" width="64" height="18" aria-hidden="true">
                {[5, 11, 16, 8, 14, 17, 9, 13, 6].map((h, i) => (
                  <rect key={i} x={i * 7} y={(18 - h) / 2} width={3.5} height={h} rx={1.5} fill="#B9DCCE" />
                ))}
              </svg>
            </div>
            <span style={{ fontSize: "0.72rem", color: "#B9DCCE" }}>{sc.convoMeta}</span>
            <p style={{ margin: 0, fontSize: "0.8125rem", color: "#F3F1EB", lineHeight: 1.4 }}>
              “{sc.convoQuote}”
            </p>
          </div>

          {/* 4. CENTER FOCAL RECORD */}
          <motion.div
            key={sc.workId}
            initial={lifecycle.reducedMotion ? false : { opacity: 0.7, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: "absolute",
              left: "39.5%",
              top: 200,
              width: "21%",
              minHeight: 145,
              background: "#0B201C",
              color: "#FFFFFF",
              borderRadius: 11,
              border: "2px solid #8FE2C4",
              padding: "0.85rem 0.95rem",
              display: "grid",
              gap: "0.35rem",
              boxShadow: "0 24px 56px rgba(0, 0, 0, 0.38)",
              zIndex: 4,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#8FE2C4" }}>Work record · {sc.workId}</span>
              <Sparkles size={14} color="#8FE2C4" aria-hidden="true" />
            </div>
            <strong style={{ fontSize: "0.9rem", lineHeight: 1.25 }}>{sc.title}</strong>
            <span style={{ fontSize: "0.78rem", color: "#D6ECE3", marginTop: "0.18rem" }}>{sc.status}</span>
          </motion.div>

          {/* 5. LOWER LEFT: Structured API Connectivity */}
          <div
            style={{
              position: "absolute",
              left: "3%",
              top: 295,
              width: "24%",
              minHeight: 136,
              background: "#12342E",
              color: "#F3F1EB",
              borderRadius: 10,
              border: "1.5px solid #4D8074",
              boxShadow: "0 16px 36px rgba(0, 0, 0, 0.24)",
              padding: "0.72rem 0.85rem",
              display: "grid",
              gap: "0.35rem",
              fontSize: "0.8125rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ color: "#8FE2C4", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <Cpu size={13} aria-hidden="true" /> API Exchange
              </strong>
              <span style={{ fontSize: "0.72rem", padding: "0.12rem 0.45rem", borderRadius: 4, background: "#0B201C", color: "#8FE2C4", fontWeight: 700 }}>
                {sc.apiEndpoint}
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#CBE0D6" }}>Record</span>
              <strong>{sc.apiRecord}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#CBE0D6" }}>Status</span>
              <strong style={{ color: "#8FE2C4" }}>{sc.apiStatus}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#CBE0D6" }}>Value</span>
              <strong>{sc.apiAmount}</strong>
            </div>
          </div>

          {/* 6. LOWER RIGHT: Real-Time Employee Assistance + Reusable Expertise */}
          <div
            style={{
              position: "absolute",
              left: "72%",
              top: 285,
              width: "26%",
              minHeight: 150,
              background: "#FFFFFF",
              color: "#102F29",
              borderRadius: 10,
              border: "1.5px solid #B9DCCE",
              boxShadow: "0 16px 36px rgba(0, 0, 0, 0.24)",
              padding: "0.75rem 0.9rem",
              display: "grid",
              gap: "0.38rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
              <strong style={{ fontSize: "0.8125rem", color: "#0B5E54", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                <MessageSquare size={13} aria-hidden="true" /> Employee Assistance
              </strong>
              <span style={{ fontSize: "0.72rem", fontWeight: 650, color: "#176B61" }}>{sc.assistRule}</span>
            </div>
            <div style={{ fontSize: "0.8125rem", fontWeight: 700 }}>{sc.assistQuestion}</div>
            <div style={{ fontSize: "0.78rem", color: "#495B51", lineHeight: 1.38 }}>{sc.assistGuidance}</div>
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
            <strong>{sc.appName} &amp; API ({sc.apiEndpoint})</strong>
            <span>{sc.appReturn} · {sc.apiStatus}</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>{sc.docTitle}</strong>
            <span>{sc.docExtract}</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Employee assistance · {sc.assistRule}</strong>
            <span>{sc.assistGuidance}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
