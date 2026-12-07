"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import voiceRecording from "@/public/audio/drive-voice/manifest.json";
import { navigateProductTabs } from "../product-pages/product-tabs";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Code2,
  FileText,
  Headphones,
  Monitor,
  MousePointer2,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";

type ModeId = "applications" | "apis" | "documents" | "voice" | "human-ai";

const MODES: readonly { id: ModeId; label: string; Icon: typeof Monitor }[] = [
  { id: "applications", label: "Applications", Icon: Monitor },
  { id: "apis", label: "APIs", Icon: Code2 },
  { id: "documents", label: "Documents", Icon: FileText },
  { id: "voice", label: "Voice", Icon: Headphones },
  { id: "human-ai", label: "Human + AI", Icon: Users },
] as const;

type VoiceTurn = {
  id: string;
  speaker: "Rohan · Supplier Desk" | "Maya · AP Operations";
  role: "caller" | "advisor";
  text: string;
  durationMs: number;
  startMs: number;
  retrievedTitle: string;
  retrievedFacts: readonly string[];
  waveform: readonly number[];
};

const RAW_VOICE_TURNS = [
  {
    id: "turn-01",
    speaker: "Rohan · Supplier Desk" as const,
    role: "caller" as const,
    text: "Hi Maya, calling about invoice INV-4082 for Northstar Logistics. Did it clear purchase order matching for Friday's close?",
    retrievedTitle: "Active Dossier · INV-4082",
    retrievedFacts: ["Supplier: Northstar Logistics Pvt. Ltd.", "Invoice total: ₹48,500", "Target close: Friday 17:00 IST"],
  },
  {
    id: "turn-02",
    speaker: "Maya · AP Operations" as const,
    role: "advisor" as const,
    text: "Almost everything matched. PO-8841 confirms the base quantity and the ₹48,000 subtotal verified with zero variance.",
    retrievedTitle: "PO #PO-8841 Matched",
    retrievedFacts: ["Quantity: 1 = 1 unit ✓", "Base subtotal: ₹48,000 ✓", "Variance on base items: 0.0%"],
  },
  {
    id: "turn-03",
    speaker: "Rohan · Supplier Desk" as const,
    role: "caller" as const,
    text: "Got it — is there still a hold on the freight line?",
    retrievedTitle: "Exception Check · Freight Line",
    retrievedFacts: ["Line item: Freight surcharge ₹500", "Purchase order match: Missing", "Hold status: Active"],
  },
  {
    id: "turn-04",
    speaker: "Maya · AP Operations" as const,
    role: "advisor" as const,
    text: "Yes. There's a ₹500 freight surcharge that isn't on the purchase order. Under Invoice matching v4.1, freight variances require approval before posting to the ledger.",
    retrievedTitle: "Applied Expertise · v4.1 §4.3",
    retrievedFacts: ["Tolerance threshold: <= 2.0%", "Unlisted freight rule: L2 Hold", "Required approver: Operations Lead"],
  },
  {
    id: "turn-05",
    speaker: "Rohan · Supplier Desk" as const,
    role: "caller" as const,
    text: "Understood. We uploaded the signed carrier receipt GRN-408 this morning — can I route that into the controller queue?",
    retrievedTitle: "Evidence Linked · GRN-408",
    retrievedFacts: ["Receipt #GRN-408 uploaded", "Courier docket matched ₹500", "Controller review dossier updated"],
  },
  {
    id: "turn-06",
    speaker: "Maya · AP Operations" as const,
    role: "advisor" as const,
    text: "Already queued with GRN-408 attached. The ERP journal update holds safely until sign-off is recorded.",
    retrievedTitle: "Ledger Guardrail · Active",
    retrievedFacts: ["Journal #JE-4082 staged safely", "Auto-post blocked pending sign-off", "Audit receipt #VAL-8841 ready"],
  },
] as const;

let running = 0;
const VOICE_TURNS: VoiceTurn[] = RAW_VOICE_TURNS.map((turn, index) => {
  const source = voiceRecording.turns[index]!;
  const item = { ...turn, startMs: running, durationMs: source.durationMs, waveform: source.waveform };
  running += source.durationMs + (voiceRecording.pausesMs[index] ?? 0);
  return item;
});
const TOTAL_VOICE_MS = running;

function formatMs(ms: number) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

