"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Mic, Volume2, VolumeX } from "lucide-react";
import { Waveform } from "./ProductPrimitives";

type QuestionPreset = {
  id: string;
  chip: string;
  question: string;
  answer: string;
  constraint: string;
  assumptions: readonly string[];
  queues: readonly { name: string; status: string; load: string }[];
  chartTitle: string;
  bars: readonly { label: string; baseline: number; proposed: number }[];
  actionLabel: string;
};

const QUESTIONS: readonly QuestionPreset[] = [
  {
    id: "work",
    chip: "Can we accept more work?",
    question: "Can we accept additional work next week?",
    answer:
      "Yes — redeploying two certified operators plus one overtime hour adds 476 capacity units while keeping Claims Intake South at 909 units (above its 877-unit minimum).",
    constraint: "Appeals Desk North hits its 16:00 cutoff first and stays excluded from transfers.",
    assumptions: ["Transfer limit: 102% min donor coverage", "Certified SOP pool: Denial v2.3", "Estimated move cost: ₹2.8L"],
    queues: [
      { name: "Denial Follow-up", status: "Accepts +476 u batch", load: "155 u residual" },
      { name: "Claims Intake South", status: "Protected donor", load: "103.6% headroom" },
    ],
    chartTitle: "Demand vs. capacity comparison (units)",
    bars: [
      { label: "Base staff", baseline: 340, proposed: 340 },
      { label: "Flex transfer", baseline: 0, proposed: 318 },
      { label: "Targeted OT", baseline: 0, proposed: 158 },
      { label: "Residual gap", baseline: 631, proposed: 155 },
    ],
    actionLabel: "Stage proposal",
  },
  {
    id: "falling-behind",
    chip: "Where are we falling behind?",
    question: "Where are we falling behind?",
    answer:
      "Wednesday Denial Follow-up arrival spikes +280 units above planned staffing while two operators are shadowed on updated payer CARC codes.",
    constraint: "Without reallocation, Wednesday backlog crosses the 17:00 filing window by 142 claims.",
    assumptions: ["Queue SLA cutoff: 17:00 IST", "Shadowing cohort impact: −12% handle velocity", "Sample QA floor: 97.5%"],
    queues: [
      { name: "Denial Follow-up (Wed)", status: "At risk", load: "+280 u spike" },
      { name: "Appeals Desk North", status: "On pace", load: "99.1% SLA" },
    ],
    chartTitle: "Queue gap exposure across shifts (units)",
    bars: [
      { label: "Mon", baseline: 40, proposed: 18 },
      { label: "Tue", baseline: 60, proposed: 22 },
      { label: "Wed peak", baseline: 280, proposed: 68 },
      { label: "Thu", baseline: 120, proposed: 47 },
    ],
    actionLabel: "Stage recovery",
  },
  {
    id: "contribution",
    chip: "What is affecting contribution?",
    question: "What is affecting contribution?",
    answer:
      "Lowering operating cost from 75 to 65 units adds +40% contribution on fixed-revenue retainers (25 -> 35), but reduces contribution on FTE-billed engagements if billed hours fall.",
    constraint: "Requires aligning renewal structure alongside automation on Volume-FTE schedules.",
    assumptions: ["Baseline margin: 25 units / 100 revenue", "Cost post-efficiency: 65 units", "Retainer vs FTE contract split"],
    queues: [
      { name: "Outcome Retainer A", status: "Contribution +40%", load: "25 -> 35 u" },
      { name: "Staffing Billed Account C", status: "Margin pressure −40%", load: "25 -> 15 u" },
    ],
    chartTitle: "Commercial contribution under both models (units)",
    bars: [
      { label: "Baseline", baseline: 25, proposed: 25 },
      { label: "Staffing billed", baseline: 25, proposed: 15 },
      { label: "Fixed revenue", baseline: 25, proposed: 35 },
    ],
    actionLabel: "Compare terms",
  },
] as const;

