import Link from "next/link";
import { ArrowDown, ArrowUpRight, CheckCircle2, ShieldAlert } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  DemoLink,
  EditorialClose,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { DriveWorkspaceShowcase } from "@/components/landing/ekarvo/kinetic/DriveWorkspaceShowcase";
import { ExpertiseAssembly } from "@/components/landing/ekarvo/kinetic/ExpertiseAssembly";
import {
  DriveEvaluationWorkspace,
  DriveExecutionStoryboard,
  DriveReuseChapter,
} from "@/components/landing/ekarvo/kinetic/DriveReuseAndStoryboard";
import { DriveMechanismExample } from "@/components/landing/ekarvo/editorial/DriveMechanismExample";
import "@/components/landing/ekarvo/kinetic/kinetic.css";
import "../product-details.css";

export const metadata = createSeoMetadata({
  title: "Ekarvo Drive",
  description:
    "Your enterprise knows how to work. Put that expertise to work across people, software and AI with explicit governance and verification.",
  pathname: "/landing/products/autonomous-execution",
});

export default function DrivePage() {
  return (
    <EditorialPage active="Products">
      <div className="ed-drive-detail">
        {/* P3.1 — Hero (~900px ivory): Complete 1,240 x 610 Drive enterprise workspace */}
        <section
          className="ed-wrap"
          style={{
            paddingBlock: "clamp(2rem, 3.8vw, 3rem) clamp(2rem, 4vw, 3.25rem)",
            display: "grid",
            gap: "1.85rem",
          }}
        >
          <div className="ek-split-2" style={{ alignItems: "end", gridTemplateColumns: "minmax(0, 1.32fr) minmax(0, 0.72fr)" }}>
            <div>
              <span className="ek-eyebrow-txt">Ekarvo Drive</span>
              <h1
                style={{
                  fontSize: "clamp(2.35rem, 4.15vw, 3.85rem)",
                  fontWeight: 560,
                  lineHeight: 1.03,
                  letterSpacing: "-0.045em",
                  margin: 0,
                  color: "#102F29",
                  maxWidth: "22ch",
                }}
              >
                Your enterprise knows how to work.{" "}
                <br />
                Put that expertise to work.
              </h1>
            </div>
            <div style={{ display: "grid", gap: "1rem", justifyItems: "start" }}>
              <p style={{ margin: 0, fontSize: "1.125rem", lineHeight: 1.55, color: "#52645A", maxWidth: "40ch" }}>
                Turn business knowledge into reusable capabilities that support people, software and AI.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "center" }}>
                <a className="ed-btn" href="#capture">
                  Explore Drive <ArrowDown size={17} aria-hidden="true" />
                </a>
                <DemoLink product="drive" />
              </div>
            </div>
          </div>

          <DriveWorkspaceShowcase />
        </section>

        {/* P3.2 — How knowledge becomes expertise (~690px sage) */}
        <section className="ek-band-sage" id="capture" aria-label="How knowledge becomes expertise">
          <div className="ed-wrap">
            <ExpertiseAssembly />
          </div>
        </section>

        {/* P3.3 — Reuse (~700px ivory) */}
        <section className="ek-band-ivory" aria-label="One source of expertise across surfaces">
          <div className="ed-wrap">
            <DriveReuseChapter />
          </div>
        </section>

        {/* P3.4 — Execute work (forest panoramic storyboard) */}
        <section className="ek-band-forest" aria-label="Execute work across domains">
          <div className="ed-wrap">
            <DriveExecutionStoryboard />
          </div>
        </section>

        {/* P3.5 — Evaluations and authority + Bounded Mechanism Selector (#capabilities preserved for E2E) */}
        <section className="ek-band-ivory" aria-label="Evaluations and approval boundaries">
          <div className="ed-wrap" style={{ display: "grid", gap: "3.5rem" }}>
            <DriveEvaluationWorkspace />

            <div
              className="ed-rule ed-example-split"
              id="capabilities"
              style={{ paddingTop: "3rem" }}
              aria-labelledby="mechanism-heading"
            >
              <div>
                <h2 id="mechanism-heading" style={{ fontSize: "clamp(1.75rem, 2.8vw, 2.35rem)" }}>
                  Keep authority and accountability with the enterprise.
                </h2>
                <p>
                  Every action follows explicit scope limits. Routine checks complete cleanly; exceptions pause for human approval and preserve verifiable receipts.
                </p>
                <div style={{ display: "grid", gap: "0.65rem", marginBlock: "1rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#102F29", fontSize: "0.94rem", fontWeight: 600 }}>
                    <CheckCircle2 size={18} color="#176B61" aria-hidden="true" /> Named approver required above monetary threshold
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#102F29", fontSize: "0.94rem", fontWeight: 600 }}>
                    <ShieldAlert size={18} color="#BD9254" aria-hidden="true" /> Ambiguous cases route immediately to supervisor review
                  </div>
                </div>
                <Link className="ed-link" href="/landing/demo#execution">
                  Run the report simulation <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <DriveMechanismExample />
            </div>
          </div>
        </section>

        <EditorialClose
          title="Put your enterprise expertise to work."
          product="drive"
        />
      </div>
    </EditorialPage>
  );
}
