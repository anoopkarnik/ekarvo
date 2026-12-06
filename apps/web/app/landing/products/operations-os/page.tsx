import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  CalendarClock,
  ChartNoAxesCombined,
  UsersRound,
} from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  DemoLink,
  EditorialClose,
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { PulseExamples } from "@/components/landing/ekarvo/editorial/PulseExamples";
import "../product-details.css";

export const metadata = createSeoMetadata({
  title: "Ekarvo Pulse",
  description:
    "Plan demand against qualified capacity, compare operational responses, and see the impact on service and margin.",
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
      [
        "Assure",
        "Review quality and check outcomes against recorded evidence.",
      ],
    ],
  },
  {
    title: "Develop capacity",
    Icon: UsersRound,
    suites: [
      ["Develop", "Identify readiness gaps and target coaching to the work."],
      [
        "Transform",
        "Evaluate changes to how people and software share the work.",
      ],
    ],
  },
  {
    title: "Grow profitably",
    Icon: ChartNoAxesCombined,
    suites: [
      [
        "Economics",
        "Compare staffing, rate and pricing choices against contract terms.",
      ],
    ],
  },
] as const;

const roleDecisions = [
  ["Leadership", "Should we accept the work on these terms?"],
  [
    "Operations lead",
    "What can we move without putting the donor team at risk?",
  ],
  ["Senior operator", "Who is qualified and available for the next batch?"],
  ["Operator", "What should I work next, and what needs escalation?"],
] as const;

export default function PulsePage() {
  return (
    <EditorialPage active="Products">
      <div className="ed-pulse-detail">
        <EditorialHero
          title="Know what you can deliver before you commit."
          lead="Ekarvo Pulse connects demand, skilled capacity, service commitments and commercial terms. See what an operating choice changes before you approve it."
        >
          <div className="ed-detail-actions">
            <DemoLink product="pulse" />
            <a className="ed-link" href="#workflow-example">
              Try a decision <ArrowDown size={17} aria-hidden="true" />
            </a>
          </div>
        </EditorialHero>

        <section
          className="ed-wrap ed-pulse-composition"
          aria-labelledby="pulse-exhibit-heading"
        >
          <div className="ed-pulse-evidence">
            <h2 id="pulse-exhibit-heading">
              The donor team still has work to do.
            </h2>
            <p>
              A capacity move helps only if the receiving team can meet its
              deadline and the donor team can still cover its own commitments.
            </p>
            <dl>
              <div>
                <dt>Receiving queue</dt>
                <dd>476 more units of modeled capacity</dd>
              </div>
              <div>
                <dt>Donor team</dt>
                <dd>909 units of capacity for 877 protected units</dd>
              </div>
              <div>
                <dt>Cost to intervene</dt>
                <dd>$3,344 of modeled incremental cost</dd>
              </div>
            </dl>
          </div>
          <figure className="ed-product-figure ed-pulse-screen">
            <Image
              src="/images/public-products/pulse-decision.webp"
              alt="Pulse Decision Lab shows the projected capacity gap falling from 631 to 155 units, alongside modeled cost, margin and donor-team coverage."
              width={1137}
              height={978}
              priority
            />
            <figcaption>Pulse Decision Lab · Synthetic data</figcaption>
          </figure>
        </section>

        <section className="ed-wrap ed-section" id="capabilities">
          <div className="ed-detail-section-intro">
            <h2>Run today’s operation. Build tomorrow’s capacity.</h2>
            <p>
              Connect the choices that affect delivery, from the staffing plan
              through the work, quality review and account economics.
            </p>
          </div>
          <div className="ed-pulse-objectives">
            {objectives.map(({ title, Icon, suites }) => (
              <article key={title}>
                <h3>
                  <Icon size={24} strokeWidth={1.55} aria-hidden="true" />{" "}
                  {title}
                </h3>
                <dl>
                  {suites.map(([suite, description]) => (
                    <div key={suite}>
                      <dt>{suite}</dt>
                      <dd>{description}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </section>

        <section className="ed-pulse-examples-band" id="workflow-example">
          <div className="ed-wrap ed-section">
            <div className="ed-detail-section-intro">
              <h2>Make three decisions before the work starts.</h2>
              <p>
                These illustrative examples run in this browser. Each comparison
                uses synthetic inputs.
              </p>
            </div>
            <PulseExamples />
          </div>
        </section>

        <section className="ed-wrap ed-section ed-split ed-pulse-commercial">
          <div>
            <h2>See what a price concession costs.</h2>
            <p>
              Pulse uses the engagement’s terms to compare proposed revenue,
              cost and contribution. The proposal and posted close stay visible
              as separate records.
            </p>
          </div>
          <figure className="ed-product-figure">
            <Image
              src="/images/public-products/pulse-commercial.webp"
              alt="Pulse commercial planning shows the revenue and contribution of a proposed 5 percent concession using synthetic inputs."
              width={1137}
              height={677}
            />
            <figcaption>Pulse commercial planning · Synthetic data</figcaption>
          </figure>
        </section>

        <section
          className="ed-wrap ed-section ed-rule ed-split ed-pulse-roles"
          id="how-it-connects"
        >
          <div>
            <h2>How each role uses the same plan.</h2>
            <p>Each team sees the work it owns and what others need from it.</p>
            <Link className="ed-link" href="/landing/products#scenario">
              Follow the handoff to Drive{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <dl className="ed-capability-list">
            {roleDecisions.map(([role, decision]) => (
              <div key={role}>
                <dt>{role}</dt>
                <dd>{decision}</dd>
              </div>
            ))}
          </dl>
        </section>

        <EditorialClose
          product="pulse"
          title="Bring a staffing or margin decision to the demo."
        />
      </div>
    </EditorialPage>
  );
}
