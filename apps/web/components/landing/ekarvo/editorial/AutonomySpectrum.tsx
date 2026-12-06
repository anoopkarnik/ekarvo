"use client";

import { useState } from "react";
import { ShieldAlert, CheckCircle2 } from "lucide-react";
import styles from "./trust.module.css";

type ControlMode = "Read" | "Recommend" | "Execute";

const MODES: Record<
  ControlMode,
  {
    summary: string;
    appStatus: string;
    recordNote: string;
    actionStatus: string;
    restrictedStatus: string;
  }
> = {
  Read: {
    summary: "Information moves from authorized applications into the shared work record. All action controls remain disabled.",
    appStatus: "Reading PO #PO-8841 & EOB fields only",
    recordNote: "Work record #CLM-408 populated · Write controls locked",
    actionStatus: "Execution unavailable in Read mode",
    restrictedStatus: "Policy exception adjustment blocked outside perimeter",
  },
  Recommend: {
    summary: "Proposed next steps appear beside source evidence for review. No changes are written to downstream systems.",
    appStatus: "Source fields validated against Policy v2.3",
    recordNote: "Proposed: Clear 120 standard lines · Flag freight +2.8%",
    actionStatus: "Recommendation staged — awaiting human choice",
    restrictedStatus: "Restricted adjustment cannot run without owner approval",
  },
  Execute: {
    summary: "Approved routine checks progress inside the authorization perimeter. Restricted actions halt at the teal boundary and open a human approval request.",
    appStatus: "Routine lookup & match completed inside approved scope",
    recordNote: "Verified receipt #REC-408 logged inside boundary",
    actionStatus: "Only approved actions",
    restrictedStatus: "Stopped at boundary -> Supervisor approval requested",
  },
};

const ASSURANCE_ITEMS = [
  {
    id: "case-1",
    requirement: "Match billed lines against Purchase Order & store confirmation receipt",
    execution: "PO-8841 lines compared · Ledger status confirmed",
    evidence: "Receipt #REC-4081 archived with source timestamp",
    accepted: true,
  },
  {
    id: "case-2",
    requirement: "Escalate freight variances > 2.0% to named Financial Controller",
    execution: "Voucher INV-4082 paused cleanly (+2.8% variance)",
    evidence: "Supervisor approval ticket #APR-204 opened",
    accepted: true,
  },
  {
    id: "case-3",
    requirement: "Confirm destination portal submission receipt prior to close",
    execution: "Portal request submitted; network response timed out",
    evidence: "Missing confirmation receipt — item held open",
    accepted: false,
  },
] as const;

