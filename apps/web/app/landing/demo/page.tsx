import React from "react";
import { Activity, ArrowDown, ClipboardCheck, ScanLine } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { EditorialPage, EditorialClose } from "@/components/landing/ekarvo/editorial/Editorial";
import { Icon } from "@/components/landing/ekarvo/marketing/Icon";
import { OperationsDemo } from "@/components/landing/ekarvo/marketing/OperationsDemo";
import { ExecutionDemo } from "@/components/landing/ekarvo/marketing/ExecutionDemo";
import "../marketing-interactions.css";
import styles from "./demo.module.css";

const title = "Interactive product demos — Ekarvo";
const seo = createSeoMetadata({
  title,
  description:
    "Ekarvo connects operational insight to accountable outcomes through Ekarvo Pulse and Ekarvo Drive.",
  pathname: "/landing/demo",
});
export const metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

export default function DemoPage() {
  return (
    <EditorialPage>
      <section className={styles.hero} aria-labelledby="examples-title">
        <div className={`ed-wrap ${styles.heroInner}`}>
          <div className={styles.intro}>
            <h1 id="examples-title">Test a decision and inspect its evidence.</h1>
            <p>Explore two interactive examples. Your choices change the outcome in the example, while business systems stay disconnected.</p>
            <div className={styles.actions}>
              <a className="ed-btn" href="#operations">
                Ekarvo Pulse <Icon icon={ArrowDown} />
              </a>
              <a className="ed-btn" href="#execution">
                Ekarvo Drive <Icon icon={ArrowDown} />
              </a>
            </div>
          </div>
          <ol className={styles.route} aria-label="What you can try">
            <li><Activity aria-hidden="true" /><div><strong>Compare delivery plans</strong><span>See who gains capacity and what it costs.</span></div></li>
            <li><ScanLine aria-hidden="true" /><div><strong>Review an exception</strong><span>Decide whether to authorize a report.</span></div></li>
            <li><ClipboardCheck aria-hidden="true" /><div><strong>Check the receipt</strong><span>See what happens when evidence is missing.</span></div></li>
          </ol>
        </div>
      </section>
      <section id="operations" className={`section container ${styles.exhibit}`}>
        <div className="demo-section-header">
          <div>
            <p className="eyebrow">Ekarvo Pulse</p>
            <h2>
              Close a capacity gap.
              <br />
              See the trade-offs.
            </h2>
          </div>
          <p>
            Compare resource allocation with overtime. Review the donor-team
            effect and the remaining shortfall before approving a plan. Sign in
            to explore the full Pulse workspace.
          </p>
          <p style={{ marginTop: "0.75rem" }}>
            <a className="product-link" href="/sign-in">
              Open live Pulse workspace →
            </a>
          </p>
        </div>
        <OperationsDemo />
      </section>
      <section id="execution" className={`section demo-subtle ${styles.exhibit}`}>
        <div className="container">
          <div className="demo-section-header">
            <div>
              <p className="eyebrow">Ekarvo Drive</p>
              <h2>
                From defined work
                <br />
                to verified completion.
              </h2>
            </div>
            <p>
              Inspect the contract, run the simulation, decide whether to
              approve report creation and test what happens when evidence is
              missing.
            </p>
          </div>
          <ExecutionDemo compact />
        </div>
      </section>
      <EditorialClose title="What decision would you like to test?" />
    </EditorialPage>
  );
}
