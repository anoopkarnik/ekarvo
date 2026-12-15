import Link from "next/link";
import {
  Activity,
  ArrowDown,
  ArrowUpRight,
  Diamond,
  ShieldCheck,
} from "lucide-react";
import {
  EditorialClose,
  EditorialPage,
  productPaths,
} from "@/components/landing/ekarvo/editorial/Editorial";
import OperatingFlow from "./OperatingFlow";
import s from "./home.module.css";

const stages = [
  {
    label: "Pulse",
    title: "Spot the shortfall.",
    body: "Pulse compares work due by Friday with the capacity of qualified staff. The lead can see exactly how much work the current plan leaves uncovered.",
    rows: [
      ["Due Friday", "1,200 cases"],
      ["Qualified capacity", "1,000 cases"],
      ["Uncovered", "200 cases"],
    ],
  },
  {
    label: "Approval",
    title: "Keep the owner in control.",
    body: "The lead proposes extending support hours. The service procedure requires the owner’s approval before anyone changes the schedule.",
    rows: [
      ["Current close", "17:00"],
      ["Proposed close", "19:00"],
      ["Decision owner", "Service owner"],
    ],
  },
  {
    label: "Drive",
    title: "Check what changed.",
    body: "After approval, Drive follows the procedure and checks the published hours against the request. The hours match. Whether the team clears the backlog is a separate question for Pulse.",
    rows: [
      ["Approved close", "19:00"],
      ["Published close", "19:00"],
      ["Verification", "Hours match"],
    ],
  },
];

function Example() {
  return (
    <section className={s.example} id="example">
      <div className={`ed-wrap ${s.split}`}>
        <div>
          <p className={s.label}>Illustrative workflow</p>
          <h2>It’s Thursday. Friday’s work is at risk.</h2>
          <p>
            A service team needs more time. Follow the decision from the first
            warning to a verified change in support hours.
          </p>
        </div>
        <fieldset className={s.console}>
          <legend className="sr-only">Explore the service change</legend>
          {stages.map(({ label, title, body, rows }, index) => (
            <div className={s.step} key={label}>
              <input
                type="radio"
                name="stage"
                id={label}
                defaultChecked={!index}
              />
              <label htmlFor={label}>
                0{index + 1} <span>{label}</span>
              </label>
              <div className={s.panel} aria-live="polite">
                <h3>{title}</h3>
                <p>{body}</p>
                <dl>
                  {rows.map(([key, value]) => (
                    <div key={key}>
                      <dt>{key}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          ))}
        </fieldset>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <EditorialPage>
      <section className={s.hero} id="opening">
        <div className={`ed-wrap ${s.intro}`}>
          <div>
            <p className={s.label}>
              <span /> Enterprise operations
            </p>
            <h1>
              Put enterprise <br />
              expertise <br />
              <em>to work.</em>
            </h1>
            <p>
              When a service commitment is at risk, Pulse shows where the plan
              falls short. Drive carries out approved changes and verifies the
              result.
            </p>
            <div className={s.links}>
              <a href="#example">
                See how it works <ArrowDown size={18} />
              </a>
              <Link href="/landing/approach">
                Our approach <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
          <OperatingFlow />
        </div>
      </section>
      <Example />
      <section className={`ed-wrap ${s.products}`}>
        <p className={s.label}>The products</p>
        <h2>Two sides of the same operation.</h2>
        <div className={s.pair}>
          <article id="pulse">
            <Activity size={38} aria-hidden="true" />
            <h3>Ekarvo Pulse</h3>
            <p>
              Compare demand, skills, quality and cost in one operating plan.
              See what moving people to one queue would mean for the team they
              leave behind.
            </p>
            <Link href={productPaths.pulse}>
              Explore Ekarvo Pulse <ArrowUpRight size={18} />
            </Link>
          </article>
          <article id="drive">
            <Diamond size={38} aria-hidden="true" />
            <h3>Ekarvo Drive</h3>
            <p>
              Capture the steps an expert takes across tools. Define when to
              stop for review and what evidence a team needs to accept the
              result.
            </p>
            <Link href={productPaths.drive}>
              Explore Ekarvo Drive <ArrowUpRight size={18} />
            </Link>
          </article>
        </div>
      </section>
      <section className={s.thesis}>
        <div className={`ed-wrap ${s.split}`}>
          <h2>Expertise should survive the shift change.</h2>
          <div>
            <p>
              In managed services and global capability centres, the person who
              spots an exception may be several time zones away from the person
              who resolves it.
            </p>
            <p>
              We’re building Ekarvo so the next team inherits the reasoning
              behind a decision, the limits of its authority and a way to prove
              the work is done.
            </p>
            <Link href="/landing/trust">
              <ShieldCheck size={20} /> Explore our trust principles{" "}
              <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
      </section>
      <EditorialClose title="Bring a workflow your team knows by heart." />
    </EditorialPage>
  );
}
