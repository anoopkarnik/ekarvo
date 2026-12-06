import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { PlatformExplorer } from "@/components/landing/ekarvo/kinetic/PlatformExplorer";
import { PlatformCapabilityCarousel } from "@/components/landing/ekarvo/kinetic/PlatformCapabilityCarousel";
import "@/components/landing/ekarvo/kinetic/kinetic.css";
import "../platform-company.css";

export const metadata = createSeoMetadata({
  title: "Platform — Ekarvo",
  description:
    "Intelligence that works with your enterprise. Connect the knowledge, people, applications and technology your business depends on.",
  pathname: "/landing/platform",
});

export default function PlatformPage() {
  return (
    <EditorialPage active="Platform">
      {/* P5.1 — Hero + Architectural Work Surface (1,280 x 650 on Ivory) */}
      <EditorialHero
        title="Intelligence that works with your enterprise."
        lead="Connect the knowledge, people, applications and technology your business depends on."
      />

      <section className="ek-band-ivory" style={{ paddingTop: 0 }} aria-labelledby="platform-surface-heading">
        <div className="ed-wrap">
          <h2 id="platform-surface-heading" className="sr-only">
            Ekarvo enterprise platform work surface
          </h2>
          <PlatformExplorer />
        </div>
      </section>

      {/* P5.2 — Interactive 6-Chapter Capability Exhibition on Forest (#0D2622) */}
      <section className="ek-band-forest" aria-labelledby="capability-exhibition-heading">
        <div className="ed-wrap">
          <h2 id="capability-exhibition-heading" className="sr-only">
            Platform capability exhibition
          </h2>
          <PlatformCapabilityCarousel />
        </div>
      </section>

      {/* Keep control summary & link to Trust */}
      <section className="ek-band-ivory ed-rule" style={{ paddingBlock: "clamp(3rem, 5vw, 4.5rem)" }}>
        <div className="ed-wrap ek-split-2" style={{ alignItems: "center" }}>
          <div>
            <h2>Keep control at every step.</h2>
            <p style={{ color: "#52645A" }}>
              Scope authorization per workflow, pause exceptions when evidence is incomplete and require explicit human approval before rules change.
            </p>
            <Link className="ed-link" href="/landing/trust">
              Explore trust &amp; control boundaries <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {[
              ["1 · Authorization boundary", "Verify tenant workspace, user role and permitted monetary ceiling first."],
              ["2 · Scoped system exchange", "Exchange only authorized fields with existing ERPs, claims portals and documents."],
              ["3 · Verified outcomes", "Record source receipts on every completed work item cleanly."],
            ].map(([title, desc]) => (
              <div
                key={title}
                style={{
                  padding: "0.9rem 1.05rem",
                  borderRadius: 7,
                  background: "#FFFFFF",
                  border: "1px solid #CFD9D3",
                }}
              >
                <strong style={{ display: "block", color: "#102F29" }}>{title}</strong>
                <span style={{ display: "block", fontSize: "0.875rem", color: "#52645A", marginTop: "0.2rem" }}>
                  {desc}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <EditorialClose title="Connect your systems of record without rewriting your stack." />
    </EditorialPage>
  );
}
