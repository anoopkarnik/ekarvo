import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { EditorialPage } from "@/components/landing/ekarvo/editorial/Editorial";
import { IndustryLandscape } from "@/components/landing/ekarvo/kinetic/IndustryLandscape";
import styles from "./industries.module.css";

export const metadata = createSeoMetadata({
  title: "Industries — Ekarvo",
  description:
    "Explore Ekarvo workflows for managed services, BPM, global capability centres, shared services and healthcare revenue cycle teams.",
  pathname: "/landing/industries",
});

export default function IndustriesPage() {
  return (
    <EditorialPage active="Industries">
      <section className={styles.explorer} aria-labelledby="industries-title">
        <div className="ed-wrap">
          <header className={styles.heading}>
            <h1 id="industries-title">Inside the operation.</h1>
            <p>
              Explore how teams in different delivery environments make a
              decision, carry it through and verify the result.
            </p>
          </header>
          <IndustryLandscape />
        </div>
      </section>

      <section
        className={`ed-wrap ed-section ${styles.pilot}`}
        aria-labelledby="pilot-heading"
      >
        <div>
          <h2 id="pilot-heading">Start with one commitment.</h2>
          <p>
            Pick work with a clear deadline, a named owner and an outcome you
            can verify. Set up the evaluation before you expand.
          </p>
        </div>
        <ol className={styles.pilotList}>
          <li>
            <strong>Define the baseline.</strong>
            <p>
              Agree on what counts as work due, accepted and returned for
              rework.
            </p>
          </li>
          <li>
            <strong>Compare two operating plans.</strong>
            <p>
              Include skills, review capacity, deadlines and the cost or service
              impact on other teams.
            </p>
          </li>
          <li>
            <strong>Review the evidence.</strong>
            <p>
              Reconcile completed and unresolved work before deciding whether to
              expand the pilot.
            </p>
          </li>
        </ol>
      </section>

      <section className="ed-close">
        <div className="ed-wrap">
          <h2>Bring a commitment from your operation.</h2>
          <Link className="ed-btn" href="/landing/contact">
            Discuss your delivery environment{" "}
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </EditorialPage>
  );
}
