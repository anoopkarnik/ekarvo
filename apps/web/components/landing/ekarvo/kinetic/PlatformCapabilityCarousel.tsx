"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldAlert } from "lucide-react";
import { Waveform } from "./ProductPrimitives";

type ChapterKey =
  | "connectivity"
  | "voice"
  | "communication"
  | "document"
  | "expertise"
  | "assurance";

const CHAPTERS: readonly {
  id: ChapterKey;
  label: string;
  headline: string;
  copy: string;
}[] = [
  {
    id: "connectivity",
    label: "Connectivity",
    headline: "Work with the systems you already use.",
    copy: "Exchange structured fields safely between existing ERPs, claims portals and billing ledgers without replacing core systems.",
  },
  {
    id: "voice",
    label: "Voice",
    headline: "Intelligence, in conversation.",
    copy: "Inspect live operational questions alongside enterprise context and surface recommended next actions cleanly.",
  },
  {
    id: "communication",
    label: "Communication assistance",
    headline: "Give every conversation the support it needs.",
    copy: "Assist operators with relevant SOP policies, customer context and clear speech pacing while people stay in full command.",
  },
  {
    id: "document",
    label: "Document intelligence",
    headline: "Turn information into usable context.",
    copy: "Extract key line schedules, identifiers and compliance clauses from unstructured business documents into structured records.",
  },
  {
    id: "expertise",
    label: "Enterprise expertise",
    headline: "Make business knowledge reusable.",
    copy: "Capture reviewed operating procedures once and apply them consistently across workflows, staff coaching and checks.",
  },
  {
    id: "assurance",
    label: "Outcome assurance",
    headline: "Connect actions to accepted results.",
    copy: "Match every completed task against original business rules and leave unverified attempts visibly open until confirmed.",
  },
] as const;

