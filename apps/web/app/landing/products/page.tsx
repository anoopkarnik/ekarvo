import Link from "next/link";
import { Activity, ArrowUpRight, Layers3 } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import {
  ProductsHero,
  ProductsSurfaces,
} from "@/components/landing/ekarvo/kinetic/ProductsStory";
import { ConversationalIntelligence } from "@/components/landing/ekarvo/kinetic/ConversationalIntelligence";
import styles from "@/components/landing/ekarvo/kinetic/operations-relay.module.css";

export const metadata = createSeoMetadata({
  title: "Products",
  description:
    "Scale delivery, not just headcount. Plan capacity in Ekarvo Pulse and see how Ekarvo Drive turns enterprise expertise into governed work.",
  pathname: "/landing/products",
});

export default function ProductsPage() {
  return (
    <EditorialPage active="Products">
      <ProductsHero />
      <section
        id="products-conversation"
        className={styles.conversation}
        aria-label="Conversational intelligence"
      >
        <div className="ed-wrap">
          <ConversationalIntelligence />
        </div>
      </section>
      <ProductsSurfaces />
      <section
        className={styles.directory}
        aria-labelledby="product-directory-title"
      >
        <div className="ed-wrap">
          <h2 id="product-directory-title">Explore the products</h2>
          <div className={styles.directoryLinks}>
            <Link href="/landing/products/operations-os">
              <Activity size={29} aria-hidden="true" />
              <div>
                <h3>Ekarvo Pulse</h3>
                <p>
                  Explore the seven suites and see how four roles manage the
                  same operation.
                </p>
              </div>
              <ArrowUpRight size={20} aria-hidden="true" />
            </Link>
            <Link href="/landing/products/autonomous-execution">
              <Layers3 size={29} aria-hidden="true" />
              <div>
                <h3>Ekarvo Drive</h3>
                <p>
                  Follow a service request from source documents and policy to
                  the evidence a reviewer needs.
                </p>
              </div>
              <ArrowUpRight size={20} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
      <EditorialClose title="Bring us a workflow you want to scale." />
    </EditorialPage>
  );
}
