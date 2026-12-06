import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, CalendarClock, ChartNoAxesCombined, UsersRound } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  DemoLink,
  EditorialClose,
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { PulseExamples } from "@/components/landing/ekarvo/editorial/PulseExamples";
import "../product-details.css";
import "../product-page-refresh.css";

export const metadata = createSeoMetadata({
  title: "Ekarvo Pulse",
  description: "Plan demand against qualified capacity and compare the effects of staffing decisions on service commitments and contribution.",
  pathname: "/landing/products/operations-os",
});

const objectives = [
  {
    title: "Deliver reliably",
    Icon: CalendarClock,
    suites: [
      ["Plan", "Forecast demand and account for the work already promised."],
      ["Deliver", "Assign qualified people to the queues that need them."],
      ["Perform", "Track completed work, backlog and service commitments."],
      ["Assure", "Review quality and check outcomes against recorded evidence."],
    ],
  },
  {
    title: "Develop capacity",
    Icon: UsersRound,
    suites: [
      ["Develop", "Identify readiness gaps and target coaching to the work."],
      ["Transform", "Evaluate proposed changes to how people and software share the work."],
    ],
  },
  {
    title: "Grow profitably",
    Icon: ChartNoAxesCombined,
    suites: [
      ["Economics", "Compare staffing, rate and pricing choices against contract terms."],
    ],
  },
] as const;

const roleDecisions = [
  ["Leadership", "Should we accept the work on these terms?"],
  ["Operations lead", "Can this team lend capacity and still meet its own commitments?"],
  ["Senior operator", "Who is qualified and available to take the next batch?"],
  ["Operator", "Which work is due next? When should I escalate?"],
] as const;

const decisionCapture = "/images/public-products/pulse-decision.webp";

export default function PulsePage() {
  return (
    <EditorialPage active="Products">
      <div className="pd-review ed-pulse-detail">
        <EditorialHero
          title="Know what you can deliver before you commit."
          lead="Ekarvo Pulse connects forecast demand, skilled capacity, service commitments and contract terms. Compare staffing choices before you approve them."
        >
          <div className="pd-action-row">
            <DemoLink product="pulse" />
            <a className="ed-link" href="#workflow-example">Try a decision <ArrowDown size={16} aria-hidden="true" /></a>
          </div>
        </EditorialHero>

        <section className="ed-wrap pd-pulse-exhibit" aria-labelledby="pulse-proof-heading">
          <div className="pd-pulse-proof">
            <p className="pd-context-label">Pulse Decision Lab</p>
            <h2 id="pulse-proof-heading">Could another team cover the shortfall?</h2>
            <p>Compare the remaining gap, the work the donor team still owes and the cost of the move.</p>
            <dl>
              <div><dt>Units still uncovered</dt><dd><b>631</b><span aria-label="falls to">→</span><b>155</b></dd></div>
              <div><dt>Donor capacity after the move</dt><dd><b>909</b> <small>for 877 protected units</small></dd></div>
              <div><dt>Modeled incremental cost</dt><dd><b>$3,344</b></dd></div>
            </dl>
          </div>
          <figure className="pd-pulse-figure">
            <Image
              src={decisionCapture}
              alt="Pulse Decision Lab product capture shows the modeled effect of a staffing move on the forecast capacity gap, incremental cost, contribution margin and donor team."
              width={1137}
              height={978}
              priority
            />
            <figcaption>
              <span>Actual Pulse interface · Synthetic data</span>
              <a href={decisionCapture} target="_blank" rel="noreferrer">Open the full-size capture <ArrowUpRight size={15} aria-hidden="true" /></a>
            </figcaption>
          </figure>
        </section>

        <section className="ed-wrap ed-section" id="capabilities-carousel">
          <div className="ed-detail-section-intro" id="capabilities">
            <h2>Seven suites for three operating objectives.</h2>
            <p>Use the same operating plan to deliver today, prepare for future work and manage the engagement’s economics.</p>
          </div>
          <div className="ed-pulse-objectives">
            {objectives.map(({ title, Icon, suites }) => (
              <article key={title}>
                <h3><Icon size={23} strokeWidth={1.55} aria-hidden="true" /> {title}</h3>
                <dl>{suites.map(([suite, description]) => <div key={suite}><dt>{suite}</dt><dd>{description}</dd></div>)}</dl>
              </article>
            ))}
          </div>
        </section>

        <section className="ed-pulse-examples-band" id="workflow-example">
          <div className="ed-wrap ed-section">
            <div className="ed-detail-section-intro">
              <h2>Compare three common operating decisions.</h2>
              <p>Try accepting an engagement, covering unexpected leave and weighing a hybrid delivery plan. Each example uses illustrative figures in your browser.</p>
            </div>
            <PulseExamples />
            <Link href="/landing/demo#operations" className="ed-link">Run the capacity simulation <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </div>
        </section>

        <section className="ed-wrap ed-section pd-commercial-proof">
          <div>
            <h2>Price the work with contribution in view.</h2>
            <p>Compare proposed rates and their impact on revenue and cost. Review the proposal alongside the posted close so the trade-off is clear.</p>
          </div>
          <figure className="ed-product-figure">
            <Image
              src="/images/public-products/pulse-commercial.webp"
              alt="Pulse commercial planning product capture showing modeled revenue, cost impact and contribution for a five percent concession."
              width={1137}
              height={677}
            />
            <figcaption>Actual Pulse interface · Synthetic data</figcaption>
          </figure>
        </section>

        <section id="how-it-connects" className="ed-wrap ed-section ed-rule ed-split">
          <div>
            <h2>Four roles work from the same plan.</h2>
            <p>From the commitment to the next assigned item, each person sees the decisions they own.</p>
          </div>
          <dl className="ed-capability-list">
            {roleDecisions.map(([role, decision]) => <div key={role}><dt>{role}</dt><dd>{decision}</dd></div>)}
          </dl>
        </section>
        <EditorialClose title="Bring your next operating decision." product="pulse" />
      </div>
    </EditorialPage>
  );
}
