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
    copy: "Exchange structured fields cleanly between core ERPs, claims portals and reconciliation ledgers without replacing existing software.",
  },
  {
    id: "voice",
    label: "Voice",
    headline: "Intelligence, in conversation.",
    copy: "Inspect live operational capacity alongside real enterprise records and stage governed next actions.",
  },
  {
    id: "communication",
    label: "Communication assistance",
    headline: "Give every conversation the support it needs.",
    copy: "Place policy rules, account context and communication suggestions beside customer conversations while operators control every response.",
  },
  {
    id: "document",
    label: "Document intelligence",
    headline: "Turn information into usable context.",
    copy: "Highlight and map key line items, quantities and exception charges directly from business documents into structured records.",
  },
  {
    id: "expertise",
    label: "Enterprise expertise",
    headline: "Make business knowledge reusable.",
    copy: "Apply a single reviewed policy module consistently across close operations, vendor audits and onboarding workflows.",
  },
  {
    id: "assurance",
    label: "Outcome assurance",
    headline: "Connect actions to accepted results.",
    copy: "Link every requirement and observed action to verifiable receipts, keeping unverified exceptions visibly open.",
  },
] as const;

export function PlatformCapabilityCarousel() {
  const [idx, setIdx] = useState(0);
  const [toneStyle, setToneStyle] = useState("Clear & factual");
  const touchStart = useRef<number | null>(null);
  const current = CHAPTERS[idx]!;

  const go = (nextIdx: number) => setIdx((nextIdx + CHAPTERS.length) % CHAPTERS.length);

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.85rem" }}>
        <div role="tablist" aria-label="Platform capabilities" style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
          {CHAPTERS.map((ch, i) => (
            <button key={ch.id} type="button" role="tab" aria-selected={i === idx} className="ek-seg-btn" onClick={() => setIdx(i)}>
              {ch.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ fontSize: "0.8125rem", color: "#B9DCCE", fontVariantNumeric: "tabular-nums" }}>{idx + 1} / {CHAPTERS.length}</span>
          <button type="button" aria-label="Previous capability" onClick={() => go(idx - 1)} className="ek-seg-btn" style={{ minWidth: 44, paddingInline: "0.65rem" }}>
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Next capability" onClick={() => go(idx + 1)} className="ek-seg-btn" style={{ minWidth: 44, paddingInline: "0.65rem" }}>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Stage 1280 x >=540 (Left 320px Copy | Right >=900 x 520 Visual Experience) */}
      <div
        key={current.id}
        onTouchStart={(e) => { touchStart.current = e.touches[0]?.clientX ?? null; }}
        onTouchEnd={(e) => {
          if (touchStart.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
          if (dx < -40) go(idx + 1);
          else if (dx > 40) go(idx - 1);
          touchStart.current = null;
        }}
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(250px, 310px) minmax(0, 1fr)",
          gap: "clamp(1.75rem, 3vw, 2.75rem)",
          alignItems: "center",
          minHeight: 540,
          animation: "ek-pulse-slide-in 400ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="ek-split-exhibit"
      >
        <div style={{ display: "grid", gap: "0.85rem", alignContent: "start" }}>
          <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#B9DCCE" }}>{current.label}</span>
          <h2 style={{ margin: 0, color: "#FFFFFF", fontSize: "clamp(1.85rem, 2.8vw, 2.5rem)" }}>{current.headline}</h2>
          <p style={{ margin: 0, color: "#CBE0D6", fontSize: "1.0625rem" }}>{current.copy}</p>
        </div>

        {/* >= 900 x 520 Multi-Surface Visual Region */}
        <div
          style={{
            background: "#FFFFFF",
            color: "#102F29",
            borderRadius: 11,
            border: "1px solid #355C53",
            padding: "1.5rem",
            minHeight: 520,
            display: "grid",
            alignContent: "center",
          }}
        >
          {current.id === "connectivity" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 1fr", gap: "0.85rem", alignItems: "center" }} className="ek-split-2">
              <div style={{ minHeight: 360, borderRadius: 9, border: "1px solid #CFD9D3", background: "#F8FAF9", overflow: "hidden", display: "grid", gridTemplateRows: "auto 1fr" }}>
                <div style={{ padding: "0.65rem 0.9rem", background: "#ECF3EE", borderBottom: "1px solid #DFE7E1", fontSize: "0.875rem", fontWeight: 700 }}>
                  ERP Ledger · PO #PO-8841
                </div>
                <div style={{ padding: "1rem", display: "grid", gap: "0.6rem", alignContent: "start", fontSize: "0.875rem" }}>
                  <div>Supplier: <strong>Apex Logistics Ltd.</strong></div>
                  <div>Ordered &amp; received: <strong>120 / 120 units</strong></div>
                  <div>Unit schedule: <strong>₹1,42,500 base</strong></div>
                  <div>Receipt ID: <strong>GRN-408 confirmed</strong></div>
                </div>
              </div>
              <div style={{ textAlign: "center", fontSize: "0.8125rem", fontWeight: 700, color: "#176B61" }}>
                INV-4082 &rarr;
              </div>
              <div style={{ minHeight: 360, borderRadius: 9, border: "1.5px solid #176B61", background: "#0D2622", color: "#FFFFFF", overflow: "hidden", display: "grid", gridTemplateRows: "auto 1fr" }}>
                <div style={{ padding: "0.65rem 0.9rem", background: "#143A32", borderBottom: "1px solid #244A42", fontSize: "0.875rem", fontWeight: 700, color: "#B9DCCE" }}>
                  Drive Reconciliation · #REC-408
                </div>
                <div style={{ padding: "1rem", display: "grid", gap: "0.6rem", alignContent: "start", fontSize: "0.875rem" }}>
                  <div>Quantity delta: <strong>0.0% matched</strong></div>
                  <div>Base subtotal: <strong>₹1,42,500 verified</strong></div>
                  <div style={{ color: "#F2D5A9" }}>Freight surcharge: <strong>+2.8% held</strong></div>
                  <div>Owner queue: <strong>Financial Controller</strong></div>
                </div>
              </div>
            </div>
          )}

          {current.id === "voice" && (
            <div style={{ display: "grid", gap: "1.15rem", minHeight: 420, alignContent: "space-between" }}>
              <div style={{ padding: "1rem 1.15rem", borderRadius: 9, background: "#0D2622", color: "#FFFFFF", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <strong style={{ color: "#B9DCCE", display: "block" }}>Conversation Stream</strong>
                  <span style={{ fontSize: "0.8125rem", color: "#CBE0D6" }}>Finance Controller Briefing · 01:42</span>
                </div>
                <Waveform active barCount={28} height={36} dark />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="ek-split-2">
                <div style={{ padding: "1rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.45rem" }}>
                  <strong>Transcript</strong>
                  <p style={{ margin: 0, color: "#52645A", fontSize: "0.875rem" }}>“What is delaying Northstar’s final two invoices in the month-end close batch?”</p>
                  <p style={{ margin: 0, color: "#102F29", fontSize: "0.875rem" }}>“118 of 120 cleared cleanly. INV-4082 carries a +2.8% freight surcharge requiring Controller sign-off.”</p>
                </div>
                <div style={{ padding: "1rem", borderRadius: 8, background: "#EAF4EF", border: "1.5px solid #176B61", display: "grid", gap: "0.5rem" }}>
                  <strong>Retrieved Context &amp; Proposed Action</strong>
                  <div style={{ fontSize: "0.875rem" }}>PO #PO-8841 matches ₹1,42,500 base schedule.</div>
                  <div style={{ fontSize: "0.875rem", fontWeight: 650, color: "#0E796E" }}>Proposed: Stage INV-4082 variance summary to Controller queue.</div>
                </div>
              </div>
            </div>
          )}

          {current.id === "communication" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.1rem", minHeight: 420 }} className="ek-split-2">
              <div style={{ padding: "1.1rem", borderRadius: 9, background: "#F7F9F8", border: "1px solid #CFD9D3", display: "grid", gap: "0.6rem", alignContent: "start" }}>
                <strong style={{ color: "#176B61" }}>Supplier &amp; Customer Conversation</strong>
                <div style={{ padding: "0.65rem", borderRadius: 6, background: "#FFFFFF", border: "1px solid #DFE7E1", fontSize: "0.875rem" }}>
                  “We attached courier proof for the ₹3,990 reroute charge on Invoice #INV-4082.”
                </div>
                <div style={{ fontSize: "0.8125rem", color: "#52645A" }}>Operator reviews message &amp; owns final send.</div>
              </div>
              <div style={{ padding: "1.1rem", borderRadius: 9, background: "#EAF4EF", border: "1.5px solid #176B61", display: "grid", gap: "0.75rem", alignContent: "space-between" }}>
                <div style={{ display: "grid", gap: "0.45rem" }}>
                  <strong>Contextual Knowledge &amp; Suggested Reply</strong>
                  <p style={{ margin: 0, fontSize: "0.875rem", color: "#102F29" }}>Rule 4.3 allows Controller approval when carrier emergency notice is attached.</p>
                </div>
                <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                  {["Clear & factual", "Concise summary"].map((opt) => (
                    <button key={opt} type="button" className="ek-seg-btn ek-seg-btn--light" style={{ minHeight: 44, minWidth: 44 }} aria-pressed={toneStyle === opt} onClick={() => setToneStyle(opt)}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {current.id === "document" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.1rem", minHeight: 420 }} className="ek-split-2">
              <div style={{ padding: "1.1rem", borderRadius: 9, background: "#FAFBFA", border: "1px solid #CFD9D3", display: "grid", gap: "0.5rem", fontSize: "0.875rem" }}>
                <strong>Document Viewer · INV-4082.pdf</strong>
                <div style={{ padding: "0.35rem 0.55rem", background: "#E5F3EC", borderLeft: "3px solid #176B61" }}>Vendor: Apex Logistics Ltd.</div>
                <div style={{ padding: "0.35rem 0.55rem", background: "#E5F3EC", borderLeft: "3px solid #176B61" }}>Base Subtotal: 120 units · ₹1,42,500</div>
                <div style={{ padding: "0.35rem 0.55rem", background: "#F5EDE0", borderLeft: "3px solid #BD9254", color: "#7B5624" }}>Freight Surcharge: ₹3,990 (+2.8%)</div>
              </div>
              <div style={{ padding: "1.1rem", borderRadius: 9, background: "#0D2622", color: "#FFFFFF", display: "grid", gap: "0.5rem", alignContent: "start", fontSize: "0.875rem" }}>
                <strong style={{ color: "#B9DCCE" }}>Structured Business Record</strong>
                <div>vendor_name: “Apex Logistics Ltd.”</div>
                <div>po_reference: “PO-8841”</div>
                <div>base_subtotal_inr: “142,500”</div>
                <div style={{ color: "#F2D5A9" }}>exception_status: “Freight +2.8% &rarr; Hold”</div>
              </div>
            </div>
          )}

          {current.id === "expertise" && (
            <div style={{ display: "grid", gap: "1rem", minHeight: 420, alignContent: "center" }}>
              <div style={{ padding: "1rem 1.2rem", borderRadius: 9, background: "#EAF4EF", border: "1.5px solid #176B61" }}>
                <strong style={{ fontSize: "1rem", color: "#102F29" }}>Reusable Capability · Invoice matching v4.1</strong>
                <div style={{ fontSize: "0.875rem", color: "#52645A", marginTop: "0.2rem" }}>Three-way PO, GRN &amp; +2.0% freight threshold maintained in one location</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.85rem" }} className="ek-split-2">
                {[
                  ["Northstar AP Close", "Applied to 120 close vouchers"],
                  ["Vendor Audit Queue", "Applied to monthly carrier reviews"],
                  ["Staff Onboarding", "Interactive checklist for AP analysts"],
                ].map(([wf, note]) => (
                  <div key={wf} style={{ padding: "0.95rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF" }}>
                    <strong style={{ display: "block", color: "#102F29", fontSize: "0.875rem" }}>{wf}</strong>
                    <span style={{ color: "#176B61", fontSize: "0.8125rem", fontWeight: 600 }}>{note}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {current.id === "assurance" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "1rem", minHeight: 420, alignContent: "center" }} className="ek-split-2">
              <div style={{ padding: "1.1rem", borderRadius: 8, background: "#F7F9F8", border: "1px solid #DCE5DF", display: "grid", gap: "0.45rem" }}>
                <strong>Business Requirement</strong>
                <span style={{ fontSize: "0.875rem", color: "#52645A" }}>Confirm destination ERP voucher ID and tolerance check before closing item.</span>
              </div>
              <div style={{ padding: "1.1rem", borderRadius: 8, background: "#EAF4EF", border: "1.5px solid #176B61", display: "grid", gap: "0.45rem" }}>
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <CheckCircle2 size={16} color="#0E796E" /> Accepted Evidence (118)
                </strong>
                <span style={{ fontSize: "0.875rem", color: "#102F29" }}>Voucher receipt &amp; PO comparison archived on every cleared item.</span>
              </div>
              <div style={{ padding: "1.1rem", borderRadius: 8, background: "#F5EDE0", border: "1.5px solid #BD9254", display: "grid", gap: "0.45rem" }}>
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#7B5624" }}>
                  <ShieldAlert size={16} color="#7B5624" /> Open Exceptions (2)
                </strong>
                <span style={{ fontSize: "0.875rem", color: "#7B5624" }}>INV-4082 remains visibly open until Financial Controller approves freight.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
