"use client";

import { useState } from "react";

type RoleId = "leadership" | "ops-lead" | "senior-op" | "operator";

const ROLES: readonly {
  id: RoleId;
  role: string;
  viewName: string;
  summary: string;
  metrics: readonly { label: string; value: string }[];
  highlightRow: string;
  pos: { left: string; top: string; width: string };
}[] = [
  {
    id: "leadership",
    role: "Leadership",
    viewName: "Portfolio Command Center",
    summary: "Account-wide margin health, service SLA attainment and multi-site capacity balance.",
    metrics: [
      { label: "Accounts healthy", value: "11 / 12" },
      { label: "Portfolio margin", value: "26.4%" },
      { label: "Protected SLA", value: "97.8%" },
    ],
    highlightRow: "Meridian Health fixed-retainer margin improves +1.4 pts after recovery.",
    pos: { left: "0%", top: "0px", width: "62%" },
  },
  {
    id: "ops-lead",
    role: "Operations Lead",
    viewName: "Capacity & Queue Allocation",
    summary: "Balance shift staffing, approve donor transfers and manage 17:00 cutoffs safely.",
    metrics: [
      { label: "Gap closed", value: "476 u" },
      { label: "Donor headroom", value: "103.6%" },
      { label: "Residual queue", value: "155 u" },
    ],
    highlightRow: "+2 flex from Claims South approved while holding 909 u above 877 floor.",
    pos: { left: "16%", top: "68px", width: "60%" },
  },
  {
    id: "senior-op",
    role: "Senior Operator",
    viewName: "Quality & Team Delivery",
    summary: "Review ambiguous exceptions, coach specialists and inspect first-pass QA accuracy.",
    metrics: [
      { label: "First-pass QA", value: "98.1%" },
      { label: "Exception hold", value: "2 items" },
      { label: "Coaching focus", value: "CARC 16" },
    ],
    highlightRow: "Two unverified claim mismatches held cleanly for specialist sign-off.",
    pos: { left: "36%", top: "136px", width: "58%" },
  },
  {
    id: "operator",
    role: "Operator",
    viewName: "Personal Queue & Performance",
    summary: "Clear assigned cases with live SOP checklists and verified receipt confirmation.",
    metrics: [
      { label: "Shift target", value: "48 / 50 u" },
      { label: "Audit score", value: "99.0%" },
      { label: "Guided steps", value: "Active" },
    ],
    highlightRow: "Next item CLM-412 pre-loaded with EOB highlights and payer policy rules.",
    pos: { left: "10%", top: "212px", width: "54%" },
  },
] as const;

export function PulseRoleStaircase() {
  const [focused, setFocused] = useState<RoleId>("ops-lead");

  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
        <div>
          <h2 style={{ marginBottom: "0.55rem" }}>
            Different responsibilities.
            <br />
            One operating picture.
          </h2>
          <p style={{ margin: 0, color: "#52645A", maxWidth: "44ch" }}>
            Select any role to bring its workspace forward without fragmenting underlying operating truth.
          </p>
        </div>

        <div role="tablist" aria-label="Select Pulse operating role" className="ek-seg-group">
          {ROLES.map((r) => (
            <button
              key={r.id}
              type="button"
              role="tab"
              aria-selected={focused === r.id}
              className="ek-seg-btn ek-seg-btn--light"
              onClick={() => setFocused(r.id)}
            >
              {r.role}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Overlapping Staircase Composition (~70% visible per window) */}
      <div className="ek-k-viewport--desktop-only">
        <div style={{ position: "relative", minHeight: 410, maxWidth: 1180, marginInline: "auto" }}>
          {ROLES.map((win, idx) => {
            const isFront = focused === win.id;
            return (
              <div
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
                style={{
                  position: "absolute",
                  left: win.pos.left,
                  top: win.pos.top,
                  width: win.pos.width,
                  zIndex: isFront ? 10 : idx + 1,
                  background: isFront ? "#FFFFFF" : "#F7FAF8",
                  color: "#102F29",
                  borderRadius: 10,
                  border: `1.5px solid ${isFront ? "#176B61" : "#C6D4CC"}`,
                  boxShadow: isFront
                    ? "0 28px 64px rgba(13, 38, 34, 0.2)"
                    : "0 14px 30px rgba(16, 47, 41, 0.08)",
                  transform: isFront ? "translateY(-6px)" : "translateY(0)",
                  transition: "transform 350ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 350ms ease, border-color 250ms ease",
                  cursor: "pointer",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.62rem 1rem",
                    background: isFront ? "#0D2622" : "#EDF3EF",
                    color: isFront ? "#FFFFFF" : "#102F29",
                    borderBottom: "1px solid #D5E0D9",
                    fontSize: "0.8125rem",
                  }}
                >
                  <strong>{win.role} · {win.viewName}</strong>
                  <span style={{ color: isFront ? "#B9DCCE" : "#176B61", fontWeight: 650 }}>
                    {isFront ? "Focused view" : "Click to bring forward"}
                  </span>
                </div>
                <div style={{ padding: "0.9rem 1rem", display: "grid", gap: "0.65rem" }}>
                  <p style={{ margin: 0, fontSize: "0.875rem", color: "#52645A" }}>{win.summary}</p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.5rem" }}>
                    {win.metrics.map((m) => (
                      <div key={m.label} style={{ padding: "0.45rem 0.6rem", borderRadius: 5, background: "#F5F8F6", border: "1px solid #E1E9E3" }}>
                        <span style={{ display: "block", fontSize: "0.75rem", color: "#52645A" }}>{m.label}</span>
                        <strong style={{ fontSize: "1rem", color: "#102F29" }}>{m.value}</strong>
                      </div>
                    ))}
                  </div>
                  <div style={{ fontSize: "0.8125rem", color: "#176B61", fontWeight: 600 }}>
                    {win.highlightRow}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile Focused Role View */}
      <div className="ek-k-mobile-view">
        {ROLES.filter((r) => r.id === focused).map((win) => (
          <div
            key={win.id}
            style={{
              background: "#FFFFFF",
              borderRadius: 9,
              border: "1px solid #176B61",
              padding: "1rem",
              display: "grid",
              gap: "0.65rem",
            }}
          >
            <strong style={{ color: "#102F29" }}>{win.role} · {win.viewName}</strong>
            <p style={{ margin: 0, fontSize: "0.875rem", color: "#52645A" }}>{win.summary}</p>
            <div style={{ fontSize: "0.8125rem", color: "#176B61", fontWeight: 600 }}>{win.highlightRow}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
