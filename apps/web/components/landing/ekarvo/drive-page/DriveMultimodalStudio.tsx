"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Code2,
  FileText,
  Globe,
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
  audioUrl: string;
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
    audioUrl: "/audio/drive-voice/turn-01.mp3",
    durationMs: 9858,
    retrievedTitle: "Active Dossier · INV-4082",
    retrievedFacts: ["Supplier: Northstar Logistics Pvt. Ltd.", "Invoice total: ₹48,500", "Target close: Friday 17:00 IST"],
    waveform: [0.76, 0.52, 0.2, 0.82, 0.81, 0.6, 0.73, 0.52, 0.66, 0.6, 0.66, 0.58, 0.73, 0.54, 0.65, 0.51, 0.58, 0.21, 0.18, 0.75, 0.66, 0.7, 0.52, 0.6, 0.65, 0.48, 0.55, 0.66, 0.4, 0.2],
  },
  {
    id: "turn-02",
    speaker: "Maya · AP Operations" as const,
    role: "advisor" as const,
    text: "Almost everything matched. PO-8841 confirms the base quantity and the ₹48,000 subtotal verified with zero variance.",
    audioUrl: "/audio/drive-voice/turn-02.mp3",
    durationMs: 9990,
    retrievedTitle: "PO #PO-8841 Matched",
    retrievedFacts: ["Quantity: 1 = 1 unit ✓", "Base subtotal: ₹48,000 ✓", "Variance on base items: 0.0%"],
    waveform: [0.95, 0.25, 0.73, 0.71, 0.22, 0.34, 0.63, 0.6, 0.79, 0.78, 0.62, 0.32, 0.42, 0.62, 0.21, 0.5, 0.64, 0.57, 0.79, 0.32, 0.53, 0.59, 0.85, 0.75, 0.55, 0.2, 0.77, 0.44, 0.53, 0.22],
  },
  {
    id: "turn-03",
    speaker: "Rohan · Supplier Desk" as const,
    role: "caller" as const,
    text: "Got it — is there still a hold on the freight line?",
    audioUrl: "/audio/drive-voice/turn-03.mp3",
    durationMs: 2945,
    retrievedTitle: "Exception Check · Freight Line",
    retrievedFacts: ["Line item: Freight surcharge ₹500", "Purchase order match: Missing", "Hold status: Active"],
    waveform: [0.22, 0.85, 0.75, 0.83, 0.52, 0.24, 0.59, 0.99, 0.21, 0.91, 0.95, 0.44, 0.18, 0.87, 0.84, 0.67, 0.19, 0.73, 0.97, 0.61, 0.16, 0.72, 0.7, 0.53, 0.18, 0.8, 0.63, 0.16, 0.66, 0.3],
  },
  {
    id: "turn-04",
    speaker: "Maya · AP Operations" as const,
    role: "advisor" as const,
    text: "Yes. There's a ₹500 freight surcharge that isn't on the purchase order. Under Invoice matching v3.2, freight variances require approval before posting to the ledger.",
    audioUrl: "/audio/drive-voice/turn-04.mp3",
    durationMs: 11444,
    retrievedTitle: "Applied Expertise · v3.2 §4.3",
    retrievedFacts: ["Tolerance threshold: <= 2.0%", "Unlisted freight rule: L2 Hold", "Required approver: Operations Lead"],
    waveform: [0.63, 0.23, 0.22, 0.71, 0.8, 0.77, 0.59, 0.5, 0.54, 0.56, 0.5, 0.7, 0.36, 0.4, 0.76, 0.78, 0.63, 0.66, 0.44, 0.57, 0.46, 0.8, 0.83, 0.57, 0.77, 0.56, 0.37, 0.38, 0.45, 0.24],
  },
  {
    id: "turn-05",
    speaker: "Rohan · Supplier Desk" as const,
    role: "caller" as const,
    text: "Understood. We uploaded the signed carrier receipt GRN-408 this morning — can I route that into the controller queue?",
    audioUrl: "/audio/drive-voice/turn-05.mp3",
    durationMs: 8810,
    retrievedTitle: "Evidence Linked · GRN-408",
    retrievedFacts: ["Receipt #GRN-408 uploaded", "Courier docket matched ₹500", "Controller review dossier updated"],
    waveform: [0.94, 0.35, 0.22, 0.67, 0.88, 0.79, 0.53, 0.76, 0.68, 0.75, 0.6, 0.37, 0.71, 0.59, 0.6, 0.64, 0.77, 0.68, 0.49, 0.6, 0.54, 0.48, 0.69, 0.57, 0.5, 0.67, 0.58, 0.58, 0.54, 0.33],
  },
  {
    id: "turn-06",
    speaker: "Maya · AP Operations" as const,
    role: "advisor" as const,
    text: "Already queued with GRN-408 attached. The ERP journal update holds safely until sign-off is recorded.",
    audioUrl: "/audio/drive-voice/turn-06.mp3",
    durationMs: 8732,
    retrievedTitle: "Ledger Guardrail · Active",
    retrievedFacts: ["Journal #JE-4082 staged safely", "Auto-post blocked pending sign-off", "Audit receipt #VAL-8841 ready"],
    waveform: [0.96, 0.39, 0.57, 0.2, 0.52, 0.24, 0.8, 0.5, 0.43, 0.94, 0.72, 0.55, 0.39, 0.38, 0.36, 0.41, 0.47, 0.76, 0.91, 0.71, 0.56, 0.41, 0.63, 0.44, 0.36, 0.32, 0.69, 0.27, 0.47, 0.27],
  },
] as const;

