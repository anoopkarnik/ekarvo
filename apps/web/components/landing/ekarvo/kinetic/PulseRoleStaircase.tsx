"use client";

import { useState } from "react";

type RoleId = "leadership" | "ops-lead" | "senior-op" | "operator";

const ROLES: readonly {
  id: RoleId;
  role: string;
  viewName: string;
  pos: { left: string; top: string; width: string };
}[] = [
  { id: "leadership", role: "Leadership", viewName: "Portfolio Command Center", pos: { left: "0%", top: "0px", width: "74%" } },
  { id: "ops-lead", role: "Operations Lead", viewName: "Capacity & Shift Allocation", pos: { left: "11%", top: "74px", width: "74%" } },
  { id: "senior-op", role: "Senior Operator", viewName: "Quality Audits & Escalations", pos: { left: "22%", top: "148px", width: "74%" } },
  { id: "operator", role: "Operator", viewName: "Personal Queue & Guidance", pos: { left: "14%", top: "222px", width: "72%" } },
] as const;

export function PulseRoleStaircase() {
  const [focused, setFocused] = useState<RoleId>("ops-lead");

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.25rem" }}>
        <div>
          <h2 style={{ marginBottom: "0.55rem" }}>
            Different responsibilities.{" "}
            <br />
            One operating picture.
          </h2>
          <p style={{ margin: 0, color: "#52645A", maxWidth: "46ch" }}>
            Select any operational role below to bring its full workspace forward.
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

      {/* Desktop Larger Overlapping Staircase (minHeight 515px) */}
      <div className="ek-k-viewport--desktop-only">
        <div style={{ position: "relative", minHeight: 515, maxWidth: 1240, marginInline: "auto" }}>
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
                  minHeight: 280,
                  zIndex: isFront ? 10 : idx + 1,
                  background: isFront ? "#FFFFFF" : "#F6F9F7",
                  color: "#102F29",
                  borderRadius: 11,
                  border: `1.5px solid ${isFront ? "#0E796E" : "#C5D3CB"}`,
                  boxShadow: isFront
                    ? "0 30px 70px rgba(13, 38, 34, 0.22)"
                    : "0 14px 30px rgba(16, 47, 41, 0.08)",
                  transform: isFront ? "translateY(-6px)" : "translateY(0)",
                  transition: "transform 350ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 350ms ease",
                  cursor: "pointer",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.68rem 1.05rem",
                    background: isFront ? "#0D2622" : "#ECF3EE",
                    color: isFront ? "#FFFFFF" : "#102F29",
                    borderBottom: "1px solid #D5E0D9",
                    fontSize: "0.875rem",
                  }}
                >
                  <strong>{win.role} · {win.viewName}</strong>
                  <span style={{ color: isFront ? "#B9DCCE" : "#0E796E", fontWeight: 650, fontSize: "0.8125rem" }}>
                    {isFront ? "Active view" : "Inspect workspace"}
                  </span>
                </div>

                {/* Role-Distinct Workspace Body */}
                <div style={{ padding: "1rem 1.15rem", display: "grid", gap: "0.75rem" }}>
                  {win.id === "leadership" && (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.7fr 0.7fr 0.7fr", fontSize: "0.78rem", color: "#52645A", fontWeight: 700, paddingBottom: "0.3rem", borderBottom: "1px solid #E2EAE5" }}>
                        <span>Account</span><span>Demand</span><span>Gap</span><span>Status</span>
                      </div>
                      {[
                        ["Meridian Health", "6,840 u", "155 u", "△ Watch"],
                        ["Northstar Logistics", "120 inv.", "0 inv.", "○ Healthy"],
                        ["Sterling Care", "2,410 u", "280 u", "◇ Risk"],
                      ].map(([acct, dem, gap, st]) => (
                        <div key={acct} style={{ display: "grid", gridTemplateColumns: "1.2fr 0.7fr 0.7fr 0.7fr", fontSize: "0.8125rem", paddingBlock: "0.22rem" }}>
                          <strong>{acct}</strong><span>{dem}</span><span>{gap}</span><span style={{ fontWeight: 650 }}>{st}</span>
                        </div>
                      ))}
                    </>
                  )}

                  {win.id === "ops-lead" && (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.6rem" }}>
                        <div style={{ padding: "0.55rem 0.7rem", background: "#EAF4EF", borderRadius: 6, fontSize: "0.8125rem" }}>
                          <span style={{ color: "#52645A", display: "block" }}>Reallocation</span>
                          <strong>+2 flex (+318 u)</strong>
                        </div>
                        <div style={{ padding: "0.55rem 0.7rem", background: "#F7F9F8", borderRadius: 6, fontSize: "0.8125rem" }}>
                          <span style={{ color: "#52645A", display: "block" }}>Targeted OT</span>
                          <strong>1 hr (+158 u)</strong>
                        </div>
                        <div style={{ padding: "0.55rem 0.7rem", background: "#F7F9F8", borderRadius: 6, fontSize: "0.8125rem" }}>
                          <span style={{ color: "#52645A", display: "block" }}>Donor buffer</span>
                          <strong>909 / 877 floor</strong>
                        </div>
                      </div>
                      <div style={{ padding: "0.65rem 0.8rem", background: "#F7F9F8", borderRadius: 6, border: "1px solid #DCE3E8", fontSize: "0.8125rem" }}>
                        <strong>Queue Intervention Applied:</strong> Claims South releases 2 certified operators while preserving 32 units headroom before 17:00 cutoff.
                      </div>
                    </>
                  )}

                  {win.id === "senior-op" && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      <div style={{ padding: "0.7rem", background: "#F5EDE0", borderRadius: 6, border: "1px solid #BD9254", fontSize: "0.8125rem" }}>
                        <strong style={{ color: "#7B5624" }}>Held Exceptions (2 items)</strong>
                        <div style={{ marginTop: "0.25rem", color: "#102F29" }}>INV-4082 (+2.8% freight variance) &amp; CLM-419 (missing portal receipt).</div>
                      </div>
                      <div style={{ padding: "0.7rem", background: "#EAF4EF", borderRadius: 6, border: "1px solid #0E796E", fontSize: "0.8125rem" }}>
                        <strong>Remediation Queue</strong>
                        <div style={{ marginTop: "0.25rem", color: "#52645A" }}>CARC 16 addendum checklist assigned to Pod B before second shift.</div>
                      </div>
                    </div>
                  )}

                  {win.id === "operator" && (
                    <div style={{ display: "grid", gap: "0.45rem" }}>
                      {[
                        ["Packet #CLM-412 · EOB Code Check", "Completed with payer receipt"],
                        ["Packet #CLM-413 · Secondary Coverage", "Active · Policy rule v2.3 visible"],
                        ["Packet #CLM-419 · Appeal Hold", "Flagged for specialist review"],
                      ].map(([pkt, note]) => (
                        <div key={pkt} style={{ display: "flex", justifyContent: "space-between", padding: "0.52rem 0.7rem", background: "#F7F9F8", borderRadius: 6, border: "1px solid #DCE3E8", fontSize: "0.8125rem" }}>
                          <strong>{pkt}</strong>
                          <span style={{ color: "#0E796E", fontWeight: 600 }}>{note}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="ek-k-mobile-view">
        <div style={{ background: "#FFFFFF", borderRadius: 9, border: "1.5px solid #0E796E", padding: "1rem", display: "grid", gap: "0.55rem" }}>
          <strong style={{ color: "#102F29" }}>
            {ROLES.find((r) => r.id === focused)?.role} · {ROLES.find((r) => r.id === focused)?.viewName}
          </strong>
          <p style={{ margin: 0, fontSize: "0.875rem", color: "#52645A" }}>
            Shared operational metrics, queue headroom and exception queues scoped directly to role accountability.
          </p>
        </div>
      </div>
    </div>
  );
}
