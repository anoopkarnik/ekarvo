"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, FileText, Globe, Headphones, MessageSquare, Sparkles, Terminal } from "lucide-react";
import { SignalPath } from "./primitives";
import type { SceneStageSpec } from "./types";
import { useSceneLifecycle } from "./useSceneLifecycle";

type ScenarioId = "customer" | "invoice" | "claim";
type SurfaceKey = "app" | "doc" | "convo" | "api" | "assist";

const STAGES: readonly SceneStageSpec[] = [
  { id: "record", label: "Work record", caption: "Central enterprise record initializes.", at: 0 },
  { id: "route", label: "Connect", caption: "Active operating surfaces synchronize.", at: 0.45 },
  { id: "return", label: "Update", caption: "Verified evidence updates the shared work record.", at: 0.85 },
] as const;

const SCENARIOS: readonly {
  id: ScenarioId;
  label: string;
  workId: string;
  title: string;
  status: string;
  activeSurfaces: readonly SurfaceKey[];
  appName: string;
  appUrl: string;
  appRowKey: string;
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
    activeSurfaces: ["app", "convo", "assist"],
    appName: "CRM · Customer Ledger",
    appUrl: "crm.northstar.internal/accounts/C-44821",
    appRowKey: "Retainer Tier-2",
    appQuery: "Account C-44821",
    appReturn: "Contract Active · ₹5,000 limit",
    docTitle: "SRF-7842.pdf",
    docMeta: "p. 1–2",
    docLines: ["Sep Billing · ₹48,000", "Duplicate line · ₹4,200", "SLA credit clause · §2.1"],
    docExtract: "Duplicate charge verified",
    convoSpeaker: "Customer call · 02:14",
    convoMeta: "Accent-adapted transcript",
    convoQuote: "Our September statement still carries two identical support charges.",
    apiEndpoint: "POST /customer/resolve",
    apiRecord: "AC-8824",
    apiStatus: "200 OK · Verified",
    apiAmount: "₹4,200 credit eligible",
    assistRule: "Credit Controls v3.1",
    assistQuestion: "Draft itemized credit reply",
    assistGuidance: "Up to ₹5,000 approved by SOP. Attach credit memo prior to send.",
  },
  {
    id: "invoice",
    label: "Reconcile an invoice",
    workId: "INV-912",
    title: "Three-way PO, GRN & tax match",
    status: "Exception paused at +₹500 freight",
    activeSurfaces: ["app", "doc", "api"],
    appName: "SAP ERP · Purchase Ledger",
    appUrl: "erp.northstar.internal/ap/PO-8841",
    appRowKey: "PO-8841 Match",
    appQuery: "PO #PO-8841",
    appReturn: "Received: 120 / 120 u (GRN-408)",
    docTitle: "Invoice #INV-912.pdf",
    docMeta: "OCR verified",
    docLines: ["Transportation · ₹48,000", "Freight surcharge · +₹500", "GST Schedule · 18%"],
    docExtract: "Freight line > 2.0% ceiling",
    convoSpeaker: "Vendor call · Clarified",
    convoMeta: "Regional dialect clarity",
    convoQuote: "Expedited courier surcharge applied for coastal storm reroute.",
    apiEndpoint: "POST /reconcile",
    apiRecord: "Voucher #INV-912",
    apiStatus: "202 HOLD · Review",
    apiAmount: "₹48,500",
    assistRule: "AP Controls v4.1",
    assistQuestion: "Route L2 controller review",
    assistGuidance: "Route freight surcharge exception directly to Financial Controller queue.",
  },
  {
    id: "claim",
    label: "Investigate a claim",
    workId: "CLM-408",
    title: "Payer denial & CARC audit",
    status: "Receipt attached · 448 batch complete",
    activeSurfaces: ["app", "doc", "api", "assist"],
    appName: "EHR · Payer Claims Desk",
    appUrl: "ehr.meridian.internal/claims/CLM-408",
    appRowKey: "Addendum Open",
    appQuery: "Payer Claim #408",
    appReturn: "Policy Active · Filing cutoff safe",
    docTitle: "EOB #EOB-408.pdf",
    docMeta: "Adjudicated",
    docLines: ["CARC Code 16 · Addendum", "Billed · $1,240.00", "Filing Cutoff · 17:00"],
    docExtract: "Secondary EOB matched",
    convoSpeaker: "Payer portal · Follow-up",
    convoMeta: "Live portal check",
    convoQuote: "Secondary EOB addendum confirmed and queued for adjudication.",
    apiEndpoint: "POST /claims/adjudicate",
    apiRecord: "Claim #CLM-408",
    apiStatus: "200 OK · Receipt linked",
    apiAmount: "$1,240.00",
    assistRule: "Payer Denial v2.3",
    assistQuestion: "Confirm EOB attachment",
    assistGuidance: "Submit missing EOB attachment via payer portal and retain receipt ID.",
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
  const [draftSent, setDraftSent] = useState(false);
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
    setDraftSent(false);
    lifecycle.replay();
  };

  const p = lifecycle.reducedMotion ? 1 : lifecycle.progress;
  const isActive = (surface: SurfaceKey) => sc.activeSurfaces.includes(surface);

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
              Across enterprise software, documents, APIs, spoken conversations and employee desks — synchronized into one live work record.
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

      {/* Asymmetric Spatial Environment directly on Deep Forest Canvas */}
      <div className="ek-k-viewport--desktop-only">
        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: 1220,
            minHeight: 520,
            marginInline: "auto",
            background:
              "radial-gradient(ellipse 68% 60% at 50% 50%, rgba(23, 107, 97, 0.34) 0%, rgba(13, 38, 34, 0) 70%)",
          }}
        >
          {/* Ambient Contour Waves & Directional Pulse Conduits */}
          <svg
            viewBox="0 0 1220 520"
            width="100%"
            height="520"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          >
            <path d="M 0 420 Q 310 365 610 422 T 1220 385" fill="none" stroke="rgba(185,220,206,0.08)" strokeWidth={1.3} />
            <path d="M 0 460 Q 340 412 640 462 T 1220 430" fill="none" stroke="rgba(185,220,206,0.06)" strokeWidth={1.3} />
            <SignalPath d="M 480 265 C 390 265, 365 135, 315 135" active={isActive("app")} tone="sage" strokeWidth={isActive("app") ? 2.4 : 1.1} pulseOffset={isActive("app") ? p * 3.4 : 0} />
            <SignalPath d="M 610 198 C 610 158, 595 148, 580 148" active={isActive("doc")} tone="sage" strokeWidth={isActive("doc") ? 2.4 : 1.1} pulseOffset={isActive("doc") ? p * 3.4 : 0} />
            <SignalPath d="M 740 265 C 805 265, 835 128, 880 128" active={isActive("convo")} tone="teal" strokeWidth={isActive("convo") ? 2.4 : 1.1} pulseOffset={isActive("convo") ? p * 3.4 : 0} />
            <SignalPath d="M 480 302 C 390 302, 365 392, 315 392" active={isActive("api")} tone="teal" strokeWidth={isActive("api") ? 2.4 : 1.1} pulseOffset={isActive("api") ? p * 3.4 : 0} />
            <SignalPath d="M 740 302 C 805 302, 835 398, 885 398" active={isActive("assist")} tone="sage" strokeWidth={isActive("assist") ? 2.4 : 1.1} pulseOffset={isActive("assist") ? p * 3.4 : 0} />
          </svg>

          {/* 1. TOP LEFT: Authentic Enterprise Browser Window */}
          <motion.div
            key={`app-${sc.id}`}
            animate={{
              opacity: 1,
              y: isActive("app") ? 0 : 4,
            }}
            transition={{ duration: 0.36 }}
            style={{
              position: "absolute",
              left: "1%",
              top: 22,
              width: "26.5%",
              background: "#FFFFFF",
              color: "#102F29",
              borderRadius: 10,
              border: `1.5px solid ${isActive("app") ? "#8FE2C4" : "#355C53"}`,
              boxShadow: "0 24px 52px rgba(0, 0, 0, 0.36)",
              transform: "perspective(1500px) rotateY(2.5deg)",
              overflow: "hidden",
            }}
          >
            {/* Browser Bar */}
            <div style={{ padding: "0.42rem 0.65rem", background: "#0B201C", color: "#B9DCCE", fontSize: "0.68rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <span aria-hidden="true" style={{ display: "inline-flex", gap: 4 }}>
                <i style={{ width: 7, height: 7, borderRadius: 999, background: "#4C796E" }} />
                <i style={{ width: 7, height: 7, borderRadius: 999, background: "#4C796E" }} />
                <i style={{ width: 7, height: 7, borderRadius: 999, background: "#8FE2C4" }} />
              </span>
              <span style={{ background: "#14352F", padding: "0.12rem 0.45rem", borderRadius: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: 1 }}>
                {sc.appUrl}
              </span>
            </div>
            <div style={{ padding: "0.72rem 0.8rem", display: "grid", gap: "0.42rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.75rem", color: "#0B5E54", fontWeight: 700 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                  <Globe size={13} aria-hidden="true" /> {sc.appName}
                </span>
                <span style={{ fontSize: "0.68rem", color: "#45584F" }}>{sc.appRowKey}</span>
              </div>
              <div style={{ display: "grid", gap: "0.24rem", background: "#F5F8F6", border: "1px solid #DCE4DE", borderRadius: 6, padding: "0.45rem 0.55rem", fontSize: "0.76rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#45584F" }}>
                  <span>Reference</span>
                  <strong style={{ color: "#0D2622" }}>{sc.appQuery}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#0B5E54", fontWeight: 650 }}>
                  <span>Ledger status</span>
                  <span>{sc.appReturn}</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* 2. TOP CENTER: Printed Document Sheet with Highlighter Pass */}
          <motion.div
            key={`doc-${sc.id}`}
            animate={{
              opacity: 1,
              y: isActive("doc") ? 0 : 4,
            }}
            transition={{ duration: 0.36 }}
            style={{
              position: "absolute",
              left: "37.2%",
              top: 8,
              width: "24%",
              background: "#FDFCF9",
              color: "#102F29",
              borderRadius: "5px 22px 6px 6px",
              border: `1.5px solid ${isActive("doc") ? "#8FE2C4" : "#6E9186"}`,
              boxShadow: "0 26px 56px rgba(0, 0, 0, 0.36)",
              padding: "0.82rem 0.92rem",
              display: "grid",
              gap: "0.38rem",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                width: 20,
                height: 20,
                background: "linear-gradient(225deg, #0D2622 48%, #DCE6E0 52%)",
                borderBottomLeftRadius: 5,
              }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #DFE7E1", paddingBottom: "0.32rem", paddingRight: "1.1rem" }}>
              <strong style={{ fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                <FileText size={13} color="#0B6158" aria-hidden="true" /> {sc.docTitle}
              </strong>
              <span style={{ fontSize: "0.7rem", color: "#45584F" }}>{sc.docMeta}</span>
            </div>
            {sc.docLines.map((line, i) => (
              <div
                key={line}
                style={{
                  fontSize: "0.76rem",
                  lineHeight: 1.32,
                  padding: "0.24rem 0.42rem",
                  borderRadius: 4,
                  background: i === 1 && isActive("doc") ? "#DFF2EA" : "#F5F7F5",
                  borderLeft: i === 1 ? "3px solid #0B6158" : "3px solid transparent",
                  fontWeight: i === 1 ? 650 : 450,
                }}
              >
                {line}
              </div>
            ))}
            <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "#0B6158", paddingTop: "0.1rem" }}>
              ✓ {sc.docExtract}
            </div>
          </motion.div>

          {/* 3. TOP RIGHT: Floating Acoustic Voice Stream (No Hard Card Frame) */}
          <motion.div
            key={`convo-${sc.id}`}
            animate={{
              opacity: 1,
              y: isActive("convo") ? 0 : 4,
            }}
            transition={{ duration: 0.36 }}
            style={{
              position: "absolute",
              left: "70%",
              top: 22,
              width: "28%",
              background: "rgba(10, 31, 27, 0.84)",
              backdropFilter: "blur(6px)",
              color: "#FFFFFF",
              borderRadius: 14,
              border: `1.5px solid ${isActive("convo") ? "#8FE2C4" : "rgba(185, 220, 206, 0.22)"}`,
              boxShadow: "0 24px 52px rgba(0, 0, 0, 0.32)",
              transform: "perspective(1500px) rotateY(-2deg)",
              padding: "0.85rem 1rem",
              display: "grid",
              gap: "0.5rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#8FE2C4", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <Headphones size={14} aria-hidden="true" /> {sc.convoSpeaker}
              </span>
              <svg viewBox="0 0 96 22" width="96" height="22" aria-hidden="true">
                {[5, 12, 19, 9, 17, 21, 12, 18, 8, 14, 20, 10, 15, 7].map((h, i) => (
                  <rect
                    key={i}
                    x={i * 7}
                    y={(22 - h) / 2}
                    width={4}
                    height={h}
                    rx={2}
                    fill={isActive("convo") ? "#8FE2C4" : "#567B71"}
                  />
                ))}
              </svg>
            </div>
            <span style={{ fontSize: "0.72rem", color: "#B9DCCE" }}>{sc.convoMeta}</span>
            <p style={{ margin: 0, fontSize: "0.8125rem", color: "#F5F7F5", lineHeight: 1.44, paddingLeft: "0.55rem", borderLeft: "2px solid #8FE2C4" }}>
              “{sc.convoQuote}”
            </p>
          </motion.div>

          {/* 4. CENTER FOCAL ARTIFACT: Unified Work Record */}
          <motion.div
            key={sc.workId}
            initial={lifecycle.reducedMotion ? false : { scale: 0.96 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: "absolute",
              left: "36.5%",
              top: 204,
              width: "26.5%",
              minHeight: 162,
              background: "linear-gradient(155deg, #0E312A 0%, #071915 100%)",
              color: "#FFFFFF",
              borderRadius: 14,
              border: "2px solid #8FE2C4",
              padding: "1rem 1.15rem",
              display: "grid",
              gap: "0.42rem",
              boxShadow: "0 30px 72px rgba(0, 0, 0, 0.52)",
              zIndex: 5,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#8FE2C4" }}>Work record · {sc.workId}</span>
              <Sparkles size={15} color="#8FE2C4" aria-hidden="true" />
            </div>
            <strong style={{ fontSize: "1rem", lineHeight: 1.25 }}>{sc.title}</strong>
            <span style={{ fontSize: "0.78rem", color: "#D6ECE3" }}>{sc.status}</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem", marginTop: "0.25rem" }}>
              {sc.activeSurfaces.map((surf) => (
                <span
                  key={surf}
                  style={{
                    padding: "0.1rem 0.45rem",
                    borderRadius: 999,
                    background: "rgba(143, 226, 196, 0.14)",
                    border: "1px solid rgba(143, 226, 196, 0.35)",
                    color: "#8FE2C4",
                    fontSize: "0.68rem",
                    fontWeight: 650,
                    textTransform: "uppercase",
                  }}
                >
                  {surf}
                </span>
              ))}
            </div>
          </motion.div>

          {/* 5. BOTTOM LEFT: Wire Terminal / JSON API Stream */}
          <motion.div
            key={`api-${sc.id}`}
            animate={{
              opacity: 1,
              y: isActive("api") ? 0 : 4,
            }}
            transition={{ duration: 0.36 }}
            style={{
              position: "absolute",
              left: "1.5%",
              top: 325,
              width: "26.5%",
              background: "#061512",
              color: "#E4EFEA",
              borderRadius: 10,
              border: `1.5px solid ${isActive("api") ? "#8FE2C4" : "#2D524A"}`,
              boxShadow: "0 24px 52px rgba(0, 0, 0, 0.34)",
              overflow: "hidden",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.42rem 0.72rem", background: "#0B211C", borderBottom: "1px solid #1C423A", fontSize: "0.72rem" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontWeight: 700, color: "#8FE2C4" }}>
                <Terminal size={12} aria-hidden="true" /> API Exchange
              </span>
              <code style={{ color: "#F2D5A9", fontSize: "0.68rem" }}>{sc.apiEndpoint}</code>
            </div>
            <div style={{ padding: "0.68rem 0.82rem", fontFamily: "ui-monospace, Menlo, monospace", fontSize: "0.74rem", lineHeight: 1.5 }}>
              <div><span style={{ color: "#8FE2C4" }}>&quot;record&quot;</span>: &quot;{sc.apiRecord}&quot;,</div>
              <div><span style={{ color: "#8FE2C4" }}>&quot;status&quot;</span>: <span style={{ color: "#F2D5A9" }}>&quot;{sc.apiStatus}&quot;</span>,</div>
              <div><span style={{ color: "#8FE2C4" }}>&quot;value&quot;</span>: &quot;{sc.apiAmount}&quot;</div>
            </div>
          </motion.div>

          {/* 6. BOTTOM RIGHT: Contextual Employee Assistance Drawer */}
          <motion.div
            key={`assist-${sc.id}`}
            animate={{
              opacity: 1,
              y: isActive("assist") ? 0 : 4,
            }}
            transition={{ duration: 0.36 }}
            style={{
              position: "absolute",
              left: "70%",
              top: 318,
              width: "28.5%",
              background: "#FFFFFF",
              color: "#102F29",
              borderRadius: 11,
              borderLeft: `4px solid ${isActive("assist") ? "#0B6158" : "#7D958B"}`,
              boxShadow: "0 24px 52px rgba(0, 0, 0, 0.32)",
              padding: "0.82rem 0.95rem",
              display: "grid",
              gap: "0.45rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
              <strong style={{ fontSize: "0.8125rem", color: "#0B6158", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                <MessageSquare size={13} aria-hidden="true" /> Employee assistance
              </strong>
              <span style={{ fontSize: "0.7rem", fontWeight: 700, padding: "0.14rem 0.48rem", borderRadius: 4, background: "#EAF4EF", color: "#0B6158" }}>
                {sc.assistRule}
              </span>
            </div>
            <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#0D2622" }}>{sc.assistQuestion}</div>
            <div style={{ fontSize: "0.76rem", color: "#45584F", lineHeight: 1.4 }}>{sc.assistGuidance}</div>
            <button
              type="button"
              onClick={() => setDraftSent((s) => !s)}
              style={{
                width: "fit-content",
                padding: "0.28rem 0.65rem",
                borderRadius: 6,
                border: "none",
                background: draftSent ? "#0B6158" : "#0D2622",
                color: "#FFFFFF",
                fontSize: "0.72rem",
                fontWeight: 650,
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
                cursor: "pointer",
              }}
            >
              <CheckCircle2 size={12} aria-hidden="true" />
              <span>{draftSent ? "Applied to active work ✓" : "Stage response"}</span>
            </button>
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
