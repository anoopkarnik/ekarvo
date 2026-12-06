import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialHero,
  EditorialPage,
  productPaths,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { PlatformExplorer } from "@/components/landing/ekarvo/kinetic/PlatformExplorer";

export const metadata = createSeoMetadata({
  title: "Platform — Ekarvo",
  description:
    "See how the Ekarvo platform is designed to connect enterprise conversations, evidence, authorized system actions and human review.",
  pathname: "/landing/platform",
});

export default function PlatformPage() {
  return (
    <EditorialPage active="Platform">
      <EditorialHero
        title="Intelligence that works with your enterprise."
        lead="Connect a conversation, a document and an authorized action around the same piece of work. Carry the evidence forward when the work changes hands."
      >
        <a className="ed-link" href="#platform-surface-heading">
          Follow one invoice <ArrowDown size={16} aria-hidden="true" />
        </a>
      </EditorialHero>

      <section className="ed-wrap" aria-labelledby="platform-surface-heading">
        <h2 className="sr-only" id="platform-surface-heading">
          Explore the invoice walkthrough
        </h2>
        <PlatformExplorer />
      </section>

      <section
        className="ed-wrap ed-section ed-split"
        aria-labelledby="capability-exhibition-heading"
      >
        <div>
          <h2 id="capability-exhibition-heading">
            Define the boundary before connecting a system.
          </h2>
          <p>
            Start with the systems and teams that own the source records. Agree
            which fields each role can see, which actions a workflow may take
            and who closes exceptions.
          </p>
          <Link className="ed-link" href="/landing/trust">
            Explore trust and control boundaries{" "}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <dl className="ed-capability-list">
          <div>
            <dt>Pulse</dt>
            <dd>
              <Link href={productPaths.pulse}>Plan delivery</Link> against
              commitments, capacity and operating economics.
            </dd>
          </div>
          <div>
            <dt>Drive concept</dt>
            <dd>
              <Link href={productPaths.drive}>
                Work within approved boundaries
              </Link>{" "}
              with reusable expertise, human decisions and completion evidence.
            </dd>
          </div>
          <div>
            <dt>Integration scope</dt>
            <dd>
              Data access, supported interfaces and proof requirements are
              agreed for each workflow.
            </dd>
          </div>
        </dl>
      </section>

      <EditorialClose title="Bring a workflow that crosses teams and systems." />
    </EditorialPage>
  );
}
