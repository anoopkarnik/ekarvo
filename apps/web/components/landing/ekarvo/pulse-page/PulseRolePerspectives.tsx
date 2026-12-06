"use client";

import { useState } from "react";
import { navigateProductTabs } from "../product-pages/product-tabs";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ClipboardList,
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
  navLabel: string;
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
    title: "Executive View",
    navLabel: "Enterprise",
    Icon: BarChart3,
    shortDesc: "Delivery, risk and commercial impact across accounts",
    commitment: "AP Close North · 1,200 invoices",
    focusMetricLabel: "Proposed delivery commitment",
    focusMetricValue: "1,200 invoices · Approval pending",
    highlights: [
      ["Account commitment", "1,200 invoices · Next week"],
      ["Delivery outlook", "200 beyond existing capacity"],
      ["Commercial impact", "Review transfer cost before approval"],
    ],
    note: "Portfolio owners verify SLA protection and commercial margin before approving additional volume.",
  },
  {
    id: "ops-lead",
    role: "Operations Lead",
    title: "Plan & Allocate",
    navLabel: "Deliver",
    Icon: Layers,
    shortDesc: "Execution, capacity and staffing interventions",
    commitment: "1,200 demand vs. 1,000 base capacity",
    focusMetricLabel: "Combined recovery",
    focusMetricValue: "+120 flex + 80 automation",
    highlights: [
      ["Source queue", "Confirm minimum coverage before moving staff"],
      ["Qualified move", "+2 operators (+120 inv.)"],
      ["Residual exposure", "80 eligible for approved matching rules"],
    ],
    note: "Operations leads close queue bottlenecks while strictly protecting donor-team minimums.",
  },
  {
    id: "senior-op",
    role: "Senior Operator",
    title: "Queues & Quality",
    navLabel: "QA Desk",
    Icon: Headphones,
    shortDesc: "Work progress, exceptions and sample quality",
    commitment: "Exception Desk · 6 items held",
    focusMetricLabel: "Match QA pass rate",
    focusMetricValue: "99.2% (+0.6 pp)",
    highlights: [
      ["INV-4082 · Freight line", "₹500 unlisted · approval required"],
      ["INV-4091 · Review queue", "Carrier docket verification"],
      ["Team queue balance", "112 items processed cleanly"],
    ],
    note: "Senior operators supervise daily cutoffs, clear escalated exceptions and safeguard sample QA.",
  },
  {
    id: "operator",
    role: "Operator",
    title: "My Queue & Rules",
    navLabel: "My Day",
    Icon: UserCheck,
    shortDesc: "Assigned items executed with built-in guidance",
    commitment: "Active Item · INV-4082",
    focusMetricLabel: "Invoice subtotal",
    focusMetricValue: "₹48,000 matched PO-8841",
    highlights: [
      ["Supplier verified", "Northstar Logistics Pvt. Ltd."],
      ["Policy attached", "Invoice matching v3.2 §4.3"],
      ["Next action", "Hold ₹500 freight for L2 sign-off"],
    ],
    note: "Operators execute individual items with contextual rules and receipts surfaced automatically.",
  },
] as const;

const SLOT_POSITIONS = [
  { left: "0%", top: 44, width: "44%", scale: 0.91, zIndex: 2 },
  { left: "14%", top: 18, width: "57%", scale: 1, zIndex: 20 },
  { left: "58%", top: 36, width: "33%", scale: 0.94, zIndex: 8 },
  { left: "73%", top: 58, width: "27%", scale: 0.89, zIndex: 4 },
] as const;

