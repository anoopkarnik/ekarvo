"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, ShieldAlert } from "lucide-react";

type RoleId = "leadership" | "ops-lead" | "senior-op" | "operator";

const ROLES: readonly {
  id: RoleId;
  role: string;
  title: string;
  commitment: string;
  focusMetricLabel: string;
  focusMetricValue: string;
  pos: { left: string; top: string };
  highlights: readonly [string, string][];
  note: string;
}[] = [
  {
    id: "leadership",
    role: "Leadership",
    title: "Portfolio Command Center",
    commitment: "AP Close Peak (+200 inv.) · Northstar & Meridian",
    focusMetricLabel: "Retained contribution",
    focusMetricValue: "₹35 / ₹100 (+40%)",
    pos: { left: "0%", top: "0px" },
    highlights: [
      ["Meridian Health commitment", "103.6% SLA protected · 0 penalty exposure"],
      ["Northstar AP peak intake", "Accepted via 120 flex + 80 automated rules"],
      ["Margin consequence", "Unit cost drops ₹75 -> ₹65 cleanly"],
    ],
    note: "Portfolio owners verify margin impact and SLA safety across client contracts before approving intake.",
  },
  {
    id: "ops-lead",
    role: "Operations Lead",
    title: "Capacity & Shift Allocation",
    commitment: "Shift W2 · Invoice Matching + Claims Intake South",
    focusMetricLabel: "Net recovery capacity",
    focusMetricValue: "+476 u (Donor 103.6%)",
    pos: { left: "8%", top: "68px" },
    highlights: [
      ["Donor team headroom", "909 available vs. 877 protected units"],
      ["Flex transfer applied", "+2 certified operators from Payment Posting"],
      ["Overtime exposure", "Optional 1 hr contingency only if volume spikes"],
    ],
    note: "Operations leads balance donor-team protection against queue bottlenecks across live shift windows.",
  },
  {
    id: "senior-op",
    role: "Senior Operator",
    title: "Quality Audits & Escalations",
    commitment: "Exception Desk · Invoice matching v3.2 & CARC 16",
    focusMetricLabel: "Held for sign-off",
    focusMetricValue: "2 items (INV-4082 · CLM-419)",
    pos: { left: "16%", top: "136px" },
    highlights: [
      ["INV-4082 freight variance", "+₹500 surcharge held above 2.0% ceiling"],
      ["Sampling audit rate", "99.2% DQA pass rate across Pod B close"],
      ["Coaching dispatch", "2 CARC 16 notes queued prior to second shift"],
    ],
    note: "Senior operators resolve threshold exceptions and safeguard sample quality across every batch.",
  },
  {
    id: "operator",
    role: "Operator",
    title: "Personal Queue & Guidance",
    commitment: "Daily Work Queue · Priya Nair",
    focusMetricLabel: "Next due batch",
    focusMetricValue: "INV-4082 · 16:30 IST",
    pos: { left: "24%", top: "204px" },
    highlights: [
      ["INV-4080 & INV-4081", "Three-way PO matched & receipt posted"],
      ["INV-4082 (current)", "Freight surcharge +₹500 routed to Controller"],
      ["Live guidance surfaced", "Rule v3.2 · Verify GRN-408 before posting"],
    ],
    note: "Frontline operators execute queued work with contextual rules attached right beside every record.",
  },
] as const;

