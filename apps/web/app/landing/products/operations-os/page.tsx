import Image from "next/image";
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
        {/* P2.1 — Hero (ivory ~880px): 1,240x610 Pulse composition + 2 foreground details <= 25% */}
        <section
          className="ed-wrap"
          style={{
            paddingBlock: "clamp(1.6rem, 2.8vw, 2.25rem) clamp(1.75rem, 3.2vw, 2.5rem)",
            display: "grid",
            gap: "1.45rem",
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
                  maxWidth: "14ch",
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

          <div style={{ position: "relative", maxWidth: 1240 }}>
            <figure
              className="ed-product-figure ed-pulse-screen"
              style={{
                background: "#FFFFFF",
                borderRadius: 11,
                border: "1px solid #CFD9D3",
                boxShadow: "0 24px 60px rgba(16, 47, 41, 0.09)",
                overflow: "hidden",
                maxHeight: 580,
                margin: 0,
              }}
            >
              <Image
                src="/images/public-products/pulse-decision.webp"
                alt="Pulse Decision Lab workspace showing demand versus capacity forecast, donor protection and queue recovery actions"
                width={1137}
                height={978}
                priority
                sizes="(max-width: 960px) 100vw, 1240px"
                style={{ width: "100%", height: 500, objectFit: "cover", objectPosition: "top", display: "block" }}
              />
            </figure>

            {/* Two real foreground details occupying <= 25% of interface in bottom-right */}
            <div
              className="ek-k-viewport--desktop-only"
              style={{
                position: "absolute",
                right: 22,
                bottom: 22,
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "0.75rem",
                maxWidth: 480,
                zIndex: 3,
              }}
            >
              <div
                style={{
                  padding: "0.85rem 1rem",
                  borderRadius: 8,
                  background: "#FFFFFF",
                  border: "1px solid #176B61",
                  boxShadow: "0 18px 40px rgba(16, 47, 41, 0.16)",
                }}
              >
                <div style={{ fontSize: "0.8125rem", color: "#176B61", fontWeight: 700 }}>Service-risk relief</div>
                <div style={{ fontSize: "1.2rem", fontWeight: 700, color: "#102F29", marginTop: "0.15rem" }}>476 u recovered</div>
                <div style={{ fontSize: "0.8125rem", color: "#52645A" }}>Claims South stays at 103.6%</div>
              </div>
              <div
                style={{
                  padding: "0.85rem 1rem",
                  borderRadius: 8,
                  background: "#0D2622",
                  color: "#FFFFFF",
                  border: "1px solid #244A42",
                  boxShadow: "0 18px 40px rgba(13, 38, 34, 0.24)",
                }}
              >
                <div style={{ fontSize: "0.8125rem", color: "#B9DCCE", fontWeight: 700 }}>Commercial consequence</div>
                <div style={{ fontSize: "1.2rem", fontWeight: 700, marginTop: "0.15rem" }}>$3,344 move cost</div>
                <div style={{ fontSize: "0.8125rem", color: "#CBE0D6" }}>Evaluated before shift release</div>
              </div>
            </div>
          </div>
        </section>

        {/* P2.2 — Sticky 7-Suite Capability Carousel (1,280 x 650) */}
        <section id="capabilities-carousel" className="ek-band-ivory ed-rule" aria-label="Pulse seven capability suites">
          <div className="ed-wrap">
            <PulseWorkspaceChapters />
          </div>
        </section>

        {/* P2.3 — Role-Based Operating Experience on Sage (#DDE9E0) */}
        <section className="ek-band-sage" aria-label="Role-based Pulse operating workspaces">
          <div className="ed-wrap">
            <PulseRoleStaircase />
          </div>
        </section>

        {/* P2.4 — Scenario Planning on Forest (#0D2622, preserves #workflow-example & #leave) */}
        <section
          className="ek-band-forest"
          id="workflow-example"
          aria-labelledby="example-heading"
        >
          <div className="ed-wrap ed-example-split" style={{ gap: "2.5rem" }}>
            <div style={{ display: "grid", gap: "1rem", alignContent: "start" }}>
              <h2 id="example-heading" style={{ color: "#FFFFFF", margin: 0 }}>
                See the consequences before making the decision.
              </h2>
              <p style={{ margin: 0, color: "#CBE0D6" }}>
                Compare feasible staffing, overtime and commercial responses across Meridian Health using the validated Pulse decision model.
              </p>
              <Link className="ed-link" href="/landing/demo#operations" style={{ color: "#B9DCCE" }}>
                Explore planning and recovery scenarios <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <PulseExamples />
          </div>
        </section>

        {/* P2.5 — Closing */}
        <EditorialClose title="Bring your next operating decision." product="pulse" />
      </div>
    </EditorialPage>
  );
}