let running = 0;
const VOICE_TURNS: VoiceTurn[] = RAW_VOICE_TURNS.map((t) => {
  const item: VoiceTurn = { ...t, startMs: running };
  running += t.durationMs;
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

  // Interactive mode states
  const [erpStep, setErpStep] = useState<0 | 1 | 2>(1);
  const [apiFieldIdx, setApiFieldIdx] = useState<number>(2);
  const [docPage, setDocPage] = useState<1 | 2>(1);
  const [docExtractKey, setDocExtractKey] = useState<"supplier" | "po" | "subtotal" | "freight">("freight");
  const [accentAdapt, setAccentAdapt] = useState(true);
  const [speechClean, setSpeechClean] = useState(true);
  const [replyApproved, setReplyApproved] = useState(false);

  // Voice Console state (real neural audio files + timeline fallback)
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [timeMs, setTimeMs] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedUrlRef = useRef<string>("");

  let activeTurnIndex = 0;
  for (let i = VOICE_TURNS.length - 1; i >= 0; i -= 1) {
    if (timeMs >= VOICE_TURNS[i]!.startMs) {
      activeTurnIndex = i;
      break;
    }
  }
  const currentTurn = VOICE_TURNS[activeTurnIndex] ?? VOICE_TURNS[0]!;

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    };
  }, []);

  useEffect(() => {
    if (mode !== "voice" && playing) {
      setPlaying(false);
      audioRef.current?.pause();
    }
  }, [mode, playing]);

  useEffect(() => {
    if (!playing) return;
    const interval = window.setInterval(() => {
      const a = audioRef.current;
      if (a && !a.paused && Number.isFinite(a.currentTime) && loadedUrlRef.current === currentTurn.audioUrl) {
        const nextTotal = currentTurn.startMs + a.currentTime * 1000;
        if (nextTotal >= TOTAL_VOICE_MS) {
          setTimeMs(TOTAL_VOICE_MS);
          setPlaying(false);
        } else {
          setTimeMs(nextTotal);
        }
      } else {
        setTimeMs((prev) => {
          const next = prev + 100;
          if (next >= TOTAL_VOICE_MS) {
            setPlaying(false);
            return TOTAL_VOICE_MS;
          }
          return next;
        });
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [playing, currentTurn]);

  useEffect(() => {
    if (!playing) {
      audioRef.current?.pause();
      return;
    }
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const a = audioRef.current;
    a.muted = muted;
    if (loadedUrlRef.current !== currentTurn.audioUrl) {
      loadedUrlRef.current = currentTurn.audioUrl;
      a.src = currentTurn.audioUrl;
      a.currentTime = Math.max(0, (timeMs - currentTurn.startMs) / 1000);
    }
    a.onended = () => {
      const nextTurn = VOICE_TURNS[activeTurnIndex + 1];
      if (nextTurn) {
        setTimeMs(nextTurn.startMs);
      } else {
        setPlaying(false);
      }
    };
    a.play().catch(() => {});
  }, [playing, activeTurnIndex, currentTurn, muted]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  const handleSelectTurn = (t: VoiceTurn) => {
    setTimeMs(t.startMs);
    loadedUrlRef.current = "";
    if (!playing) setPlaying(true);
  };

  const turnRatio = Math.max(0, Math.min(1, (timeMs - currentTurn.startMs) / Math.max(1, currentTurn.durationMs)));
  const activeBarHead = turnRatio * (currentTurn.waveform.length - 1);

  return (
    <section className="ek-band-forest" aria-labelledby="drive-multimodal-heading">
      <div className="ed-wrap" style={{ display: "grid", gap: "1.65rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
          <div style={{ maxWidth: "46rem" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#98C8B8" }}>
              MULTIMODAL EXECUTION THEATRE
            </span>
            <h2 id="drive-multimodal-heading" style={{ marginTop: "0.35rem", marginBottom: "0.45rem" }}>
              Built for every surface where enterprise work moves.
            </h2>
            <p style={{ margin: 0, maxWidth: "56ch" }}>
              Switch execution modes below to watch the same INV-4082 reconciliation fill full enterprise browser, API gateway, document viewer, voice console and service desktop environments.
            </p>
          </div>
        </div>

        {/* Five-Mode Horizontal Bar */}
        <div role="tablist" aria-label="Drive multimodal execution modes" className="pd-scroll-rail">
          {MODES.map((m) => {
            const Icon = m.Icon;
            const selected = m.id === mode;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setMode(m.id)}
                style={{
                  minHeight: 44,
                  padding: "0.55rem 1.05rem",
                  borderRadius: 8,
                  border: `1.5px solid ${selected ? "#8FE2C4" : "rgba(185, 220, 206, 0.28)"}`,
                  background: selected ? "#F5F4EE" : "rgba(255,255,255,0.06)",
                  color: selected ? "#0D2622" : "#E4EFEA",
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

        {/* Full-Bleed Theater Stage (Zero Empty White Wrapping Around Small Cards) */}
        <div
          style={{
            borderRadius: 13,
            border: "1.5px solid #2A5B50",
            boxShadow: "0 34px 76px rgba(3, 12, 10, 0.56)",
            overflow: "hidden",
            minHeight: 530,
            background: "#0B211C",
            color: "#0D2622",
          }}
        >
          <AnimatePresence mode="wait">
            {/* MODE 1: APPLICATIONS — Full-Width Enterprise ERP Browser with Animated Pointer */}
            {mode === "applications" && (
              <motion.div
                key="applications"
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.28 }}
                style={{ display: "grid", gridTemplateRows: "auto 1fr auto", minHeight: 530, background: "#FFFFFF" }}
              >
                {/* Realistic Browser Chrome & ERP Header */}
                <div style={{ background: "#0A1E1A", color: "#FFFFFF", padding: "0.65rem 1.15rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flex: 1, minWidth: 240 }}>
                    <span aria-hidden="true" style={{ display: "inline-flex", gap: 5 }}>
                      <i style={{ width: 9, height: 9, borderRadius: 999, background: "#3B6257" }} />
                      <i style={{ width: 9, height: 9, borderRadius: 999, background: "#3B6257" }} />
                      <i style={{ width: 9, height: 9, borderRadius: 999, background: "#8FE2C4" }} />
                    </span>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.28rem 0.75rem", borderRadius: 6, background: "#14352F", border: "1px solid #29594E", fontSize: "0.78rem", color: "#D6ECE3", maxWidth: 420, width: "100%" }}>
                      <Globe size={13} color="#8FE2C4" aria-hidden="true" />
                      <span>erp.northstar.internal/finance/ap-matching/INV-4082</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    {[
                      [0, "1. Lookup PO-8841"],
                      [1, "2. Check lines"],
                      [2, "3. Stage JE-4082"],
                    ].map(([idx, lbl]) => (
                      <button
                        key={String(lbl)}
                        type="button"
                        onClick={() => setErpStep(idx as 0 | 1 | 2)}
                        style={{
                          padding: "0.3rem 0.65rem",
                          borderRadius: 6,
                          border: `1px solid ${erpStep === idx ? "#8FE2C4" : "#2D524A"}`,
                          background: erpStep === idx ? "#8FE2C4" : "transparent",
                          color: erpStep === idx ? "#0D2622" : "#C4DAD1",
                          fontSize: "0.75rem",
                          fontWeight: 650,
                          cursor: "pointer",
                        }}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dense Full-Canvas ERP App Shell */}
                <div className="pd-split-sidebar" style={{ position: "relative", gap: 0, height: "100%" }}>
                  {/* Left ERP Ledger Nav */}
                  <div style={{ background: "#F4F7F5", borderRight: "1px solid #DCE4DE", padding: "1.1rem", display: "grid", gap: "0.85rem", alignContent: "start" }}>
                    <div>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#0B6158", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                        SAP S/4HANA · AP LEDGER
                      </span>
                      <strong style={{ display: "block", fontSize: "1.02rem", color: "#0D2622", marginTop: "0.2rem" }}>
                        Northstar Logistics Pvt.
                      </strong>
                      <span style={{ fontSize: "0.78rem", color: "#45584F" }}>Vendor GSTIN: 29AABCN1123F1ZK</span>
                    </div>

                    <div style={{ display: "grid", gap: "0.4rem", paddingTop: "0.5rem", borderTop: "1px solid #DCE4DE" }}>
                      {[
                        ["Open PO", "PO-8841 · ₹48,000"],
                        ["Goods Receipt", "GRN-408 · Signed"],
                        ["Invoice Voucher", "INV-4082 · ₹48,500"],
                        ["Control Gate", "Rule v3.2 §4.3 Hold"],
                      ].map(([k, v]) => (
                        <div key={k} style={{ padding: "0.5rem 0.65rem", borderRadius: 6, background: "#FFFFFF", border: "1px solid #DCE4DE", fontSize: "0.78rem" }}>
                          <span style={{ display: "block", color: "#45584F" }}>{k}</span>
                          <strong style={{ color: "#0D2622" }}>{v}</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right ERP Reconciliation Workspace */}
                  <div style={{ padding: "1.25rem 1.4rem", display: "grid", gap: "1rem", alignContent: "start", position: "relative" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                      <div>
                        <strong style={{ fontSize: "1.08rem", color: "#0D2622" }}>Voucher Reconciliation &amp; Journal Staging</strong>
                        <div style={{ fontSize: "0.8rem", color: "#45584F" }}>Cost center CC-4012 · Terms: Net 30</div>
                      </div>
                      <span style={{ padding: "0.25rem 0.65rem", borderRadius: 6, background: erpStep === 2 ? "#FDF4E4" : "#E5F3ED", color: erpStep === 2 ? "#7D4B10" : "#0B6158", fontSize: "0.78rem", fontWeight: 700 }}>
                        {erpStep === 0 ? "Fetching PO-8841 record…" : erpStep === 1 ? "Line validation running" : "GL #JE-4082 Held for L2 sign-off"}
                      </span>
                    </div>

                    {/* Full-Width ERP Data Grid */}
                    <div style={{ border: "1px solid #C5D4CC", borderRadius: 8, overflow: "hidden" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "0.9fr 1.2fr 0.7fr 0.8fr 0.9fr", background: "#EFF4F1", padding: "0.6rem 0.85rem", fontSize: "0.75rem", fontWeight: 700, color: "#45584F" }}>
                        <span>Line Code</span><span>Description</span><span>PO Ref</span><span>ERP Expected</span><span>Invoice Billed</span>
                      </div>
                      {[
                        ["GL-5010", "Transportation (Cold Chain)", "PO-8841", "₹48,000", "₹48,000 · Match", true],
                        ["GL-5042", "Freight Surcharge (Unlisted)", "—", "₹0", "₹500 · Hold >2%", false],
                        ["GL-2201", "CGST + SGST Schedule (18%)", "PO-8841", "Verified", "Verified", true],
                      ].map(([code, desc, po, exp, bill, ok], rowIdx) => {
                        const focused = (erpStep === 0 && rowIdx === 0) || (erpStep >= 1 && rowIdx === 1);
                        return (
                          <div
                            key={String(code)}
                            style={{
                              display: "grid",
                              gridTemplateColumns: "0.9fr 1.2fr 0.7fr 0.8fr 0.9fr",
                              padding: "0.75rem 0.85rem",
                              fontSize: "0.82rem",
                              borderTop: "1px solid #E5ECE8",
                              background: focused ? (ok ? "#ECF5F1" : "#FDF4E4") : "#FFFFFF",
                              color: "#0D2622",
                              fontWeight: focused ? 650 : 450,
                              transition: "background 250ms ease",
                            }}
                          >
                            <code>{code}</code>
                            <span>{desc}</span>
                            <span>{po}</span>
                            <span>{exp}</span>
                            <strong style={{ color: ok ? "#0B6158" : "#7D4B10" }}>{bill}</strong>
                          </div>
                        );
                      })}
                    </div>

                    {/* Action Footer inside ERP */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.85rem 1rem", borderRadius: 8, background: "#0D2622", color: "#FFFFFF" }}>
                      <div style={{ fontSize: "0.84rem" }}>
                        <strong style={{ color: "#8FE2C4" }}>Drive Browser Agent:</strong> Verified base lines safely; blocked final ERP submit until Operations Lead reviews ₹500 surcharge.
                      </div>
                      <span style={{ fontSize: "0.76rem", padding: "0.25rem 0.65rem", borderRadius: 5, background: "rgba(143,226,196,0.16)", color: "#8FE2C4", fontWeight: 700, whiteSpace: "nowrap" }}>
                        Posting paused
                      </span>
                    </div>

                    {/* Animated Navigation Cursor */}
                    <motion.div
                      aria-hidden="true"
                      animate={
                        prefersReduced
                          ? { x: 260, y: 145 }
                          : { x: erpStep === 0 ? 110 : erpStep === 1 ? 330 : 460, y: erpStep === 0 ? 135 : erpStep === 1 ? 182 : 252 }
                      }
                      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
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

            {/* MODE 2: APIS — Full-Height 3-Column API Pipeline with Moving Field Packets */}
            {mode === "apis" && (
              <motion.div
                key="apis"
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.28 }}
                style={{ minHeight: 530, background: "#071815", color: "#E4EFEA", display: "grid", gridTemplateRows: "auto 1fr" }}
              >
                <div style={{ padding: "0.78rem 1.25rem", background: "#0D2622", borderBottom: "1px solid #1E443C", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                  <code style={{ color: "#8FE2C4", fontWeight: 700, fontSize: "0.85rem" }}>
                    POST /api/v2/reconciliation/evaluate · Content-Type: application/json
                  </code>
                  <span style={{ fontSize: "0.78rem", color: "#B9DCCE" }}>Select any mapped field in the center pipeline to inspect live packet flow</span>
                </div>

                <div className="pd-three-pane" style={{ padding: "1.25rem", alignItems: "stretch" }}>
                  {/* Left: Raw Request Payload */}
                  <div style={{ background: "#040E0C", border: "1px solid #1F473E", borderRadius: 10, padding: "1rem", fontFamily: "ui-monospace, Menlo, monospace", fontSize: "0.8rem", lineHeight: 1.65, display: "grid", alignContent: "start" }}>
                    <div style={{ color: "#8FE2C4", fontWeight: 700, borderBottom: "1px solid #15352E", paddingBottom: "0.45rem", marginBottom: "0.5rem" }}>
                      1 · Inbound ERP Request
                    </div>
                    {[
                      ['"invoiceId"', '"INV-4082"', 0],
                      ['"supplierGstin"', '"29AABCN1123F1ZK"', 0],
                      ['"poReference"', '"PO-8841"', 1],
                      ['"baseSubtotalInr"', '48000', 1],
                      ['"freightSurcharge"', '500', 2],
                      ['"receiptRef"', '"GRN-408"', 2],
                    ].map(([k, v, idx]) => (
                      <div
                        key={String(k)}
                        style={{
                          padding: "0.18rem 0.45rem",
                          borderRadius: 4,
                          background: apiFieldIdx === idx ? "rgba(143, 226, 196, 0.14)" : "transparent",
                        }}
                      >
                        <span style={{ color: "#8FE2C4" }}>{k}</span>: <span style={{ color: "#F2D5A9" }}>{v}</span>,
                      </div>
                    ))}
                  </div>

                  {/* Center: Moving Field Tokens + Policy Rule Evaluation */}
                  <div style={{ background: "#0C241F", border: "1px solid #2A5B50", borderRadius: 10, padding: "1rem", display: "grid", gap: "0.75rem", alignContent: "start" }}>
                    <div style={{ color: "#FFFFFF", fontWeight: 700, fontSize: "0.85rem", borderBottom: "1px solid #1E443C", paddingBottom: "0.45rem" }}>
                      2 · Schema Transfer &amp; Rule Validation
                    </div>
                    {[
                      { label: "Vendor GSTIN -> Master Registry", check: "Exact string match ✓", tone: "#8FE2C4" },
                      { label: "Base Amount -> PO-8841 Line 1", check: "₹48,000 = ₹48,000 (0.0%) ✓", tone: "#8FE2C4" },
                      { label: "Freight Line -> Rule §4.3 Tolerance", check: "Unlisted +₹500 · HOLD L2 ▲", tone: "#F2D5A9" },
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
                            padding: "0.75rem 0.85rem",
                            borderRadius: 8,
                            border: `1.5px solid ${active ? pkt.tone : "#264B43"}`,
                            background: active ? "#143830" : "#081915",
                            color: "#FFFFFF",
                            cursor: "pointer",
                            display: "grid",
                            gap: "0.28rem",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.76rem", color: "#B9DCCE" }}>
                            <span>{pkt.label}</span>
                            <ArrowRight size={13} color={pkt.tone} aria-hidden="true" />
                          </div>
                          <strong style={{ fontSize: "0.84rem", color: pkt.tone }}>{pkt.check}</strong>
                        </button>
                      );
                    })}
                    <motion.div
                      key={apiFieldIdx}
                      initial={prefersReduced ? false : { x: -32, opacity: 0.4 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ duration: 0.38 }}
                      style={{ padding: "0.65rem 0.85rem", borderRadius: 8, background: "#061411", border: "1px dashed #8FE2C4", fontSize: "0.78rem", color: "#D6ECE3" }}
                    >
                      Live packet routed to ledger gate: <b>Rule v3.2 Assertion #{apiFieldIdx + 1}</b>
                    </motion.div>
                  </div>

                  {/* Right: Gateway Response */}
                  <div style={{ background: "#040E0C", border: "1px solid #F2D5A9", borderRadius: 10, padding: "1rem", fontFamily: "ui-monospace, Menlo, monospace", fontSize: "0.8rem", lineHeight: 1.65, display: "grid", alignContent: "start" }}>
                    <div style={{ color: "#F2D5A9", fontWeight: 700, borderBottom: "1px solid #2D2618", paddingBottom: "0.45rem", marginBottom: "0.5rem" }}>
                      3 · 202 Accepted · Review Gate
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

            {/* MODE 3: DOCUMENTS — Full Document Viewer + Clickable Highlight Regions + Structured Output */}
            {mode === "documents" && (
              <motion.div
                key="documents"
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.28 }}
                style={{ minHeight: 530, background: "#F3F5F4", display: "grid", gridTemplateRows: "auto 1fr" }}
              >
                <div style={{ background: "#0D2622", color: "#FFFFFF", padding: "0.68rem 1.2rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                  <strong style={{ fontSize: "0.88rem" }}>Document Extraction Viewer · PDF Page {docPage} of 2</strong>
                  <div style={{ display: "flex", gap: "0.45rem" }}>
                    {[1, 2].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setDocPage(p as 1 | 2)}
                        style={{
                          padding: "0.32rem 0.78rem",
                          borderRadius: 6,
                          border: `1px solid ${docPage === p ? "#8FE2C4" : "#355C53"}`,
                          background: docPage === p ? "#8FE2C4" : "transparent",
                          color: docPage === p ? "#0D2622" : "#E4EFEA",
                          fontSize: "0.78rem",
                          fontWeight: 680,
                          cursor: "pointer",
                        }}
                      >
                        Page {p}: {p === 1 ? "Tax Invoice INV-4082" : "Carrier Receipt GRN-408"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ek-split-2" style={{ gap: "1.25rem", padding: "1.25rem", alignItems: "stretch" }}>
                  {/* Full Document Sheet with Highlighted Bounding Regions */}
                  <div style={{ background: "#FFFFFF", border: "1px solid #C5D4CC", borderRadius: 9, padding: "1.25rem 1.4rem", boxShadow: "0 16px 36px rgba(13, 38, 34, 0.08)", display: "grid", gap: "0.85rem", alignContent: "start" }}>
                    {docPage === 1 ? (
                      <>
                        <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "2px solid #0D2622", paddingBottom: "0.5rem" }}>
                          <div>
                            <strong style={{ fontSize: "1.12rem", color: "#0D2622" }}>TAX INVOICE</strong>
                            <div style={{ fontSize: "0.76rem", color: "#45584F" }}>Original for Recipient</div>
                          </div>
                          <div style={{ textAlign: "right", fontSize: "0.82rem" }}>
                            <strong>INV-4082</strong>
                            <div style={{ color: "#45584F" }}>Date: Mar 5, 2025</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setDocExtractKey("supplier")}
                          style={{
                            textAlign: "left",
                            padding: "0.55rem 0.7rem",
                            borderRadius: 6,
                            border: `2px solid ${docExtractKey === "supplier" ? "#0B6158" : "#D5E2DA"}`,
                            background: docExtractKey === "supplier" ? "#E5F3ED" : "#FAFBF9",
                            cursor: "pointer",
                          }}
                        >
                          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#0B6158" }}>EXTRACTED ENTITY</div>
                          <strong style={{ display: "block", fontSize: "0.88rem" }}>Northstar Logistics Pvt. Ltd.</strong>
                          <span style={{ fontSize: "0.76rem", color: "#45584F" }}>123 Express Road, Bengaluru · GSTIN 29AABCN1123F1ZK</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDocExtractKey("po")}
                          style={{
                            textAlign: "left",
                            padding: "0.5rem 0.7rem",
                            borderRadius: 6,
                            border: `2px solid ${docExtractKey === "po" ? "#0B6158" : "#D5E2DA"}`,
                            background: docExtractKey === "po" ? "#E5F3ED" : "#FAFBF9",
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: "0.82rem",
                            cursor: "pointer",
                          }}
                        >
                          <span>Purchase Order Reference:</span>
                          <strong>PO-8841 (Net 30)</strong>
                        </button>

                        <div style={{ display: "grid", gap: "0.45rem" }}>
                          <button
                            type="button"
                            onClick={() => setDocExtractKey("subtotal")}
                            style={{
                              padding: "0.5rem 0.7rem",
                              borderRadius: 6,
                              border: `2px solid ${docExtractKey === "subtotal" ? "#0B6158" : "#DCE4DE"}`,
                              background: docExtractKey === "subtotal" ? "#E5F3ED" : "#FFFFFF",
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "0.84rem",
                              cursor: "pointer",
                            }}
                          >
                            <span>1. Transportation Service (Qty 1)</span>
                            <strong>₹48,000</strong>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDocExtractKey("freight")}
                            style={{
                              padding: "0.55rem 0.7rem",
                              borderRadius: 6,
                              border: `2px solid ${docExtractKey === "freight" ? "#C57E22" : "#E4C592"}`,
                              background: "#FDF4E4",
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "0.84rem",
                              color: "#7D4B10",
                              cursor: "pointer",
                            }}
                          >
                            <span>2. Freight surcharge (flagged line)</span>
                            <strong>₹500</strong>
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "2px solid #0B6158", paddingBottom: "0.5rem" }}>
                          <strong style={{ fontSize: "1.05rem", color: "#0D2622" }}>GOODS RECEIPT NOTE · GRN-408</strong>
                          <span style={{ fontSize: "0.8rem", color: "#0B6158", fontWeight: 700 }}>Signed &amp; Stamped</span>
                        </div>
                        <p style={{ margin: 0, fontSize: "0.86rem", color: "#102F29", lineHeight: 1.5 }}>
                          Inbound receiving dock confirms Priority Freight manifest addendum (+₹500 storm reroute dispatch) signed March 5, 2025 for Purchase Order <b>PO-8841</b>.
                        </p>
                        <div style={{ padding: "0.85rem", borderRadius: 8, background: "#ECF5F1", border: "1px solid #0B6158", fontSize: "0.84rem", color: "#0D2622" }}>
                          Drive linked receipt <b>GRN-408</b> directly to Exception Review Dossier <b>INV-4082</b>.
                        </div>
                      </>
                    )}
                  </div>

                  {/* Right Live Structured Extraction Panel */}
                  <div style={{ background: "#0D2622", color: "#FFFFFF", borderRadius: 9, padding: "1.2rem", display: "grid", gap: "0.75rem", alignContent: "start" }}>
                    <strong style={{ fontSize: "0.95rem", color: "#8FE2C4" }}>Structured Extraction Schema</strong>
                    {[
                      { k: "supplier", label: "supplierEntity", val: "Northstar Logistics Pvt. Ltd. (Verified GSTIN)" },
                      { k: "po", label: "purchaseOrderRef", val: "PO-8841 (Active ledger match)" },
                      { k: "subtotal", label: "matchedBaseTotal", val: "₹48,000.00 (0.0% variance)" },
                      { k: "freight", label: "exceptionLine", val: "₹500 freight -> Rule §4.3 L2 Approval Gate" },
                    ].map((row) => {
                      const hi = docExtractKey === row.k;
                      return (
                        <button
                          key={row.k}
                          type="button"
                          onClick={() => setDocExtractKey(row.k as typeof docExtractKey)}
                          style={{
                            textAlign: "left",
                            padding: "0.68rem 0.85rem",
                            borderRadius: 8,
                            border: `1.5px solid ${hi ? "#8FE2C4" : "rgba(185,220,206,0.2)"}`,
                            background: hi ? "rgba(143, 226, 196, 0.14)" : "rgba(255,255,255,0.04)",
                            color: "#FFFFFF",
                            cursor: "pointer",
                            display: "grid",
                            gap: "0.18rem",
                          }}
                        >
                          <code style={{ fontSize: "0.74rem", color: "#8FE2C4" }}>{row.label}</code>
                          <strong style={{ fontSize: "0.84rem" }}>{row.val}</strong>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* MODE 4: VOICE — Full-Width Voice Console + Synchronized Retrieval Inspector */}
            {mode === "voice" && (
              <motion.div
                key="voice"
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.28 }}
                className="pd-split-sidebar"
                style={{ minHeight: 530, gap: 0, background: "#FFFFFF" }}
              >
                {/* Left Dark Voice Controller */}
                <div style={{ background: "#0A1F1B", color: "#FFFFFF", padding: "1.25rem", display: "grid", gridTemplateRows: "auto auto 1fr auto", gap: "0.95rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: "0.95rem", color: "#FFFFFF" }}>Drive Voice Console</strong>
                    <span style={{ fontSize: "0.78rem", color: "#8FE2C4", fontVariantNumeric: "tabular-nums" }}>
                      {formatMs(timeMs)} / {formatMs(TOTAL_VOICE_MS)}
                    </span>
                  </div>

                  {/* Active Speaker Pill */}
                  <div style={{ padding: "0.58rem 0.78rem", borderRadius: 8, background: "rgba(143, 226, 196, 0.12)", border: "1px solid rgba(143, 226, 196, 0.3)", fontSize: "0.8rem" }}>
                    <strong style={{ color: "#8FE2C4", display: "block" }}>{currentTurn.speaker}</strong>
                    <span style={{ color: "#D6ECE3" }}>Turn {activeTurnIndex + 1} of {VOICE_TURNS.length}</span>
                  </div>

                  {/* High-Res Reactive Spectral Waveform */}
                  <div style={{ background: "#05120F", border: "1px solid #1C3E36", borderRadius: 10, padding: "0.85rem", display: "grid", alignContent: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 3, height: 84 }} aria-hidden="true">
                      {currentTurn.waveform.map((amp, i) => {
                        const dist = Math.abs(i - activeBarHead);
                        const lit = i <= activeBarHead || !playing;
                        const weight = playing ? 0.55 + 0.55 * Math.exp(-(dist * dist) / 22) : 0.85;
                        const h = Math.round(14 + Math.min(1, amp * weight) * 66);
                        return (
                          <span
                            key={i}
                            style={{
                              flex: 1,
                              height: h,
                              borderRadius: 999,
                              background: lit ? (currentTurn.role === "caller" ? "#E8C48B" : "#8FE2C4") : "rgba(185, 220, 206, 0.24)",
                              transition: "height 110ms linear",
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Scrubber & Controls */}
                  <div style={{ display: "grid", gap: "0.6rem" }}>
                    <label style={{ display: "grid" }}>
                      <span className="sr-only">Seek Drive voice conversation</span>
                      <input
                        type="range"
                        min={0}
                        max={TOTAL_VOICE_MS}
                        value={Math.round(timeMs)}
                        onChange={(e) => {
                          loadedUrlRef.current = "";
                          setTimeMs(Number(e.target.value));
                        }}
                        style={{ width: "100%", accentColor: "#8FE2C4", cursor: "pointer" }}
                      />
                    </label>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", gap: "0.45rem" }}>
                        <button
                          type="button"
                          onClick={() => {
                            if (!playing && timeMs >= TOTAL_VOICE_MS - 150) {
                              setTimeMs(0);
                              loadedUrlRef.current = "";
                            }
                            setPlaying((p) => !p);
                          }}
                          style={{
                            minHeight: 42,
                            padding: "0.4rem 0.95rem",
                            borderRadius: 7,
                            border: "none",
                            background: "#8FE2C4",
                            color: "#0D2622",
                            fontWeight: 700,
                            fontSize: "0.84rem",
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
                          onClick={() => {
                            loadedUrlRef.current = "";
                            setTimeMs(0);
                            setPlaying(true);
                          }}
                          aria-label="Restart dialogue"
                          style={{
                            minHeight: 42,
                            minWidth: 42,
                            borderRadius: 7,
                            border: "1px solid rgba(185, 220, 206, 0.35)",
                            background: "transparent",
                            color: "#FFFFFF",
                            cursor: "pointer",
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

                {/* Right: Synchronized Transcript + Live Context Panel */}
                <div style={{ padding: "1.25rem", display: "grid", gridTemplateRows: "1fr auto", gap: "0.95rem", background: "#FAFBF9" }}>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.5rem",
                      maxHeight: 330,
                      overflowY: "auto",
                      paddingRight: "0.25rem",
                    }}
                  >
                    {VOICE_TURNS.map((t, idx) => {
                      const isActive = idx === activeTurnIndex;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleSelectTurn(t)}
                          style={{
                            flexShrink: 0,
                            textAlign: "left",
                            padding: "0.68rem 0.85rem",
                            borderRadius: 8,
                            border: `1.5px solid ${isActive ? "#0B6158" : "#DCE4DE"}`,
                            background: isActive ? "#ECF5F1" : "#FFFFFF",
                            cursor: "pointer",
                            display: "grid",
                            gap: "0.2rem",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", fontWeight: 700, color: "#0B6158" }}>
                            <span>{t.speaker}</span>
                            <span>{formatMs(t.startMs)}</span>
                          </div>
                          <div style={{ fontSize: "0.84rem", color: "#0D2622", lineHeight: 1.42 }}>{t.text}</div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Synchronized Retrieval Context Box */}
                  <div style={{ padding: "0.85rem 1rem", borderRadius: 9, background: "#0D2622", color: "#FFFFFF", display: "grid", gap: "0.45rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "0.86rem", color: "#8FE2C4", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                        <Sparkles size={14} aria-hidden="true" /> {currentTurn.retrievedTitle}
                      </strong>
                      <span style={{ fontSize: "0.72rem", color: "#B9DCCE" }}>Synced to voice timestamp</span>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                      {currentTurn.retrievedFacts.map((f) => (
                        <span key={f} style={{ padding: "0.2rem 0.55rem", borderRadius: 6, background: "rgba(255,255,255,0.08)", fontSize: "0.76rem", color: "#E4EFEA" }}>
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* MODE 5: HUMAN + AI — Full-Width Employee Assistance Desktop */}
            {mode === "human-ai" && (
              <motion.div
                key="human-ai"
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.28 }}
                style={{ minHeight: 530, background: "#FFFFFF", display: "grid", gridTemplateRows: "auto 1fr" }}
              >
                {/* Top Desk Toolbar */}
                <div style={{ background: "#0D2622", color: "#FFFFFF", padding: "0.72rem 1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
                  <strong style={{ fontSize: "0.9rem" }}>Employee Desktop · Accounts Payable Specialist Queue</strong>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => setAccentAdapt((v) => !v)}
                      style={{
                        padding: "0.26rem 0.62rem",
                        borderRadius: 6,
                        border: `1px solid ${accentAdapt ? "#8FE2C4" : "#3B6257"}`,
                        background: accentAdapt ? "rgba(143,226,196,0.16)" : "transparent",
                        color: accentAdapt ? "#8FE2C4" : "#C4DAD1",
                        fontSize: "0.74rem",
                        fontWeight: 650,
                        cursor: "pointer",
                      }}
                    >
                      Accent adaptation: {accentAdapt ? "On" : "Off"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpeechClean((v) => !v)}
                      style={{
                        padding: "0.26rem 0.62rem",
                        borderRadius: 6,
                        border: `1px solid ${speechClean ? "#8FE2C4" : "#3B6257"}`,
                        background: speechClean ? "rgba(143,226,196,0.16)" : "transparent",
                        color: speechClean ? "#8FE2C4" : "#C4DAD1",
                        fontSize: "0.74rem",
                        fontWeight: 650,
                        cursor: "pointer",
                      }}
                    >
                      Speech enhancement: {speechClean ? "On" : "Off"}
                    </button>
                  </div>
                </div>

                {/* 3-Column Service Desktop */}
                <div className="pd-three-pane" style={{ gap: 0 }}>
                  {/* Left: Open Case List */}
                  <div style={{ background: "#F5F8F6", borderRight: "1px solid #DCE4DE", padding: "1.1rem", display: "grid", gap: "0.55rem", alignContent: "start" }}>
                    <strong style={{ fontSize: "0.76rem", color: "#45584F", textTransform: "uppercase" }}>Assigned Cases</strong>
                    {[
                      ["INV-4082 · Northstar", "₹500 freight hold", true],
                      ["CLM-408 · Meridian", "CARC 16 attachment", false],
                      ["CX-310 · Retainer", "Duplicate fee note", false],
                    ].map(([title, sub, active]) => (
                      <div key={String(title)} style={{ padding: "0.72rem", borderRadius: 8, background: active ? "#FFFFFF" : "transparent", border: `1.5px solid ${active ? "#0B6158" : "#DCE4DE"}` }}>
                        <strong style={{ display: "block", fontSize: "0.84rem", color: "#0D2622" }}>{title}</strong>
                        <span style={{ fontSize: "0.75rem", color: "#45584F" }}>{sub}</span>
                      </div>
                    ))}
                    <div style={{ marginTop: "0.4rem", padding: "0.65rem", borderRadius: 7, background: "#EBF3EF", fontSize: "0.74rem", color: "#354940" }}>
                      Example workspace scenario — speech capabilities illustrate assistant preparation without claiming external mic streams.
                    </div>
                  </div>

                  {/* Center: Active Supplier Communication */}
                  <div style={{ padding: "1.2rem", borderRight: "1px solid #DCE4DE", display: "grid", gap: "0.85rem", alignContent: "start" }}>
                    <div style={{ padding: "0.85rem", borderRadius: 8, background: "#FDF4E4", border: "1px solid #E4C592", display: "flex", gap: "0.5rem" }}>
                      <AlertTriangle size={16} color="#8A5311" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                      <div style={{ fontSize: "0.8rem", color: "#6D4110" }}>
                        <strong>Hold active:</strong> ₹500 freight line requires Controller sign-off under Rule §4.3.
                      </div>
                    </div>

                    <div style={{ padding: "0.95rem", borderRadius: 9, border: "1.5px solid #0B6158", background: "#ECF5F1", display: "grid", gap: "0.6rem" }}>
                      <strong style={{ fontSize: "0.84rem", color: "#0D2622" }}>Policy-Grounded Draft Response</strong>
                      <p style={{ margin: 0, fontSize: "0.84rem", color: "#102F29", lineHeight: 1.5 }}>
                        “PO-8841 confirms your ₹48,000 base total cleanly. Carrier receipt GRN-408 is linked to the ₹500 freight addendum and queued for Operations Lead approval prior to Friday close.”
                      </p>
                      <button
                        type="button"
                        onClick={() => setReplyApproved((v) => !v)}
                        style={{
                          width: "fit-content",
                          padding: "0.45rem 0.9rem",
                          borderRadius: 7,
                          border: "none",
                          background: replyApproved ? "#0B6158" : "#0D2622",
                          color: "#FFFFFF",
                          fontSize: "0.82rem",
                          fontWeight: 650,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          cursor: "pointer",
                        }}
                      >
                        <CheckCircle2 size={14} aria-hidden="true" />
                        <span>{replyApproved ? "Approved & logged to dossier ✓" : "Approve & send reply"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Right: Contextual Guidance & Speech Metadata */}
                  <div style={{ padding: "1.2rem", background: "#FAFBF9", display: "grid", gap: "0.75rem", alignContent: "start" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.86rem", fontWeight: 700, color: "#0D2622" }}>
                      <Sliders size={14} color="#0B6158" aria-hidden="true" />
                      <span>Contextual Guidance</span>
                    </div>
                    <div style={{ padding: "0.75rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE", fontSize: "0.78rem", color: "#354940" }}>
                      <strong>Rule §4.3 · Cited</strong>
                      <p style={{ margin: "0.25rem 0 0" }}>Always request carrier docket GRN alongside unlisted freight fees above 2.0%.</p>
                    </div>
                    <div style={{ padding: "0.75rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE", fontSize: "0.78rem", color: "#354940" }}>
                      <strong>Voice Support Profile</strong>
                      <p style={{ margin: "0.25rem 0 0" }}>
                        Accent adaptation ({accentAdapt ? "Active" : "Paused"}) &amp; clear articulation tuning ({speechClean ? "Active" : "Standard"}) help global teams follow supplier terms without misunderstanding.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