export function AutonomySpectrum() {
  const [mode, setMode] = useState<ControlMode>("Read");
  const [selectedAssurance, setSelectedAssurance] = useState<string>("case-3");
  const [reviewDecision, setReviewDecision] = useState<"held" | "approved">("held");
  const cur = MODES[mode];
  const activeCase = ASSURANCE_ITEMS.find((a) => a.id === selectedAssurance) ?? ASSURANCE_ITEMS[0]!;

  return (
    <>
      {/* P7.2 — 1,200 x 460 Horizontal Authority Boundary Pipeline */}
      <section className={styles.spectrum} aria-labelledby="autonomy-title">
        <div className="ed-wrap ed-section" style={{ display: "grid", gap: "1.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
            <div>
              <h2 id="autonomy-title" className={styles.spectrumTitle}>
                Your enterprise sets the boundaries.
              </h2>
              <p className={styles.intro} style={{ marginBottom: 0 }}>
                See how explicit system permissions govern what software reads, recommends and executes in a simulated workflow example.
              </p>
            </div>

            <fieldset className={styles.levels} style={{ margin: 0 }}>
              <legend>Select control mode</legend>
              <div>
                {(["Read", "Recommend", "Execute"] as const).map((option) => (
                  <label key={option}>
                    <input
                      type="radio"
                      name="autonomy-level"
                      value={option}
                      checked={mode === option}
                      onChange={() => setMode(option)}
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          {/* Visual Progression Halting Cleanly at Vertical Teal Perimeter Barrier */}
          <div
            style={{
              maxWidth: 1200,
              minHeight: 430,
              borderRadius: 12,
              background: "#0B201C",
              border: "1px solid #355C53",
              padding: "1.35rem 1.45rem",
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.85fr) 3px minmax(0, 0.95fr)",
              gap: "1.25rem",
              alignItems: "stretch",
            }}
            className="ek-split-2"
          >
            {/* Left Side of Vertical Perimeter: Work Progression Inside Boundary */}
            <div style={{ display: "grid", gap: "1rem", alignContent: "space-between" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#B9DCCE" }}>
                  AUTHORIZED WORK PROGRESSION · {mode.toUpperCase()} MODE
                </span>
                <span style={{ fontSize: "0.8125rem", color: "#E6F0EC", fontWeight: 650 }}>
                  {cur.actionStatus}
                </span>
              </div>

              {/* Three Connected Pipeline Nodes Flowing Rightward Until Teal Perimeter */}
              <div className="ek-split-2" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.85rem", alignItems: "stretch" }}>
                <div style={{ background: "#FFFFFF", color: "#102F29", borderRadius: 8, padding: "0.9rem", borderTop: "3px solid #176B61", display: "grid", gap: "0.35rem", alignContent: "start" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#176B61" }}>1 · AUTHORIZED READ</span>
                  <strong style={{ fontSize: "0.9rem" }}>PO #PO-8841 &amp; INV-4082</strong>
                  <span style={{ fontSize: "0.8rem", color: "#52645A" }}>{cur.recordNote}</span>
                </div>

                <div style={{ background: mode === "Read" ? "#163B34" : "#FFFFFF", color: mode === "Read" ? "#CBE0D6" : "#102F29", borderRadius: 8, padding: "0.9rem", border: mode === "Read" ? "1px dashed #4D8074" : "1px solid #CFD9D3", borderTop: `3px solid ${mode === "Read" ? "#4D8074" : "#176B61"}`, display: "grid", gap: "0.35rem", alignContent: "start" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: mode === "Read" ? "#8AA89C" : "#176B61" }}>2 · RECOMMENDED STEP</span>
                  <strong style={{ fontSize: "0.9rem" }}>118 lines matched · +2.8% variance</strong>
                  <span style={{ fontSize: "0.8rem", color: mode === "Read" ? "#A7C2B7" : "#52645A" }}>
                    {mode === "Read" ? "Suggestions inactive in Read mode" : cur.appStatus}
                  </span>
                </div>

                <div style={{ background: mode === "Execute" ? "#EAF4EF" : "#163B34", color: mode === "Execute" ? "#102F29" : "#CBE0D6", borderRadius: 8, padding: "0.9rem", border: mode === "Execute" ? "1.5px solid #176B61" : "1px dashed #4D8074", display: "grid", gap: "0.35rem", alignContent: "start" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: mode === "Execute" ? "#176B61" : "#8AA89C" }}>3 · PERMITTED EXECUTION</span>
                  <strong style={{ fontSize: "0.9rem" }}>Standard receipts stored</strong>
                  <span style={{ fontSize: "0.8rem", color: mode === "Execute" ? "#102F29" : "#A7C2B7" }}>
                    {mode === "Execute" ? "Standard postings closed inside scope" : "Awaiting Execute authorization"}
                  </span>
                </div>
              </div>

              {/* Restricted Action Approaching Boundary & Halting */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", padding: "0.75rem 0.95rem", borderRadius: 8, background: "#14352E", border: "1px solid #355C53" }}>
                <div style={{ fontSize: "0.8125rem", color: "#E6F0EC" }} aria-live="polite">
                  {cur.summary}
                </div>
                <span style={{ padding: "0.28rem 0.65rem", borderRadius: 4, background: "#2A2014", border: "1px solid #BD9254", color: "#F2D5A9", fontSize: "0.78rem", fontWeight: 700, whiteSpace: "nowrap" }}>
                  Halted at perimeter &rarr; Freight +2.8% &gt; 2.0%
                </span>
              </div>
            </div>

            {/* Vertical Teal Perimeter Line */}
            <div
              aria-hidden="true"
              style={{
                background: "linear-gradient(180deg, #176B61 0%, #B9DCCE 50%, #176B61 100%)",
                borderRadius: 999,
                minHeight: 8,
              }}
            />

            {/* Right Side Beyond Perimeter: Human Review Decision Card */}
            <div
              style={{
                borderRadius: 10,
                padding: "1.15rem",
                background: "#1F1913",
                border: "1.5px solid #BD9254",
                display: "grid",
                gap: "0.75rem",
                alignContent: "space-between",
              }}
            >
              <div style={{ display: "grid", gap: "0.45rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#F2D5A9" }}>
                    HUMAN REVIEW QUEUE · #APR-204
                  </span>
                  <ShieldAlert size={16} color="#BD9254" aria-hidden="true" />
                </div>
                <strong style={{ color: "#FFFFFF", fontSize: "1rem" }}>
                  Unapproved variance (+₹3,990)
                </strong>
                <p style={{ margin: 0, fontSize: "0.84rem", color: "#EAD0A8", lineHeight: 1.45 }}>
                  {reviewDecision === "approved"
                    ? "Simulated lead sign-off recorded; hold cleared cleanly in this example."
                    : cur.restrictedStatus}
                </p>
              </div>

              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setReviewDecision((d) => (d === "held" ? "approved" : "held"))}
                  style={{
                    minHeight: 44,
                    padding: "0.5rem 0.85rem",
                    borderRadius: 6,
                    border: "1px solid #BD9254",
                    background: reviewDecision === "approved" ? "#176B61" : "rgba(255,255,255,0.08)",
                    color: "#FFFFFF",
                    fontSize: "0.8125rem",
                    fontWeight: 650,
                    cursor: "pointer",
                  }}
                >
                  {reviewDecision === "approved" ? "Reset local hold" : "Approve with rationale"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* P7.3 — Restrained Evidence Inspection Assurance Workspace */}
      <section className="ek-band-ivory ed-rule" aria-label="Outcome assurance inspection">
        <div className="ed-wrap" style={{ display: "grid", gap: "1.5rem" }}>
          <div style={{ maxWidth: "44rem" }}>
            <h2 style={{ marginBottom: "0.55rem" }}>Assurance: completion requires accepted evidence.</h2>
            <p style={{ margin: 0, color: "#52645A" }}>
              Select an outcome below to trace its business requirement, observed execution and supporting confirmation — including items intentionally left open when receipts are absent.
            </p>
          </div>

          <div className="ek-seg-group" role="tablist" aria-label="Select assurance inspection item">
            {ASSURANCE_ITEMS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={item.id === activeCase.id}
                className="ek-seg-btn ek-seg-btn--light"
                onClick={() => setSelectedAssurance(item.id)}
              >
                Case 0{idx + 1} · {item.accepted ? "Accepted" : "Unresolved exception"}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
            <div style={{ background: "#FFFFFF", border: "1px solid #CFD9D3", borderRadius: 9, padding: "1.1rem" }}>
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#176B61" }}>Business requirement</span>
              <p style={{ margin: "0.4rem 0 0", color: "#102F29", fontWeight: 600 }}>{activeCase.requirement}</p>
            </div>
            <div style={{ background: "#FFFFFF", border: "1px solid #CFD9D3", borderRadius: 9, padding: "1.1rem" }}>
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#176B61" }}>Observed execution</span>
              <p style={{ margin: "0.4rem 0 0", color: "#102F29", fontWeight: 600 }}>{activeCase.execution}</p>
            </div>
            <div
              style={{
                background: activeCase.accepted ? "#EAF4EF" : "#F5EDE0",
                border: `1.5px solid ${activeCase.accepted ? "#176B61" : "#BD9254"}`,
                borderRadius: 9,
                padding: "1.1rem",
              }}
            >
              <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: activeCase.accepted ? "#102F29" : "#7B5624", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                {activeCase.accepted ? <CheckCircle2 size={15} aria-hidden="true" /> : <ShieldAlert size={15} aria-hidden="true" />}
                Supporting evidence
              </span>
              <p style={{ margin: "0.4rem 0 0", color: activeCase.accepted ? "#102F29" : "#7B5624", fontWeight: 600 }}>
                {activeCase.evidence}
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
