"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, RotateCcw } from "lucide-react";

const CLAUSES = [
  {
    id: "objective",
    num: "01",
    label: "Objective",
    title: "Business objective",
    page: "p. 1 · §3.1",
    color: "#0B6158",
    sourceText: "Match invoices to approved purchase orders.",
    extractedTitle: "Match invoice to PO",
    expertiseValue: "Match invoice to approved PO",
  },
  {
    id: "inputs",
    num: "02",
    label: "Required information",
    title: "Required inputs",
    page: "p. 1 · §3.4",
    color: "#0B6158",
    sourceText: "Read supplier, PO number and invoice amount.",
    extractedTitle: "Supplier · PO · amount",
    expertiseValue: "Supplier, PO and amount",
  },
  {
    id: "rule",
    num: "03",
    label: "Business rule",
    title: "Validation",
    page: "p. 1 · §3.8",
    color: "#0D2622",
    sourceText: "Verify supplier, quantity and approved amount.",
    extractedTitle: "Verify approved amount",
    expertiseValue: "Verify approved amount",
  },
  {
    id: "exception",
    num: "04",
    label: "Exceptions",
    title: "Exception handling",
    page: "p. 2 · §4.3",
    color: "#B46917",
    sourceText: "Unlisted freight must be reviewed before posting.",
    extractedTitle: "Review unlisted freight",
    expertiseValue: "Route unlisted freight to review",
  },
] as const;

const ROW_Y = [66, 152, 238, 324] as const;

