import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, Compass, Download, ShieldCheck } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialHero,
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

const decisions = [
  {
    step: "01 · Plan",
    productTag: "Pulse",
    question: "What can we commit to?",
    answer:
      "Plan against demand, qualified capacity and the economics of each service commitment.",
    product: "Explore Pulse",
    href: productPaths.pulse,
  },
  {
    step: "02 · Execute",
    productTag: "Drive",
    question: "How should the work get done?",
    answer:
      "Apply reviewed procedures where they fit. Make the authority and evidence requirements clear at every handoff.",
    product: "Explore Drive",
    href: productPaths.drive,
  },
  {
    step: "03 · Verify",
    productTag: "Trust",
    question: "What did we actually deliver?",
    answer:
      "Use destination receipts and resolved exceptions to sharpen the next operating plan without losing the judgment behind it.",
    product: "Explore Trust & Control",
    href: "/landing/trust",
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

      <div className="ed-wrap">
        <DeliveryPanorama />
        <aside className={styles.marketContext} aria-label="India global capability centre statistics for FY24">
          <div><strong>1,700+</strong><span>Global capability centres</span></div>
          <div><strong>~1.9 million</strong><span>Professionals in those centres</span></div>
          <a href="https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2097889&lang=2&reg=48">
            India Economic Survey 2024–25 · FY24 figures
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </aside>
      </div>

      <section
        className={`ed-wrap ed-section ${styles.insight}`}
        aria-labelledby="expertise-built-heading"
      >
        <div>
          <p className={styles.sectionOverline}>Structural shift</p>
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
              <span>Staffing hours</span>
              <ArrowRight aria-hidden="true" />
              <strong>Qualified capacity by work type</strong>
            </dd>
          </div>
          <div>
            <dt>Expertise</dt>
            <dd>
              <span>Knowledge within teams</span>
              <ArrowRight aria-hidden="true" />
              <strong>Reviewed procedures available in the work</strong>
            </dd>
          </div>
          <div>
            <dt>Performance</dt>
            <dd>
              <span>Activity and cost</span>
              <ArrowRight aria-hidden="true" />
              <strong>Accepted work, quality and contribution</strong>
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
            <div>
              <p className={styles.visionOverline}>Commitment architecture</p>
              <h2 id="founder-insight-heading">
                Build around a commitment the operation can keep.
              </h2>
            </div>
            <p>
              Planning, execution and verification have different owners. Ekarvo
              unifies Pulse, Drive and Trust into one closed operating loop.
            </p>
          </div>

          {/* Unified Pulse + Drive + Trust Loop Diagram */}
          <div className={styles.loopDiagram} aria-label="Pulse, Drive and Trust unified operating loop">
            <div className={styles.loopNode}>
              <Compass size={18} aria-hidden="true" />
              <div>
                <span>Pulse · Capacity &amp; Margin</span>
                <strong>Commit to SLA &amp; staffing plan</strong>
              </div>
            </div>
            <ArrowRight className={styles.loopArrow} size={18} aria-hidden="true" />
            <div className={styles.loopNode}>
              <CheckCircle2 size={18} aria-hidden="true" />
              <div>
                <span>Drive · Reusable Expertise</span>
                <strong>Execute &amp; escalate exceptions</strong>
              </div>
            </div>
            <ArrowRight className={styles.loopArrow} size={18} aria-hidden="true" />
            <div className={styles.loopNode}>
              <ShieldCheck size={18} aria-hidden="true" />
              <div>
                <span>Trust · Destination Proof</span>
                <strong>Verify receipt &amp; feed next cycle</strong>
              </div>
            </div>
          </div>

          <ol className={styles.decisions}>
            {decisions.map(({ step, productTag, question, answer, product, href }) => (
              <li key={question}>
                <div className={styles.decisionMeta}>
                  <span>{step}</span>
                  <strong>{productTag}</strong>
                </div>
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
        className={`ed-wrap ed-section ${styles.manifesto}`}
        aria-labelledby="company-vision-heading"
      >
        <div className={styles.manifestoHeading}>
          <p className={styles.sectionOverline}>Operating thesis</p>
          <h2 id="company-vision-heading">The Autonomous Execution Company.</h2>
        </div>
        <div className={styles.manifestoBody}>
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
