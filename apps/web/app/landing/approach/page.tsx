import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Download } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { ContractEconomics } from "@/components/landing/ekarvo/editorial/ContractEconomics";
import {
  ApproachReuseVisual,
  ApproachSystemFlowComparison,
} from "@/components/landing/ekarvo/kinetic/ApproachComparisons";
import "@/components/landing/ekarvo/kinetic/kinetic.css";

export const metadata = createSeoMetadata({
  title: "Our approach",
  description:
    "More automation does not necessarily create a better operation. Compare system flow, commercial contract structure and reusable expertise.",
  pathname: "/landing/approach",
});

export default function ApproachPage() {
  return (
    <EditorialPage active="Approach">
      {/* P4.1 — Hero */}
      <EditorialHero
        title="More automation does not necessarily create a better operation."
        lead="Improving the speed of individual tasks is useful. Improving the way the entire operation delivers work is more valuable."
      >
        <a className="ed-link" href="#contract-example">
          Compare contract outcomes <ArrowDown size={16} aria-hidden="true" />
        </a>
      </EditorialHero>

      {/* P4.2 — Stacked Operating-System Comparison on Forest */}
      <section className="ek-band-forest" aria-labelledby="delivery-system">
        <div className="ed-wrap">
          <h2 id="delivery-system" className="sr-only">
            Optimize individual tasks versus optimize the operation
          </h2>
          <ApproachSystemFlowComparison />
        </div>
      </section>

      {/* P4.3 — Commercial Economics (Left 350px | Right 840px) */}
      <section className="ed-wrap ed-section" id="contract-example">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(260px, 350px) minmax(0, 1fr)",
            gap: "clamp(1.75rem, 4vw, 3.5rem)",
            alignItems: "center",
          }}
          className="ek-split-exhibit"
        >
          <div>
            <h2>Same cost reduction. Different business outcome.</h2>
            <p>
              In an example engagement with 100 revenue units and 75 operating cost units (25 contribution), lowering operating cost to 65 delivers different commercial outcomes depending on contract structure.
            </p>
            <div style={{ display: "grid", gap: "0.45rem", marginTop: "1rem" }}>
              <a
                id="outcome-contract"
                className="ed-link"
                href="/downloads/outcome-contract.txt"
                download
              >
                Download the example contract <Download size={16} aria-hidden="true" />
              </a>
              <Link className="ed-link" href="/landing/trust">
                Explore control boundaries <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <ContractEconomics />
        </div>
      </section>

      {/* P4.4 — Reusable Expertise Economics */}
      <section className="ek-band-sage" aria-labelledby="reuse-heading">
        <div className="ed-wrap" style={{ display: "grid", gap: "2rem" }}>
          <div style={{ maxWidth: "42rem" }}>
            <h2 id="reuse-heading">Stop rebuilding the same business knowledge.</h2>
            <p style={{ margin: 0, color: "#52645A" }}>
              Replace duplicated procedure rules across separate SOP documents with a single reusable source connected cleanly to every active workflow.
            </p>
          </div>
          <ApproachReuseVisual />
        </div>
      </section>

      {/* P4.5 — Closing Sequence with Shared Business Record Progressing Through Three States */}
      <section className="ek-band-ivory" aria-labelledby="closing-sequence-heading">
        <div className="ed-wrap" style={{ display: "grid", gap: "2rem" }}>
          <h2 id="closing-sequence-heading" style={{ maxWidth: "26ch", margin: 0 }}>
            Define the outcome. Choose the right method. Verify the result.
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr auto 1fr auto 1fr",
              gap: "1rem",
              alignItems: "center",
            }}
            className="ek-split-2"
          >
            {[
              {
                step: "1 · Define the outcome",
                record: "REC-408 · Scope set",
                detail: "Confirm cutoff deadline, capacity floor & tolerance rules.",
              },
              {
                step: "2 · Choose the right method",
                record: "REC-408 · Method assigned",
                detail: "Route PO comparison to software rules; hold freight variances for lead review.",
              },
              {
                step: "3 · Verify the result",
                record: "REC-408 · Receipt verified",
                detail: "Close work only after destination confirmation matches criteria.",
              },
            ].flatMap((item, idx) => {
              const card = (
                <div
                  key={item.step}
                  style={{
                    padding: "1.15rem",
                    borderRadius: 9,
                    background: idx === 2 ? "#0D2622" : "#FFFFFF",
                    color: idx === 2 ? "#FFFFFF" : "#102F29",
                    border: "1px solid #CFD9D3",
                    display: "grid",
                    gap: "0.45rem",
                  }}
                >
                  <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: idx === 2 ? "#B9DCCE" : "#176B61" }}>
                    {item.record}
                  </span>
                  <strong style={{ fontSize: "1.0625rem" }}>{item.step}</strong>
                  <p style={{ margin: 0, fontSize: "0.875rem", color: idx === 2 ? "#CBE0D6" : "#52645A" }}>
                    {item.detail}
                  </p>
                </div>
              );
              return idx < 2
                ? [card, <ArrowRight key={`arr-${idx}`} size={20} color="#176B61" aria-hidden="true" className="ed-compare-arrow" />]
                : [card];
            })}
          </div>
        </div>
      </section>

      <section className="ed-close">
        <div className="ed-wrap">
          <h2>Ready to test this model on an operational commitment?</h2>
          <Link className="ed-btn" href="/landing/contact">
            Discuss your operation <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </EditorialPage>
  );
}
