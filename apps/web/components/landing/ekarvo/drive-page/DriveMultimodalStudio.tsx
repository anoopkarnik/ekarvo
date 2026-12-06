"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  Code2,
  FileText,
  Headphones,
  Monitor,
  MousePointer2,
  Pause,
  Play,
  RotateCcw,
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
  contextUpdate: string;
};

const RAW_VOICE_TURNS = [
  {
    id: "turn-01",
    speaker: "Rohan · Supplier Desk" as const,
    role: "caller" as const,
    text: "Hi Maya, calling about invoice INV-4082 for Northstar Logistics. Did it clear purchase order matching for Friday's close?",
    audioUrl: "/audio/drive-voice/turn-01.mp3",
    durationMs: 10076,
    contextUpdate: "Retrieved Invoice INV-4082 · Northstar Logistics",
  },
  {
    id: "turn-02",
    speaker: "Maya · AP Operations" as const,
    role: "advisor" as const,
    text: "Almost everything matched. PO-8841 confirms the base quantity and the ₹48,000 subtotal with zero variance.",
    audioUrl: "/audio/drive-voice/turn-02.mp3",
    durationMs: 9669,
    contextUpdate: "Verified PO-8841 base subtotal: ₹48,000 Match",
  },
  {
    id: "turn-03",
    speaker: "Rohan · Supplier Desk" as const,
    role: "caller" as const,
    text: "Wait, is there still a hold on the freight line?",
    audioUrl: "/audio/drive-voice/turn-03.mp3",
    durationMs: 2930,
    contextUpdate: "Inspected Freight line: ₹500 surcharge",
  },
  {
    id: "turn-04",
    speaker: "Maya · AP Operations" as const,
    role: "advisor" as const,
    text: "Yes, there's a ₹500 freight surcharge that isn't on the purchase order. Under Invoice matching v3.2, freight variances require approval before ledger posting.",
    audioUrl: "/audio/drive-voice/turn-04.mp3",
    durationMs: 11153,
    contextUpdate: "Applied Rule 4.3 · L2 review required",
  },
  {
    id: "turn-05",
    speaker: "Rohan · Supplier Desk" as const,
    role: "caller" as const,
    text: "Got it, we uploaded the carrier receipt GRN-408 this morning. Can I send it to the controller queue?",
    audioUrl: "/audio/drive-voice/turn-05.mp3",
    durationMs: 8286,
    contextUpdate: "Linked attachment GRN-408 · Signed proof",
  },
  {
    id: "turn-06",
    speaker: "Maya · AP Operations" as const,
    role: "advisor" as const,
    text: "Already queued with GRN-408 attached. The ERP journal update holds safely until sign-off is recorded.",
    audioUrl: "/audio/drive-voice/turn-06.mp3",
    durationMs: 8210,
    contextUpdate: "Journal holds cleanly for L2 Controller approval",
  },
] as const;

let running = 0;
const VOICE_TURNS: VoiceTurn[] = RAW_VOICE_TURNS.map((t) => {
  const item: VoiceTurn = { ...t, startMs: running };
  running += t.durationMs;
  return item;
});
const TOTAL_VOICE_MS = running;

const WAVE_BARS = [
  0.42, 0.78, 0.56, 0.89, 0.34, 0.67, 0.94, 0.48, 0.72, 0.81, 0.39, 0.64,
  0.91, 0.52, 0.75, 0.46, 0.84, 0.59, 0.36, 0.77, 0.95, 0.61, 0.49, 0.82,
  0.68, 0.41, 0.73, 0.88, 0.55, 0.69, 0.44, 0.76,
];

function formatMs(ms: number) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

