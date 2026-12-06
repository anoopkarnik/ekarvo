import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  DemoLink,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { ConnectedHeroScene } from "@/components/landing/ekarvo/kinetic/ConnectedHeroScene";
import { ProductExhibition } from "@/components/landing/ekarvo/kinetic/ProductExhibition";
import { ExecutionFabric } from "@/components/landing/ekarvo/kinetic/ExecutionFabric";
import { MultimodalWorkspace } from "@/components/landing/ekarvo/kinetic/MultimodalWorkspace";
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
      {/* P1.1 — Hero: One connected product environment (~830px including nav) */}
      <section
        className="ed-wrap"
        style={{
          paddingBlock: "clamp(2rem, 3.8vw, 3rem) clamp(2rem, 4vw, 3rem)",
          display: "grid",
          gap: "1.65rem",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.3fr) minmax(0, 0.72fr)",
            gap: "1.5rem 3rem",
            alignItems: "end",
          }}
          className="ek-split-2"
        >
          <h1
            style={{
              maxWidth: "13ch",
              fontSize: "clamp(2.65rem, 5vw, 4.5rem)",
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
            <p style={{ margin: 0, fontSize: "1.125rem", lineHeight: 1.55, color: "#52645A", maxWidth: "36ch" }}>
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

      {/* P1.2 — Explore the products (Two products. One connected operation.) */}
      <section className="ek-band-ivory ed-rule" aria-label="Explore Ekarvo products">
        <div className="ed-wrap">
          <ProductExhibition />
        </div>
      </section>

      {/* P1.3 — Show the breadth of Ekarvo (Open forest surface) */}
      <section className="ek-band-forest" aria-label="Ekarvo across systems, documents, conversations and people">
        <div className="ed-wrap">
          <ExecutionFabric />
        </div>
      </section>

      {/* P1.4 — Conversational intelligence (Unified 1,140x470 ivory app window) */}
      <section className="ek-band-ivory" aria-label="Conversational intelligence workspace">
        <div className="ed-wrap">
          <MultimodalWorkspace />
        </div>
      </section>

      {/* P1.5 — Close the operating loop (Sage ~650px timeline) */}
      <section className="ek-band-sage" aria-label="Connected operating timeline">
        <div className="ed-wrap">
          <OutcomeFeedback />
        </div>
      </section>

      {/* Compact Closing Invitation on ivory with thin top border */}
      <section
        className="ed-wrap ed-rule"
        style={{
          paddingBlock: "clamp(2.5rem, 4.8vw, 3.75rem)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1.5rem",
        }}
      >
        <h2 style={{ margin: 0, maxWidth: "24ch", fontSize: "clamp(1.75rem, 3vw, 2.5rem)" }}>
          What could your operation deliver differently?
        </h2>
        <DemoLink />
      </section>
    </EditorialPage>
  );
}
