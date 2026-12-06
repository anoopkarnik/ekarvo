import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MotionConfig } from "framer-motion";
import { createSeoMetadata } from "@/lib/seo";
import {
  DemoLink,
  EditorialClose,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { ConnectedHeroScene } from "@/components/landing/ekarvo/kinetic/ConnectedHeroScene";
import { ProductExhibition } from "@/components/landing/ekarvo/kinetic/ProductExhibition";
import { ConversationalIntelligence } from "@/components/landing/ekarvo/kinetic/ConversationalIntelligence";
import { ExecutionFabric } from "@/components/landing/ekarvo/kinetic/ExecutionFabric";
import { OutcomeFeedback } from "@/components/landing/ekarvo/kinetic/OutcomeFeedback";
import "@/components/landing/ekarvo/kinetic/kinetic.css";

export const metadata = createSeoMetadata({
  title: "Products",
  description:
    "Scale delivery, not just headcount. Plan, perform and improve enterprise work across Ekarvo Pulse and Ekarvo Drive.",
  pathname: "/landing/products",
});

export default function ProductsPage() {
  return (
    <EditorialPage active="Products">
      <MotionConfig reducedMotion="user">
        {/* 1. Hero — Reference Image 1 & 3 */}
        <section
          className="ed-wrap"
          style={{
            paddingBlock: "clamp(1.75rem, 3.4vw, 2.75rem) clamp(2rem, 4vw, 3.25rem)",
            display: "grid",
            gap: "1.65rem",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.35fr) minmax(0, 0.72fr)",
              gap: "1.35rem 3rem",
              alignItems: "end",
            }}
            className="ek-split-2"
          >
            <h1
              style={{
                maxWidth: "13ch",
                fontSize: "clamp(2.75rem, 4.6vw, 4.5rem)",
                fontWeight: 560,
                lineHeight: 1.02,
                letterSpacing: "-0.045em",
                margin: 0,
                color: "#102F29",
              }}
            >
              Scale delivery,{" "}
              <br />
              not just headcount.
            </h1>
            <div style={{ display: "grid", gap: "1rem", justifyItems: "start" }}>
              <p style={{ margin: 0, fontSize: "1.125rem", lineHeight: 1.55, color: "#495B51", maxWidth: "36ch" }}>
                Plan, perform and improve enterprise work across people and technology.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1rem" }}>
                <DemoLink />
                <Link className="ed-link" href="/landing/platform">
                  Explore the platform <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <ConnectedHeroScene />
        </section>

        {/* 2. Product Exploration — Single large Pulse / Drive stage */}
        <section className="ek-band-ivory ed-rule" aria-label="Explore Ekarvo products">
          <div className="ed-wrap">
            <ProductExhibition />
          </div>
        </section>

        {/* 3. Conversational Intelligence Centerpiece — Reference Image 2 */}
        <section className="ek-band-sage" aria-label="Conversational intelligence workspace">
          <div className="ed-wrap">
            <ConversationalIntelligence />
          </div>
        </section>

        {/* 4. Connected Enterprise Capabilities — Reference Image 3 */}
        <section className="ek-band-forest" aria-label="Ekarvo across systems, documents, conversations and people">
          <div className="ed-wrap">
            <ExecutionFabric />
          </div>
        </section>

        {/* 5. Finish the Operating Story + Compact Close */}
        <section className="ek-band-ivory" aria-label="Operating loop from plan to verified outcomes">
          <div className="ed-wrap">
            <OutcomeFeedback />
          </div>
        </section>

        <EditorialClose title="What could your operation deliver differently?" />
      </MotionConfig>
    </EditorialPage>
  );
}
