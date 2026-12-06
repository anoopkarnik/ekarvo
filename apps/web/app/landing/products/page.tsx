import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ClipboardList,
  FileCheck2,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  DemoLink,
  EditorialClose,
  EditorialHero,
  EditorialPage,
  productPaths,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { CommitmentStory } from "@/components/landing/ekarvo/editorial/CommitmentStory";

export const metadata = createSeoMetadata({
  title: "Products",
  description:
    "See how Ekarvo Pulse and Drive connect delivery planning, approved execution and evidence.",
  pathname: "/landing/products",
});

export default function ProductsPage() {
  return (
    <EditorialPage active="Products">
      <EditorialHero
        title="Scale delivery, not just headcount."
        lead="Connect the way your enterprise plans, performs and improves work."
      >
        <DemoLink />
      </EditorialHero>

      <figure
        className="ed-wrap ed-relay"
        aria-label="One commitment moves from client request through Pulse planning to Drive's proposed execution workflow"
      >
        <div className="ed-relay-request">
          <span className="ed-relay-name">The commitment</span>
          <FileText size={44} strokeWidth={1.35} aria-hidden="true" />
          <strong>Expand claims follow-up.</strong>
          <p>Protect the work already promised.</p>
        </div>
        <Link
          href={productPaths.pulse}
          className="ed-relay-pulse"
          aria-label="Explore Ekarvo Pulse"
        >
          <span className="ed-relay-name">
            Pulse <ArrowUpRight size={18} aria-hidden="true" />
          </span>
          <strong>Decide how to deliver.</strong>
          {/* eslint-disable-next-line @next/next/no-img-element -- already-sized local WebP product extract */}
          <img
            src="/images/public-products/pulse-decision.webp"
            alt="Pulse Decision Lab compares modeled coverage, donor-team impact and cost before approval."
            width="1137"
            height="978"
            decoding="async"
            fetchPriority="high"
          />
          <span className="ed-relay-caption">
            Pulse workspace · Synthetic data
          </span>
        </Link>
        <Link
          href={productPaths.drive}
          className="ed-relay-drive"
          aria-label="Explore Ekarvo Drive"
        >
          <span className="ed-relay-name">
            Drive <ArrowUpRight size={18} aria-hidden="true" />
          </span>
          <strong>Perform approved work.</strong>
          <div className="ed-relay-receipt">
            <span>
              <ShieldCheck size={20} aria-hidden="true" /> Approve scope
            </span>
            <span>
              <ClipboardList size={20} aria-hidden="true" /> Follow the
              procedure
            </span>
            <span>
              <FileCheck2 size={20} aria-hidden="true" /> Review the evidence
            </span>
          </div>
          <span className="ed-relay-caption">
            Drive · Illustrative workflow
          </span>
        </Link>
        <div className="ed-relay-connector" aria-hidden="true">
          <ArrowRight size={19} />
          <ArrowRight size={19} />
        </div>
      </figure>

      <section className="ed-wrap ed-section ed-split ed-opportunity">
        <h2>The next client commitment changes the whole operation.</h2>
        <p>
          More work can draw skilled people away from another queue, alter a
          service commitment or erode margin. Put those trade-offs in the same
          decision before delivery starts.
        </p>
      </section>

      <section className="ed-wrap ed-section ed-rule ed-split">
        <div>
          <h2>Plan with the work you already owe.</h2>
          <p>
            Pulse brings demand, qualified capacity, service and commercial
            terms into the same planning decision. Compare options and see which
            trade-off comes with each move.
          </p>
          <Link className="ed-link" href={productPaths.pulse}>
            Explore Pulse <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <figure className="ed-product-figure">
          {/* eslint-disable-next-line @next/next/no-img-element -- already-sized local WebP product extract */}
          <img
            src="/images/public-products/pulse-commercial.webp"
            alt="Pulse pricing study shows how a modeled concession changes contribution margin."
            width="1137"
            height="677"
            loading="lazy"
            decoding="async"
          />
          <figcaption>Pulse commercial planning · Synthetic data</figcaption>
        </figure>
      </section>

      <section className="ed-drive-band">
        <div className="ed-wrap ed-section ed-split">
          <div className="ed-drive-exhibit">
            <p>Approved claims procedure</p>
            <ol>
              <li>
                <Check aria-hidden="true" /> Check required fields{" "}
                <strong>Rules</strong>
              </li>
              <li>
                <Check aria-hidden="true" /> Prepare the case summary{" "}
                <strong>AI assistance</strong>
              </li>
              <li>
                <ShieldCheck aria-hidden="true" /> Resolve an exception{" "}
                <strong>Human review</strong>
              </li>
            </ol>
            <small>Illustrative execution plan</small>
          </div>
          <div>
            <h2>Use the right method for each step.</h2>
            <p>
              Drive’s proposed workflow turns reviewed expertise into a
              procedure with clear permissions and evidence. It can call for a
              person, a rule or AI assistance depending on the task.
            </p>
            <Link className="ed-link" href={productPaths.drive}>
              Explore Drive <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="ed-wrap ed-section" id="scenario">
        <h2>Follow one client commitment.</h2>
        <CommitmentStory />
      </section>

      <section className="ed-wrap ed-section ed-rule ed-split">
        <div>
          <h2>Bring the customer commitment with the work.</h2>
          <Link className="ed-link" href="/landing/platform">
            Explore the platform <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <dl className="ed-capability-list">
          <div>
            <dt>Operating context</dt>
            <dd>Keep scope, due dates, capacity and economics in view.</dd>
          </div>
          <div>
            <dt>Reusable expertise</dt>
            <dd>Apply procedures, quality criteria and exception rules.</dd>
          </div>
          <div>
            <dt>Authority and evidence</dt>
            <dd>Carry the allowed action and proof requirements forward.</dd>
          </div>
        </dl>
      </section>

      <section className="ed-wrap ed-section ed-rule ed-split">
        <h2>Start where the operation needs help.</h2>
        <p>
          Start with a planning decision in Pulse or review a bounded execution
          workflow for Drive. A private demo can focus on one work queue, one
          engagement or the handoff between them.
        </p>
      </section>

      <EditorialClose title="Bring a delivery decision to the demo." />
    </EditorialPage>
  );
}
