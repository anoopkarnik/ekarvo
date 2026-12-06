import Link from "next/link";
import { ArrowRight, ArrowUpRight, Download } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialHero,
  EditorialPage,
  productPaths,
} from "@/components/landing/ekarvo/editorial/Editorial";
import styles from "./company.module.css";

export const metadata = createSeoMetadata({
  title: "Company — Ekarvo",
  description:
    "Ekarvo is building intelligent delivery infrastructure grounded in the expertise of India’s enterprise operations teams.",
  pathname: "/landing/company",
});

const decisions = [
  {
    question: "What can we commit to?",
    answer:
      "Plan against demand, qualified capacity and the economics of each service commitment.",
    product: "Explore Pulse",
    href: productPaths.pulse,
  },
  {
    question: "How should the work get done?",
    answer:
      "Apply reviewed procedures where they fit. Make the authority and evidence requirements clear at every handoff.",
    product: "Explore Drive",
    href: productPaths.drive,
  },
  {
    question: "What did we actually deliver?",
    answer:
      "Use results and exceptions to improve the next operating plan without losing the judgment behind it.",
    product: "Explore the platform",
    href: "/landing/platform",
  },
] as const;

export default function CompanyPage() {
  return (
    <EditorialPage active="Company">
      <div className={styles.hero}>
        <EditorialHero
          title="India built a global delivery economy. Its next chapter is intelligent delivery."
          lead="The next opportunity is to scale the expertise inside that economy. We are building Ekarvo to help enterprise teams carry their operating judgment across people, software and AI."
        />
      </div>

      <figure className={`ed-wrap ${styles.panorama}`}>
        <picture>
          <source
            media="(max-width: 600px)"
            srcSet="/images/company/delivery-team-mobile.webp"
            width={640}
            height={480}
          />
          {/* eslint-disable-next-line @next/next/no-img-element -- artwork is pre-sized for each viewport */}
          <img
            src="/images/company/delivery-team.webp"
            alt="Illustrated scene of delivery specialists reviewing records together in an India-based operations centre."
            width={1536}
            height={512}
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        <figcaption>Illustration of enterprise delivery in India.</figcaption>
      </figure>

      <section
        className={`ed-wrap ed-section ${styles.insight}`}
        aria-labelledby="expertise-built-heading"
      >
        <div>
          <h2 id="expertise-built-heading">Expertise built the industry.</h2>
          <p>
            Managed services teams, capability centres and shared services
            groups have learned which exceptions need judgment, where work slows
            at handoff and how to meet commitments across markets. Much of that
            knowledge lives in the people who deliver the work every day.
          </p>
          <p>
            Making it reusable can extend what a team handles. The business
            value depends on what the client buys and how the work is accepted,
            priced and paid for.
          </p>
          <Link className="ed-link" href="/landing/approach">
            See how contract terms change the result{" "}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <dl
          className={styles.comparison}
          aria-label="Three shifts in the economics of delivery"
        >
          <div>
            <dt>Capacity</dt>
            <dd>
              Staffing hours <ArrowRight aria-hidden="true" /> Qualified
              capacity by work type
            </dd>
          </div>
          <div>
            <dt>Expertise</dt>
            <dd>
              Knowledge within teams <ArrowRight aria-hidden="true" /> Reviewed
              procedures available in the work
            </dd>
          </div>
          <div>
            <dt>Performance</dt>
            <dd>
              Activity and cost <ArrowRight aria-hidden="true" /> Accepted work,
              quality and contribution
            </dd>
          </div>
        </dl>
      </section>

      <section
        className={styles.vision}
        aria-labelledby="founder-insight-heading"
      >
        <div className="ed-wrap">
          <div className={styles.visionHead}>
            <h2 id="founder-insight-heading">
              Build around a commitment the operation can keep.
            </h2>
            <p>
              Planning, execution and verification have different owners. We are
              building them to work from the same commitment.
            </p>
          </div>
          <ol className={styles.decisions}>
            {decisions.map(({ question, answer, product, href }) => (
              <li key={question}>
                <h3>{question}</h3>
                <p>{answer}</p>
                <Link href={href} className="ed-link">
                  {product} <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        className="ed-wrap ed-section ed-split"
        aria-labelledby="company-vision-heading"
      >
        <h2 id="company-vision-heading">The Autonomous Execution Company.</h2>
        <div>
          <p>
            We start with recurring enterprise work where the outcome, authority
            and evidence can be defined. Each verified result should make the
            next commitment easier to plan and the next procedure easier to
            improve.
          </p>
          <a href="/downloads/ekarvo-overview.txt" download className="ed-link">
            Download the Ekarvo overview{" "}
            <Download size={16} aria-hidden="true" />
          </a>
        </div>
      </section>
      <EditorialClose title="Discuss the next commitment you need to deliver." />
    </EditorialPage>
  );
}
