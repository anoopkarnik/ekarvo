import {
  Activity,
  CalendarClock,
  ClipboardCheck,
  Network,
  UsersRound,
  Workflow,
} from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import styles from "./industries.module.css";

export const metadata = createSeoMetadata({
  title: "Industries — Ekarvo",
  description:
    "Intelligent delivery infrastructure for managed services, healthcare revenue cycle, global capability centres and shared services.",
  pathname: "/landing/industries",
});

const sectors = [
  {
    title: "Managed Services and BPM",
    icon: Workflow,
    challenge:
      "New client commitments compete for people with existing service and margin obligations.",
    capability:
      "Use Pulse to compare demand, staffed capacity, QA time and contract assumptions before taking on additional work.",
    value:
      "Price and staff the expansion with a clearer view of donor-team risk.",
    prerequisites:
      "Client and queue hierarchy, expected volumes, rate cards and named capacity owners.",
  },
  {
    title: "Global Capability Centres",
    icon: Network,
    challenge:
      "Work shifts across functions and locations while local expertise stays concentrated in a few people.",
    capability:
      "Model qualified coverage in Pulse. Evaluate how approved procedures could become reusable execution guides through Drive.",
    value:
      "Expand coverage across teams while keeping a clear definition of accepted work.",
    prerequisites:
      "Named process owners, common work definitions, skills data and reviewed operating procedures.",
  },
  {
    title: "Shared Services",
    icon: UsersRound,
    challenge:
      "Demand peaks collide with close dates, and standard cases compete with exceptions for the same team’s time.",
    capability:
      "Use Pulse to plan against peak demand. Evaluate a bounded Drive workflow for approved repetitive steps and human exceptions.",
    value: "Protect service dates and compare the cost per accepted work item.",
    prerequisites:
      "Reliable arrival history, queue cutoffs, clear exception routing and approved boundaries for system access.",
  },
] as const;

const caseSteps = [
  {
    icon: CalendarClock,
    label: "Spot the commitment at risk",
    signal: "Denial follow-up due before cutoff",
    detail: "Read arrivals and aged work against the queue’s service deadline.",
  },
  {
    icon: UsersRound,
    label: "Compare two ways to cover it",
    signal: "Move qualified time or add overtime",
    detail:
      "Compare available hours, qualifications, donor exposure and the incremental delivery cost.",
  },
  {
    icon: ClipboardCheck,
    label: "Check the result",
    signal: "Accepted work and remaining backlog",
    detail:
      "Compare completed units, timely delivery, QA findings and the cost of the action.",
  },
] as const;

export default function IndustriesPage() {
  return (
    <EditorialPage active="Industries">
      <EditorialHero
        title="Built for India’s delivery teams."
        lead="Start where volume, specialised expertise and service deadlines meet. Ekarvo’s initial focus is managed delivery and transaction-intensive operations."
      />

      <section className={styles.case}>
        <div className="ed-wrap ed-section ed-grid">
          <div className={styles.caseBrief}>
            <p className={styles.caseType}>
              <Activity size={19} aria-hidden="true" /> Healthcare RCM
            </p>
            <h2>Cover the queue before the filing deadline.</h2>
            <p>
              A denial follow-up queue is short on qualified hours. The
              operations lead needs to recover capacity before the cutoff while
              protecting another queue’s commitments.
            </p>
            <p>
              Use Pulse to compare a time-bound move with overtime. A supervisor
              validates skills, assigns eligible work and protects QA time. The
              next review compares actual output and service against the
              decision’s assumptions.
            </p>
          </div>
          <figure className={styles.decisionSheet}>
            <figcaption>Illustrative denial follow-up workflow</figcaption>
            <ol>
              {caseSteps.map(({ icon: Icon, label, signal, detail }) => (
                <li key={label}>
                  <span className={styles.rail}>
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <p>{label}</p>
                    <h3>{signal}</h3>
                    <p>{detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </figure>
          <dl className={styles.caseSummary}>
            <div>
              <dt>What to measure</dt>
              <dd>
                Compare work due and accepted before cutoff, repeat defects and
                the incremental cost of recovery.
              </dd>
            </div>
            <div>
              <dt>What a pilot needs</dt>
              <dd>
                Access-approved queue, due date and disposition extracts, named
                skill and shift records, service rules and a reviewer. Use
                de-identified or synthetic records for evaluation.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section
        className="ed-wrap ed-section"
        aria-labelledby="delivery-sectors"
      >
        <h2 id="delivery-sectors">Where else the model fits.</h2>
        <div className={styles.sectors}>
          {sectors.map(
            ({
              title,
              icon: Icon,
              challenge,
              capability,
              value,
              prerequisites,
            }) => (
              <article key={title} className={styles.sector}>
                <h3>
                  <Icon size={22} aria-hidden="true" /> {title}
                </h3>
                <dl>
                  <div>
                    <dt>Challenge</dt>
                    <dd>{challenge}</dd>
                  </div>
                  <div>
                    <dt>Capability</dt>
                    <dd>{capability}</dd>
                  </div>
                  <div>
                    <dt>Intended value</dt>
                    <dd>{value}</dd>
                  </div>
                  <div>
                    <dt>Pilot prerequisites</dt>
                    <dd>{prerequisites}</dd>
                  </div>
                </dl>
              </article>
            ),
          )}
        </div>
      </section>

      <EditorialClose title="Bring one workflow to the conversation." />
    </EditorialPage>
  );
}
