"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Code2, GraduationCap, Headphones, MessageSquareText } from "lucide-react";

type SurfaceId = "training" | "assistance" | "api" | "voice";

const SURFACES: readonly {
  id: SurfaceId;
  title: string;
  Icon: typeof GraduationCap;
  adaptedHeading: string;
  adaptedDetail: string;
  badge: string;
  preview: string;
}[] = [
  {
    id: "training",
    title: "Employee learning & training",
    Icon: GraduationCap,
    adaptedHeading: "Scenario quiz check",
    adaptedDetail: "A logistics supplier attaches an unlisted ₹500 freight fee on PO-8841. What is the permitted action?",
    badge: "Training question",
    preview: "Expected answer: Hold posting and escalate to Operations Lead (L2) under Rule 4.3.",
  },
  {
    id: "assistance",
    title: "Real-time employee assistance",
    Icon: MessageSquareText,
    adaptedHeading: "Inline AP desk prompt",
    adaptedDetail: "Open voucher INV-4082 triggers live Rule 4.3 guidance beside the freight line before submit.",
    badge: "Live operator cue",
    preview: "Guidance banner: Attach carrier receipt GRN-408 and request L2 approval before GL posting.",
  },
  {
    id: "api",
    title: "Application & API execution",
    Icon: Code2,
    adaptedHeading: "Executable validation gate",
    adaptedDetail: "Deterministic policy expression evaluates freightVariancePct against PO tolerance ceiling <= 2.0%.",
    badge: "POST /reconcile gate",
    preview: "Assertion FAIL (unlisted ₹500) -> status: HOLD_L2_APPROVAL · ledger write blocked safely.",
  },
  {
    id: "voice",
    title: "Voice-based business interaction",
    Icon: Headphones,
    adaptedHeading: "Conversational policy cue",
    adaptedDetail: "Surfaces exact approval status and missing document instruction while speaking with the supplier desk.",
    badge: "Spoken workflow guidance",
    preview: "Advisor prompt: Confirm ₹48,000 base match cleanly; state that ₹500 freight waits L2 sign-off.",
  },
] as const;

