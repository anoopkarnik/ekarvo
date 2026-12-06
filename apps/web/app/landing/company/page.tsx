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
        <div className="ek-split-2" style={{ alignItems: "end" }}>
          <h1
            style={{
              maxWidth: "16ch",
              fontSize: "clamp(2.55rem, 5vw, 4.5rem)",
              fontWeight: 560,
              lineHeight: 1.02,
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
              <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", fontSize: "0.8125rem" }}>
                <Link href={productPaths.pulse} style={{ color: "#B9DCCE", fontWeight: 650 }}>
                  Explore Pulse <ArrowRight size={14} style={{ verticalAlign: "middle" }} />
                </Link>
                <Link href={productPaths.drive} style={{ color: "#B9DCCE", fontWeight: 650 }}>
                  Explore Drive <ArrowRight size={14} style={{ verticalAlign: "middle" }} />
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

          {/* Three Expanding Horizons in Breadth */}
          <div style={{ display: "grid", gap: "0.85rem" }}>
            {[
              {
                width: "66%",
                title: "Intelligent operations",
                copy: "Coordinate demand, qualified staff coverage, donor protection and contract contribution in Pulse.",
              },
              {
                width: "83%",
                title: "Intelligent execution",
                copy: "Capture reviewed operating expertise in Drive and run bounded checks across software, APIs and documents.",
              },
              {
                width: "100%",
                title: "Adaptive delivery",
                copy: "Close the loop cleanly from real-world outcomes back into forecasts, training and governed improvements.",
              },
            ].map((h) => (
              <div
                key={h.title}
                style={{
                  width: h.width,
                  minWidth: "min(100%, 280px)",
                  background: "#12342E",
                  border: "1px solid #4D8074",
                  borderRadius: 9,
                  padding: "1rem 1.25rem",
                  display: "grid",
                  gap: "0.25rem",
                }}
              >
                <strong style={{ color: "#B9DCCE", fontSize: "1rem" }}>{h.title}</strong>
                <span style={{ color: "#E6F0EC", fontSize: "0.875rem" }}>{h.copy}</span>
              </div>
            ))}
          </div>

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