export function DriveMultimodalStudio() {
  const [mode, setMode] = useState<ModeId>("applications");
  const prefersReduced = useReducedMotion() ?? false;

  // Interactive mode states
  const [docPage, setDocPage] = useState<1 | 2>(1);
  const [replyApproved, setReplyApproved] = useState(false);

  // Voice Console state (real neural audio files + Web Audio / timeline fallback)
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
    a.play().catch(() => {
      // Headless or policy-restricted autoplay gracefully advances timeline visually
    });
  }, [playing, activeTurnIndex, currentTurn, muted]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  const handleSelectTurn = (t: VoiceTurn) => {
    setTimeMs(t.startMs);
    loadedUrlRef.current = "";
    if (!playing) setPlaying(true);
  };

  return (
    <section className="ek-band-forest" aria-labelledby="drive-multimodal-heading">
      <div className="ed-wrap" style={{ display: "grid", gap: "1.75rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
          <div style={{ maxWidth: "44rem" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#98C8B8" }}>
              MULTIMODAL EXECUTION STUDIO
            </span>
            <h2 id="drive-multimodal-heading" style={{ marginTop: "0.35rem", marginBottom: "0.45rem" }}>
              Built for every surface where enterprise work moves.
            </h2>
            <p style={{ margin: 0, maxWidth: "56ch" }}>
              Switch execution modes below to watch the same INV-4082 reconciliation run across ERP UI, structured APIs, document viewers, voice dialogues and human-assisted desks.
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

        {/* Full-Width Interactive Stage */}
        <div
          style={{
            background: "#FFFFFF",
            color: "#0D2622",
            borderRadius: 12,
            border: "1px solid #2A574D",
            boxShadow: "0 30px 70px rgba(3, 12, 10, 0.52)",
            overflow: "hidden",
            minHeight: 440,
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
              style={{ padding: "clamp(1.1rem, 2.5vw, 1.75rem)" }}
            >
              {/* MODE 1: APPLICATIONS */}
              {mode === "applications" && (
                <div style={{ display: "grid", gap: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                    <strong style={{ fontSize: "1.05rem", color: "#0D2622" }}>
                      Enterprise Application Window · SAP / ERP Voucher Staging
                    </strong>
                    <span style={{ fontSize: "0.8rem", color: "#0B6158", fontWeight: 650 }}>
                      Driven step-by-step against Invoice matching v3.2
                    </span>
                  </div>
                  <div
                    style={{
                      position: "relative",
                      borderRadius: 10,
                      border: "1px solid #C5D4CC",
                      background: "#FAFBF9",
                      padding: "1.1rem",
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                      gap: "1rem",
                    }}
                  >
                    <div style={{ padding: "0.85rem", borderRadius: 8, background: "#FFFFFF", border: "1px solid #DCE4DE", display: "grid", gap: "0.45rem" }}>
                      <strong style={{ fontSize: "0.82rem", color: "#45584F" }}>1 · Open PO record</strong>
                      <strong style={{ fontSize: "0.95rem", color: "#0D2622" }}>Purchase Order #PO-8841</strong>
                      <div style={{ fontSize: "0.8rem", color: "#45584F" }}>Vendor: Northstar Logistics Pvt. Ltd.</div>
                      <div style={{ fontSize: "0.8rem", color: "#0B6158", fontWeight: 650 }}>Approved subtotal: ₹48,000</div>
                    </div>

                    <div style={{ padding: "0.85rem", borderRadius: 8, background: "#FFFFFF", border: "1.5px solid #0B6158", display: "grid", gap: "0.45rem" }}>
                      <strong style={{ fontSize: "0.82rem", color: "#0B6158" }}>2 · Reconcile voucher lines</strong>
                      <div style={{ fontSize: "0.84rem", color: "#0D2622" }}>Transportation: ₹48,000 → ✓ Match</div>
                      <div style={{ fontSize: "0.84rem", color: "#7D4B10", fontWeight: 650 }}>Freight surcharge: ₹500 → ▲ Held</div>
                    </div>

                    <div style={{ padding: "0.85rem", borderRadius: 8, background: "#0D2622", color: "#FFFFFF", display: "grid", gap: "0.45rem" }}>
                      <strong style={{ fontSize: "0.82rem", color: "#8FE2C4" }}>3 · Stage ledger action</strong>
                      <div style={{ fontSize: "0.84rem" }}>Draft GL Journal Entry #JE-4082</div>
                      <div style={{ fontSize: "0.78rem", color: "#B9DCCE" }}>Blocked at Controller review gate until L2 sign-off</div>
                    </div>

                    <motion.div
                      aria-hidden="true"
                      animate={prefersReduced ? {} : { x: [20, 290, 560], y: [26, 48, 36] }}
                      transition={{ duration: 4.5, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        pointerEvents: "none",
                        color: "#0D2622",
                        background: "#FFFFFF",
                        borderRadius: 999,
                        padding: 4,
                        boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
                      }}
                    >
                      <MousePointer2 size={16} />
                    </motion.div>
                  </div>
                </div>
              )}

              {/* MODE 2: APIS */}
              {mode === "apis" && (
                <div style={{ display: "grid", gap: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "1.05rem", color: "#0D2622" }}>Structured API Validation &amp; Field Mapping</strong>
                    <span style={{ fontFamily: "monospace", fontSize: "0.8rem", color: "#0B6158", fontWeight: 700 }}>
                      POST /api/v2/reconciliation/evaluate
                    </span>
                  </div>
                  <div className="pd-three-pane">
                    <div style={{ background: "#0D2622", color: "#E4EFEA", borderRadius: 9, padding: "0.95rem", fontFamily: "ui-monospace, Menlo, monospace", fontSize: "0.76rem", lineHeight: 1.5 }}>
                      <div style={{ color: "#8FE2C4", marginBottom: "0.4rem", fontWeight: 700 }}>Request payload</div>
                      <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{`{\n  "invoiceId": "INV-4082",\n  "poRef": "PO-8841",\n  "baseAmountInr": 48000,\n  "freightSurchargeInr": 500,\n  "receiptId": "GRN-408"\n}`}</pre>
                    </div>
                    <div style={{ background: "#FAFBF9", border: "1px solid #C5D4CC", borderRadius: 9, padding: "0.95rem", display: "grid", gap: "0.45rem", alignContent: "start" }}>
                      <strong style={{ fontSize: "0.84rem", color: "#0D2622" }}>Schema &amp; policy checks</strong>
                      {[
                        ["vendorGstin", "Verified", true],
                        ["baseAmountInr === poTotal", "Pass (0.0%)", true],
                        ["freightVariancePct <= 0.02", "Hold (unlisted)", false],
                      ].map(([field, res, ok]) => (
                        <div key={String(field)} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", padding: "0.35rem 0.5rem", borderRadius: 6, background: "#FFFFFF", border: "1px solid #DCE4DE" }}>
                          <code>{field}</code>
                          <strong style={{ color: ok ? "#0B6158" : "#7D4B10" }}>{res}</strong>
                        </div>
                      ))}
                    </div>
                    <div style={{ background: "#0A1E1B", color: "#FFFFFF", borderRadius: 9, padding: "0.95rem", fontFamily: "ui-monospace, Menlo, monospace", fontSize: "0.76rem", lineHeight: 1.5 }}>
                      <div style={{ color: "#F5C97B", marginBottom: "0.4rem", fontWeight: 700 }}>202 Accepted · Review Gate</div>
                      <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{`{\n  "status": "HOLD_L2_APPROVAL",\n  "ruleVersion": "v3.2",\n  "approverRole": "OperationsLead",\n  "ledgerWrite": "DEFERRED"\n}`}</pre>
                    </div>
                  </div>
                </div>
              )}

              {/* MODE 3: DOCUMENTS */}
              {mode === "documents" && (
                <div style={{ display: "grid", gap: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                    <strong style={{ fontSize: "1.05rem", color: "#0D2622" }}>Multi-Page Document Viewer &amp; Extraction</strong>
                    <div style={{ display: "flex", gap: "0.4rem" }}>
                      {[1, 2].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setDocPage(p as 1 | 2)}
                          style={{
                            minHeight: 36,
                            padding: "0.3rem 0.75rem",
                            borderRadius: 6,
                            border: `1px solid ${docPage === p ? "#0B6158" : "#C5D4CC"}`,
                            background: docPage === p ? "#0D2622" : "#FFFFFF",
                            color: docPage === p ? "#FFFFFF" : "#0D2622",
                            fontSize: "0.8rem",
                            fontWeight: 620,
                            cursor: "pointer",
                          }}
                        >
                          Page {p}: {p === 1 ? "Invoice INV-4082" : "Receipt GRN-408"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="ek-split-2" style={{ gap: "1rem", alignItems: "stretch" }}>
                    <div style={{ padding: "1rem", borderRadius: 9, border: "1px solid #BFD0C6", background: "#FCFDFC", display: "grid", gap: "0.55rem" }}>
                      {docPage === 1 ? (
                        <>
                          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: "0.9rem" }}>
                            <span>TAX INVOICE #INV-4082</span>
                            <span>Mar 5, 2025</span>
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "#45584F" }}>
                            Supplier: <mark style={{ background: "#E5F3ED", paddingInline: 3 }}>Northstar Logistics Pvt. Ltd.</mark> · PO: <mark style={{ background: "#E5F3ED", paddingInline: 3 }}>PO-8841</mark>
                          </div>
                          <div style={{ fontSize: "0.82rem", padding: "0.5rem", borderRadius: 6, background: "#FDF4E4", border: "1px dashed #C57E22" }}>
                            Extracted Variance Line: <b>Freight surcharge · ₹500</b> (outside PO schedule)
                          </div>
                        </>
                      ) : (
                        <>
                          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: "0.9rem" }}>
                            <span>CARRIER RECEIPT #GRN-408</span>
                            <span>Signed delivery</span>
                          </div>
                          <div style={{ fontSize: "0.8rem", color: "#45584F" }}>
                            Dock stamp confirms priority cold-chain carrier transit surcharge ₹500 aligned to dispatch manifest.
                          </div>
                          <div style={{ fontSize: "0.82rem", padding: "0.5rem", borderRadius: 6, background: "#EAF4EF", border: "1px solid #0B6158", color: "#0D2622" }}>
                            Supporting receipt extracted and linked to L2 review dossier.
                          </div>
                        </>
                      )}
                    </div>

                    <div style={{ padding: "1rem", borderRadius: 9, border: "1px solid #DCE4DE", background: "#FAFBF9", display: "grid", gap: "0.45rem" }}>
                      <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>Structured Enterprise Record</strong>
                      {[
                        ["Document source", docPage === 1 ? "INV-4082 (Page 1)" : "GRN-408 (Page 2)"],
                        ["Matched PO line", "₹48,000 · 0.0% delta"],
                        ["Surcharge evidence", "₹500 carrier addendum verified on GRN-408"],
                        ["Control disposition", "Hold for named L2 Operations Lead approval"],
                      ].map(([k, v]) => (
                        <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", paddingBlock: "0.28rem", borderBottom: "1px solid #E5ECE8" }}>
                          <span style={{ color: "#45584F" }}>{k}</span>
                          <strong style={{ color: "#0D2622" }}>{v}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* MODE 4: VOICE (Real neural-generated spoken audio console) */}
              {mode === "voice" && (
                <div className="pd-split-sidebar">
                  <div style={{ padding: "1rem", borderRadius: 10, background: "#0D2622", color: "#FFFFFF", display: "grid", gap: "0.85rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "0.95rem", color: "#FFFFFF" }}>Drive Voice Inquiry Console</strong>
                      <span style={{ fontSize: "0.74rem", color: "#8FE2C4" }}>
                        {formatMs(timeMs)} / {formatMs(TOTAL_VOICE_MS)}
                      </span>
                    </div>

                    {/* 32-Bar Audio-Reactive Waveform */}
                    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 64, paddingInline: 2 }} aria-hidden="true">
                      {WAVE_BARS.map((amp, i) => {
                        const pct = (i / WAVE_BARS.length) * 100;
                        const activePct = (timeMs / Math.max(1, TOTAL_VOICE_MS)) * 100;
                        const lit = pct <= activePct;
                        const h = Math.round(14 + amp * (playing ? 46 : 36));
                        return (
                          <span
                            key={i}
                            style={{
                              flex: 1,
                              height: h,
                              borderRadius: 2,
                              background: lit ? "#8FE2C4" : "rgba(185, 220, 206, 0.25)",
                              transition: "height 160ms ease, background 160ms ease",
                            }}
                          />
                        );
                      })}
                    </div>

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
                            minHeight: 40,
                            padding: "0.4rem 0.9rem",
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
                            minHeight: 40,
                            padding: "0.4rem 0.65rem",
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
                          minHeight: 40,
                          minWidth: 40,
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

                  {/* Synchronized Transcript + Live Context Panel */}
                  <div style={{ display: "grid", gap: "0.75rem" }}>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.45rem",
                        maxHeight: 245,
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
                              padding: "0.62rem 0.8rem",
                              borderRadius: 8,
                              border: `1.5px solid ${isActive ? "#0B6158" : "#DCE4DE"}`,
                              background: isActive ? "#ECF5F1" : "#FAFBF9",
                              cursor: "pointer",
                              display: "grid",
                              gap: "0.2rem",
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

                    <div style={{ padding: "0.65rem 0.85rem", borderRadius: 8, background: "#0D2622", color: "#8FE2C4", fontSize: "0.8125rem", fontWeight: 600 }}>
                      Synchronized retrieval: {currentTurn.contextUpdate}
                    </div>
                  </div>
                </div>
              )}

              {/* MODE 5: HUMAN + AI */}
              {mode === "human-ai" && (
                <div style={{ display: "grid", gap: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                    <strong style={{ fontSize: "1.05rem", color: "#0D2622" }}>
                      Employee Desk · Real-Time Guidance &amp; Communication Assistance
                    </strong>
                    <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                      <span style={{ padding: "0.22rem 0.55rem", borderRadius: 999, background: "#E5F3ED", color: "#0B6158", fontSize: "0.74rem", fontWeight: 650 }}>
                        Capability · Accent adaptation
                      </span>
                      <span style={{ padding: "0.22rem 0.55rem", borderRadius: 999, background: "#E5F3ED", color: "#0B6158", fontSize: "0.74rem", fontWeight: 650 }}>
                        Capability · Speech enhancement
                      </span>
                    </div>
                  </div>

                  <div className="ek-split-2" style={{ gap: "1rem" }}>
                    <div style={{ padding: "0.95rem", borderRadius: 9, border: "1px solid #C5D4CC", background: "#FAFBF9", display: "grid", gap: "0.55rem" }}>
                      <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>Active Case · Northstar Freight Exception</strong>
                      <div style={{ fontSize: "0.8125rem", color: "#45584F", lineHeight: 1.45 }}>
                        Example scenario only — Drive surfaces policy §4.3 beside the operator workspace so every response matches company tolerance rules cleanly.
                      </div>
                      <div style={{ padding: "0.65rem", borderRadius: 7, background: "#FFFFFF", border: "1px solid #DCE4DE", fontSize: "0.8rem" }}>
                        <b>Applied citation:</b> GRN-408 attached · ₹500 freight requires Controller review prior to Friday close.
                      </div>
                    </div>

                    <div style={{ padding: "0.95rem", borderRadius: 9, border: "1.5px solid #0B6158", background: "#ECF5F1", display: "grid", gap: "0.6rem" }}>
                      <strong style={{ fontSize: "0.875rem", color: "#0D2622" }}>Prepared Supplier Response Draft</strong>
                      <p style={{ margin: 0, fontSize: "0.82rem", color: "#102F29", lineHeight: 1.45 }}>
                        “PO-8841 matches the ₹48,000 base total cleanly. Carrier receipt GRN-408 is linked to the ₹500 freight line and queued for Operations Lead approval today.”
                      </p>
                      <button
                        type="button"
                        onClick={() => setReplyApproved((v) => !v)}
                        style={{
                          minHeight: 40,
                          width: "fit-content",
                          padding: "0.42rem 0.9rem",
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
                        <span>{replyApproved ? "Draft approved by operator ✓" : "Approve & send response"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