export function PulseRolePerspectives() {
  const [focused, setFocused] = useState<RoleId>("ops-lead");
  const prefersReduced = useReducedMotion() ?? false;
  const activeRole = ROLES.find((r) => r.id === focused) ?? ROLES[1]!;

  return (
    <section className="ek-band-ivory" aria-labelledby="pulse-roles-heading">
      <div className="ed-wrap" style={{ display: "grid", gap: "1.85rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
          <div>
            <h2 id="pulse-roles-heading" style={{ marginBottom: "0.45rem" }}>
              Four perspectives on the same operation.
            </h2>
            <p style={{ margin: 0, color: "#45584F", maxWidth: "52ch" }}>
              Select any operational role to bring its workspace forward while the shared business commitment stays consistent underneath.
            </p>
          </div>

          <div role="tablist" aria-label="Select Pulse operating role" style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            {ROLES.map((r) => {
              const selected = focused === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setFocused(r.id)}
                  style={{
                    minHeight: 44,
                    padding: "0.55rem 0.95rem",
                    borderRadius: 8,
                    border: `1.5px solid ${selected ? "#0B6158" : "#C5D3CB"}`,
                    background: selected ? "#0D2622" : "#FFFFFF",
                    color: selected ? "#FFFFFF" : "#102F29",
                    fontSize: "0.875rem",
                    fontWeight: 620,
                    cursor: "pointer",
                  }}
                >
                  {r.role}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Asymmetric Overlapping Staircase (75% active front window) */}
        <div className="pd-desktop-only">
          <div style={{ position: "relative", minHeight: 540, maxWidth: 1240, marginInline: "auto" }}>
            {ROLES.map((win, idx) => {
              const isFront = focused === win.id;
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
                    y: isFront ? -8 : 0,
                    scale: isFront ? 1 : 0.975,
                    opacity: 1,
                  }}
                  transition={prefersReduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 28 }}
                  style={{
                    position: "absolute",
                    left: win.pos.left,
                    top: win.pos.top,
                    width: "75%",
                    minHeight: 300,
                    zIndex: isFront ? 20 : idx + 1,
                    background: isFront ? "#FFFFFF" : "#F3F7F4",
                    color: "#0D2622",
                    borderRadius: 12,
                    border: `1.5px solid ${isFront ? "#0B6158" : "#C4D3CB"}`,
                    boxShadow: isFront
                      ? "0 34px 74px rgba(13, 38, 34, 0.24)"
                      : "0 14px 30px rgba(16, 47, 41, 0.08)",
                    cursor: "pointer",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "0.75rem 1.15rem",
                      background: isFront ? "#0D2622" : "#E6EFEA",
                      color: isFront ? "#FFFFFF" : "#0D2622",
                      borderBottom: "1px solid #C9D7D0",
                      fontSize: "0.9rem",
                    }}
                  >
                    <strong>{win.role} · {win.title}</strong>
                    <span style={{ color: isFront ? "#8FE2C4" : "#094A43", fontWeight: 650, fontSize: "0.8125rem" }}>
                      {isFront ? "Focused perspective" : "Bring forward"}
                    </span>
                  </div>

                  <div style={{ padding: "1.15rem 1.25rem", display: "grid", gap: "0.95rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", alignItems: "center", paddingBottom: "0.65rem", borderBottom: "1px solid #E5ECE8" }}>
                      <div>
                        <span style={{ display: "block", fontSize: "0.75rem", color: "#45584F" }}>Shared operational object</span>
                        <strong style={{ fontSize: "0.95rem", color: "#0D2622" }}>{win.commitment}</strong>
                      </div>
                      <div style={{ padding: "0.45rem 0.75rem", borderRadius: 7, background: "#ECF5F1", border: "1px solid #B9DCCE" }}>
                        <span style={{ display: "block", fontSize: "0.72rem", color: "#354940" }}>{win.focusMetricLabel}</span>
                        <strong style={{ fontSize: "1rem", color: "#094A43" }}>{win.focusMetricValue}</strong>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.75rem" }}>
                      {win.highlights.map(([label, desc]) => (
                        <div key={label} style={{ padding: "0.75rem", borderRadius: 8, background: "#F8FAF9", border: "1px solid #DCE4DE" }}>
                          <strong style={{ display: "block", fontSize: "0.8125rem", color: "#0D2622" }}>{label}</strong>
                          <span style={{ display: "block", marginTop: "0.25rem", fontSize: "0.78rem", color: "#45584F", lineHeight: 1.4 }}>{desc}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.84rem", color: "#45584F" }}>
                      {win.id === "senior-op" ? (
                        <ShieldAlert size={15} color="#9E5E16" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 size={15} color="#0B6158" aria-hidden="true" />
                      )}
                      <span>{win.note}</span>
                    </div>
                  </div>
                </motion.div>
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
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: "1rem", color: "#0D2622" }}>{activeRole.role} · {activeRole.title}</strong>
          </div>
          <div style={{ padding: "0.65rem 0.75rem", borderRadius: 8, background: "#ECF5F1", border: "1px solid #B9DCCE" }}>
            <div style={{ fontSize: "0.75rem", color: "#45584F" }}>{activeRole.focusMetricLabel}</div>
            <strong style={{ fontSize: "1.1rem", color: "#0B6158" }}>{activeRole.focusMetricValue}</strong>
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
