import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  DemoLink,
  EditorialClose,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { PulseWorkspaceChapters } from "@/components/landing/ekarvo/kinetic/PulseWorkspaceChapters";
import { PulseRoleStaircase } from "@/components/landing/ekarvo/kinetic/PulseRoleStaircase";
import { PulseExamples } from "@/components/landing/ekarvo/editorial/PulseExamples";
import "@/components/landing/ekarvo/kinetic/kinetic.css";
import "../product-details.css";

export const metadata = createSeoMetadata({
  title: "Ekarvo Pulse",
  description:
    "Run the operation with the whole picture. Connect demand, workforce expertise, service performance and commercial economics.",
  pathname: "/landing/products/operations-os",
});

export default function PulsePage() {
  return (
    <EditorialPage active="Products">
      <div className="ed-pulse-detail">
        {/* P2.1 — Full 1,240 x 610 Genuine Pulse Application Workspace Hero */}
        <section
          className="ed-wrap"
          style={{
            paddingBlock: "clamp(1.6rem, 2.8vw, 2.25rem) clamp(2rem, 3.8vw, 3rem)",
            display: "grid",
            gap: "1.5rem",
          }}
        >
          <div className="ek-split-2" style={{ alignItems: "end" }}>
            <div>
              <span className="ek-eyebrow-txt">Ekarvo Pulse</span>
              <h1
                style={{
                  fontSize: "clamp(2.55rem, 5vw, 4.5rem)",
                  fontWeight: 560,
                  lineHeight: 1.02,
                  letterSpacing: "-0.045em",
                  margin: 0,
                  color: "#102F29",
                  maxWidth: "15ch",
                }}
              >
                Run the operation{" "}
                <br />
                with the whole picture.
              </h1>
            </div>
            <div style={{ display: "grid", gap: "1rem", justifyItems: "start" }}>
              <p style={{ margin: 0, fontSize: "1.125rem", lineHeight: 1.55, color: "#52645A", maxWidth: "40ch" }}>
                Connect demand, workforce expertise, service performance and commercial economics.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "center" }}>
                <DemoLink product="pulse" />
                <a className="ed-link" href="#capabilities-carousel">
                  Explore capabilities <ArrowDown size={17} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Complete 1240 x 610 Authentic Pulse Application Workspace */}
          <div
            style={{
              maxWidth: 1240,
              minHeight: 580,
              background: "#FFFFFF",
              borderRadius: 11,
              border: "1px solid #CFD9D3",
              boxShadow: "0 24px 60px rgba(16, 47, 41, 0.09)",
              overflow: "hidden",
              display: "grid",
              gridTemplateRows: "auto 1fr",
            }}
            aria-label="Ekarvo Pulse full operating workspace"
          >
            {/* Top Application Navigation */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
                padding: "0.75rem 1.25rem",
                background: "#F5F7F6",
                borderBottom: "1px solid #DCE3E8",
                fontSize: "0.8125rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.9rem" }}>
                <strong style={{ fontSize: "0.9375rem", color: "#102F29" }}>Ekarvo Pulse</strong>
                <span style={{ color: "#52645A" }}>Account: Meridian Health · Week 48</span>
              </div>
              <div style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap", color: "#52645A", fontWeight: 550 }}>
                <span style={{ color: "#0E796E", fontWeight: 700, borderBottom: "2px solid #0E796E" }}>Plan</span>
                <span>Deliver</span>
                <span>Perform</span>
                <span>Assure</span>
                <span>Develop</span>
                <span>Economics</span>
                <span>Transform</span>
              </div>
            </div>

            <div style={{ padding: "1.25rem", display: "grid", gap: "1rem" }}>
              {/* Top Metric Strip */}
              <div className="ek-metric-4">
                {[
                  { label: "Planned demand", value: "6,840 claims", sub: "17:00 daily cutoff" },
                  { label: "Qualified capacity", value: "6,685 claims", sub: "6,209 base + 476 added" },
                  { label: "Service risk", value: "155 remaining", sub: "Reduced from 631 deficit" },
                  { label: "Modeled move cost", value: "$3,344", sub: "+2 flex (318) + 1h OT (158)" },
                ].map((m, idx) => (
                  <div
                    key={m.label}
                    style={{
                      padding: "0.72rem 0.85rem",
                      borderRadius: 7,
                      background: idx === 1 ? "#EAF4EF" : "#F7F9F8",
                      border: `1px solid ${idx === 1 ? "#0E796E" : "#DCE3E8"}`,
                    }}
                  >
                    <div style={{ fontSize: "0.75rem", color: "#52645A" }}>{m.label}</div>
                    <strong style={{ fontSize: "1.2rem", color: "#102F29" }}>{m.value}</strong>
                    <div style={{ fontSize: "0.78rem", color: idx === 2 ? "#7B5624" : "#0E796E", fontWeight: 600 }}>{m.sub}</div>
                  </div>
                ))}
              </div>

              {/* Demand & Qualified Capacity Chart + Work Queues + Intervention Side Panel */}
              <div style={{ display: "grid", gridTemplateColumns: "1.35fr 0.95fr", gap: "1.1rem" }} className="ek-split-2">
                <div style={{ border: "1px solid #DCE3E8", borderRadius: 8, padding: "0.95rem", display: "grid", gap: "0.6rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
                    <strong style={{ color: "#102F29" }}>Demand vs. qualified capacity across shifts</strong>
                    <span style={{ color: "#0E796E", fontWeight: 650 }}>Donor buffer 909 / 877 floor</span>
                  </div>
                  <svg viewBox="0 0 640 210" width="100%" role="img" aria-label="Demand versus qualified capacity across six shifts in Meridian Health">
                    {[0, 0.5, 1].map((t) => (
                      <line key={t} x1={38} x2={620} y1={176 - t * 145} y2={176 - t * 145} stroke="#E4EBE7" />
                    ))}
                    {[
                      { d: "Mon", dem: 1080, base: 1020, add: 60 },
                      { d: "Tue", dem: 1140, base: 1040, add: 80 },
                      { d: "Wed", dem: 1380, base: 1090, add: 220 },
                      { d: "Thu", dem: 1220, base: 1109, add: 76 },
                      { d: "Fri", dem: 1060, base: 1000, add: 40 },
                      { d: "Sat", dem: 960, base: 950, add: 0 },
                    ].map((iv, i) => {
                      const gx = 62 + i * 92;
                      return (
                        <g key={iv.d}>
                          <rect x={gx} y={176 - (iv.dem / 1450) * 145} width={22} height={(iv.dem / 1450) * 145} rx={3} fill="#4869BB" />
                          <rect x={gx + 26} y={176 - (iv.base / 1450) * 145} width={22} height={(iv.base / 1450) * 145} rx={3} fill="#0E796E" />
                          {iv.add > 0 && (
                            <rect
                              x={gx + 26}
                              y={176 - ((iv.base + iv.add) / 1450) * 145}
                              width={22}
                              height={(iv.add / 1450) * 145}
                              rx={2}
                              fill="#B9DCCE"
                              stroke="#0E796E"
                            />
                          )}
                          <text x={gx + 24} y={196} textAnchor="middle" fill="#102F29" fontSize={13}>{iv.d}</text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Operational Work Queues + Recommended Intervention */}
                <div style={{ display: "grid", gap: "0.65rem", alignContent: "start" }}>
                  <div style={{ fontSize: "0.875rem", fontWeight: 700, color: "#102F29" }}>Work queues &amp; active intervention</div>
                  {[
                    { q: "Denial Follow-up", detail: "Assigned +2 flex (318 u) + 1h OT (158 u)", risk: "Watch · 155 u gap" },
                    { q: "Claims Intake South", detail: "909 u active vs 877 u protected floor", risk: "Protected donor" },
                    { q: "Appeals Desk North", detail: "16:00 filing cutoff locked", risk: "Excluded" },
                  ].map((item, idx) => (
                    <div
                      key={item.q}
                      style={{
                        padding: "0.68rem 0.85rem",
                        borderRadius: 7,
                        background: idx === 0 ? "#EAF4EF" : "#F8FAF9",
                        border: `1px solid ${idx === 0 ? "#0E796E" : "#DCE3E8"}`,
                        fontSize: "0.8125rem",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <strong style={{ color: "#102F29" }}>{item.q}</strong>
                        <span style={{ color: idx === 0 ? "#7B5624" : "#0E796E", fontWeight: 650 }}>{item.risk}</span>
                      </div>
                      <div style={{ color: "#52645A", marginTop: "0.18rem" }}>{item.detail}</div>
                    </div>
                  ))}
                  <div style={{ padding: "0.72rem 0.85rem", borderRadius: 7, background: "#0D2622", color: "#FFFFFF", fontSize: "0.8125rem" }}>
                    <strong style={{ color: "#B9DCCE", display: "block" }}>Staged Intervention · +476 claims capacity</strong>
                    <span>Move validated before shift release; donor SLA margin preserved cleanly.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* P2.2 — Seven-Suite Carousel */}
        <section id="capabilities-carousel" className="ek-band-ivory ed-rule" aria-label="Pulse seven capability suites">
          <div className="ed-wrap">
            <PulseWorkspaceChapters />
          </div>
        </section>

        {/* P2.3 — Larger Role-Based Operating Experience */}
        <section className="ek-band-sage" aria-label="Role-based Pulse operating workspaces">
          <div className="ed-wrap">
            <PulseRoleStaircase />
          </div>
        </section>

        {/* P2.4 — Scenario Planning (#workflow-example & #leave) */}
        <section className="ek-band-forest" id="workflow-example" aria-labelledby="example-heading">
          <div className="ed-wrap ed-example-split" style={{ gap: "2.5rem" }}>
            <div style={{ display: "grid", gap: "1rem", alignContent: "start" }}>
              <h2 id="example-heading" style={{ color: "#FFFFFF", margin: 0 }}>
                See the consequences before making the decision.
              </h2>
              <p style={{ margin: 0, color: "#CBE0D6" }}>
                Compare candidate staffing, overtime and commercial responses across Meridian Health using Pulse&apos;s validated scenario model.
              </p>
              <Link className="ed-link" href="/landing/demo#operations" style={{ color: "#B9DCCE" }}>
                Explore planning and recovery scenarios <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <PulseExamples />
          </div>
        </section>

        <EditorialClose title="Bring your next operating decision." product="pulse" />
      </div>
    </EditorialPage>
  );
}