export function MultimodalWorkspace({
  showHeader = true,
}: {
  showHeader?: boolean;
  forcedReducedMotion?: boolean;
  forcedStage?: number;
}) {
  const [selectedId, setSelectedId] = useState<string>(QUESTIONS[0]!.id);
  const [staged, setStaged] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [phase, setPhase] = useState(0);
  const timerRef = useRef<number | null>(null);
  const [speechAvailable, setSpeechAvailable] = useState(false);

  const current = QUESTIONS.find((q) => q.id === selectedId) ?? QUESTIONS[0]!;

  useEffect(() => {
    setSpeechAvailable("speechSynthesis" in window);
  }, []);

  useEffect(() => {
    if (!speaking) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
      return;
    }
    timerRef.current = window.setInterval(() => {
      setPhase((p) => p + 0.45);
    }, 90);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [speaking]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const selectQuestion = (id: string) => {
    if (speechAvailable && speaking) window.speechSynthesis.cancel();
    setSpeaking(false);
    setStaged(false);
    setSelectedId(id);
  };

  const toggleVoice = () => {
    if (speaking) {
      if (speechAvailable) window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    if (speechAvailable) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(`${current.question} ${current.answer}`);
      u.rate = 1.02;
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
    } else {
      window.setTimeout(() => setSpeaking(false), 3200);
    }
  };

  const maxBar = Math.max(...current.bars.flatMap((b) => [b.baseline, b.proposed]), 1);

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      {showHeader && (
        <div style={{ display: "grid", gap: "0.75rem" }}>
          <h2 style={{ margin: 0 }}>Ask your operation a question.</h2>
          <p style={{ margin: 0, color: "#52645A", maxWidth: "46ch" }}>
            Understand what is happening, explore the available options and decide what to do next.
          </p>
          <div className="ek-seg-group" role="group" aria-label="Example operational questions">
            {QUESTIONS.map((q) => (
              <button
                key={q.id}
                type="button"
                className="ek-seg-btn ek-seg-btn--light"
                aria-pressed={q.id === current.id}
                onClick={() => selectQuestion(q.id)}
              >
                {q.chip}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Unified 1,140 x 470 Single Application Window */}
      <div
        style={{
          maxWidth: 1140,
          width: "100%",
          minHeight: 470,
          marginInline: "auto",
          background: "#FFFFFF",
          border: "1px solid #CFD9D3",
          borderRadius: 11,
          boxShadow: "0 24px 60px rgba(16, 47, 41, 0.08)",
          overflow: "hidden",
          display: "grid",
          gridTemplateColumns: "minmax(280px, 390px) minmax(0, 1fr)",
        }}
        className="ek-drive-grid"
        aria-label="Unified Pulse conversational intelligence workspace"
      >
        {/* Left Region (~390px): Conversation History & Composer */}
        <div
          style={{
            background: "#F7F9F8",
            borderRight: "1px solid #DFE7E1",
            padding: "1.15rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.9rem",
          }}
        >
          <div style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#176B61" }}>
            Operating Assistant · Conversation
          </div>

          <div
            style={{
              padding: "0.8rem 0.9rem",
              borderRadius: 8,
              background: "#102F29",
              color: "#FFFFFF",
              fontSize: "0.9375rem",
              fontWeight: 550,
            }}
          >
            {current.question}
          </div>

          <div
            aria-live="polite"
            style={{
              padding: "0.9rem",
              borderRadius: 8,
              background: "#FFFFFF",
              border: "1px solid #DCE5DF",
              fontSize: "0.875rem",
              color: "#102F29",
              lineHeight: 1.5,
            }}
          >
            {current.answer}
            <div style={{ marginTop: "0.55rem", fontSize: "0.8125rem", color: "#52645A", fontWeight: 600 }}>
              {current.constraint}
            </div>
          </div>

          {/* Composer + Voice Playback Strip */}
          <div
            style={{
              marginTop: "auto",
              padding: "0.6rem 0.75rem",
              borderRadius: 8,
              background: "#FFFFFF",
              border: "1px solid #CFD9D3",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.65rem",
            }}
          >
            <Waveform active={speaking} phase={phase} barCount={16} height={24} />
            <button
              type="button"
              onClick={toggleVoice}
              aria-label={speaking ? "Stop example speech playback" : "Play guided voice example"}
              style={{
                minHeight: 44,
                minWidth: 44,
                padding: "0.45rem 0.85rem",
                borderRadius: 999,
                border: "1px solid #C6D4CC",
                background: speaking ? "#102F29" : "#F5F8F6",
                color: speaking ? "#FFFFFF" : "#102F29",
                fontSize: "0.8125rem",
                fontWeight: 650,
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                cursor: "pointer",
              }}
            >
              {speaking ? <VolumeX size={14} aria-hidden="true" /> : <Mic size={14} aria-hidden="true" />}
              {speaking ? "Stop" : "Guided example"}
            </button>
          </div>
          {!speechAvailable && (
            <span style={{ fontSize: "0.75rem", color: "#52645A" }}>
              <Volume2 size={12} aria-hidden="true" style={{ verticalAlign: "middle", marginRight: 4 }} />
              Visual walkthrough active (browser speech unavailable)
            </span>
          )}
        </div>

        {/* Right Region (~750px): Live Operational Analysis Surface */}
        <div style={{ padding: "1.25rem 1.35rem", display: "grid", gap: "1rem", alignContent: "start" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
            <strong style={{ fontSize: "0.9375rem", color: "#102F29" }}>{current.chartTitle}</strong>
            <button
              type="button"
              className="ek-seg-btn ek-seg-btn--light"
              aria-pressed={staged}
              onClick={() => setStaged((v) => !v)}
            >
              {staged ? (
                <>
                  <CheckCircle2 size={15} color="#176B61" aria-hidden="true" /> Staged for approval
                </>
              ) : (
                current.actionLabel
              )}
            </button>
          </div>

          {/* Demand & Capacity Bars */}
          <div style={{ display: "grid", gap: "0.65rem", padding: "0.85rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DFE7E1" }}>
            {current.bars.map((bar) => (
              <div key={bar.label} style={{ display: "grid", gridTemplateColumns: "minmax(0, 105px) 1fr 48px", gap: "0.65rem", alignItems: "center", fontSize: "0.8125rem" }}>
                <span style={{ color: "#102F29", fontWeight: 600 }}>{bar.label}</span>
                <div style={{ display: "grid", gap: 4 }}>
                  <div style={{ height: 8, borderRadius: 4, background: "#E1EAE4", overflow: "hidden" }}>
                    <div style={{ width: `${Math.round((bar.baseline / maxBar) * 100)}%`, height: "100%", background: "#89A397", transition: "width 350ms ease" }} />
                  </div>
                  <div style={{ height: 8, borderRadius: 4, background: "#E1EAE4", overflow: "hidden" }}>
                    <div style={{ width: `${Math.round((bar.proposed / maxBar) * 100)}%`, height: "100%", background: "#176B61", transition: "width 350ms ease" }} />
                  </div>
                </div>
                <span style={{ fontWeight: 700, color: "#102F29", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                  {bar.proposed}
                </span>
              </div>
            ))}
          </div>

          {/* Queue Breakdown + Operational Assumptions */}
          <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: "0.85rem" }} className="ek-split-2">
            <div style={{ display: "grid", gap: "0.45rem" }}>
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#52645A" }}>Work queue breakdown</span>
              {current.queues.map((q) => (
                <div key={q.name} style={{ display: "flex", justifyContent: "space-between", padding: "0.55rem 0.7rem", borderRadius: 6, background: "#F8FAF8", border: "1px solid #E1E8E3", fontSize: "0.8125rem" }}>
                  <div>
                    <strong style={{ display: "block", color: "#102F29" }}>{q.name}</strong>
                    <span style={{ color: "#52645A" }}>{q.status}</span>
                  </div>
                  <span style={{ color: "#176B61", fontWeight: 650 }}>{q.load}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "grid", gap: "0.45rem" }}>
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#52645A" }}>Operational assumptions</span>
              <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.8125rem", color: "#52645A", display: "grid", gap: "0.28rem" }}>
                {current.assumptions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
