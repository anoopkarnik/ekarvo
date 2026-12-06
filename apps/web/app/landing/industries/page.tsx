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
        lead="From a payer deadline to a month-end close, explore the decisions, systems and conversations that shape delivery."
      />

      <section
        className={styles.explorer}
        aria-labelledby="industries-explorer-heading"
      >
        <div className="ed-wrap ed-section">
          <header className={styles.heading}>
            <h2 id="industries-explorer-heading">
              Inside the operation.
            </h2>
            <p>
              Choose an environment. Follow the source record, decision and evidence.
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
        <ol className={styles.pilotList}>
          <li>
            <span className={styles.pilotStepTag}>Step 01 · Baseline</span>
            <strong>Define the baseline.</strong>
            <p>
              Agree what counts as work due, work accepted and rework. Use
              approved de-identified cases for evaluation.
            </p>
          </li>
          <li>
            <span className={styles.pilotStepTag}>Step 02 · Scenario</span>
            <strong>Compare two staffing plans.</strong>
            <p>
              Include qualifications, review capacity, cutoff and the cost or
              service impact on other queues.
            </p>
          </li>
          <li>
            <span className={styles.pilotStepTag}>Step 03 · Evidence</span>
            <strong>Review the evidence.</strong>
            <p>
              Reconcile completed and unresolved work. Use those results to
              decide whether a wider pilot is justified.
            </p>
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
