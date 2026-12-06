import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { IndustryLandscape } from "@/components/landing/ekarvo/kinetic/IndustryLandscape";
import styles from "./industries.module.css";

export const metadata = createSeoMetadata({
  title: "Industries — Ekarvo",
  description:
    "Built for India’s delivery economy. Explore operating decisions in healthcare RCM, managed services, global capability centres and shared services.",
  pathname: "/landing/industries",
});

export default function IndustriesPage() {
  return (
    <EditorialPage active="Industries">
      <EditorialHero
        title="Built for India’s delivery economy."
        lead="See how delivery teams can take on new work, protect existing commitments and prove what was completed."
      />

      <section
        className={styles.explorer}
        aria-labelledby="industries-explorer-heading"
      >
        <div className="ed-wrap ed-section">
          <header className={styles.heading}>
            <h2 id="industries-explorer-heading">
              Start with a real operating decision.
            </h2>
            <p>
              Switch environments to compare the constraint, the decision a team
              needs to make and the evidence it would use.
            </p>
          </header>
          <IndustryLandscape />
        </div>
      </section>

      <section
        className={`ed-wrap ed-section ed-rule ${styles.pilot}`}
        aria-labelledby="rcm-sequence-heading"
      >
        <div>
          <h2 id="rcm-sequence-heading">Test one queue before expanding.</h2>
          <p>
            For a healthcare revenue cycle pilot, choose a queue with a clear
            service deadline and a named owner.
          </p>
        </div>
        <ol>
          <li>
            <strong>Define the baseline.</strong> Agree what counts as work due,
            work accepted and rework. Use synthetic or approved de-identified
            data for evaluation.
          </li>
          <li>
            <strong>Compare two staffing plans.</strong> Include qualifications,
            review capacity, cutoff and the cost or service impact on other
            queues.
          </li>
          <li>
            <strong>Review the evidence.</strong> Reconcile completed and
            unresolved work. Use those results to decide whether a wider pilot
            is justified.
          </li>
        </ol>
      </section>

      <section className="ed-close">
        <div className="ed-wrap">
          <h2>Bring a commitment from your delivery operation.</h2>
          <Link className="ed-btn" href="/landing/contact">
            Discuss your delivery environment{" "}
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </EditorialPage>
  );
}
