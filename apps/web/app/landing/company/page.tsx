import Link from "next/link";
import { ArrowUpRight, Download } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialHero,
  EditorialPage,
  productPaths,
} from "@/components/landing/ekarvo/editorial/Editorial";
import "../platform-company.css";

export const metadata = createSeoMetadata({
  title: "Company — Ekarvo",
  description:
    "The Autonomous Execution Company. Ekarvo is building intelligent delivery infrastructure starting with India’s enterprise delivery ecosystem.",
  pathname: "/landing/company",
});

export default function CompanyPage() {
  return (
    <EditorialPage active="Company">
      <div className="ed-company-hero">
        <EditorialHero
          title="India built a delivery economy by scaling human expertise."
          lead="The next opportunity is to scale that expertise through intelligence."
        />
      </div>

      <figure
        className="ed-wrap ed-company-flow"
        aria-label="Enterprise expertise guides people, software and AI toward an accepted outcome"
      >
        <div className="ed-company-flow-node">
          <span>Source</span>
          <strong>Enterprise expertise</strong>
          <p>Procedures, policy and judgment.</p>
        </div>
        <svg
          className="ed-company-branch"
          viewBox="0 0 100 180"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 90H35 C62 90 44 30 72 30H100 M0 90H100 M35 90 C62 90 44 150 72 150H100"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <ul className="ed-company-flow-lanes">
          <li>People</li>
          <li>Software</li>
          <li>AI</li>
        </ul>
        <svg
          className="ed-company-branch"
          viewBox="0 0 100 180"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 30H28 C56 30 38 90 65 90H100 M0 90H100 M0 150H28 C56 150 38 90 65 90"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="ed-company-flow-node">
          <span>Result</span>
          <strong>Accepted outcome</strong>
          <p>Measured against the work promised.</p>
        </div>
      </figure>

      <section className="ed-wrap ed-section ed-split">
        <h2>
          What changes when a team can deliver more with the same expertise?
        </h2>
        <div>
          <p>
            India’s delivery ecosystem already knows how to run precise,
            high-volume operations across clients and markets. Managed services
            teams, BPM providers, capability centres and shared services bring
            the process knowledge, supervision and quality controls that make
            the work reliable.
          </p>
          <p>
            AI can add capacity to that system. The commercial result still
            depends on the service commitment, the operating cost and what the
            customer pays for. A cost reduction can improve contribution under
            fixed fees and reduce it when revenue falls with billed staffing.
          </p>
          <Link className="ed-link" href="/landing/approach">
            Explore the economics <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="ed-wrap ed-section ed-rule ed-split">
        <div>
          <h2>The idea behind Ekarvo</h2>
          <p>
            Decide what delivery requires before choosing how to execute it.
            Ekarvo is building intelligent delivery infrastructure that puts the
            commitment, the way work gets done and the result in the same
            operating picture.
          </p>
        </div>
        <dl className="ed-capability-list">
          <div>
            <dt>
              <Link href={productPaths.pulse}>Pulse</Link>
            </dt>
            <dd>
              Decide how to deliver using demand, qualified capacity, service,
              quality and economics.
            </dd>
          </div>
          <div>
            <dt>
              <Link href={productPaths.drive}>Drive</Link>
            </dt>
            <dd>
              Apply reviewed expertise to approved work with the right mix of
              people, software and AI. Drive is shown as a product concept.
            </dd>
          </div>
          <div>
            <dt>
              <Link href="/landing/platform">Shared platform</Link>
            </dt>
            <dd>
              Make expertise reusable and connect authority and evidence across
              the work.
            </dd>
          </div>
        </dl>
      </section>

      <section className="ed-wrap ed-section ed-rule ed-split">
        <h2>Build a delivery model that improves with the work.</h2>
        <div>
          <p>
            Start with a recurring commitment. Compare the options, agree who
            can act and review what happened. Over time, each verified result
            can inform the next commitment and sharpen the expertise that
            supports it.
          </p>
          <a className="ed-link" href="/downloads/ekarvo-delivery-overview.txt" download>
            Download the public overview{" "}
            <Download size={16} aria-hidden="true" />
          </a>
        </div>
      </section>
      <EditorialClose title="Discuss the next commitment you need to deliver." />
    </EditorialPage>
  );
}
