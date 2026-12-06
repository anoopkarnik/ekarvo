import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  DemoLink,
  EditorialPage,
  productPaths,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { DeliveryShiftVisual } from "@/components/landing/ekarvo/kinetic/DeliveryShiftVisual";
import "@/components/landing/ekarvo/kinetic/kinetic.css";
import "../platform-company.css";

export const metadata = createSeoMetadata({
  title: "Company — Ekarvo",
  description:
    "India built a global delivery economy. Its next chapter is intelligent delivery. Ekarvo builds technology to extend the capabilities of enterprise operations.",
  pathname: "/landing/company",
});

const VERIFIED_MARKET_EXHIBITS = [
  {
    figure: "$282.6B",
    title: "India technology industry revenue in FY2025",
    detail: "Including ~$224B in export services spanning managed delivery, BPM, R&D and global hubs.",
    source: "NASSCOM Strategic Review, February 2025",
  },
  {
    figure: "5.8M",
    title: "Specialists across India’s technology workforce",
    detail: "Disciplined operational, financial, healthcare and customer delivery talent operating globally.",
    source: "NASSCOM Strategic Review, February 2025",
  },
  {
    figure: "1,760+",
    title: "Global Capability Centres across India",
    detail: "Employing more than 1.9M professionals anchored in specialized domain functions.",
    source: "NASSCOM GCC India Landscape, 2024–2025",
  },
] as const;