export function DriveKnowledgeToExpertise() {
  const prefersReduced = useReducedMotion() ?? false;
  const [selectedId, setSelectedId] = useState<string>("exception");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [seqKey, setSeqKey] = useState(0);
  const [extracted, setExtracted] = useState(true);

  const focusedId = hoveredId ?? selectedId;

  useEffect(() => {
    if (prefersReduced) {
      setExtracted(true);
      return;
    }
    setExtracted(false);
    const t = window.setTimeout(() => setExtracted(true), 200);
    return () => window.clearTimeout(t);
  }, [prefersReduced, seqKey]);

  const activeItem = CLAUSES.find((c) => c.id === focusedId) ?? CLAUSES[3]!;

  return (
    <section
      id="capture"
      className="ek-band-sage"
      aria-labelledby="drive-k2e-heading"
    >
      <div className="ed-wrap" style={{ display: "grid", gap: "1.75rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
          <div style={{ maxWidth: "46rem" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#0B6158" }}>
              KNOWLEDGE INTO EXPERTISE
            </span>
            <h2 id="drive-k2e-heading" style={{ marginTop: "0.35rem", marginBottom: "0.45rem" }}>
              One procedure. Reusable enterprise expertise.
            </h2>
            <p style={{ margin: 0, color: "#45584F" }}>
              Make the way your business works available wherever work happens. Select or hover any requirement to trace it back to the original procedure.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSeqKey((k) => k + 1)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              minHeight: 44,
              padding: "0.5rem 0.95rem",
              borderRadius: 8,
              border: "1px solid #9EB3A7",
              background: "#FFFFFF",
              color: "#0D2622",
              fontSize: "0.875rem",
              fontWeight: 620,
              cursor: "pointer",
            }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Replay extraction</span>
          </button>
        </div>

        {/* Desktop 3-Stage Traceability Stage (Ref 08) */}
        <motion.div
          className="pd-desktop-only"
          initial={prefersReduced ? false : { opacity: 0.92, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <div
            key={seqKey}
            style={{
              maxWidth: 1240,
              marginInline: "auto",
              display: "grid",
              gap: "0.75rem",
            }}
          >
            {/* Column Headers */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(310px, 370px) 76px minmax(230px, 260px) 76px minmax(310px, 1fr)",
                alignItems: "center",
                fontSize: "0.875rem",
                fontWeight: 700,
                color: "#354940",
              }}
            >
              <span>01 Source procedure</span>
              <span aria-hidden="true" />
              <span>02 Extract the requirements</span>
              <span aria-hidden="true" />
              <span>03 Reusable expertise</span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(310px, 370px) 76px minmax(230px, 260px) 76px minmax(310px, 1fr)",
                alignItems: "stretch",
              }}
            >
              {/* Stage 1: 3D Fanned Stacked Source Procedure Document */}
              <div
                style={{
                  position: "relative",
                  paddingLeft: 12,
                  paddingBottom: 12,
                  transform: prefersReduced ? undefined : "perspective(1200px) rotateY(4deg)",
                  transformStyle: "preserve-3d",
                }}
              >
                {/* Offset background sheet for realistic stacked 3D document depth */}
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: -4,
                    top: 12,
                    right: 14,
                    bottom: 0,
                    background: "#E8EFEA",
                    border: "1px solid #B5C8BD",
                    borderRadius: 12,
                    transform: "rotate(-2.2deg)",
                  }}
                />

                <div
                  style={{
                    position: "relative",
                    background: "#FFFFFF",
                    borderRadius: 12,
                    border: "1px solid #BFD0C6",
                    boxShadow: "0 20px 44px rgba(13, 38, 34, 0.08)",
                    padding: "1.15rem 1.2rem",
                    display: "grid",
                    gap: "0.68rem",
                    height: "100%",
                  }}
                >
                  <div style={{ borderBottom: "1px solid #E2EAE5", paddingBottom: "0.6rem" }}>
                    <span style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.08em", color: "#0B6158" }}>
                      ACCOUNTS PAYABLE
                    </span>
                    <strong style={{ display: "block", fontSize: "1.06rem", color: "#0D2622", marginTop: "0.15rem" }}>
                      Invoice matching procedure
                    </strong>
                    <span style={{ fontSize: "0.76rem", color: "#45584F" }}>
                      Revision 4.1 · Procurement controls
                    </span>
                  </div>

                  {CLAUSES.map((c) => {
                    const active = c.id === focusedId;
                    const isEx = c.id === "exception";
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedId(c.id)}
                        onMouseEnter={() => setHoveredId(c.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        aria-pressed={selectedId === c.id}
                        style={{
                          textAlign: "left",
                          padding: "0.45rem 0.6rem",
                          borderRadius: 7,
                          border: `1.5px solid ${active ? c.color : "transparent"}`,
                          background: isEx ? "#F9ECD6" : active ? "#E2F0E8" : "#EEF5F0",
                          cursor: "pointer",
                          display: "grid",
                          gap: "0.15rem",
                          transition: "border-color 180ms ease, background 180ms ease",
                        }}
                      >
                        <strong style={{ fontSize: "0.74rem", color: "#0D2622" }}>
                          {c.num} {c.label}
                        </strong>
                        <span style={{ fontSize: "0.78rem", color: "#102F29", lineHeight: 1.35 }}>
                          {c.sourceText}
                        </span>
                      </button>
                    );
                  })}

                  <div style={{ fontSize: "0.72rem", color: "#45584F", paddingTop: "0.2rem" }}>
                    Page 1 / 2
                  </div>
                </div>
              </div>

              {/* Left SVG Bezier Connectors + Flowing Optical Pulses */}
              <svg viewBox="0 0 76 390" width="76" height="390" aria-hidden="true" style={{ width: "100%", height: "100%" }}>
                {CLAUSES.map((c, idx) => {
                  const active = c.id === focusedId;
                  const y1 = 108 + idx * 72;
                  const y2 = ROW_Y[idx]!;
                  const d = `M 0 ${y1} C 36 ${y1}, 40 ${y2}, 76 ${y2}`;
                  const pId = `k2e-left-${c.id}`;
                  return (
                    <g key={c.id}>
                      <defs>
                        <path id={pId} d={d} />
                      </defs>
                      <motion.path
                        d={d}
                        fill="none"
                        stroke={c.color}
                        strokeWidth={active ? 2.8 : 1.4}
                        strokeOpacity={active ? 1 : 0.4}
                        initial={{ pathLength: prefersReduced ? 1 : 0 }}
                        animate={{ pathLength: extracted ? 1 : 0 }}
                        transition={{ duration: 0.55, delay: idx * 0.08 }}
                      />
                      {!prefersReduced && (
                        <circle r={active ? 3.8 : 2.2} fill={c.color} opacity={active ? 0.95 : 0.55}>
                          <animateMotion dur={active ? "1.6s" : "2.8s"} begin={`${idx * 0.3}s`} repeatCount="indefinite">
                            <mpath href={`#${pId}`} />
                          </animateMotion>
                        </circle>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Stage 2: 4 Extracted Requirement Cards */}
              <div style={{ display: "grid", gap: "0.85rem", alignContent: "center", paddingBlock: "1rem" }}>
                {CLAUSES.map((c) => {
                  const active = c.id === focusedId;
                  const isEx = c.id === "exception";
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedId(c.id)}
                      onMouseEnter={() => setHoveredId(c.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      style={{
                        textAlign: "left",
                        padding: "0.75rem 0.9rem",
                        borderRadius: 10,
                        border: `1.5px solid ${active ? c.color : isEx ? "#D8A660" : "#9BB9AC"}`,
                        background: "#FFFFFF",
                        boxShadow: active ? "0 12px 28px rgba(13, 38, 34, 0.14)" : "0 4px 12px rgba(13, 38, 34, 0.05)",
                        cursor: "pointer",
                        display: "grid",
                        gap: "0.18rem",
                        transition: "border-color 180ms ease, box-shadow 180ms ease",
                      }}
                    >
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: isEx ? "#8A5311" : "#0B6158" }}>
                        {c.id === "exception" ? "Exception" : c.id === "inputs" ? "Inputs" : c.label}
                      </span>
                      <strong style={{ fontSize: "0.88rem", color: "#0D2622" }}>{c.extractedTitle}</strong>
                    </button>
                  );
                })}
              </div>

              {/* Right SVG Bezier Connectors + Flowing Optical Pulses */}
              <svg viewBox="0 0 76 390" width="76" height="390" aria-hidden="true" style={{ width: "100%", height: "100%" }}>
                {CLAUSES.map((c, idx) => {
                  const active = c.id === focusedId;
                  const y1 = ROW_Y[idx]!;
                  const y2 = 96 + idx * 66;
                  const d = `M 0 ${y1} C 38 ${y1}, 38 ${y2}, 76 ${y2}`;
                  const pId = `k2e-right-${c.id}`;
                  return (
                    <g key={c.id}>
                      <defs>
                        <path id={pId} d={d} />
                      </defs>
                      <motion.path
                        d={d}
                        fill="none"
                        stroke={c.color}
                        strokeWidth={active ? 2.8 : 1.4}
                        strokeOpacity={active ? 1 : 0.44}
                        initial={{ pathLength: prefersReduced ? 1 : 0 }}
                        animate={{ pathLength: extracted ? 1 : 0 }}
                        transition={{ duration: 0.55, delay: 0.18 + idx * 0.08 }}
                      />
                      {!prefersReduced && (
                        <circle r={active ? 3.8 : 2.2} fill={c.color} opacity={active ? 0.95 : 0.6}>
                          <animateMotion dur={active ? "1.6s" : "2.8s"} begin={`${0.4 + idx * 0.3}s`} repeatCount="indefinite">
                            <mpath href={`#${pId}`} />
                          </animateMotion>
                        </circle>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Stage 3: 3D Lifted Dark-Emerald DRIVE EXPERTISE v4.1 Panel */}
              <div
                style={{
                  background: "linear-gradient(165deg, #154037 0%, #0A201C 100%)",
                  color: "#FFFFFF",
                  borderRadius: 13,
                  border: "1px solid rgba(143, 226, 196, 0.38)",
                  transform: prefersReduced ? undefined : "perspective(1200px) rotateY(-4deg) translateZ(12px)",
                  boxShadow: "0 28px 60px rgba(10, 32, 28, 0.34), inset 0 1px 0 rgba(185, 220, 206, 0.22)",
                  padding: "1.2rem",
                  display: "grid",
                  gap: "0.65rem",
                  alignContent: "space-between",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <span style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.1em", color: "#98C8B8" }}>
                      DRIVE EXPERTISE
                    </span>
                    <strong style={{ display: "block", fontSize: "1.28rem", color: "#FFFFFF", marginTop: "0.12rem" }}>
                      Invoice matching
                    </strong>
                  </div>
                  <span style={{ fontSize: "0.84rem", fontWeight: 650, color: "#B9DCCE" }}>v4.1</span>
                </div>

                <div style={{ display: "grid", gap: "0.48rem" }}>
                  {CLAUSES.map((c) => {
                    const active = c.id === focusedId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedId(c.id)}
                        onMouseEnter={() => setHoveredId(c.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        aria-pressed={selectedId === c.id}
                        style={{
                          textAlign: "left",
                          padding: "0.58rem 0.78rem",
                          borderRadius: 8,
                          border: `1.5px solid ${active ? "#8FE2C4" : "rgba(185, 220, 206, 0.2)"}`,
                          background: active ? "rgba(143, 226, 196, 0.14)" : "rgba(255, 255, 255, 0.04)",
                          color: "#FFFFFF",
                          cursor: "pointer",
                          display: "grid",
                          gap: "0.12rem",
                          transition: "border-color 180ms ease, background 180ms ease",
                        }}
                      >
                        <span style={{ fontSize: "0.72rem", color: "#98C8B8" }}>{c.title}</span>
                        <strong style={{ fontSize: "0.84rem", color: "#FFFFFF" }}>{c.expertiseValue}</strong>
                      </button>
                    );
                  })}
                </div>

                <a
                  href="#verify-invoice"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.4rem",
                    minHeight: 42,
                    borderRadius: 8,
                    background: "#B5DAC9",
                    color: "#0D2622",
                    fontSize: "0.84rem",
                    fontWeight: 700,
                    textDecoration: "none",
                    marginTop: "0.2rem",
                  }}
                >
                  <span>Inspect source evidence</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Mobile Clean Traceability Stack */}
        <div
          className="pd-mobile-card"
          style={{
            background: "#FFFFFF",
            borderRadius: 12,
            border: "1px solid #BFD0C6",
            padding: "1rem",
          }}
        >
          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0B6158" }}>
            Select expertise field to inspect SOP source
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            {CLAUSES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                style={{
                  minHeight: 40,
                  padding: "0.35rem 0.65rem",
                  borderRadius: 6,
                  border: `1px solid ${p.id === selectedId ? "#0D2622" : "#C5D4CC"}`,
                  background: p.id === selectedId ? "#0D2622" : "#FAFBF9",
                  color: p.id === selectedId ? "#FFFFFF" : "#0D2622",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                }}
              >
                {p.title}
              </button>
            ))}
          </div>
          <div style={{ padding: "0.75rem", borderRadius: 8, background: "#FAFBF9", border: "1px solid #DCE4DE", display: "grid", gap: "0.45rem" }}>
            <strong style={{ fontSize: "0.78rem", color: activeItem.color }}>
              Source clause ({activeItem.page})
            </strong>
            <p style={{ margin: 0, fontSize: "0.82rem", color: "#102F29" }}>{activeItem.sourceText}</p>
            <strong style={{ fontSize: "0.82rem", color: "#0B6158" }}>→ {activeItem.expertiseValue}</strong>
          </div>
        </div>
      </div>
    </section>
  );
}
