import Link from "next/link";
import { ArrowDown, ArrowUpRight, Download } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { ContractEconomics } from "@/components/landing/ekarvo/editorial/ContractEconomics";
import {
  ApproachReuseVisual,
  ApproachSystemFlowComparison,
  OutcomeGateSpec,
} from "@/components/landing/ekarvo/kinetic/ApproachComparisons";

import styles from "./approach.module.css";

export const metadata = createSeoMetadata({
  title: "Our approach",
  description:
    "See how the fastest task can still miss a cutoff, and how the same cost reduction can produce different commercial outcomes.",
  pathname: "/landing/approach",
});

export default function ApproachPage() {
  return (
    <EditorialPage active="Approach">
      <section className={styles.hero} aria-labelledby="approach-heading">
        <div className={`ed-wrap ${styles.inner}`}>
          <div className={styles.copy}>
            <p>Ekarvo’s approach</p>
            <h1 id="approach-heading">Improve the whole operation.</h1>
            <p>
              A faster task can still miss the cutoff. Changing the handoff can
              change what the entire team delivers.
            </p>
            <a className="ed-link" href="#cutoff-experiment">
              Run the cutoff experiment{" "}
              <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
          <svg
            className={styles.illustration}
            viewBox="0 0 470 390"
            aria-hidden="true"
          >
            {Array.from({ length: 22 }, (_, lane) => {
              const from = 22 + lane * 15;
              const middle = lane < 8 ? 85 + lane * 7 : 177 + (lane - 8) * 3;
              const to = lane < 8 ? 45 + lane * 15 : 202 + (lane - 8) * 8;
              return (
                <path
                  key={lane}
                  d={`M 0 ${from} C 91 ${from}, 108 ${middle}, 224 ${middle} S 357 ${to}, 431 ${to}`}
                />
              );
            })}
            <path
              className={styles.trace}
              d="M 0 82 C 91 82, 108 113, 224 113 S 357 105, 431 105"
            />
            <circle cx="224" cy="113" r="4" />
            <circle cx="431" cy="105" r="4" />
          </svg>
        </div>
      </section>

      <section
        className={`ed-wrap ${styles.experiment}`}
        id="cutoff-experiment"
        aria-label="Compare operating designs"
      >
        <ApproachSystemFlowComparison />
      </section>

      <section className="ed-wrap ed-section ed-split" id="contract-example">
        <div>
          <h2>Same cost reduction. Different business outcome.</h2>
          <p>
            Start with 100 units of revenue and 75 units of operating cost.
            Compare both contracts at the same operating cost. See how billing
            terms change the contribution.
          </p>
        </div>
        <ContractEconomics />
      </section>

      <section
        className="ed-wrap ed-section ed-rule ed-split"
        aria-labelledby="reuse-heading"
      >
        <div>
          <h2 id="reuse-heading">
            Bring the policy to the person doing the work.
          </h2>
          <p>
            Put the latest approved procedure beside the case. Use its rules for
            checks that can be repeated, then hand the exceptions and their
            evidence to a named reviewer.
          </p>
          <Link className="ed-link" href="/landing/platform">
            Follow a service request through the platform{" "}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <ApproachReuseVisual />
      </section>

      <section
        className="ed-wrap ed-section ed-rule ed-split"
        id="outcome-contract"
      >
        <div>
          <h2>Agree what counts as done before work starts.</h2>
          <p>
            An Outcome Contract sets the scope, the authority to act and the
            checks required to close the work.
          </p>
          <a
            className="ed-link"
            href="/downloads/outcome-contract.txt"
            download
          >
            Download the example contract{" "}
            <Download size={16} aria-hidden="true" />
          </a>
        </div>
        <OutcomeGateSpec />
      </section>

      <EditorialClose title="Bring a delivery commitment you want to improve." />
    </EditorialPage>
  );
}
