import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialPage,
  productPaths,
} from "@/components/landing/ekarvo/editorial/Editorial";
import {
  PlatformJourney,
  PlatformTechnologyExplorer,
} from "./PlatformJourney";
import styles from "./platform-journey.module.css";

export const metadata = createSeoMetadata({
  title: "Platform — Ekarvo",
  description:
    "Follow an invoice across conversation, documents, systems, human approval and evidence in the Ekarvo platform experience.",
  pathname: "/landing/platform",
});

const layers = [
  {
    name: "Intelligence",
    verb: "Interpret the work",
    description:
      "Understand the invoice, the vendor’s explanation and the buying rules together.",
  },
  {
    name: "Execution",
    verb: "Act within scope",
    description:
      "Carry those rules into the approved application or API. Put exceptions in front of the people who can resolve them.",
  },
  {
    name: "Assurance",
    verb: "Verify the result",
    description:
      "Require authority before action and use evidence from the destination system before calling the work complete.",
  },
];

export default function PlatformPage() {
  return (
    <EditorialPage active="Platform">
      <PlatformJourney />
      <PlatformTechnologyExplorer />

      <section
        className={`ed-wrap ${styles.foundation}`}
        aria-labelledby="platform-boundary-heading"
      >
        <div className={styles.foundationIntro}>
          <p className={styles.overline}>Integration and control</p>
          <h2 id="platform-boundary-heading">
            Set the terms before the work moves.
          </h2>
          <p>
            An Outcome Contract defines the permitted sources, actions and
            evidence. Integration and deployment requirements are agreed for
            each workflow.
          </p>
          <Link className="ed-link" href="/landing/trust">
            Explore trust and control{" "}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <dl className={styles.layerList}>
          {layers.map(({ name, verb, description }) => (
            <div key={name}>
              <dt>
                <span>{name}</span>
                <strong>{verb}</strong>
              </dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <nav className={`ed-wrap ${styles.productLinks}`} aria-label="Products">
        <Link href={productPaths.pulse}>
          <strong>Pulse</strong>
          <span>Plan delivery against operating commitments.</span>
          <ArrowUpRight size={19} aria-hidden="true" />
        </Link>
        <Link href={productPaths.drive}>
          <strong>Drive</strong>
          <span>Explore governed execution and reusable expertise.</span>
          <ArrowUpRight size={19} aria-hidden="true" />
        </Link>
      </nav>

      <EditorialClose title="Bring a workflow that crosses teams and systems." />
    </EditorialPage>
  );
}