export function PlatformCapabilityCarousel() {
  const [idx, setIdx] = useState(0);
  const [speechRate, setSpeechRate] = useState("Clear standard pace");
  const touchStart = useRef<number | null>(null);
  const current = CHAPTERS[idx]!;

  const go = (nextIdx: number) => {
    const wrapped = (nextIdx + CHAPTERS.length) % CHAPTERS.length;
    setIdx(wrapped);
  };

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      {/* Six top text selectors + outer arrows */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.85rem" }}>
        <div role="tablist" aria-label="Platform capabilities" style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
          {CHAPTERS.map((ch, i) => (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={i === idx}
              className="ek-seg-btn"
              onClick={() => setIdx(i)}
            >
              {ch.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ fontSize: "0.8125rem", color: "#B9DCCE", fontVariantNumeric: "tabular-nums" }}>
            {idx + 1} / {CHAPTERS.length}
          </span>
          <button
            type="button"
            aria-label="Previous capability"
            onClick={() => go(idx - 1)}
            className="ek-seg-btn"
            style={{ minWidth: 44, paddingInline: "0.65rem" }}
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next capability"
            onClick={() => go(idx + 1)}
            className="ek-seg-btn"
            style={{ minWidth: 44, paddingInline: "0.65rem" }}
          >
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Desktop 1,280 x ~500 Exhibition Stage (Left 320px Copy | Right ~900px Distinct Visual Experience) */}
      <div
        key={current.id}
        onTouchStart={(e) => {
          touchStart.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStart.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
          if (dx < -40) go(idx + 1);
          else if (dx > 40) go(idx - 1);
          touchStart.current = null;
        }}
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(250px, 320px) minmax(0, 1fr)",
          gap: "clamp(1.75rem, 3.5vw, 3.25rem)",
          alignItems: "center",
          minHeight: 420,
          animation: "ek-pulse-slide-in 400ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="ek-split-exhibit"
      >
        <div style={{ display: "grid", gap: "0.85rem", alignContent: "start" }}>
          <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#B9DCCE" }}>
            {current.label}
          </span>
          <h2 style={{ margin: 0, color: "#FFFFFF", fontSize: "clamp(1.85rem, 2.8vw, 2.5rem)" }}>
            {current.headline}
          </h2>
          <p style={{ margin: 0, color: "#CBE0D6", fontSize: "1.0625rem" }}>
            {current.copy}
          </p>
        </div>

        {/* Distinct Visual Composition per Chapter */}
        <div
          style={{
            background: "#FFFFFF",
            color: "#102F29",
            borderRadius: 11,
            border: "1px solid #355C53",
            padding: "1.35rem",
            minHeight: 370,
            display: "grid",
            alignContent: "center",
          }}
        >
          {current.id === "connectivity" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: "1rem", alignItems: "center" }} className="ek-split-2">
              <div style={{ padding: "1rem", borderRadius: 8, background: "#F6F8F7", border: "1px solid #CFD9D3", display: "grid", gap: "0.45rem" }}>
                <strong style={{ color: "#176B61", fontSize: "0.8125rem" }}>Source System · ERP Ledger</strong>
                <div style={{ fontSize: "0.875rem", fontWeight: 650 }}>PO #PO-8841</div>
                <div style={{ fontSize: "0.8125rem", color: "#52645A" }}>Amount: ₹1,42,500 · Qty: 120</div>
              </div>
              <div style={{ textAlign: "center", padding: "0.45rem 0.7rem", borderRadius: 999, background: "#EAF4EF", color: "#102F29", fontSize: "0.8125rem", fontWeight: 700 }}>
                Authorized transfer &rarr;
              </div>
              <div style={{ padding: "1rem", borderRadius: 8, background: "#0D2622", color: "#F3F1EB", display: "grid", gap: "0.45rem" }}>
                <strong style={{ color: "#B9DCCE", fontSize: "0.8125rem" }}>Destination · Reconciliation Record</strong>
                <div style={{ fontSize: "0.875rem", fontWeight: 650 }}>Matched voucher #REC-408</div>
                <div style={{ fontSize: "0.8125rem", color: "#CBE0D6" }}>Tax &amp; PO fields verified</div>
              </div>
            </div>
          )}

          {current.id === "voice" && (
            <div style={{ display: "grid", gap: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.75rem 1rem", borderRadius: 8, background: "#0D2622", color: "#FFFFFF" }}>
                <strong style={{ fontSize: "0.875rem", color: "#B9DCCE" }}>Conversation Waveform</strong>
                <Waveform active barCount={24} height={28} dark />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="ek-split-2">
                <div style={{ padding: "0.9rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF", fontSize: "0.875rem" }}>
                  <strong>Transcript</strong>
                  <p style={{ margin: "0.35rem 0 0", color: "#52645A" }}>“Do we have qualified staff for Wednesday’s 476 claims?” </p>
                </div>
                <div style={{ padding: "0.9rem", borderRadius: 8, background: "#EAF4EF", border: "1px solid #176B61", fontSize: "0.875rem" }}>
                  <strong>Proposed Next Action</strong>
                  <p style={{ margin: "0.35rem 0 0", color: "#102F29" }}>Stage +2 certified staff from Claims South (103.6% donor safe).</p>
                </div>
              </div>
            </div>
          )}

          {current.id === "communication" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="ek-split-2">
              <div style={{ padding: "1rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.5rem" }}>
                <strong style={{ fontSize: "0.875rem", color: "#176B61" }}>Customer Conversation</strong>
                <p style={{ margin: 0, fontSize: "0.875rem", color: "#102F29" }}>“We saw two duplicate support charges on September’s invoice.”</p>
                <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>Verified operator controls response send</span>
              </div>
              <div style={{ padding: "1rem", borderRadius: 8, background: "#EAF4EF", border: "1px solid #176B61", display: "grid", gap: "0.55rem" }}>
                <strong style={{ fontSize: "0.875rem", color: "#102F29" }}>Operator Guidance &amp; Adaptation</strong>
                <div style={{ fontSize: "0.8125rem", color: "#102F29" }}>Suggested note: Cite ₹4,200 duplicate entry under Tier-2 rule.</div>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  {["Clear standard pace", "Structured summary"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className="ek-seg-btn ek-seg-btn--light"
                      style={{ minHeight: 44, minWidth: 44, fontSize: "0.8125rem" }}
                      aria-pressed={speechRate === opt}
                      onClick={() => setSpeechRate(opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {current.id === "document" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="ek-split-2">
              <div style={{ padding: "1rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #CFD9D3", display: "grid", gap: "0.45rem", fontSize: "0.875rem" }}>
                <strong>Source Document · INV-4082.pdf</strong>
                <div style={{ borderBottom: "2px solid #176B61", paddingBottom: 3 }}>Supplier: Apex Logistics Ltd.</div>
                <div style={{ borderBottom: "2px solid #4869BB", paddingBottom: 3 }}>Base Lines: 120 units @ ₹1,187.50</div>
                <div style={{ borderBottom: "2px solid #BD9254", paddingBottom: 3 }}>Freight Surcharge: ₹3,990 (+2.8%)</div>
              </div>
              <div style={{ padding: "1rem", borderRadius: 8, background: "#0D2622", color: "#F3F1EB", display: "grid", gap: "0.45rem", fontSize: "0.875rem" }}>
                <strong style={{ color: "#B9DCCE" }}>Structured Business Record</strong>
                <div>vendor_name: “Apex Logistics Ltd.”</div>
                <div>po_reference: “PO-8841”</div>
                <div style={{ color: "#F2D5A9" }}>freight_delta: “+2.8% (Review required)”</div>
              </div>
            </div>
          )}

          {current.id === "expertise" && (
            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div style={{ padding: "0.85rem 1rem", borderRadius: 8, background: "#EAF4EF", border: "1px solid #176B61" }}>
                <strong style={{ color: "#102F29" }}>Drive Expertise · Three-Way PO Validation v2.4</strong>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.75rem" }} className="ek-split-2">
                {["AP Month-End Close", "Vendor Dispute Desk", "Staff Onboarding Cohort"].map((wf) => (
                  <div key={wf} style={{ padding: "0.75rem", borderRadius: 7, background: "#F7F9F8", border: "1px solid #DCE5DF", fontSize: "0.8125rem" }}>
                    <strong style={{ display: "block", color: "#102F29" }}>{wf}</strong>
                    <span style={{ color: "#176B61" }}>Synced to Rule v2.4</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {current.id === "assurance" && (
            <div style={{ display: "grid", gap: "0.85rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem" }} className="ek-split-2">
                <div style={{ padding: "0.85rem", borderRadius: 7, background: "#F7F9F8", border: "1px solid #DCE5DF", fontSize: "0.8125rem" }}>
                  <strong>Business requirement</strong>
                  <p style={{ margin: "0.3rem 0 0", color: "#52645A" }}>Confirm destination receipt before queue close.</p>
                </div>
                <div style={{ padding: "0.85rem", borderRadius: 7, background: "#EAF4EF", border: "1px solid #176B61", fontSize: "0.8125rem" }}>
                  <CheckCircle2 size={15} color="#176B61" style={{ marginRight: 4, verticalAlign: "middle" }} />
                  <strong>Completion evidence</strong>
                  <p style={{ margin: "0.3rem 0 0", color: "#102F29" }}>17 / 18 items hold confirmed portal receipts.</p>
                </div>
                <div style={{ padding: "0.85rem", borderRadius: 7, background: "#F5EDE0", border: "1px solid #BD9254", fontSize: "0.8125rem" }}>
                  <ShieldAlert size={15} color="#7B5624" style={{ marginRight: 4, verticalAlign: "middle" }} />
                  <strong>Unresolved exception</strong>
                  <p style={{ margin: "0.3rem 0 0", color: "#7B5624" }}>Item #14 held open cleanly without receipt.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
