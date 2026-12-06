import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Check,
  CircleAlert,
  Download,
  FileCheck2,
} from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { ContractEconomics } from "@/components/landing/ekarvo/editorial/ContractEconomics";

export const metadata = createSeoMetadata({
  title: "Our approach",
  description:
    "See why the same automation investment can produce different results under different delivery contracts.",
  pathname: "/landing/approach",
});

const lifecycle = [
  [
    "Define the outcome",
    "Agree on scope, acceptance, cost and the service deadline.",
  ],
  [
    "Remove unnecessary work",
    "Eliminate duplicate checks and handoffs before changing how the work runs.",
  ],
  [
    "Apply expertise and context",
    "Use the current procedure, case facts and client terms.",
  ],
  [
    "Choose the simplest feasible method",
    "Use human judgment, software rules or AI where each fits.",
  ],
  [
    "Enforce authority",
    "Keep approvals, write permissions and exceptions within agreed limits.",
  ],
  [
    "Verify completion",
    "Collect evidence against the original acceptance criteria.",
  ],
  [
    "Improve from reviewed evidence",
    "Use verified findings to revise the next plan or procedure.",
  ],
] as const;

export default function ApproachPage() {
  return (
    <EditorialPage active="Approach">
      <EditorialHero
        title="More automation does not necessarily create a better operation."
        lead="A step can get faster while the queue waits longer or the engagement earns less. Start with what the operation has to deliver."
      >
        <a className="ed-link" href="#contract-example">
          Compare contract outcomes <ArrowDown size={16} aria-hidden="true" />
        </a>
      </EditorialHero>
      <section className="ed-wrap" aria-labelledby="delivery-system">
        <h2 id="delivery-system" className="sr-only">
          From a faster task to a better delivery system
        </h2>
        <div className="ed-comparison">
          <div>
            <p>A local improvement</p>
            <h3>One step runs faster.</h3>
            <ol>
              <li>
                <Check aria-hidden="true" /> Prepare the claim
              </li>
              <li>
                <CircleAlert aria-hidden="true" /> Quality review becomes the
                bottleneck
              </li>
              <li>
                <CircleAlert aria-hidden="true" /> Deadline and margin still
                exposed
              </li>
            </ol>
          </div>
          <ArrowRight aria-hidden="true" className="ed-compare-arrow" />
          <div>
            <p>A delivery improvement</p>
            <h3>The commitment guides the work.</h3>
            <ol>
              <li>
                <Check aria-hidden="true" /> Plan the cutoff and review capacity
                together
              </li>
              <li>
                <Check aria-hidden="true" /> Route each step to the right method
              </li>
              <li>
                <FileCheck2 aria-hidden="true" /> Compare accepted work and
                contribution
              </li>
            </ol>
          </div>
        </div>
      </section>
      <section className="ed-wrap ed-section ed-split" id="contract-example">
        <div>
          <h2>Same cost reduction. Different contribution.</h2>
          <p>
            Reducing operating cost from 75 to 65 improves contribution when
            revenue holds. If the customer pays for staffing and billable
            capacity falls, revenue can fall by more than the cost savings.
          </p>
        </div>
        <ContractEconomics />
      </section>
      <section
        className="ed-wrap ed-section ed-split ed-rule"
        id="outcome-contract"
      >
        <div>
          <h2>Define what counts as done before the work starts.</h2>
          <p>
            Agree on the inputs, permitted actions, approval limits and required
            evidence. Assign someone to own exceptions when the result cannot be
            verified.
          </p>
          <div className="ed-approach-links">
            <a
              className="ed-link"
              href="/downloads/outcome-contract.txt"
              download
            >
              Download the example contract{" "}
              <Download size={16} aria-hidden="true" />
            </a>
            <Link className="ed-link" href="/landing/trust">
              Explore authority and oversight{" "}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <ol className="ed-list ed-lifecycle">
          {lifecycle.map(([title, body]) => (
            <li key={title}>
              <strong>{title}</strong>
              <p className="ed-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>
      <EditorialClose title="Test the approach on one commitment." />
    </EditorialPage>
  );
}
