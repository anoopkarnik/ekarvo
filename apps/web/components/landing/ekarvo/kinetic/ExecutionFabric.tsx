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
}[] = [
  {
    id: "customer",
    label: "Resolve a customer request",
    workId: "CX-310",
    title: "Billing dispute & credit resolution",
    status: "Verified · Ready for operator send",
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
    apiRecord: "AC-8824",
    apiStatus: "200 OK · Verified",
    apiAmount: "₹4,200 credit eligible",
    assistRule: "Credit Controls v3.1",
    assistQuestion: "Suggested response ready",
    assistGuidance: "Up to ₹5,000 approved by SOP. Attach credit receipt before closing.",
  },
  {
    id: "invoice",
    label: "Reconcile an invoice",
    workId: "INV-912",
    title: "Three-way PO, GRN & tax match",
    status: "Exception paused at +₹500 freight",
    appName: "SAP ERP · Purchase Ledger",
    appQuery: "PO #PO-8841",
    appReturn: "Received: 120 / 120 units (GRN-408)",
    docTitle: "Invoice #INV-912.pdf",
    docMeta: "Line items verified",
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
  },
  {
    id: "claim",
    label: "Investigate a claim",
    workId: "CLM-408",
    title: "Payer denial & CARC audit",
    status: "Receipt attached · 448 batch complete",
    appName: "EHR · Payer Claims Desk",
    appQuery: "Payer Claim #408",
    appReturn: "Policy Active · Timely filing safe",
    docTitle: "EOB #EOB-408.pdf",
    docMeta: "Adjudication matched",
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

      {/* Asymmetric Spatial Enterprise Composition directly on Dark Forest */}
      <div className="ek-k-viewport--desktop-only">
        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: 1220,
            minHeight: 500,
            marginInline: "auto",
            background:
              "radial-gradient(circle at 50% 48%, rgba(23, 107, 97, 0.28) 0%, rgba(13, 38, 34, 0) 64%)",
          }}
        >
          {/* Ambient Contour Waves & Animated Pathways with Traveling Pulses */}
          <svg
            viewBox="0 0 1220 500"
            width="100%"
            height="500"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          >
            <path d="M 0 405 Q 310 355 610 410 T 1220 370" fill="none" stroke="rgba(185,220,206,0.09)" strokeWidth={1.3} />
            <path d="M 0 445 Q 340 400 640 450 T 1220 418" fill="none" stroke="rgba(185,220,206,0.07)" strokeWidth={1.3} />
            <SignalPath d="M 490 250 C 390 250, 365 130, 295 130" active tone="sage" strokeWidth={2.2} pulseOffset={p * 3.2} />
            <SignalPath d="M 605 168 C 605 112, 570 95, 530 95" active tone="sage" strokeWidth={2.2} pulseOffset={p * 3.2} />
            <SignalPath d="M 730 250 C 800 250, 825 130, 905 130" active tone="teal" strokeWidth={2.2} pulseOffset={p * 3.2} />
            <SignalPath d="M 490 292 C 390 292, 365 378, 295 378" active tone="teal" strokeWidth={2.2} pulseOffset={p * 3.2} />
            <SignalPath d="M 730 292 C 800 292, 825 385, 905 385" active tone="sage" strokeWidth={2.2} pulseOffset={p * 3.2} />
          </svg>

          {/* 1. UPPER LEFT: Layered Enterprise Application Window */}
          <motion.div
            key={`app-${sc.id}`}
            initial={lifecycle.reducedMotion ? false : { y: 4 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.32 }}
            style={{
              position: "absolute",
              left: "1.8%",
              top: 28,
              width: "25%",
              minHeight: 174,
              background: "#12342E",
              color: "#FFFFFF",
              borderRadius: 11,
              border: "1.5px solid #4D8074",
              boxShadow: "0 24px 48px rgba(0, 0, 0, 0.3)",
              transform: "perspective(1400px) rotateY(2deg)",
              overflow: "hidden",
            }}
          >
            <div style={{ padding: "0.48rem 0.78rem", background: "#091B18", borderBottom: "1px solid #264B43", fontSize: "0.78rem", fontWeight: 700, color: "#B9DCCE", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <Globe size={13} aria-hidden="true" /> {sc.appName}
              </span>
              <span aria-hidden="true" style={{ fontSize: "0.65rem", color: "#8FE2C4" }}>● LIVE</span>
            </div>
            <div style={{ padding: "0.78rem", display: "grid", gap: "0.45rem", fontSize: "0.8125rem" }}>
              <div style={{ padding: "0.35rem 0.55rem", borderRadius: 5, background: "#0D2622", border: "1px solid #2E5950", color: "#E6F0EC" }}>
                {sc.appQuery}
              </div>
              <div style={{ color: "#FFFFFF", fontWeight: 650 }}>{sc.appReturn}</div>
              <div style={{ color: "#8FE2C4", fontSize: "0.75rem", fontWeight: 600 }}>Source ledger synchronized</div>
            </div>
          </motion.div>

          {/* 2. TOP CENTER: Paper Document with Folded Corner & Extracted Field Highlights */}
          <motion.div
            key={`doc-${sc.id}`}
            initial={lifecycle.reducedMotion ? false : { y: -4 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.32 }}
            style={{
              position: "absolute",
              left: "37.8%",
              top: 10,
              width: "21.5%",
              minHeight: 162,
              background: "#FFFFFF",
              color: "#102F29",
              borderRadius: "8px 20px 8px 8px",
              border: "1.5px solid #B9DCCE",
              boxShadow: "0 24px 48px rgba(0, 0, 0, 0.28)",
              padding: "0.78rem 0.88rem",
              display: "grid",
              gap: "0.36rem",
              alignContent: "start",
            }}
          >
            {/* Visual dog-ear fold crease accent */}
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                width: 18,
                height: 18,
                background: "linear-gradient(225deg, #D5E4DC 50%, #EDF4F0 50%)",
                borderBottomLeftRadius: 5,
              }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #E5ECE7", paddingBottom: "0.3rem", paddingRight: "1rem" }}>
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
                  padding: "0.22rem 0.38rem",
                  borderRadius: 4,
                  background: i === 1 ? "#E6F4ED" : "#F7F9F8",
                  borderLeft: i === 1 ? "2.5px solid #176B61" : "2.5px solid transparent",
                }}
              >
                {line}
              </div>
            ))}
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0B5E54" }}>
              ✓ {sc.docExtract}
            </div>
          </motion.div>

          {/* 3. UPPER RIGHT: Voice AI Conversation Spectral Object */}
          <motion.div
            key={`convo-${sc.id}`}
            initial={lifecycle.reducedMotion ? false : { y: 4 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.32 }}
            style={{
              position: "absolute",
              left: "72%",
              top: 28,
              width: "26%",
              minHeight: 174,
              background: "#12342E",
              color: "#FFFFFF",
              borderRadius: 11,
              border: "1.5px solid #4D8074",
              boxShadow: "0 24px 48px rgba(0, 0, 0, 0.3)",
              transform: "perspective(1400px) rotateY(-2deg)",
              padding: "0.82rem 0.92rem",
              display: "grid",
              gap: "0.48rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#8FE2C4", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <Headphones size={14} aria-hidden="true" /> {sc.convoSpeaker}
              </span>
              <svg viewBox="0 0 84 22" width="84" height="22" aria-hidden="true">
                {[5, 11, 18, 9, 15, 20, 11, 16, 7, 13, 19, 8].map((h, i) => (
                  <rect key={i} x={i * 7} y={(22 - h) / 2} width={4} height={h} rx={2} fill="#8FE2C4" />
                ))}
              </svg>
            </div>
            <span style={{ fontSize: "0.72rem", color: "#B9DCCE" }}>{sc.convoMeta}</span>
            <p style={{ margin: 0, fontSize: "0.8125rem", color: "#F3F1EB", lineHeight: 1.44 }}>
              “{sc.convoQuote}”
            </p>
          </motion.div>

          {/* 4. CENTER FOCAL RECORD (Elevated Work Object) */}
          <motion.div
            key={sc.workId}
            initial={lifecycle.reducedMotion ? false : { scale: 0.96 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: "absolute",
              left: "39%",
              top: 210,
              width: "22%",
              minHeight: 152,
              background: "linear-gradient(160deg, #0D2924 0%, #071915 100%)",
              color: "#FFFFFF",
              borderRadius: 12,
              border: "2px solid #8FE2C4",
              padding: "0.95rem 1.05rem",
              display: "grid",
              gap: "0.38rem",
              boxShadow: "0 28px 64px rgba(0, 0, 0, 0.45)",
              zIndex: 4,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#8FE2C4" }}>Work record · {sc.workId}</span>
              <Sparkles size={15} color="#8FE2C4" aria-hidden="true" />
            </div>
            <strong style={{ fontSize: "0.95rem", lineHeight: 1.25 }}>{sc.title}</strong>
            <span style={{ fontSize: "0.78rem", color: "#D6ECE3", marginTop: "0.2rem" }}>{sc.status}</span>
          </motion.div>

          {/* 5. LOWER LEFT: Structured JSON API Exchange Object */}
          <motion.div
            key={`api-${sc.id}`}
            initial={lifecycle.reducedMotion ? false : { y: 4 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.32 }}
            style={{
              position: "absolute",
              left: "2.5%",
              top: 315,
              width: "24.5%",
              minHeight: 150,
              background: "#091B18",
              color: "#F3F1EB",
              borderRadius: 10,
              border: "1.5px solid #4D8074",
              boxShadow: "0 24px 48px rgba(0, 0, 0, 0.3)",
              padding: "0.78rem 0.9rem",
              display: "grid",
              gap: "0.35rem",
              fontSize: "0.8rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ color: "#8FE2C4", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <Cpu size={13} aria-hidden="true" /> Structured API
              </strong>
              <span style={{ fontSize: "0.72rem", padding: "0.14rem 0.48rem", borderRadius: 4, background: "#143A32", color: "#8FE2C4", fontWeight: 700 }}>
                {sc.apiEndpoint}
              </span>
            </div>
            <div style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.75rem", color: "#DCECE5", display: "grid", gap: "0.22rem", padding: "0.38rem 0.5rem", background: "#061310", borderRadius: 6 }}>
              <div>&quot;record&quot;: &quot;{sc.apiRecord}&quot;,</div>
              <div>&quot;status&quot;: &quot;{sc.apiStatus}&quot;,</div>
              <div>&quot;value&quot;: &quot;{sc.apiAmount}&quot;</div>
            </div>
          </motion.div>

          {/* 6. LOWER RIGHT: Real-Time Employee Assistance */}
          <motion.div
            key={`assist-${sc.id}`}
            initial={lifecycle.reducedMotion ? false : { y: 4 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.32 }}
            style={{
              position: "absolute",
              left: "71.5%",
              top: 305,
              width: "26.5%",
              minHeight: 158,
              background: "#FFFFFF",
              color: "#102F29",
              borderRadius: 11,
              border: "1.5px solid #B9DCCE",
              boxShadow: "0 24px 48px rgba(0, 0, 0, 0.28)",
              padding: "0.82rem 0.95rem",
              display: "grid",
              gap: "0.4rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
              <strong style={{ fontSize: "0.8125rem", color: "#0B5E54", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                <MessageSquare size={13} aria-hidden="true" /> Employee Assistance
              </strong>
              <span style={{ fontSize: "0.72rem", fontWeight: 700, padding: "0.14rem 0.48rem", borderRadius: 4, background: "#EAF4EF", color: "#0B5E54" }}>
                {sc.assistRule}
              </span>
            </div>
            <div style={{ fontSize: "0.84rem", fontWeight: 700 }}>{sc.assistQuestion}</div>
            <div style={{ fontSize: "0.78rem", color: "#495B51", lineHeight: 1.4 }}>{sc.assistGuidance}</div>
          </motion.div>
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
