import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { PlatformMap } from "@/components/landing/ekarvo/editorial/PlatformMap";
import "../platform-company.css";

export const metadata = createSeoMetadata({
  title: "Platform — Ekarvo",
  description:
    "Explore how the proposed Ekarvo platform connects enterprise work, reusable expertise, execution and assurance.",
  pathname: "/landing/platform",
});

export default function PlatformPage() {
  return (
    <EditorialPage active="Platform">
      <EditorialHero
        title="One intelligence environment for the enterprise."
        lead="Pulse and Drive share a model of the work, the expertise it needs, the authority to act and the evidence that shows what happened."
      />
      <div className="ed-wrap">
        <h2 className="sr-only">Explore the platform architecture</h2>
        <PlatformMap />
      </div>
      <section className="ed-wrap ed-section ed-split">
        <div>
          <h2>Keep control where it belongs.</h2>
          <p>
            Start with the systems and operating teams that already own the
            work. Agree which records are authoritative, which actions are
            allowed and who handles exceptions.
          </p>
          <Link className="ed-link" href="/landing/trust">
            Explore trust and controls{" "}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <dl className="ed-capability-list">
          <div>
            <dt>System of record</dt>
            <dd>
              Preserve source definitions and identifiers so work and outcomes
              can be reconciled.
            </dd>
          </div>
          <div>
            <dt>Access boundary</dt>
            <dd>
              Scope reading, recommendations and changes independently for each
              workflow.
            </dd>
          </div>
          <div>
            <dt>Integration scope</dt>
            <dd>
              Validate data access, supported connections and evidence
              requirements before execution.
            </dd>
          </div>
        </dl>
      </section>
      <EditorialClose title="Bring the systems behind your workflow." />
    </EditorialPage>
  );
}
