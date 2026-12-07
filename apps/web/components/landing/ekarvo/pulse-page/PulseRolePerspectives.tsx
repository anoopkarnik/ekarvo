"use client";

import { useState } from "react";
import { navigateProductTabs } from "../product-pages/product-tabs";
import { SpatialStage3D } from "../kinetic/SpatialStage3D";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Headphones,
  Layers,
  ShieldAlert,
  UserCheck,
} from "lucide-react";

type RoleId = "leadership" | "ops-lead" | "senior-op" | "operator";

const ROLES: readonly {
  id: RoleId;
  role: string;
  title: string;
  sidebarItems: readonly string[];
  activeNavIdx: number;
  Icon: typeof Layers;
  shortDesc: string;
  commitment: string;
  focusMetricLabel: string;
  focusMetricValue: string;
  highlights: readonly [string, string][];
  note: string;
}[] = [
  {
    id: "leadership",
    role: "Leadership",
    title: "Enterprise Performance",
    sidebarItems: ["Overview", "Performance", "Commitments", "Economics", "Risks"],
    activeNavIdx: 2,
    Icon: BarChart3,
    shortDesc: "Tracks delivery, risk and commercial impact across the operation.",
    commitment: "AP Close North · 1,200 invoices",
    focusMetricLabel: "Portfolio commitment",
    focusMetricValue: "1,200 invoices · Review pending",
    highlights: [
      ["Invoice processing", "1,200 invoices · Due Apr 13"],
      ["Claims review", "920 items · 98.4% SLA"],
      ["Vendor reconciliation", "680 accounts · On track"],
    ],
    note: "Portfolio owners verify SLA protection and commercial margin before approving additional volume.",
  },
  {
    id: "ops-lead",
    role: "Operations Lead",
    title: "Operations Command Center",
    sidebarItems: ["Operations", "Work queues", "Capacity", "Commitments", "Exceptions"],
    activeNavIdx: 0,
    Icon: Layers,
    shortDesc: "Manages capacity, work queues and the operating decision.",
    commitment: "1,200 demand vs. 1,080 qualified",
    focusMetricLabel: "Capacity & risk",
    focusMetricValue: "−120 gap · 24 invoices at risk",
    highlights: [
      ["Invoice matching", "720 req · 720 alloc · 92%"],
      ["Payment posting", "300 req · 240 alloc · At risk"],
      ["Exceptions (review)", "180 req · 120 alloc · Action"],
    ],
    note: "Operations leads close queue bottlenecks while strictly protecting donor-team minimums.",
  },
  {
    id: "senior-op",
    role: "Senior Operator",
    title: "Team Execution",
    sidebarItems: ["My work", "Team queues", "Quality", "Exceptions", "Knowledge"],
    activeNavIdx: 1,
    Icon: Headphones,
    shortDesc: "Runs the team, clears exceptions and ensures quality.",
    commitment: "Invoice processing · 1,200 due Apr 13",
    focusMetricLabel: "Sample QA pass rate",
    focusMetricValue: "99.2% (+0.6 pp)",
    highlights: [
      ["Open items", "428 active in queue"],
      ["In progress", "312 verified cleanly"],
      ["Review / At risk", "96 review · 24 at risk"],
    ],
    note: "Senior operators supervise daily cutoffs, clear escalated exceptions and safeguard sample QA.",
  },
  {
    id: "operator",
    role: "Operator",
    title: "My Work & Rules",
    sidebarItems: ["My queue", "Assigned work", "Guidance", "References"],
    activeNavIdx: 0,
    Icon: UserCheck,
    shortDesc: "Processes individual invoices with context and built-in guidance.",
    commitment: "Active Item · INV-4082",
    focusMetricLabel: "Base subtotal match",
    focusMetricValue: "₹48,000 matched PO-8841",
    highlights: [
      ["INV-4082 · Northstar", "₹500 freight · hold L2 sign-off"],
      ["INV-4083 · Eastline", "₹72,000 · PO matched"],
      ["INV-4084 · Meridian", "₹36,500 · Ready to post"],
    ],
    note: "Operators execute individual items with contextual rules and receipts surfaced automatically.",
  },
] as const;

const SLOT_POSITIONS = [
  { left: "0%", top: 44, width: "36%", scale: 0.87, rotateY: 6, z: -42, zIndex: 2 },
  { left: "15%", top: 14, width: "56%", scale: 1, rotateY: 0, z: 72, zIndex: 20 },
  { left: "58%", top: 34, width: "31%", scale: 0.9, rotateY: -6, z: -28, zIndex: 8 },
  { left: "73%", top: 54, width: "27%", scale: 0.84, rotateY: -9, z: -56, zIndex: 4 },
] as const;

