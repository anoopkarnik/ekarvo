import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Download } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialPage,
  productPaths,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { DeliveryPanorama } from "./DeliveryPanorama";
import styles from "./company.module.css";

export const metadata = createSeoMetadata({
  title: "Company — Ekarvo",
  description:
    "Ekarvo is building intelligent delivery infrastructure grounded in the expertise of India’s enterprise operations teams.",
  pathname: "/landing/company",
});

const commitments = [
  {
    product: "Pulse",
    title: "Know what you can deliver.",
    answer:
      "Plan around demand, qualified capacity and the cost of meeting each commitment.",
    href: productPaths.pulse,
  },
  {
    product: "Drive",
    title: "Put expertise to work.",
    answer:
      "Bring reviewed procedures into the tools teams already use, with clear limits on who can act.",
    href: productPaths.drive,
  },
  {
    product: "Trust & Control",
    title: "Verify the outcome.",
    answer:
      "Tie completion to evidence and use what happened to improve the next cycle.",
    href: "/landing/trust",
  },
] as const;

export default function CompanyPage() {
  return (
    <EditorialPage active="Company">
      <section className={styles.masthead} aria-labelledby="company-title">
        <Image
          src="/images/company/india-delivery-panorama.webp"
          alt="An elevated walkway connecting office buildings in an Indian city at dusk"
          fill
          priority
          sizes="100vw"
          unoptimized
          className={styles.mastheadImage}
        />
        <div className={`ed-wrap ${styles.mastheadContent}`}>
          <h1 id="company-title">
            Delivery is built on <em>expertise.</em>
          </h1>
          <p>
            India built a global delivery economy. We’re building infrastructure
            to carry its expertise into every shift, system and team that needs
            it.
          </p>
          <a href="#delivery-economy" className={styles.downLink}>
            Explore our thesis <ArrowDownRight size={18} aria-hidden="true" />
          </a>
        </div>
      </section>

      <section
        className={`ed-wrap ${styles.context}`}
        id="delivery-economy"
        aria-labelledby="delivery-economy-heading"
      >
        <header>
          <h2 id="delivery-economy-heading">
            A global delivery economy, built in India.
          </h2>
          <p>
            Managed services teams and global capability centres handle
            recurring enterprise work across markets. Their people know where
            judgment matters, which exceptions need escalation and what it takes
            to deliver on time.
          </p>
        </header>
        <div
          className={styles.marketContext}
          role="group"
          aria-label="India global capability centre statistics for FY24"
        >
          <div>
            <strong>1,700+</strong>
            <span>Global capability centres</span>
          </div>
          <div>
            <strong>~1.9M</strong>
            <span>Professionals in those centres</span>
          </div>
          <a href="https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2097889&lang=2&reg=48">
            India Economic Survey 2024–25 · FY24 figures
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </section>

      <section
        className={styles.expertise}
        aria-labelledby="expertise-built-heading"
      >
        <div className={`ed-wrap ed-section ${styles.expertiseGrid}`}>
          <div>
            <h2 id="expertise-built-heading">Make expertise travel.</h2>
            <p>
              A team learns how to resolve an exception. Once that judgment is
              reviewed and documented, another team can apply it and prove what
              happened in its own operating environment.
            </p>
            <Link href="/landing/approach" className="ed-link">
              See how delivery economics change{" "}
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <DeliveryPanorama />
        </div>
      </section>

      <section
        className={`ed-wrap ed-section ${styles.commitments}`}
        aria-labelledby="operating-loop-heading"
      >
        <h2 id="operating-loop-heading">The Autonomous Execution Company.</h2>
        <p>
          We start with recurring work where the outcome, authority and evidence
          can be defined. What teams learn from one delivery cycle informs the
          next.
        </p>
        <ul>
          {commitments.map(({ product, title, answer, href }) => (
            <li key={product}>
              <Link href={href}>
                <span className={styles.commitmentLabel}>
                  {product}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </span>
                <h3>{title}</h3>
                <p>{answer}</p>
              </Link>
            </li>
          ))}
        </ul>
        <a href="/downloads/ekarvo-overview.txt" download className="ed-link">
          Download the Ekarvo overview <Download size={16} aria-hidden="true" />
        </a>
      </section>
      <EditorialClose title="Discuss the next commitment you need to deliver." />
    </EditorialPage>
  );
}
