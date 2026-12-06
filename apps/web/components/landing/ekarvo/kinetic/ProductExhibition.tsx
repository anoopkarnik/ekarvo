"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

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
    <div style={{ display: "grid", gap: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.5rem" }}>
        <div>
          <h2 style={{ marginBottom: "0.55rem" }}>Two products. One connected operation.</h2>
          <p style={{ margin: 0, color: "#52645A", maxWidth: "46ch" }}>
            Understand how work should be delivered, then apply the expertise needed to deliver it.
          </p>
        </div>
      </div>

      {/* Shared horizontal baseline with moving underline — Ekarvo Pulse | Ekarvo Drive */}
      <div
        role="tablist"
        aria-label="Explore Ekarvo products"
        style={{
          position: "relative",
          display: "inline-grid",
          gridTemplateColumns: "1fr 1fr",
          width: "fit-content",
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

      {/* Fixed-height controlled exhibition area (supports touch swipe on mobile) */}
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
          minHeight: 500,
          overflow: "hidden",
        }}
      >
        <div
          key={active}
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(260px, 320px) minmax(0, 1fr)",
            gap: "clamp(1.75rem, 3.5vw, 3.5rem)",
            alignItems: "center",
            animation: `ek-slide-${direction > 0 ? "in-right" : "in-left"} 550ms cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
          className="ek-split-exhibit"
        >
          {/* Left 320px copy */}
          <div style={{ display: "grid", gap: "1rem", justifyItems: "start" }}>
            <h3 style={{ fontSize: "clamp(1.75rem, 2.6vw, 2.25rem)", color: "#102F29", margin: 0 }}>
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

          {/* Right ~900px interface window */}
          <div style={{ position: "relative" }}>
            {isPulse ? (
              <div>
                <div
                  style={{
                    background: "#FFFFFF",
                    borderRadius: 10,
                    border: "1px solid #CFD9D3",
                    boxShadow: "0 24px 60px rgba(16, 47, 41, 0.08)",
                    overflow: "hidden",
                  }}
                >
                  <Image
                    src="/images/public-products/pulse-decision.webp"
                    alt="Pulse operating workspace showing demand forecast, capacity intervention options and donor queue headroom"
                    width={1137}
                    height={978}
                    sizes="(max-width: 960px) 100vw, 65vw"
                    style={{ width: "100%", height: "auto", maxHeight: 430, objectFit: "cover", objectPosition: "top", display: "block" }}
                  />
                </div>
                <div className="ek-pulse-detail-lens">
                  <div style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#B9DCCE" }}>
                    Queue Health &amp; Demand Forecast
                  </div>
                  <div style={{ fontSize: "1.2rem", fontWeight: 700, marginTop: "0.2rem" }}>
                    103.6% donor headroom · 476 u covered
                  </div>
                  <p style={{ margin: "0.25rem 0 0", fontSize: "0.84rem", color: "#D6E5DE" }}>
                    Predicted queue shortfall resolves cleanly without breaching sibling commitments.
                  </p>
                </div>
              </div>
            ) : (
              <div
                style={{
                  background: "#FFFFFF",
                  borderRadius: 10,
                  border: "1px solid #CFD9D3",
                  boxShadow: "0 24px 60px rgba(16, 47, 41, 0.09)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.75rem 1.15rem",
                    background: "#F6F8F7",
                    borderBottom: "1px solid #DFE7E1",
                    fontSize: "0.875rem",
                  }}
                >
                  <strong style={{ color: "#102F29" }}>Ekarvo Drive · Expertise &amp; Execution</strong>
                  <span style={{ color: "#176B61", fontWeight: 650 }}>Invoice matching · v2.4</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "180px minmax(0, 1fr)", minHeight: 370 }} className="ek-drive-preview-grid">
                  <div style={{ background: "#F8FAF8", borderRight: "1px solid #E2EAE5", padding: "0.85rem", display: "grid", gap: "0.35rem", alignContent: "start" }}>
                    {["Overview", "Knowledge", "Expertise", "Workflows", "Execution", "Evaluations"].map((item) => (
                      <div
                        key={item}
                        style={{
                          padding: "0.42rem 0.65rem",
                          borderRadius: 5,
                          fontSize: "0.8125rem",
                          fontWeight: item === "Expertise" ? 650 : 500,
                          background: item === "Expertise" ? "#E2F2EB" : "transparent",
                          color: item === "Expertise" ? "#102F29" : "#52645A",
                        }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                  <div style={{ padding: "1rem", display: "grid", gap: "0.85rem", alignContent: "start" }}>
                    <div style={{ display: "grid", gap: "0.45rem" }}>
                      {[
                        { name: "Invoice matching", detail: "Three-way PO, GRN & tax check", version: "v2.4 · 98.6% eval" },
                        { name: "Customer identity verification", detail: "Multi-field registry validation", version: "v1.9 · 99.1% eval" },
                        { name: "Claims follow-up", detail: "Timely filing & EOB code audit", version: "v2.3 · 98.1% eval" },
                      ].map((row, idx) => (
                        <div
                          key={row.name}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "0.75rem",
                            padding: "0.62rem 0.85rem",
                            borderRadius: 7,
                            background: idx === 0 ? "#EAF4EF" : "#F7F9F8",
                            border: `1px solid ${idx === 0 ? "#176B61" : "#E1E8E3"}`,
                            fontSize: "0.8125rem",
                          }}
                        >
                          <div>
                            <strong style={{ display: "block", color: "#102F29" }}>{row.name}</strong>
                            <span style={{ color: "#52645A" }}>{row.detail}</span>
                          </div>
                          <span style={{ color: "#176B61", fontWeight: 650 }}>{row.version}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ padding: "0.75rem 0.9rem", borderRadius: 7, background: "#0D2622", color: "#F3F1EB", fontSize: "0.8125rem", display: "grid", gap: "0.3rem" }}>
                      <strong style={{ color: "#B9DCCE" }}>Applied across work environments</strong>
                      <span>Software tolerance checks · Real-time operator guidance · Named controller escalation</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
