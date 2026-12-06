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
  const cur = MODES[mode];
  const activeCase = ASSURANCE_ITEMS.find((a) => a.id === selectedAssurance) ?? ASSURANCE_ITEMS[0]!;

  return (
    <>
      {/* P7.2 — 1,200 x 480 Interactive Authority Boundary */}
      <section className={styles.spectrum} aria-labelledby="autonomy-title">
        <div className="ed-wrap ed-section" style={{ display: "grid", gap: "1.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
            <div>
              <h2 id="autonomy-title" className={styles.spectrumTitle}>
                Interactive authority boundary.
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

          {/* 1,200 x 480 Fine Continuous Teal Authorization Perimeter Environment */}
          <div
            style={{
              maxWidth: 1200,
              minHeight: 410,
              borderRadius: 12,
              background: "#0B201C",
              padding: "1.5rem",
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.55fr) minmax(0, 0.85fr)",
              gap: "1.5rem",
              alignItems: "stretch",
            }}
            className="ek-split-2"
          >
            {/* Inside Authorization Perimeter (Fine continuous teal line) */}
            <div
              style={{
                border: "2px solid #176B61",
                borderRadius: 10,
                padding: "1.25rem",
                background: "rgba(23, 107, 97, 0.08)",
                display: "grid",
                gap: "1rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#B9DCCE" }}>
                  INSIDE AUTHORIZATION BOUNDARY · {mode.toUpperCase()} MODE
                </span>
                <span style={{ fontSize: "0.8125rem", color: "#E6F0EC", fontWeight: 600 }}>
                  {cur.actionStatus}
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.85rem" }}>
                <div style={{ background: "#FFFFFF", color: "#102F29", borderRadius: 8, padding: "0.9rem", display: "grid", gap: "0.3rem" }}>
                  <strong style={{ fontSize: "0.875rem", color: "#176B61" }}>Enterprise Work Record</strong>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 650 }}>CLM-408 · INV-4082</span>
                  <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>{cur.recordNote}</span>
                </div>

                <div style={{ background: "#FFFFFF", color: "#102F29", borderRadius: 8, padding: "0.9rem", display: "grid", gap: "0.3rem" }}>
                  <strong style={{ fontSize: "0.875rem", color: "#176B61" }}>Permitted Applications &amp; Knowledge</strong>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 650 }}>ERP Ledger &amp; Matching SOP v4.1</span>
                  <span style={{ fontSize: "0.8125rem", color: "#52645A" }}>{cur.appStatus}</span>
                </div>
              </div>

              <div style={{ fontSize: "0.875rem", color: "#CBE0D6", lineHeight: 1.5 }} aria-live="polite">
                {cur.summary}
              </div>
            </div>

            {/* Outside Authorization Perimeter: Restricted Action + Human Review Queue */}
            <div
              style={{
                border: "1.5px dashed #BD9254",
                borderRadius: 10,
                padding: "1.25rem",
                background: "#231912",
                display: "grid",
                gap: "0.85rem",
                alignContent: "space-between",
              }}
            >
              <div>
                <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#F2D5A9", display: "block", marginBottom: "0.35rem" }}>
                  OUTSIDE PERIMETER · APPROVAL REQUIRED
                </span>
                <strong style={{ color: "#FFFFFF", fontSize: "1rem", display: "block" }}>
                  Unapproved write-off &gt; ₹50,000
                </strong>
                <p style={{ margin: "0.45rem 0 0", fontSize: "0.875rem", color: "#EAD0A8" }}>
                  {cur.restrictedStatus}
                </p>
              </div>
              <div
                style={{
                  padding: "0.75rem",
                  borderRadius: 7,
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid #BD9254",
                  color: "#FFFFFF",
                  fontSize: "0.8125rem",
                  display: "flex",
                  gap: "0.5rem",
                  alignItems: "center",
                }}
              >
                <ShieldAlert size={16} color="#BD9254" aria-hidden="true" />
                <span>Human review interface holds adjustment until named lead sign-off.</span>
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