export function PulseRolePerspectives() {
  const [focused, setFocused] = useState<RoleId>("ops-lead");
  const prefersReduced = useReducedMotion() ?? false;
  const activeRole = ROLES.find((r) => r.id === focused) ?? ROLES[1]!;

  return (
    <section className="ek-band-ivory" aria-labelledby="pulse-roles-heading">
      <div className="ed-wrap" style={{ display: "grid", gap: "1.65rem" }}>
        {/* Header Row */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
          <div>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#0B6158" }}>
              ROLE-BASED PERSPECTIVE
            </span>
            <h2 id="pulse-roles-heading" style={{ marginTop: "0.35rem", marginBottom: "0.45rem" }}>
              Four perspectives on the same operation.
            </h2>
            <p style={{ margin: 0, color: "#45584F", maxWidth: "52ch" }}>
              Follow the 1,200-invoice commitment from the leadership review to the operator’s work queue.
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

        {/* Desktop Panoramic Multi-Window Depth Stage */}
        <div className="pd-desktop-only">
          <div style={{ position: "relative", minHeight: 430, maxWidth: 1240, marginInline: "auto" }}>
            {ROLES.map((win, idx) => {
              const isFront = focused === win.id;
              const activeIdx = ROLES.findIndex((r) => r.id === focused);
              // Map active role cleanly into front focal slot (index 1) and fan others left/right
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
                    zIndex: isFront ? 20 : slot.zIndex,
                  }}
                  transition={prefersReduced ? { duration: 0 } : { type: "spring", stiffness: 240, damping: 27 }}
                  style={{
                    position: "absolute",
                    transformOrigin: "center top",
                    cursor: "pointer",
                  }}
                >
                  {/* Floating Label Pill Above Each Window */}
                  <div style={{ marginBottom: "0.45rem", display: "flex", justifyContent: isFront ? "flex-start" : "center" }}>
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

                  {/* Solid Opaque Application Frame (zero ghosting) */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: isFront ? "132px minmax(0, 1fr)" : "minmax(0, 1fr)",
                      background: isFront ? "#FFFFFF" : "#F1F5F2",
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
                    {/* Authentic Pulse Left Navigation Sidebar */}
                    {isFront && (
                      <div
                        style={{
                          background: "linear-gradient(180deg, #0D2622 0%, #091D1A 100%)",
                          color: "#E4EFEA",
                          padding: "0.85rem 0.65rem",
                          display: "grid",
                          alignContent: "start",
                          gap: "0.65rem",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                          <Activity size={15} color="#8FE2C4" aria-hidden="true" />
                          <strong style={{ fontSize: "0.875rem", color: "#FFFFFF" }}>Pulse</strong>
                        </div>
                        <div style={{ display: "grid", gap: "0.2rem", fontSize: "0.74rem" }}>
                          {["Plan", "Deliver", "Perform", "Assure", "Economics"].map((n, i) => (
                            <div
                              key={n}
                              style={{
                                padding: "0.36rem 0.5rem",
                                borderRadius: 5,
                                background: i === 1 ? "rgba(23,107,97,0.65)" : "transparent",
                                color: i === 1 ? "#FFFFFF" : "#B8CEC5",
                                fontWeight: i === 1 ? 650 : 500,
                              }}
                            >
                              {n}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Main Role Workspace Body */}
                    <div style={{ padding: "0.95rem 1.05rem", display: "grid", gap: "0.75rem", alignContent: "start" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", borderBottom: "1px solid #E2EAE5", paddingBottom: "0.55rem" }}>
                        <div>
                          <strong style={{ display: "block", fontSize: "0.94rem", color: "#0D2622" }}>{win.role} · {win.title}</strong>
                          <span style={{ fontSize: "0.74rem", color: "#45584F" }}>{win.commitment}</span>
                        </div>
                        {isFront ? (
                          <span style={{ padding: "0.2rem 0.55rem", borderRadius: 5, background: "#ECF5F1", color: "#094A43", fontSize: "0.74rem", fontWeight: 700 }}>
                            Focused
                          </span>
                        ) : (
                          <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "#094A43" }}>
                            Select →
                          </span>
                        )}
                      </div>

                      <div style={{ padding: "0.65rem 0.8rem", borderRadius: 8, background: "#ECF5F1", border: "1px solid #B9DCCE", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.3rem" }}>
                        <span style={{ fontSize: "0.75rem", color: "#354940" }}>{win.focusMetricLabel}</span>
                        <strong style={{ fontSize: "0.92rem", color: "#094A43" }}>{win.focusMetricValue}</strong>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: isFront ? "repeat(3, minmax(0, 1fr))" : "1fr", gap: "0.55rem" }}>
                        {win.highlights.slice(0, isFront ? 3 : 2).map(([label, desc]) => (
                          <div key={label} style={{ padding: "0.62rem 0.72rem", borderRadius: 7, background: "#FAFBF9", border: "1px solid #DCE4DE" }}>
                            <strong style={{ display: "block", fontSize: "0.78rem", color: "#0D2622" }}>{label}</strong>
                            <span style={{ display: "block", marginTop: "0.2rem", fontSize: "0.74rem", color: "#45584F", lineHeight: 1.38 }}>{desc}</span>
                          </div>
                        ))}
                      </div>

                      {isFront && (
                        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.8rem", color: "#354940", marginTop: "0.15rem" }}>
                          {win.id === "senior-op" ? (
                            <ShieldAlert size={15} color="#9E5E16" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 size={15} color="#0B6158" aria-hidden="true" />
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
              gridTemplateColumns: "1.15fr repeat(4, minmax(0, 1fr))",
              gap: "0.65rem",
              alignItems: "stretch",
            }}
          >
            <div style={{ padding: "0.35rem 0.5rem", display: "grid", alignContent: "center" }}>
              <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#0B6158", textTransform: "uppercase" }}>Shared commitment</span>
              <strong style={{ fontSize: "0.84rem", color: "#0D2622", marginTop: "0.15rem" }}>Invoice Matching · 1,200 u</strong>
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
