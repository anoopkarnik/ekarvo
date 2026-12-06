"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { DriveWorkspaceShowcase } from "./DriveWorkspaceShowcase";

type ProductKey = "pulse" | "drive";

export function ProductExhibition() {
  const [active, setActive] = useState<ProductKey>("pulse");
  const [direction, setDirection] = useState<1 | -1>(1);
  const touchStartX = useRef<number | null>(null);

  const select = (next: ProductKey) => {
    if (next === active) return;
    setDirection(next === "drive" ? 1 : -1);
    setActive(next);
  };

  const isPulse = active === "pulse";

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      <div>
        <h2 style={{ marginBottom: "0.55rem" }}>Two products. One connected operation.</h2>
        <p style={{ margin: 0, color: "#52645A", maxWidth: "46ch" }}>
          Understand how work should be delivered, then apply the expertise needed to deliver it.
        </p>
      </div>

      {/* Shared baseline with moving underline: Ekarvo Pulse | Ekarvo Drive */}
      <div
        role="tablist"
        aria-label="Explore Ekarvo products"
        style={{
          position: "relative",
          display: "inline-grid",
          gridTemplateColumns: "1fr 1fr",
          width: "fit-content",
          maxWidth: "100%",
          borderBottom: "1px solid #CFD9D3",
          gap: "2.25rem",
        }}
      >
        {(
          [
            { id: "pulse", label: "Ekarvo Pulse" },
            { id: "drive", label: "Ekarvo Drive" },
          ] as const
        ).map((tab) => {
          const selected = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => select(tab.id)}
              style={{
                minHeight: 48,
                padding: "0.6rem 0.25rem",
                border: 0,
                background: "transparent",
                fontSize: "1.25rem",
                fontWeight: 650,
                letterSpacing: "-0.025em",
                color: selected ? "#102F29" : "#52645A",
                cursor: "pointer",
                textAlign: "left",
                transition: "color 200ms ease",
              }}
            >
              {tab.label}
            </button>
          );
        })}
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            bottom: -1,
            left: 0,
            width: "calc(50% - 1.125rem)",
            height: 2.5,
            background: "#176B61",
            transform: isPulse ? "translateX(0)" : "translateX(calc(100% + 2.25rem))",
            transition: "transform 550ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </div>

      {/* Fixed-height exhibition container shared identically across Pulse & Drive */}
      <div
        className="ek-product-exhibition"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
          if (dx < -40) select("drive");
          else if (dx > 40) select("pulse");
          touchStartX.current = null;
        }}
        style={{
          minHeight: 590,
          overflow: "hidden",
        }}
      >
        <div
          key={active}
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(250px, 310px) minmax(0, 1fr)",
            gap: "clamp(1.75rem, 3.2vw, 3rem)",
            alignItems: "center",
            animation: `ek-slide-${direction > 0 ? "in-right" : "in-left"} 550ms cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
          className="ek-split-exhibit"
        >
          {/* Left 310px copy */}
          <div style={{ display: "grid", gap: "1rem", justifyItems: "start" }}>
            <h3 style={{ fontSize: "clamp(1.75rem, 2.5vw, 2.25rem)", color: "#102F29", margin: 0 }}>
              {isPulse ? "See the whole operation." : "Put enterprise expertise to work."}
            </h3>
            <p style={{ margin: 0, color: "#52645A", fontSize: "1.0625rem" }}>
              {isPulse
                ? "Plan capacity, protect service commitments and understand the commercial impact of operating decisions."
                : "Apply the way your business works across people, applications and AI."}
            </p>
            <Link
              className="ed-link"
              href={
                isPulse
                  ? "/landing/products/operations-os"
                  : "/landing/products/autonomous-execution"
              }
            >
              {isPulse ? "Explore Pulse" : "Explore Drive"}{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {/* Right ~930px Complete Application Workspace */}
          <div style={{ position: "relative", minHeight: 560 }}>
            {isPulse ? (
              <div
                style={{
                  position: "relative",
                  background: "#FFFFFF",
                  borderRadius: 11,
                  border: "1px solid #CFD9D3",
                  boxShadow: "0 24px 60px rgba(16, 47, 41, 0.08)",
                  overflow: "hidden",
                  minHeight: 556,
                }}
              >
                {/* Complete Pulse Application Header + Suite Bar */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.72rem 1.15rem",
                    background: "#F5F7F6",
                    borderBottom: "1px solid #DCE3E8",
                    fontSize: "0.8125rem",
                  }}
                >
                  <strong style={{ color: "#102F29" }}>Ekarvo Pulse · Meridian Health</strong>
                  <div style={{ display: "flex", gap: "0.75rem", color: "#52645A", flexWrap: "wrap" }}>
                    <span style={{ color: "#0E796E", fontWeight: 700 }}>Command</span>
                    <span>Plan</span>
                    <span>Deliver</span>
                    <span>Assure</span>
                    <span>Economics</span>
                  </div>
                </div>

                <div style={{ padding: "1.1rem", display: "grid", gap: "0.95rem" }}>
                  <div className="ek-metric-4">
                    {[
                      ["Weekly demand", "6,840 claims"],
                      ["Qualified capacity", "6,685 claims"],
                      ["Residual gap", "155 claims"],
                      ["Added move cost", "$3,344"],
                    ].map(([k, v]) => (
                      <div key={k} style={{ padding: "0.62rem 0.72rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DCE3E8" }}>
                        <span style={{ fontSize: "0.75rem", color: "#52645A", display: "block" }}>{k}</span>
                        <strong style={{ fontSize: "1.08rem", color: "#102F29" }}>{v}</strong>
                      </div>
                    ))}
                  </div>

                  {/* Demand & Capacity Chart */}
                  <div style={{ border: "1px solid #DCE3E8", borderRadius: 7, padding: "0.75rem" }}>
                    <div style={{ fontSize: "0.8125rem", fontWeight: 650, color: "#102F29", marginBottom: "0.35rem" }}>
                      Forecast arrival vs. scheduled capacity (Meridian Claims Recovery)
                    </div>
                    <svg viewBox="0 0 720 155" width="100%" role="img" aria-label="Meridian Health forecast demand versus qualified capacity across six operating days">
                      {[0, 0.5, 1].map((t) => (
                        <line key={t} x1={40} x2={700} y1={130 - t * 105} y2={130 - t * 105} stroke="#E4EBE7" />
                      ))}
                      {[
                        { d: "Mon", dem: 1080, cap: 1080 },
                        { d: "Tue", dem: 1140, cap: 1120 },
                        { d: "Wed", dem: 1380, cap: 1310 },
                        { d: "Thu", dem: 1220, cap: 1185 },
                        { d: "Fri", dem: 1060, cap: 1040 },
                        { d: "Sat", dem: 960, cap: 950 },
                      ].map((row, idx) => {
                        const x = 66 + idx * 104;
                        return (
                          <g key={row.d}>
                            <rect x={x} y={130 - (row.dem / 1450) * 105} width={26} height={(row.dem / 1450) * 105} rx={3} fill="#4869BB" />
                            <rect x={x + 30} y={130 - (row.cap / 1450) * 105} width={26} height={(row.cap / 1450) * 105} rx={3} fill="#0E796E" />
                            <text x={x + 28} y={148} textAnchor="middle" fill="#102F29" fontSize={13}>{row.d}</text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Queue Table excerpt (bottom-left; leaving lower-right clean for <=25% enlarged lens) */}
                  <div style={{ maxWidth: 520, display: "grid", gap: "0.42rem" }}>
                    {[
                      ["Denial Follow-up", "+2 flex (318 u) + 1h OT (158 u)", "476 u covered"],
                      ["Appeals Desk North", "16:00 filing rule locked", "Excluded"],
                    ].map(([q, act, res]) => (
                      <div key={q} style={{ display: "flex", justifyContent: "space-between", padding: "0.52rem 0.72rem", borderRadius: 6, background: "#F7F9F8", border: "1px solid #DCE3E8", fontSize: "0.8125rem" }}>
                        <strong style={{ color: "#102F29" }}>{q}</strong>
                        <span style={{ color: "#52645A" }}>{act}</span>
                        <span style={{ color: "#0E796E", fontWeight: 650 }}>{res}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* One enlarged foreground detail covering <= 25% of interface */}
                <div
                  style={{
                    position: "absolute",
                    right: 18,
                    bottom: 18,
                    width: 280,
                    background: "#0D2622",
                    color: "#FFFFFF",
                    borderRadius: 9,
                    padding: "0.85rem 1rem",
                    border: "1px solid #244A42",
                    boxShadow: "0 18px 42px rgba(13, 38, 34, 0.24)",
                  }}
                >
                  <div style={{ fontSize: "0.75rem", color: "#B9DCCE", fontWeight: 700 }}>Donor Protection Detail</div>
                  <strong style={{ fontSize: "1.08rem", display: "block", marginTop: "0.15rem" }}>909 u vs 877 u floor</strong>
                  <span style={{ fontSize: "0.8125rem", color: "#CBE0D6", display: "block", marginTop: "0.2rem" }}>
                    Claims South stays 32 units above its protected SLA cutoff.
                  </span>
                </div>
              </div>
            ) : (
              <DriveWorkspaceShowcase initialSection="execution" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