export function DriveExpertiseReuse() {
  const [selectedSurface, setSelectedSurface] = useState<SurfaceId>("api");
  const prefersReduced = useReducedMotion() ?? false;
  const active = SURFACES.find((s) => s.id === selectedSurface) ?? SURFACES[2]!;

  return (
    <section className="ek-band-ivory" aria-labelledby="drive-reuse-heading">
      <div className="ed-wrap" style={{ display: "grid", gap: "2rem" }}>
        <div style={{ maxWidth: "46rem" }}>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#0B6158" }}>
            REUSABLE ARCHITECTURE
          </span>
          <h2 id="drive-reuse-heading" style={{ marginTop: "0.35rem", marginBottom: "0.45rem" }}>
            One source of expertise. Many ways to apply it.
          </h2>
          <p style={{ margin: 0, color: "#45584F" }}>
            Select any working environment around the core expertise rule to watch that same business requirement adapt natively—without rewriting policy for each tool.
          </p>
        </div>

        {/* Center-Out 3D Hub Graphical Environment (4 distinct surfaces + flowing radial pulse conduits) */}
        <div style={{ maxWidth: 1180, width: "100%", marginInline: "auto", display: "grid", gap: "0.35rem", position: "relative" }}>
          {/* Top 2 Distinct Surfaces */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.25rem", perspective: "1200px" }}>
            {SURFACES.slice(0, 2).map((s) => {
              const Icon = s.Icon;
              const isSelected = selectedSurface === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSurface(s.id)}
                  aria-pressed={isSelected}
                  className="pd-card-lift"
                  style={{
                    textAlign: "left",
                    padding: "1.1rem 1.2rem",
                    borderRadius: 11,
                    border: `1.5px solid ${isSelected ? "#0B6158" : "#C9D6CE"}`,
                    background: isSelected ? "#ECF5F1" : s.id === "training" ? "#FFFFFF" : "#F7FAF8",
                    boxShadow: isSelected ? "0 18px 40px rgba(13, 38, 34, 0.12)" : "none",
                    cursor: "pointer",
                    display: "grid",
                    gap: "0.5rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, color: "#0D2622", fontSize: "0.95rem" }}>
                      <Icon size={16} color="#0B6158" aria-hidden="true" />
                      {s.title}
                    </span>
                    <span style={{ padding: "0.15rem 0.5rem", borderRadius: 5, background: "#E1EFE8", color: "#0B6158", fontSize: "0.72rem", fontWeight: 650 }}>
                      {s.badge}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.85rem", fontWeight: 620, color: "#0D2622" }}>{s.adaptedHeading}</div>
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: "#45584F", lineHeight: 1.42 }}>{s.adaptedDetail}</p>
                  <div style={{ padding: "0.52rem 0.68rem", borderRadius: 7, background: "#FFFFFF", border: "1px solid #C5D4CC", fontSize: "0.78rem", color: "#0B6158", fontWeight: 600 }}>
                    {s.preview}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Flowing Top Optical Connectors -> Central Source Rule */}
          {!prefersReduced && (
            <svg viewBox="0 0 800 34" width="100%" height="34" preserveAspectRatio="none" aria-hidden="true" style={{ display: "block" }}>
              <defs>
                <path id="reuse-tl" d="M 210 0 C 210 18 390 16 390 34" />
                <path id="reuse-tr" d="M 590 0 C 590 18 410 16 410 34" />
              </defs>
              <use href="#reuse-tl" fill="none" stroke="rgba(11,97,88,0.28)" strokeWidth="1.5" strokeDasharray="4 4" />
              <use href="#reuse-tr" fill="none" stroke="rgba(11,97,88,0.28)" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle r="3.4" fill="#0B6158">
                <animateMotion dur="2s" repeatCount="indefinite"><mpath href="#reuse-tl" /></animateMotion>
              </circle>
              <circle r="3.4" fill="#0B6158">
                <animateMotion dur="2.2s" begin="0.4s" repeatCount="indefinite"><mpath href="#reuse-tr" /></animateMotion>
              </circle>
            </svg>
          )}

          {/* Central Source Rule Record + Active Transfer Pill */}
          <div
            style={{
              background: "linear-gradient(155deg, #133A32 0%, #091E1A 100%)",
              color: "#FFFFFF",
              borderRadius: 12,
              padding: "1.1rem 1.35rem",
              border: "1.5px solid #2F7564",
              transform: prefersReduced ? undefined : "perspective(1200px) translateZ(14px)",
              boxShadow: "0 26px 56px rgba(13, 38, 34, 0.24), 0 0 30px -8px rgba(143, 226, 196, 0.25)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1rem",
            }}
          >
            <div style={{ maxWidth: "40rem" }}>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#8FE2C4", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                Central Source Rule · Invoice matching v3.2 (§4.3)
              </div>
              <strong style={{ display: "block", fontSize: "1.02rem", marginTop: "0.25rem", color: "#FFFFFF" }}>
                “Unlisted freight surcharges or variances exceeding +2.0% require Operations Lead approval before ledger posting.”
              </strong>
            </div>

            <motion.div
              key={active.id}
              initial={prefersReduced ? false : { scale: 0.94, opacity: 0.5 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35 }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                padding: "0.55rem 0.9rem",
                borderRadius: 8,
                background: "rgba(143, 226, 196, 0.16)",
                border: "1px solid rgba(143, 226, 196, 0.45)",
                color: "#8FE2C4",
                fontSize: "0.84rem",
                fontWeight: 650,
              }}
            >
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>Compiled for: {active.title}</span>
            </motion.div>
          </div>

          {/* Flowing Bottom Optical Connectors <- Central Source Rule */}
          {!prefersReduced && (
            <svg viewBox="0 0 800 34" width="100%" height="34" preserveAspectRatio="none" aria-hidden="true" style={{ display: "block" }}>
              <defs>
                <path id="reuse-bl" d="M 390 0 C 390 18 210 16 210 34" />
                <path id="reuse-br" d="M 410 0 C 410 18 590 16 590 34" />
              </defs>
              <use href="#reuse-bl" fill="none" stroke="rgba(11,97,88,0.28)" strokeWidth="1.5" strokeDasharray="4 4" />
              <use href="#reuse-br" fill="none" stroke="rgba(11,97,88,0.28)" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle r="3.4" fill="#176B61">
                <animateMotion dur="2.1s" begin="0.2s" repeatCount="indefinite"><mpath href="#reuse-bl" /></animateMotion>
              </circle>
              <circle r="3.4" fill="#BD9254">
                <animateMotion dur="2.3s" begin="0.7s" repeatCount="indefinite"><mpath href="#reuse-br" /></animateMotion>
              </circle>
            </svg>
          )}

          {/* Bottom 2 Distinct Surfaces (Dark Technical API Surface + Calm Voice Dialogue Card) */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.25rem" }}>
            {SURFACES.slice(2, 4).map((s) => {
              const Icon = s.Icon;
              const isSelected = selectedSurface === s.id;
              const isApi = s.id === "api";
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSurface(s.id)}
                  aria-pressed={isSelected}
                  className="pd-card-lift"
                  style={{
                    textAlign: "left",
                    padding: "1.1rem 1.2rem",
                    borderRadius: 11,
                    border: `1.5px solid ${isSelected ? "#0B6158" : isApi ? "#1D463E" : "#C9D6CE"}`,
                    background: isApi ? "#102E29" : isSelected ? "#ECF5F1" : "#FFFFFF",
                    color: isApi ? "#F4F6F5" : "#0D2622",
                    boxShadow: isSelected ? "0 18px 40px rgba(13, 38, 34, 0.14)" : "none",
                    cursor: "pointer",
                    display: "grid",
                    gap: "0.5rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, color: isApi ? "#FFFFFF" : "#0D2622", fontSize: "0.95rem" }}>
                      <Icon size={16} color={isApi ? "#8FE2C4" : "#0B6158"} aria-hidden="true" />
                      {s.title}
                    </span>
                    <span
                      style={{
                        padding: "0.15rem 0.5rem",
                        borderRadius: 5,
                        background: isApi ? "rgba(143, 226, 196, 0.16)" : "#E1EFE8",
                        color: isApi ? "#8FE2C4" : "#0B6158",
                        fontSize: "0.72rem",
                        fontWeight: 650,
                      }}
                    >
                      {s.badge}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.85rem", fontWeight: 620 }}>{s.adaptedHeading}</div>
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: isApi ? "#BDD3CA" : "#45584F", lineHeight: 1.42 }}>
                    {s.adaptedDetail}
                  </p>
                  <div
                    style={{
                      padding: "0.52rem 0.68rem",
                      borderRadius: 7,
                      background: isApi ? "#081A17" : "#FAFBF9",
                      border: `1px solid ${isApi ? "#26554C" : "#C5D4CC"}`,
                      fontFamily: isApi ? "ui-monospace, SFMono-Regular, Menlo, monospace" : "inherit",
                      fontSize: "0.76rem",
                      color: isApi ? "#8FE2C4" : "#0B6158",
                      fontWeight: 600,
                    }}
                  >
                    {s.preview}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