export function DriveMultimodalStudio() {
  const [mode, setMode] = useState<ModeId>("applications");
  const prefersReduced = useReducedMotion() ?? false;

  const [erpStep, setErpStep] = useState<0 | 1 | 2>(1);
  const [apiFieldIdx, setApiFieldIdx] = useState<number>(2);
  const [docPage, setDocPage] = useState<1 | 2>(1);
  const [docExtractKey, setDocExtractKey] = useState<"supplier" | "po" | "subtotal" | "freight">("freight");
  const [accentAdapt, setAccentAdapt] = useState(false);
  const [speechClean, setSpeechClean] = useState(true);
  const [replyApproved, setReplyApproved] = useState(false);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [timeMs, setTimeMs] = useState(0);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const activeTurnIndex = VOICE_TURNS.findIndex(
    (_, index) => timeMs < (VOICE_TURNS[index + 1]?.startMs ?? Infinity),
  );
  const currentTurn = VOICE_TURNS[activeTurnIndex] ?? VOICE_TURNS[0]!;
  const betweenTurns = timeMs >= currentTurn.startMs + currentTurn.durationMs && timeMs < TOTAL_VOICE_MS;

  function stopPlayback() {
    audioRef.current?.pause();
    setPlaying(false);
    setLoadingAudio(false);
  }

  useEffect(() => {
    if (mode !== "voice") stopPlayback();
  }, [mode]);

  function seekVoice(ms: number) {
    const audio = audioRef.current;
    if (audio) audio.currentTime = ms / 1000;
    setTimeMs(ms);
  }

  function showAudioError() {
    setAudioUnavailable(true);
    stopPlayback();
  }

  function playVoice(startMs?: number) {
    const audio = audioRef.current;
    if (!audio) return;
    if (audioUnavailable) {
      audio.load();
      setAudioUnavailable(false);
    }
    if (startMs !== undefined || audio.ended) seekVoice(startMs ?? 0);
    setPlaying(true);
    setLoadingAudio(audio.readyState < 3);
    void audio.play().catch((error: DOMException) => {
      if (error.name !== "AbortError") showAudioError();
    });
  }

  const turnRatio = Math.max(0, Math.min(1, (timeMs - currentTurn.startMs) / Math.max(1, currentTurn.durationMs)));
  const activeBarHead = turnRatio * (currentTurn.waveform.length - 1);

  // Determine synchronized Execution Activity step (1-4) across all 5 modes
  const activeStepNumber =
    mode === "applications"
      ? erpStep === 0
        ? 1
        : erpStep === 1
          ? 2
          : 3
      : mode === "apis"
        ? apiFieldIdx + 1
        : mode === "documents"
          ? docExtractKey === "freight"
            ? 3
            : 2
          : mode === "voice"
            ? activeTurnIndex >= 4
              ? 4
              : activeTurnIndex >= 2
                ? 3
                : 2
            : replyApproved
              ? 4
              : 3;

  const activityTitle =
    mode === "applications"
      ? "Retrieve purchase order"
      : mode === "apis"
        ? "Evaluate API payload"
        : mode === "documents"
          ? "Extract voucher & GRN"
          : mode === "voice"
            ? "Assist supplier call"
            : "Coordinate human approval";

  const activitySteps = [
    { num: 1, title: "Find the approved record", sub: "PO-8841 · Northstar Logistics" },
    { num: 2, title: "Read required fields", sub: "Supplier, ₹48,000 subtotal, status" },
    { num: 3, title: "Validate against invoice", sub: "Unlisted freight ₹500 flagged" },
    { num: 4, title: "Route for human review", sub: replyApproved ? "L2 review logged with GRN-408" : "Approval required before post" },
  ] as const;

  return (
    <section className="ek-band-forest" id="execution-modes" aria-labelledby="drive-multimodal-heading">
      <audio
        ref={audioRef}
        src={voiceRecording.audioUrl}
        muted={muted}
        preload="none"
        onTimeUpdate={(event) => setTimeMs(Math.min(TOTAL_VOICE_MS, event.currentTarget.currentTime * 1000))}
        onWaiting={() => setLoadingAudio(true)}
        onPlaying={() => setLoadingAudio(false)}
        onError={showAudioError}
        onEnded={() => {
          setTimeMs(TOTAL_VOICE_MS);
          stopPlayback();
        }}
      />
      <div className="ed-wrap" style={{ display: "grid", gap: "1.65rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem 2rem" }}>
          <div style={{ maxWidth: "44rem" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#98C8B8" }}>
              MULTIMODAL EXECUTION
            </span>
            <h2 id="drive-multimodal-heading" style={{ marginTop: "0.35rem", marginBottom: "0.45rem" }}>
              Intelligence that works where work happens.
            </h2>
          </div>
          <p style={{ margin: 0, maxWidth: "30ch", color: "#CBE0D6", fontSize: "0.95rem" }}>
            One business objective. The right method for each step.
          </p>
        </div>

        {/* Five-Mode Horizontal Bar */}
        <div role="tablist" aria-label="Drive multimodal execution modes" onKeyDown={navigateProductTabs} className="pd-scroll-rail">
          {MODES.map((m) => {
            const Icon = m.Icon;
            const selected = m.id === mode;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setMode(m.id)}
                style={{
                  minHeight: 44,
                  padding: "0.55rem 1.05rem",
                  borderRadius: 999,
                  border: `1.5px solid ${selected ? "#8FE2C4" : "rgba(185, 220, 206, 0.28)"}`,
                  background: selected ? "#145346" : "rgba(255,255,255,0.04)",
                  color: "#FFFFFF",
                  fontSize: "0.9rem",
                  fontWeight: selected ? 680 : 540,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.45rem",
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                }}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Theater + Right Persistent Execution Activity Rail (Ref 09) */}
        <div
          className="pd-studio-layout"
          style={{ perspective: "1600px", transformStyle: "preserve-3d" }}
        >
          <div
            style={{
              borderRadius: 13,
              border: "1.5px solid #2F7564",
              transform: prefersReduced ? undefined : "perspective(1400px) rotateY(1.6deg)",
              boxShadow: "0 38px 82px rgba(3, 12, 10, 0.58), inset 0 1px 0 rgba(185, 220, 206, 0.22)",
              overflow: "hidden",
              minHeight: 480,
              background: "#0B211C",
              color: "#0D2622",
            }}
          >
            <AnimatePresence mode="wait">
              {/* MODE 1: APPLICATIONS — Enterprise Purchase Orders & Reconciliation Browser */}
              {mode === "applications" && (
                <motion.div
                  key="applications"
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.26 }}
                  style={{ display: "grid", gridTemplateRows: "auto 1fr", minHeight: 480, background: "#FFFFFF" }}
                >
                  <div style={{ background: "#EBF1ED", padding: "0.55rem 0.95rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", borderBottom: "1px solid #D3DFD8" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flex: 1, minWidth: 220 }}>
                      <span aria-hidden="true" style={{ display: "inline-flex", gap: 5 }}>
                        <i style={{ width: 9, height: 9, borderRadius: 999, background: "#95AFA3" }} />
                        <i style={{ width: 9, height: 9, borderRadius: 999, background: "#95AFA3" }} />
                        <i style={{ width: 9, height: 9, borderRadius: 999, background: "#0B6158" }} />
                      </span>
                      <div style={{ padding: "0.24rem 0.7rem", borderRadius: 6, background: "#FFFFFF", border: "1px solid #D5E0D9", fontSize: "0.76rem", color: "#354940", width: "100%", maxWidth: 420 }}>
                        Enterprise application / Accounts payable / Purchase orders
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "0.35rem" }}>
                      {[
                        [0, "1. Search PO"],
                        [1, "2. Select PO-8841"],
                        [2, "3. Flag freight"],
                      ].map(([idx, lbl]) => (
                        <button
                          key={String(lbl)}
                          type="button"
                          onClick={() => setErpStep(idx as 0 | 1 | 2)}
                          style={{
                            padding: "0.28rem 0.6rem",
                            borderRadius: 6,
                            border: `1px solid ${erpStep === idx ? "#0B6158" : "#C5D4CC"}`,
                            background: erpStep === idx ? "#0D2622" : "#FFFFFF",
                            color: erpStep === idx ? "#FFFFFF" : "#102F29",
                            fontSize: "0.74rem",
                            fontWeight: 650,
                            cursor: "pointer",
                          }}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pd-split-sidebar" style={{ position: "relative", gap: 0, height: "100%" }}>
                    {/* Left Finance Workspace Sidebar */}
                    <div style={{ background: "#EEF3EF", borderRight: "1px solid #DCE4DE", padding: "1rem 0.8rem", display: "grid", gap: "0.3rem", alignContent: "start" }}>
                      <strong style={{ fontSize: "0.84rem", color: "#0D2622", marginBottom: "0.35rem", paddingInline: "0.35rem" }}>
                        Finance workspace
                      </strong>
                      {["Invoices", "Purchase orders", "Suppliers", "Payment review", "Approvals"].map((nav) => {
                        const active = nav === "Purchase orders";
                        return (
                          <div
                            key={nav}
                            style={{
                              padding: "0.42rem 0.6rem",
                              borderRadius: 6,
                              background: active ? "#CBE2D5" : "transparent",
                              color: "#0D2622",
                              fontSize: "0.8rem",
                              fontWeight: active ? 700 : 500,
                            }}
                          >
                            {nav}
                          </div>
                        );
                      })}
                    </div>

                    {/* Right Purchase Orders Table */}
                    <div style={{ padding: "1.15rem 1.25rem", display: "grid", gap: "0.85rem", alignContent: "space-between", position: "relative" }}>
                      <div style={{ display: "grid", gap: "0.75rem" }}>
                        <strong style={{ fontSize: "1.18rem", color: "#0D2622" }}>Purchase orders</strong>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", padding: "0.42rem 0.45rem 0.42rem 0.8rem", borderRadius: 8, border: "1px solid #D3DFD8", background: "#FAFBF9" }}>
                          <span style={{ fontSize: "0.82rem", color: "#102F29" }}>
                            Search purchase order: <strong>PO-8841</strong>
                          </span>
                          <span style={{ padding: "0.35rem 0.85rem", borderRadius: 6, background: "#0B6158", color: "#FFFFFF", fontSize: "0.78rem", fontWeight: 680 }}>
                            Search
                          </span>
                        </div>

                        <div style={{ display: "grid", gap: "0.45rem" }}>
                          <div style={{ display: "grid", gridTemplateColumns: "0.9fr 1.3fr 0.8fr 0.6fr", paddingInline: "0.75rem", fontSize: "0.74rem", fontWeight: 680, color: "#45584F" }}>
                            <span>PO number</span><span>Supplier</span><span>Amount</span><span>Status</span>
                          </div>
                          {[
                            { po: "PO-8841", supplier: "Northstar Logistics", amt: "₹48,000", status: "Open", highlight: true },
                            { po: "PO-8842", supplier: "Eastline Services", amt: "₹72,000", status: "Open", highlight: false },
                            { po: "PO-8843", supplier: "Meridian Freight", amt: "₹36,500", status: "Closed", highlight: false },
                          ].map((row) => (
                            <div
                              key={row.po}
                              style={{
                                display: "grid",
                                gridTemplateColumns: "0.9fr 1.3fr 0.8fr 0.6fr",
                                alignItems: "center",
                                padding: "0.62rem 0.75rem",
                                borderRadius: 8,
                                border: `1.5px solid ${row.highlight ? "#0B6158" : "#DCE4DE"}`,
                                background: row.highlight ? "#EAF4EF" : "#FFFFFF",
                                fontSize: "0.82rem",
                              }}
                            >
                              <strong style={{ color: "#0D2622" }}>{row.po}</strong>
                              <span style={{ color: "#102F29" }}>{row.supplier}</span>
                              <strong style={{ color: "#0D2622" }}>{row.amt}</strong>
                              <span style={{ color: row.status === "Open" ? "#0B6158" : "#52645A", fontWeight: 650 }}>{row.status}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div style={{ padding: "0.72rem 1rem", borderRadius: 9, background: "#0D2622", color: "#FFFFFF", fontSize: "0.85rem", fontWeight: 650, display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                        <span>
                          {erpStep === 0
                            ? "Searching approved PO registry…"
                            : erpStep === 1
                              ? "Retrieved PO-8841 · Approved amount ₹48,000"
                              : "PO-8841 lacks ₹500 freight line · Held for L2 review"}
                        </span>
                      </div>

                      <motion.div
                        aria-hidden="true"
                        animate={
                          prefersReduced
                            ? { x: 280, y: 155 }
                            : { x: erpStep === 0 ? 360 : erpStep === 1 ? 305 : 230, y: erpStep === 0 ? 78 : erpStep === 1 ? 155 : 275 }
                        }
                        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          pointerEvents: "none",
                          background: "#0D2622",
                          color: "#8FE2C4",
                          borderRadius: 999,
                          padding: 6,
                          boxShadow: "0 8px 20px rgba(0,0,0,0.28)",
                        }}
                      >
                        <MousePointer2 size={15} />
                      </motion.div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* MODE 2: APIS */}
              {mode === "apis" && (
                <motion.div
                  key="apis"
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.26 }}
                  style={{ minHeight: 480, background: "#071815", color: "#E4EFEA", display: "grid", gridTemplateRows: "auto 1fr" }}
                >
                  <div style={{ padding: "0.78rem 1.15rem", background: "#0D2622", borderBottom: "1px solid #1E443C", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                    <code style={{ color: "#8FE2C4", fontWeight: 700, fontSize: "0.82rem" }}>
                      POST /api/v2/reconciliation/evaluate · application/json
                    </code>
                    <span style={{ fontSize: "0.76rem", color: "#B9DCCE" }}>Select any mapped field to inspect live evaluation</span>
                  </div>

                  <div className="pd-three-pane" style={{ padding: "1.1rem", alignItems: "stretch" }}>
                    <div style={{ background: "#040E0C", border: "1px solid #1F473E", borderRadius: 10, padding: "0.95rem", fontFamily: "ui-monospace, Menlo, monospace", fontSize: "0.78rem", lineHeight: 1.65, display: "grid", alignContent: "start" }}>
                      <div style={{ color: "#8FE2C4", fontWeight: 700, borderBottom: "1px solid #15352E", paddingBottom: "0.4rem", marginBottom: "0.45rem" }}>
                        1 · Inbound ERP Request
                      </div>
                      {[
                        ['"invoiceId"', '"INV-4082"', 0],
                        ['"supplierGstin"', '"29AABCN1123F1ZK"', 0],
                        ['"poReference"', '"PO-8841"', 1],
                        ['"baseSubtotalInr"', "48000", 1],
                        ['"freightSurcharge"', "500", 2],
                        ['"receiptRef"', '"GRN-408"', 2],
                      ].map(([k, v, idx]) => (
                        <div
                          key={String(k)}
                          style={{
                            padding: "0.16rem 0.4rem",
                            borderRadius: 4,
                            background: apiFieldIdx === idx ? "rgba(143, 226, 196, 0.14)" : "transparent",
                          }}
                        >
                          <span style={{ color: "#8FE2C4" }}>{k}</span>: <span style={{ color: "#F2D5A9" }}>{v}</span>,
                        </div>
                      ))}
                    </div>

                    <div style={{ background: "#0C241F", border: "1px solid #2A5B50", borderRadius: 10, padding: "0.95rem", display: "grid", gap: "0.7rem", alignContent: "start" }}>
                      <div style={{ color: "#FFFFFF", fontWeight: 700, fontSize: "0.82rem", borderBottom: "1px solid #1E443C", paddingBottom: "0.4rem" }}>
                        2 · Rule Validation
                      </div>
                      {[
                        { label: "Vendor GSTIN -> Registry", check: "Exact match ✓", tone: "#8FE2C4" },
                        { label: "Base Amount -> PO-8841", check: "₹48,000 = ₹48,000 ✓", tone: "#8FE2C4" },
                        { label: "Freight -> Rule §4.3", check: "Unlisted +₹500 · HOLD ▲", tone: "#F2D5A9" },
                      ].map((pkt, i) => {
                        const active = apiFieldIdx === i;
                        return (
                          <button
                            key={pkt.label}
                            type="button"
                            onClick={() => setApiFieldIdx(i)}
                            aria-pressed={active}
                            style={{
                              textAlign: "left",
                              padding: "0.68rem 0.78rem",
                              borderRadius: 8,
                              border: `1.5px solid ${active ? pkt.tone : "#264B43"}`,
                              background: active ? "#143830" : "#081915",
                              color: "#FFFFFF",
                              cursor: "pointer",
                              display: "grid",
                              gap: "0.22rem",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.74rem", color: "#B9DCCE" }}>
                              <span>{pkt.label}</span>
                              <ArrowRight size={13} color={pkt.tone} aria-hidden="true" />
                            </div>
                            <strong style={{ fontSize: "0.8rem", color: pkt.tone }}>{pkt.check}</strong>
                          </button>
                        );
                      })}
                    </div>

                    <div style={{ background: "#040E0C", border: "1px solid #F2D5A9", borderRadius: 10, padding: "0.95rem", fontFamily: "ui-monospace, Menlo, monospace", fontSize: "0.78rem", lineHeight: 1.65, display: "grid", alignContent: "start" }}>
                      <div style={{ color: "#F2D5A9", fontWeight: 700, borderBottom: "1px solid #2D2618", paddingBottom: "0.4rem", marginBottom: "0.45rem" }}>
                        3 · 202 Review Gate
                      </div>
                      <pre style={{ margin: 0, whiteSpace: "pre-wrap", color: "#E4EFEA" }}>{`{
  "workItem": "INV-4082",
  "poMatched": true,
  "disposition": "HOLD_L2_APPROVAL",
  "heldField": "freightSurcharge",
  "amountInr": 500,
  "evidenceLinked": "GRN-408",
  "ledgerWrite": "DEFERRED"
}`}</pre>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* MODE 3: DOCUMENTS */}
              {mode === "documents" && (
                <motion.div
                  key="documents"
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.26 }}
                  style={{ minHeight: 480, background: "#F3F5F4", display: "grid", gridTemplateRows: "auto 1fr" }}
                >
                  <div style={{ background: "#0D2622", color: "#FFFFFF", padding: "0.65rem 1.15rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                    <strong style={{ fontSize: "0.86rem" }}>Document Extraction Viewer · Page {docPage} of 2</strong>
                    <div style={{ display: "flex", gap: "0.45rem" }}>
                      {[1, 2].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setDocPage(p as 1 | 2)}
                          style={{
                            padding: "0.3rem 0.72rem",
                            borderRadius: 6,
                            border: `1px solid ${docPage === p ? "#8FE2C4" : "#355C53"}`,
                            background: docPage === p ? "#8FE2C4" : "transparent",
                            color: docPage === p ? "#0D2622" : "#E4EFEA",
                            fontSize: "0.76rem",
                            fontWeight: 680,
                            cursor: "pointer",
                          }}
                        >
                          Page {p}: {p === 1 ? "Invoice INV-4082" : "Receipt GRN-408"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="ek-split-2" style={{ gap: "1.1rem", padding: "1.1rem", alignItems: "stretch" }}>
                    <div style={{ background: "#FFFFFF", border: "1px solid #C5D4CC", borderRadius: 9, padding: "1.1rem", display: "grid", gap: "0.75rem", alignContent: "start" }}>
                      {docPage === 1 ? (
                        <>
                          <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "2px solid #0D2622", paddingBottom: "0.45rem" }}>
                            <div>
                              <strong style={{ fontSize: "1.05rem", color: "#0D2622" }}>TAX INVOICE</strong>
                              <div style={{ fontSize: "0.74rem", color: "#45584F" }}>Original for Recipient</div>
                            </div>
                            <div style={{ textAlign: "right", fontSize: "0.8rem" }}>
                              <strong>INV-4082</strong>
                              <div style={{ color: "#45584F" }}>Mar 5, 2025</div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setDocExtractKey("supplier")}
                            style={{
                              textAlign: "left",
                              padding: "0.52rem 0.68rem",
                              borderRadius: 6,
                              border: `2px solid ${docExtractKey === "supplier" ? "#0B6158" : "#D5E2DA"}`,
                              background: docExtractKey === "supplier" ? "#E5F3ED" : "#FAFBF9",
                              cursor: "pointer",
                            }}
                          >
                            <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#0B6158" }}>EXTRACTED ENTITY</div>
                            <strong style={{ display: "block", fontSize: "0.85rem" }}>Northstar Logistics Pvt. Ltd.</strong>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDocExtractKey("po")}
                            style={{
                              textAlign: "left",
                              padding: "0.48rem 0.68rem",
                              borderRadius: 6,
                              border: `2px solid ${docExtractKey === "po" ? "#0B6158" : "#D5E2DA"}`,
                              background: docExtractKey === "po" ? "#E5F3ED" : "#FAFBF9",
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "0.8rem",
                              cursor: "pointer",
                            }}
                          >
                            <span>PO Reference:</span>
                            <strong>PO-8841 (Net 30)</strong>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDocExtractKey("subtotal")}
                            style={{
                              padding: "0.48rem 0.68rem",
                              borderRadius: 6,
                              border: `2px solid ${docExtractKey === "subtotal" ? "#0B6158" : "#DCE4DE"}`,
                              background: docExtractKey === "subtotal" ? "#E5F3ED" : "#FFFFFF",
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "0.82rem",
                              cursor: "pointer",
                            }}
                          >
                            <span>1. Transportation Service</span>
                            <strong>₹48,000</strong>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDocExtractKey("freight")}
                            style={{
                              padding: "0.52rem 0.68rem",
                              borderRadius: 6,
                              border: `2px solid ${docExtractKey === "freight" ? "#C57E22" : "#E4C592"}`,
                              background: "#FDF4E4",
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "0.82rem",
                              color: "#7D4B10",
                              cursor: "pointer",
                            }}
                          >
                            <span>2. Freight surcharge (flagged)</span>
                            <strong>₹500</strong>
                          </button>
                        </>
                      ) : (
                        <>
                          <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "2px solid #0B6158", paddingBottom: "0.45rem" }}>
                            <strong style={{ fontSize: "1rem", color: "#0D2622" }}>GOODS RECEIPT · GRN-408</strong>
                            <span style={{ fontSize: "0.78rem", color: "#0B6158", fontWeight: 700 }}>Signed &amp; Stamped</span>
                          </div>
                          <p style={{ margin: 0, fontSize: "0.84rem", color: "#102F29", lineHeight: 1.5 }}>
                            Receiving dock confirms Priority Freight manifest addendum (+₹500 dispatch) signed March 5, 2025 for Purchase Order <b>PO-8841</b>.
                          </p>
                        </>
                      )}
                    </div>

                    <div style={{ background: "#0D2622", color: "#FFFFFF", borderRadius: 9, padding: "1.1rem", display: "grid", gap: "0.65rem", alignContent: "start" }}>
                      <strong style={{ fontSize: "0.92rem", color: "#8FE2C4" }}>Structured Extraction Schema</strong>
                      {[
                        { k: "supplier", label: "supplierEntity", val: "Northstar Logistics Pvt. Ltd." },
                        { k: "po", label: "purchaseOrderRef", val: "PO-8841 (Matched)" },
                        { k: "subtotal", label: "matchedBaseTotal", val: "₹48,000.00 (0.0% delta)" },
                        { k: "freight", label: "exceptionLine", val: "₹500 freight -> L2 Hold" },
                      ].map((row) => {
                        const hi = docExtractKey === row.k;
                        return (
                          <button
                            key={row.k}
                            type="button"
                            onClick={() => setDocExtractKey(row.k as typeof docExtractKey)}
                            style={{
                              textAlign: "left",
                              padding: "0.6rem 0.8rem",
                              borderRadius: 8,
                              border: `1.5px solid ${hi ? "#8FE2C4" : "rgba(185,220,206,0.2)"}`,
                              background: hi ? "rgba(143, 226, 196, 0.14)" : "rgba(255,255,255,0.04)",
                              color: "#FFFFFF",
                              cursor: "pointer",
                              display: "grid",
                              gap: "0.15rem",
                            }}
                          >
                            <code style={{ fontSize: "0.72rem", color: "#8FE2C4" }}>{row.label}</code>
                            <strong style={{ fontSize: "0.82rem" }}>{row.val}</strong>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* MODE 4: VOICE — Genuine Cached Neural Audio Playback + Live Waveform */}
              {mode === "voice" && (
                <motion.div
                  key="voice"
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.26 }}
                  className="pd-split-sidebar"
                  style={{ minHeight: 480, gap: 0, background: "#FFFFFF" }}
                >
                  <div style={{ background: "#0A1F1B", color: "#FFFFFF", padding: "1.15rem", display: "grid", gridTemplateRows: "auto auto 1fr auto", gap: "0.85rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "0.92rem", color: "#FFFFFF" }}>Drive Voice Console</strong>
                      <span style={{ fontSize: "0.76rem", color: "#8FE2C4", fontVariantNumeric: "tabular-nums" }}>
                        {formatMs(timeMs)} / {formatMs(TOTAL_VOICE_MS)}
                      </span>
                    </div>

                    <div style={{ padding: "0.52rem 0.72rem", borderRadius: 8, background: "rgba(143, 226, 196, 0.12)", border: "1px solid rgba(143, 226, 196, 0.3)", fontSize: "0.78rem" }}>
                      <strong style={{ color: "#8FE2C4", display: "block" }}>
                        {playing && betweenTurns ? "Between turns (pause)" : currentTurn.speaker}
                      </strong>
                      <span style={{ color: "#D6ECE3" }}>
                        {audioUnavailable
                          ? "Recording unavailable. Read transcript."
                          : loadingAudio && playing
                            ? "Buffering recording…"
                            : `Turn ${activeTurnIndex + 1} of ${VOICE_TURNS.length}`}
                      </span>
                    </div>

                    <div style={{ background: "#05120F", border: "1px solid #1C3E36", borderRadius: 10, padding: "0.75rem", display: "grid", alignContent: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 3, height: 78 }} aria-hidden="true">
                        {currentTurn.waveform.map((amp, i) => {
                          const dist = Math.abs(i - activeBarHead);
                          const lit = i <= activeBarHead || !playing;
                          const weight = playing ? 0.55 + 0.55 * Math.exp(-(dist * dist) / 22) : 0.85;
                          const h = betweenTurns || (playing && loadingAudio) ? 12 : Math.round(14 + Math.min(1, amp * weight) * 60);
                          return (
                            <span
                              key={i}
                              style={{
                                flex: 1,
                                height: h,
                                borderRadius: 999,
                                background: lit ? (currentTurn.role === "caller" ? "#E8C48B" : "#8FE2C4") : "rgba(185, 220, 206, 0.24)",
                                transition: prefersReduced ? undefined : "height 110ms linear",
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: "grid", gap: "0.55rem" }}>
                      <label style={{ display: "grid" }}>
                        <span className="sr-only">Seek Drive voice conversation</span>
                        <input
                          type="range"
                          min={0}
                          max={TOTAL_VOICE_MS}
                          value={Math.round(timeMs)}
                          onChange={(event) => seekVoice(event.currentTarget.valueAsNumber)}
                          style={{ width: "100%", accentColor: "#8FE2C4", cursor: "pointer" }}
                        />
                      </label>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", gap: "0.45rem" }}>
                          <button
                            type="button"
                            onClick={() => (playing ? stopPlayback() : playVoice())}
                            style={{
                              minHeight: 42,
                              padding: "0.4rem 0.9rem",
                              borderRadius: 7,
                              border: "none",
                              background: "#8FE2C4",
                              color: "#0D2622",
                              fontWeight: 700,
                              fontSize: "0.82rem",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.35rem",
                              cursor: "pointer",
                            }}
                          >
                            {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                            <span>{playing ? "Pause" : "Play dialogue"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => playVoice(0)}
                            aria-label="Restart dialogue"
                            style={{
                              minHeight: 42,
                              minWidth: 42,
                              borderRadius: 7,
                              border: "1px solid rgba(185, 220, 206, 0.35)",
                              background: "transparent",
                              color: "#FFFFFF",
                              cursor: "pointer",
                              display: "grid",
                              placeItems: "center",
                            }}
                          >
                            <RotateCcw size={14} aria-hidden="true" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setMuted((m) => !m)}
                          aria-label={muted ? "Unmute dialogue" : "Mute dialogue"}
                          style={{
                            minHeight: 42,
                            minWidth: 42,
                            borderRadius: 7,
                            border: "1px solid rgba(185, 220, 206, 0.35)",
                            background: "transparent",
                            color: "#FFFFFF",
                            cursor: "pointer",
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          {muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={{ padding: "1.1rem", display: "grid", gridTemplateRows: "1fr auto", gap: "0.85rem", background: "#FAFBF9" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", maxHeight: 300, overflowY: "auto", paddingRight: "0.2rem" }}>
                      {VOICE_TURNS.map((t, idx) => {
                        const isActive = idx === activeTurnIndex;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => playVoice(t.startMs)}
                            aria-pressed={isActive}
                            style={{
                              flexShrink: 0,
                              textAlign: "left",
                              padding: "0.62rem 0.8rem",
                              borderRadius: 8,
                              border: `1.5px solid ${isActive ? "#0B6158" : "#DCE4DE"}`,
                              background: isActive ? "#ECF5F1" : "#FFFFFF",
                              cursor: "pointer",
                              display: "grid",
                              gap: "0.18rem",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", fontWeight: 700, color: "#0B6158" }}>
                              <span>{t.speaker}</span>
                              <span>{formatMs(t.startMs)}</span>
                            </div>
                            <div style={{ fontSize: "0.82rem", color: "#0D2622", lineHeight: 1.4 }}>{t.text}</div>
                          </button>
                        );
                      })}
                    </div>

                    <div style={{ padding: "0.8rem 0.95rem", borderRadius: 9, background: "#0D2622", color: "#FFFFFF", display: "grid", gap: "0.4rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <strong style={{ fontSize: "0.84rem", color: "#8FE2C4", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                          <Sparkles size={14} aria-hidden="true" /> {currentTurn.retrievedTitle}
                        </strong>
                        <span style={{ fontSize: "0.72rem", color: "#B9DCCE" }}>Call retrieval</span>
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                        {currentTurn.retrievedFacts.map((f) => (
                          <span key={f} style={{ padding: "0.18rem 0.5rem", borderRadius: 6, background: "rgba(255,255,255,0.08)", fontSize: "0.74rem", color: "#E4EFEA" }}>
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* MODE 5: HUMAN + AI */}
              {mode === "human-ai" && (
                <motion.div
                  key="human-ai"
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.26 }}
                  style={{ minHeight: 480, background: "#FFFFFF", display: "grid", gridTemplateRows: "auto 1fr" }}
                >
                  <div style={{ background: "#0D2622", color: "#FFFFFF", padding: "0.68rem 1.15rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
                    <strong style={{ fontSize: "0.88rem" }}>Employee Desktop · Specialist Queue</strong>
                    <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => setAccentAdapt((v) => !v)}
                        style={{
                          padding: "0.24rem 0.6rem",
                          borderRadius: 6,
                          border: `1px solid ${accentAdapt ? "#8FE2C4" : "#3B6257"}`,
                          background: accentAdapt ? "rgba(143,226,196,0.16)" : "transparent",
                          color: accentAdapt ? "#8FE2C4" : "#C4DAD1",
                          fontSize: "0.72rem",
                          fontWeight: 650,
                          cursor: "pointer",
                        }}
                      >
                        Accent consent: {accentAdapt ? "Granted" : "Pending"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSpeechClean((v) => !v)}
                        style={{
                          padding: "0.24rem 0.6rem",
                          borderRadius: 6,
                          border: `1px solid ${speechClean ? "#8FE2C4" : "#3B6257"}`,
                          background: speechClean ? "rgba(143,226,196,0.16)" : "transparent",
                          color: speechClean ? "#8FE2C4" : "#C4DAD1",
                          fontSize: "0.72rem",
                          fontWeight: 650,
                          cursor: "pointer",
                        }}
                      >
                        Speech clarity: {speechClean ? "On" : "Off"}
                      </button>
                    </div>
                  </div>

                  <div className="pd-three-pane" style={{ gap: 0 }}>
                    <div style={{ background: "#F5F8F6", borderRight: "1px solid #DCE4DE", padding: "1rem", display: "grid", gap: "0.5rem", alignContent: "start" }}>
                      <strong style={{ fontSize: "0.74rem", color: "#45584F", textTransform: "uppercase" }}>Assigned Cases</strong>
                      {[
                        ["INV-4082 · Northstar", "₹500 freight hold", true],
                        ["CLM-408 · Meridian", "CARC 16 attachment", false],
                        ["CX-310 · Retainer", "Duplicate fee note", false],
                      ].map(([title, sub, active]) => (
                        <div key={String(title)} style={{ padding: "0.68rem", borderRadius: 8, background: active ? "#FFFFFF" : "transparent", border: `1.5px solid ${active ? "#0B6158" : "#DCE4DE"}` }}>
                          <strong style={{ display: "block", fontSize: "0.82rem", color: "#0D2622" }}>{title}</strong>
                          <span style={{ fontSize: "0.74rem", color: "#45584F" }}>{sub}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ padding: "1.1rem", borderRight: "1px solid #DCE4DE", display: "grid", gap: "0.8rem", alignContent: "start" }}>
                      <div style={{ padding: "0.78rem", borderRadius: 8, background: "#FDF4E4", border: "1px solid #E4C592", display: "flex", gap: "0.45rem" }}>
                        <AlertTriangle size={15} color="#8A5311" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                        <div style={{ fontSize: "0.78rem", color: "#6D4110" }}>
                          <strong>Hold active:</strong> ₹500 freight line requires Controller sign-off under Rule §4.3.
                        </div>
                      </div>

                      <div style={{ padding: "0.9rem", borderRadius: 9, border: "1.5px solid #0B6158", background: "#ECF5F1", display: "grid", gap: "0.55rem" }}>
                        <strong style={{ fontSize: "0.82rem", color: "#0D2622" }}>Policy-Grounded Draft Response</strong>
                        <p style={{ margin: 0, fontSize: "0.82rem", color: "#102F29", lineHeight: 1.48 }}>
                          “PO-8841 confirms your ₹48,000 base total cleanly. Carrier receipt GRN-408 is linked to the ₹500 freight addendum and queued for Operations Lead approval.”
                        </p>
                        <button
                          type="button"
                          onClick={() => setReplyApproved((v) => !v)}
                          style={{
                            width: "fit-content",
                            padding: "0.42rem 0.85rem",
                            borderRadius: 7,
                            border: "none",
                            background: replyApproved ? "#0B6158" : "#0D2622",
                            color: "#FFFFFF",
                            fontSize: "0.8rem",
                            fontWeight: 650,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.38rem",
                            cursor: "pointer",
                          }}
                        >
                          <CheckCircle2 size={14} aria-hidden="true" />
                          <span>{replyApproved ? "Approved & logged to dossier ✓" : "Approve & send reply"}</span>
                        </button>
                      </div>
                    </div>

                    <div style={{ padding: "1.1rem", background: "#FAFBF9", display: "grid", gap: "0.7rem", alignContent: "start" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.38rem", fontSize: "0.84rem", fontWeight: 700, color: "#0D2622" }}>
                        <Sliders size={14} color="#0B6158" aria-hidden="true" />
                        <span>Contextual Guidance</span>
                      </div>
                      <div style={{ padding: "0.7rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE", fontSize: "0.76rem", color: "#354940" }}>
                        <strong>Rule §4.3 · Cited</strong>
                        <p style={{ margin: "0.2rem 0 0" }}>Attach carrier receipt GRN-408, then route unlisted freight for L2 sign-off.</p>
                      </div>
                      <div style={{ padding: "0.7rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE", fontSize: "0.76rem", color: "#354940" }}>
                        <strong>Voice Support Profile</strong>
                        <p style={{ margin: "0.2rem 0 0" }}>
                          Accent adaptation {accentAdapt ? "is permitted for this example" : "requires caller consent"}.
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Execution Activity Rail (Ref 09) */}
          <aside
            aria-label="Execution activity"
            style={{
              background: "rgba(18, 52, 45, 0.72)",
              border: "1px solid rgba(143, 226, 196, 0.25)",
              borderRadius: 13,
              padding: "1.15rem",
              color: "#E4EFEA",
              display: "grid",
              gridTemplateRows: "auto 1fr auto",
              gap: "1rem",
            }}
          >
            <div>
              <span style={{ fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#98C8B8" }}>
                EXECUTION ACTIVITY
              </span>
              <strong style={{ display: "block", fontSize: "1.12rem", color: "#FFFFFF", marginTop: "0.25rem" }}>
                {activityTitle}
              </strong>
            </div>

            <div style={{ display: "grid", gap: "0.85rem", alignContent: "start" }}>
              {activitySteps.map((st) => {
                const done = st.num < activeStepNumber;
                const current = st.num === activeStepNumber;
                return (
                  <div key={st.num} style={{ display: "flex", alignItems: "flex-start", gap: "0.65rem" }}>
                    <span
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 999,
                        display: "grid",
                        placeItems: "center",
                        fontSize: "0.74rem",
                        fontWeight: 700,
                        flexShrink: 0,
                        background: done ? "#0B6158" : current ? "#D99B4E" : "rgba(255,255,255,0.08)",
                        color: done ? "#FFFFFF" : current ? "#0D2622" : "#98C8B8",
                        border: `1px solid ${done ? "#8FE2C4" : current ? "#F6D49B" : "rgba(185,220,206,0.22)"}`,
                      }}
                    >
                      {done ? "✓" : st.num}
                    </span>
                    <div>
                      <strong style={{ display: "block", fontSize: "0.86rem", color: current || done ? "#FFFFFF" : "#A9C4B9" }}>
                        {st.title}
                      </strong>
                      <span style={{ fontSize: "0.76rem", color: "#98C8B8" }}>{st.sub}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <a
              href="#verify-invoice"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                fontSize: "0.84rem",
                fontWeight: 650,
                color: "#8FE2C4",
                textDecoration: "none",
                borderTop: "1px solid rgba(185,220,206,0.18)",
                paddingTop: "0.75rem",
              }}
            >
              <span>Next: inspect the exception</span>
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </aside>
        </div>

        <p style={{ margin: 0, fontSize: "0.84rem", color: "#B9DCCE" }}>
          Switch modes above to explore the same INV-4082 reconciliation across applications, APIs, documents, voice and human-in-the-loop assistance.
        </p>
      </div>
    </section>
  );
}