export function PulseRolePerspectives() {
  const [focused, setFocused] = useState<RoleId>("ops-lead");
  const prefersReduced = useReducedMotion() ?? false;
  const activeRole = ROLES.find((r) => r.id === focused) ?? ROLES[1]!;

  return (
    <section
      className="ek-band-ivory"
      aria-labelledby="pulse-roles-heading"
      style={{ position: "relative", overflow: "clip" }}
    >
      <SpatialStage3D
        variant="pulse-roles"
        className="ek-roles-canvas"
      />
      <div className="ed-wrap" style={{ display: "grid", gap: "1.65rem", position: "relative", zIndex: 1 }}>
        {/* Header Row */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
          <div>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#0B6158" }}>
              EKARVO PULSE · ROLE PERSPECTIVE
            </span>
            <h2 id="pulse-roles-heading" style={{ marginTop: "0.35rem", marginBottom: "0.45rem" }}>
              Four perspectives on the same operation.
            </h2>
            <p style={{ margin: 0, color: "#45584F", maxWidth: "56ch" }}>
              See how a single operational commitment — processing 1,200 invoices — is planned, managed, executed and monitored across different roles in Pulse.
            </p>
          </div>

          <div role="tablist" aria-label="Select Pulse operating role" onKeyDown={navigateProductTabs} style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            {ROLES.map((r) => {
              const Icon = r.Icon;
              const selected = focused === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setFocused(r.id)}
                  style={{
                    minHeight: 44,
                    padding: "0.52rem 0.92rem",
                    borderRadius: 8,
                    border: `1.5px solid ${selected ? "#0B6158" : "#C5D3CB"}`,
                    background: selected ? "#0D2622" : "#FFFFFF",
                    color: selected ? "#FFFFFF" : "#0D2622",
                    fontSize: "0.875rem",
                    fontWeight: 620,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    cursor: "pointer",
                  }}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{r.role}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Panoramic 3D Perspective Stage (Refs -23..-26) */}
        <div className="pd-desktop-only">
          <div
            style={{
              position: "relative",
              minHeight: 430,
              maxWidth: 1240,
              marginInline: "auto",
              perspective: 1650,
              transformStyle: "preserve-3d",
            }}
          >
            {ROLES.map((win, idx) => {
              const isFront = focused === win.id;
              const activeIdx = ROLES.findIndex((r) => r.id === focused);
              let slotIdx = 1;
              if (!isFront) {
                if (idx < activeIdx) {
                  slotIdx = 0;
                } else {
                  const rightOffset = idx - activeIdx;
                  slotIdx = rightOffset === 1 ? 2 : 3;
                }
                if (activeIdx === 0 && idx === 1) slotIdx = 2;
                if (activeIdx === 0 && idx >= 2) slotIdx = 3;
                if (activeIdx === 3 && idx === 0) slotIdx = 0;
              }
              const slot = SLOT_POSITIONS[slotIdx]!;
              const Icon = win.Icon;

              return (
                <motion.div
                  key={win.id}
                  layout
                  role="button"
                  tabIndex={0}
                  aria-pressed={isFront}
                  onClick={() => setFocused(win.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setFocused(win.id);
                    }
                  }}
                  animate={{
                    left: slot.left,
                    top: slot.top,
                    width: slot.width,
                    scale: isFront ? 1 : slot.scale,
                    rotateY: prefersReduced ? 0 : isFront ? 0 : slot.rotateY,
                    z: prefersReduced ? 0 : isFront ? 72 : slot.z,
                    zIndex: isFront ? 20 : slot.zIndex,
                  }}
                  transition={prefersReduced ? { duration: 0 } : { type: "spring", stiffness: 220, damping: 26 }}
                  style={{
                    position: "absolute",
                    transformOrigin: "center center",
                    transformStyle: "preserve-3d",
                    cursor: "pointer",
                  }}
                >
                  {/* Floating Role Pill */}
                  <div style={{ marginBottom: "0.42rem", display: "flex", justifyContent: isFront ? "flex-start" : "center" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        padding: "0.28rem 0.72rem",
                        borderRadius: 999,
                        background: isFront ? "#0D2622" : "#FFFFFF",
                        color: isFront ? "#FFFFFF" : "#0D2622",
                        border: `1px solid ${isFront ? "#0D2622" : "#C5D4CC"}`,
                        fontSize: "0.78rem",
                        fontWeight: 680,
                        boxShadow: "0 6px 14px rgba(13, 38, 34, 0.08)",
                      }}
                    >
                      <Icon size={13} aria-hidden="true" />
                      <span>{win.role}</span>
                    </span>
                  </div>

                  {/* Solid Application Frame with Dark-Emerald Sidebar on Every Window */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: isFront ? "132px minmax(0, 1fr)" : "94px minmax(0, 1fr)",
                      background: isFront ? "#FFFFFF" : "#F3F6F4",
                      color: "#0D2622",
                      borderRadius: 12,
                      border: `1.5px solid ${isFront ? "#0B6158" : "#C4D3CB"}`,
                      boxShadow: isFront
                        ? "0 32px 72px -12px rgba(13, 38, 34, 0.28)"
                        : "0 14px 32px rgba(16, 47, 41, 0.1)",
                      overflow: "hidden",
                      minHeight: 332,
                    }}
                  >
                    <div
                      style={{
                        background: "linear-gradient(180deg, #0D2622 0%, #091D1A 100%)",
                        color: "#E4EFEA",
                        padding: "0.8rem 0.55rem",
                        display: "grid",
                        alignContent: "start",
                        gap: "0.6rem",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                        <Activity size={14} color="#8FE2C4" aria-hidden="true" />
                        <div>
                          <strong style={{ display: "block", fontSize: "0.82rem", color: "#FFFFFF", lineHeight: 1.05 }}>Pulse</strong>
                          <span style={{ fontSize: "0.62rem", color: "#9CBAB0" }}>{win.role}</span>
                        </div>
                      </div>
                      <div style={{ display: "grid", gap: "0.18rem", fontSize: "0.7rem" }}>
                        {win.sidebarItems.map((n, i) => (
                          <div
                            key={n}
                            style={{
                              padding: "0.3rem 0.45rem",
                              borderRadius: 5,
                              background: i === win.activeNavIdx ? "rgba(23,107,97,0.68)" : "transparent",
                              color: i === win.activeNavIdx ? "#FFFFFF" : "#B8CEC5",
                              fontWeight: i === win.activeNavIdx ? 650 : 500,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {n}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Distinct Role-Specific Workspace Body */}
                    <div style={{ padding: "0.9rem 1rem", display: "grid", gap: "0.68rem", alignContent: "start" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", borderBottom: "1px solid #E2EAE5", paddingBottom: "0.45rem" }}>
                        <div>
                          <strong style={{ display: "block", fontSize: "0.92rem", color: "#0D2622" }}>{win.title}</strong>
                          <span style={{ fontSize: "0.72rem", color: "#45584F" }}>{win.commitment}</span>
                        </div>
                        {isFront ? (
                          <span style={{ padding: "0.18rem 0.52rem", borderRadius: 5, background: "#ECF5F1", color: "#094A43", fontSize: "0.72rem", fontWeight: 700 }}>
                            Focused
                          </span>
                        ) : (
                          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#094A43" }}>Select →</span>
                        )}
                      </div>

                      {/* Role-Specific Miniature Visualization */}
                      {win.id === "leadership" && (
                        <svg viewBox="0 0 260 66" width="100%" aria-hidden="true">
                          <line x1={12} y1={52} x2={248} y2={52} stroke="#DCE4DE" />
                          <path d="M 16 44 L 68 38 L 122 30 L 178 24 L 236 16" fill="none" stroke="#0B6158" strokeWidth={2.2} />
                          {[16, 68, 122, 178, 236].map((x, i) => (
                            <circle key={x} cx={x} cy={[44, 38, 30, 24, 16][i]} r={3} fill="#FFFFFF" stroke="#0B6158" strokeWidth={2} />
                          ))}
                          <text x={16} y={62} fontSize="8" fill="#45584F">85% SLA</text>
                          <text x={215} y={13} fontSize="8" fill="#0B6158" fontWeight="700">98.4%</text>
                        </svg>
                      )}

                      {win.id === "ops-lead" && (
                        <svg viewBox="0 0 340 72" width="100%" aria-hidden="true">
                          {[35, 42, 48, 52, 56, 60].map((h, i) => (
                            <g key={i}>
                              <rect x={16 + i * 52} y={60 - h} width={28} height={h} rx={2.5} fill={i === 5 ? "#7AC1A7" : "#0D4B43"} />
                              <text x={30 + i * 52} y={70} fontSize="8" fill="#45584F" textAnchor="middle">
                                {["Mar 3", "Mar 10", "Mar 17", "Mar 24", "Mar 31", "Apr 13"][i]}
                              </text>
                            </g>
                          ))}
                          <path d="M 30 34 L 82 28 L 134 22 L 186 18 L 238 14 L 290 10" fill="none" stroke="#0B6158" strokeWidth={1.8} />
                        </svg>
                      )}

                      {win.id === "senior-op" && (
                        <svg viewBox="0 0 260 66" width="100%" aria-hidden="true">
                          {[28, 34, 42, 48].map((h, i) => (
                            <rect key={i} x={24 + i * 56} y={56 - h} width={32} height={h} rx={2.5} fill="#0B6158" />
                          ))}
                          <text x={130} y={64} fontSize="8" fill="#45584F" textAnchor="middle">Team weekly throughput</text>
                        </svg>
                      )}

                      {win.id === "operator" && (
                        <div style={{ padding: "0.48rem 0.65rem", borderRadius: 7, background: "#FDF4E4", border: "1px solid #E0B677", fontSize: "0.74rem", color: "#6D4110", fontWeight: 600 }}>
                          Rule v3.2 §4.3 active · Hold ₹500 freight for L2 approval
                        </div>
                      )}

                      <div style={{ padding: "0.52rem 0.72rem", borderRadius: 8, background: "#ECF5F1", border: "1px solid #B9DCCE", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.3rem" }}>
                        <span style={{ fontSize: "0.74rem", color: "#354940" }}>{win.focusMetricLabel}</span>
                        <strong style={{ fontSize: "0.88rem", color: "#094A43" }}>{win.focusMetricValue}</strong>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: isFront ? "repeat(3, minmax(0, 1fr))" : "1fr", gap: "0.5rem" }}>
                        {win.highlights.slice(0, isFront ? 3 : 2).map(([label, desc]) => (
                          <div key={label} style={{ padding: "0.52rem 0.65rem", borderRadius: 7, background: "#FAFBF9", border: "1px solid #DCE4DE" }}>
                            <strong style={{ display: "block", fontSize: "0.76rem", color: "#0D2622" }}>{label}</strong>
                            <span style={{ display: "block", marginTop: "0.15rem", fontSize: "0.72rem", color: "#45584F", lineHeight: 1.35 }}>{desc}</span>
                          </div>
                        ))}
                      </div>

                      {isFront && (
                        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.78rem", color: "#354940" }}>
                          {win.id === "senior-op" ? (
                            <ShieldAlert size={14} color="#9E5E16" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 size={14} color="#0B6158" aria-hidden="true" />
                          )}
                          <span>{win.note}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Unified Bottom Role Narrative Strip */}
          <div
            style={{
              maxWidth: 1240,
              marginInline: "auto",
              background: "#FFFFFF",
              borderRadius: 11,
              border: "1px solid #D5E0D9",
              padding: "0.75rem 1rem",
              display: "grid",
              gridTemplateColumns: "1.1fr repeat(4, minmax(0, 1fr))",
              gap: "0.65rem",
              alignItems: "stretch",
            }}
          >
            <div style={{ padding: "0.35rem 0.5rem", display: "grid", alignContent: "center" }}>
              <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#0B6158", textTransform: "uppercase" }}>The same commitment</span>
              <strong style={{ fontSize: "0.84rem", color: "#0D2622", marginTop: "0.15rem" }}>Process 1,200 invoices</strong>
            </div>
            {ROLES.map((r) => {
              const Icon = r.Icon;
              const selected = r.id === focused;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setFocused(r.id)}
                  style={{
                    textAlign: "left",
                    padding: "0.52rem 0.68rem",
                    borderRadius: 8,
                    border: `1px solid ${selected ? "#0B6158" : "transparent"}`,
                    background: selected ? "#ECF5F1" : "transparent",
                    cursor: "pointer",
                    display: "grid",
                    gap: "0.16rem",
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontSize: "0.8rem", fontWeight: 700, color: "#0D2622" }}>
                    <Icon size={13} color="#0B6158" aria-hidden="true" /> {r.role}
                  </span>
                  <span style={{ fontSize: "0.72rem", color: "#45584F", lineHeight: 1.32 }}>{r.shortDesc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile Dedicated Perspective View */}
        <div
          className="pd-mobile-card"
          style={{
            background: "#FFFFFF",
            borderRadius: 12,
            border: "1.5px solid #0B6158",
            padding: "1rem",
            boxShadow: "0 18px 42px rgba(13, 38, 34, 0.12)",
          }}
        >
          <strong style={{ fontSize: "1rem", color: "#0D2622" }}>{activeRole.role} · {activeRole.title}</strong>
          <div style={{ padding: "0.65rem 0.75rem", borderRadius: 8, background: "#ECF5F1", border: "1px solid #B9DCCE" }}>
            <div style={{ fontSize: "0.75rem", color: "#354940" }}>{activeRole.focusMetricLabel}</div>
            <strong style={{ fontSize: "1.05rem", color: "#094A43" }}>{activeRole.focusMetricValue}</strong>
          </div>
          <div style={{ display: "grid", gap: "0.5rem" }}>
            {activeRole.highlights.map(([label, desc]) => (
              <div key={label} style={{ padding: "0.65rem", borderRadius: 7, background: "#F8FAF9", border: "1px solid #DCE4DE" }}>
                <strong style={{ display: "block", fontSize: "0.84rem", color: "#0D2622" }}>{label}</strong>
                <span style={{ fontSize: "0.78rem", color: "#45584F" }}>{desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
