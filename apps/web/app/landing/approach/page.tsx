import Link from "next/link";
import { ArrowDown, ArrowUpRight, Download } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { ContractEconomics } from "@/components/landing/ekarvo/editorial/ContractEconomics";
import {
  ApproachReuseVisual,
  ApproachSystemFlowComparison,
} from "@/components/landing/ekarvo/kinetic/ApproachComparisons";

export const metadata = createSeoMetadata({
  title: "Our approach",
  description:
    "See how the fastest task can still miss a cutoff, and how the same cost reduction can produce different commercial outcomes.",
  pathname: "/landing/approach",
});

export default function ApproachPage() {
  return (
    <EditorialPage active="Approach">
      <EditorialHero
        title="More automation does not necessarily create a better operation."
        lead="Improving the speed of individual tasks is useful. The bigger opportunity is to improve how the entire operation delivers work."
      >
        <a className="ed-link" href="#contract-example">
          Compare contract outcomes <ArrowDown size={16} aria-hidden="true" />
        </a>
      </EditorialHero>

      <section className="ed-wrap" aria-label="Compare operating designs">
        <ApproachSystemFlowComparison />
      </section>

      <section className="ed-wrap ed-section ed-split" id="contract-example">
        <div>
          <h2>Same cost reduction. Different business outcome.</h2>
          <p>
            Start with 100 units of revenue and 75 units of operating cost.
            Lower the cost to 65 in both cases. What happens to contribution
            depends on how the customer pays.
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
            Follow an invoice through the platform{" "}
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
        <ol className="ed-list">
          <li>
            <strong>Define the outcome.</strong>
            <p>
              Agree the cutoff, accepted result, eligible inputs and approval
              owner.
            </p>
          </li>
          <li>
            <strong>Choose the right method.</strong>
            <p>
              Use software for repeatable checks, refer judgment calls to the
              responsible person and record why work was held.
            </p>
          </li>
          <li>
            <strong>Verify the result.</strong>
            <p>
              Match evidence from the destination system to the agreed result
              before marking it complete.
            </p>
          </li>
        </ol>
      </section>

      <EditorialClose title="Bring a delivery commitment you want to improve." />
    </EditorialPage>
  );
}