export default function CompanyPage() {
  return (
    <EditorialPage active="Company">
      {/* P8.1 — Hero + Panoramic Vector Illustration on Ivory */}
      <section className="ed-wrap" style={{ paddingBlock: "clamp(2.25rem, 4.5vw, 3.75rem) clamp(1.5rem, 3vw, 2.5rem)", display: "grid", gap: "2rem" }}>
        <div className="ek-split-2" style={{ alignItems: "end", gridTemplateColumns: "minmax(0, 1.32fr) minmax(0, 0.72fr)" }}>
          <h1
            style={{
              maxWidth: "23ch",
              fontSize: "clamp(2.3rem, 4.1vw, 3.85rem)",
              fontWeight: 560,
              lineHeight: 1.03,
              letterSpacing: "-0.045em",
              margin: 0,
              color: "#102F29",
            }}
          >
            India built a global delivery economy.{" "}
            <br />
            Its next chapter is intelligent delivery.
          </h1>
          <p style={{ margin: 0, fontSize: "1.125rem", lineHeight: 1.55, color: "#52645A", maxWidth: "40ch" }}>
            Ekarvo is building technology to extend the expertise and capabilities of enterprise operations.
          </p>
        </div>

        <DeliveryShiftVisual />
      </section>

      {/* P8.2 — Structural Opportunity: Verified Market Exhibits */}
      <section className="ek-band-ivory ed-rule" aria-labelledby="expertise-built-heading">
        <div className="ed-wrap" style={{ display: "grid", gap: "1.75rem" }}>
          <div style={{ maxWidth: "42rem" }}>
            <h2 id="expertise-built-heading" style={{ marginBottom: "0.5rem" }}>
              Expertise built the industry.
            </h2>
            <p style={{ margin: 0, color: "#52645A" }}>
              Published industry benchmarks show the scale of specialized delivery infrastructure already operating across India’s managed services, BPM and global capability ecosystem.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1.25rem" }}>
            {VERIFIED_MARKET_EXHIBITS.map((item) => (
              <div
                key={item.figure}
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #CFD9D3",
                  borderRadius: 10,
                  padding: "1.35rem",
                  display: "grid",
                  gap: "0.45rem",
                  alignContent: "start",
                }}
              >
                <div style={{ fontSize: "clamp(2rem, 3.2vw, 2.75rem)", fontWeight: 700, color: "#102F29", letterSpacing: "-0.03em" }}>
                  {item.figure}
                </div>
                <strong style={{ color: "#176B61", fontSize: "0.9375rem" }}>{item.title}</strong>
                <p style={{ margin: 0, fontSize: "0.875rem", color: "#52645A" }}>{item.detail}</p>
                <span style={{ fontSize: "0.8125rem", color: "#52645A", fontWeight: 600, marginTop: "0.35rem" }}>
                  Source: {item.source}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* P8.3 — The Founder Insight: Visual Contrast */}
      <section className="ek-band-sage" aria-labelledby="founder-insight-heading">
        <div className="ed-wrap" style={{ display: "grid", gap: "2rem" }}>
          <div style={{ maxWidth: "46rem" }}>
            <h2 id="founder-insight-heading" style={{ marginBottom: "0.5rem" }}>
              The next operating model must connect people, intelligence and work.
            </h2>
            <p style={{ margin: 0, color: "#52645A" }}>
              When workforce planning, documented expertise, execution rules and contract commercials stay disconnected, improvements in one corner stall or erode margin elsewhere.
            </p>
          </div>

          <div className="ek-split-2">
            {/* Left: Disconnected Systems */}
            <div style={{ background: "#FFFFFF", border: "1px solid #C6D4CC", borderRadius: 10, padding: "1.35rem", display: "grid", gap: "0.85rem" }}>
              <strong style={{ color: "#7B5624", fontSize: "0.9375rem" }}>Separate Systems (Fragmented Decisions)</strong>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem" }}>
                {[
                  "Workforce planning sheets",
                  "Static SOP binders",
                  "Isolated step scripts",
                  "Month-end billing reports",
                ].map((box) => (
                  <div key={box} style={{ padding: "0.75rem", borderRadius: 6, background: "#F6F8F7", border: "1px dashed #B5C4BC", fontSize: "0.8125rem", color: "#52645A" }}>
                    {box}
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Connected Around One Commitment */}
            <div style={{ background: "#0D2622", color: "#FFFFFF", border: "1.5px solid #176B61", borderRadius: 10, padding: "1.35rem", display: "grid", gap: "0.85rem" }}>
              <strong style={{ color: "#B9DCCE", fontSize: "0.9375rem" }}>Connected Around One Commitment</strong>
              <div style={{ padding: "0.85rem", borderRadius: 7, background: "#143831", border: "1px solid #4D8074", fontSize: "0.875rem" }}>
                <strong>Delivery Commitment #CLM-408</strong> — Capacity headroom, SOP rules, execution receipts and commercial margin aligned on the same operating record.
              </div>
              <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap", fontSize: "0.875rem" }}>
                <Link href={productPaths.pulse} style={{ color: "#B9DCCE", fontWeight: 650, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  Explore Pulse <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link href={productPaths.drive} style={{ color: "#B9DCCE", fontWeight: 650, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  Explore Drive <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* P8.4 — The Company Vision on Forest */}
      <section className="ek-band-forest" aria-labelledby="company-vision-heading">
        <div className="ed-wrap" style={{ display: "grid", gap: "2rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.5rem" }}>
            <h2 id="company-vision-heading" style={{ margin: 0, maxWidth: "22ch" }}>
              Scale expertise.
              <br />
              Expand what enterprises can deliver.
            </h2>
            <DemoLink />
          </div>

          {/* Single Continuous Expanding Operational Horizon Graphic */}
          <svg
            viewBox="0 0 1200 280"
            width="100%"
            role="img"
            aria-label="Continuous horizon expansion across Intelligent operations in Pulse, Intelligent execution in Drive, and Adaptive delivery across Ekarvo Platform"
            style={{
              display: "block",
              background: "#0B201C",
              border: "1px solid #355C53",
              borderRadius: 12,
            }}
          >
            <defs>
              <linearGradient id="ek-horizon-grad" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#176B61" stopOpacity="0.38" />
                <stop offset="55%" stopColor="#2D8B78" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#B9DCCE" stopOpacity="0.22" />
              </linearGradient>
            </defs>
            {/* Sweeping Expanding Fan Cone Safely Below Label Zone */}
            <path d="M 60 212 C 360 205, 680 142, 1140 108 L 1140 258 L 60 242 Z" fill="url(#ek-horizon-grad)" />
            <path d="M 60 212 C 360 205, 680 142, 1140 108" fill="none" stroke="#B9DCCE" strokeWidth={2.2} />
            <path d="M 60 226 C 380 222, 680 192, 1140 182" fill="none" stroke="#4D9E8B" strokeWidth={1.8} />
            <path d="M 60 242 C 360 242, 680 250, 1140 258" fill="none" stroke="#2D7A6E" strokeWidth={1.6} />

            {[
              {
                x: 68,
                anchorX: 90,
                anchorY: 211,
                title: "Intelligent operations",
                copy: "Demand, qualified capacity & donor protection in Pulse",
                color: "#FFFFFF",
              },
              {
                x: 428,
                anchorX: 450,
                anchorY: 192,
                title: "Intelligent execution",
                copy: "Reviewed SOPs, checks & approvals in Drive",
                color: "#B9DCCE",
              },
              {
                x: 790,
                anchorX: 812,
                anchorY: 144,
                title: "Adaptive delivery",
                copy: "Outcome evidence feeding forecasts & shared controls",
                color: "#FFFFFF",
              },
            ].map((node) => (
              <g key={node.title}>
                <line x1={node.anchorX} y1={84} x2={node.anchorX} y2={node.anchorY} stroke="#4D9E8B" strokeWidth={1.2} strokeDasharray="3 3" />
                <circle cx={node.anchorX} cy={node.anchorY} r={5.5} fill="#B9DCCE" />
                <text x={node.x} y={46} fill={node.color} fontSize={18} fontWeight={700}>
                  {node.title}
                </text>
                <text x={node.x} y={69} fill="#CBE0D6" fontSize={13}>
                  {node.copy}
                </text>
              </g>
            ))}
          </svg>

          <div
            style={{
              borderTop: "1px solid rgba(185, 220, 206, 0.25)",
              paddingTop: "1.5rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1rem",
            }}
          >
            <p style={{ margin: 0, fontSize: "1.5rem", fontWeight: 600, color: "#FFFFFF", letterSpacing: "-0.025em" }}>
              Ekarvo. <span style={{ color: "#B9DCCE" }}>The Autonomous Execution Company.</span>
            </p>
            <Link className="ed-link" href="/landing/approach" style={{ color: "#B9DCCE" }}>
              Read our approach <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </EditorialPage>
  );
}
