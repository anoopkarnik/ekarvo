import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ClipboardList,
  FileCheck2,
  Scale,
  UsersRound,
} from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  DemoLink,
  EditorialClose,
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { DriveMechanismExample } from "@/components/landing/ekarvo/editorial/DriveMechanismExample";
import "../product-details.css";

export const metadata = createSeoMetadata({
  title: "Ekarvo Drive",
  description:
    "Explore how Drive is designed to turn reviewed business procedures into reusable expertise for governed execution.",
  pathname: "/landing/products/autonomous-execution",
});

const sources = [
  { Icon: BookOpen, title: "Procedure", text: "How to review a claim packet" },
  { Icon: Scale, title: "Policy", text: "When the action needs approval" },
  {
    Icon: UsersRound,
    title: "Team judgment",
    text: "Which exceptions need a specialist",
  },
];

const applications = [
  "Train a new hire",
  "Guide an operator",
  "Run repeatable checks",
  "Prepare an AI-assisted summary",
  "Run an explicitly authorized action",
  "Evaluate a completed case",
];

const lifecycle = [
  [
    "Capture",
    "Collect documented procedures and the judgment experienced staff use.",
  ],
  [
    "Simplify",
    "Remove unnecessary steps and make rules and exceptions explicit.",
  ],
  [
    "Compose",
    "Define the required result, eligibility and where a person must decide.",
  ],
  [
    "Execute",
    "Use a human, a dependable rule or an approved AI-assisted step.",
  ],
  [
    "Assure",
    "Review receipts and service or quality criteria before closing work.",
  ],
  [
    "Improve",
    "Review outcomes and revise the procedure before releasing a new version.",
  ],
] as const;

export default function DrivePage() {
  return (
    <EditorialPage active="Products">
      <div className="ed-drive-detail">
        <EditorialHero
          title="Make your enterprise expertise executable."
          lead="Ekarvo Drive is designed to turn reviewed procedures into reusable expertise for people, software and AI. Give every step a clear purpose, authority and evidence requirement."
        >
          <div className="ed-detail-actions">
            <DemoLink product="drive" />
            <a className="ed-link" href="#journey">
              Explore the lifecycle <ArrowDown size={17} aria-hidden="true" />
            </a>
          </div>
        </EditorialHero>

        <section
          className="ed-wrap ed-drive-composition"
          id="workflow-example"
          aria-labelledby="drive-exhibit-heading"
        >
          <div className="ed-drive-exhibit-head">
            <h2 id="drive-exhibit-heading">
              One reviewed procedure, six applications.
            </h2>
            <span>Drive product concept</span>
          </div>
          <div className="ed-drive-diagram">
            <div className="ed-drive-sources">
              <h3>Sources of expertise</h3>
              <ul>
                {sources.map(({ Icon, title, text }) => (
                  <li key={title}>
                    <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                    <div>
                      <strong>{title}</strong>
                      <span>{text}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <ArrowRight className="ed-drive-arrow" aria-hidden="true" />
            </div>
            <div className="ed-drive-artifact">
              <div>
                <ClipboardList size={33} strokeWidth={1.4} aria-hidden="true" />
                <span>Reviewed procedure</span>
                <h3>Check and route a claim packet.</h3>
              </div>
              <ol>
                <li>
                  <Check size={17} aria-hidden="true" /> Check required
                  information.
                </li>
                <li>
                  <Check size={17} aria-hidden="true" /> Route exceptions to a
                  reviewer.
                </li>
                <li>
                  <Check size={17} aria-hidden="true" /> Record evidence before
                  close.
                </li>
              </ol>
              <ArrowRight className="ed-drive-arrow" aria-hidden="true" />
            </div>
            <div className="ed-drive-applications">
              <h3>Apply the procedure</h3>
              <ul>
                {applications.map((application) => (
                  <li key={application}>{application}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="ed-wrap ed-section ed-drive-lifecycle" id="journey">
          <div className="ed-detail-section-intro">
            <h2>How a procedure gets used and improved.</h2>
            <p>
              The procedure defines the result, the decisions a person owns and
              what a reviewer needs to see. Evidence from completed work informs
              the next version.
            </p>
          </div>
          <ol>
            {lifecycle.map(([stage, detail], index) => (
              <li key={stage}>
                <span className="ed-drive-step" aria-hidden="true">
                  {index + 1}
                </span>
                <h3>{stage}</h3>
                <p>{detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="ed-drive-route-band" id="capabilities">
          <div className="ed-wrap ed-section">
            <div className="ed-detail-section-intro">
              <h2>Choose a method that fits the case.</h2>
              <p>
                A repeatable check has a different path from a free-text
                response or a policy exception. Explore three proposed routes
                for the same procedure.
              </p>
            </div>
            <DriveMechanismExample />
          </div>
        </section>

        <section
          className="ed-wrap ed-section ed-split ed-drive-proof"
          id="execution"
        >
          <div>
            <h2>Evidence decides when work can close.</h2>
            <p>
              Try the current browser simulation. Approve a reconciled exception
              report, then see how a missing receipt affects completion.
            </p>
            <Link className="ed-link" href="/landing/demo#execution">
              Run the report simulation{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="ed-exhibit">
            <FileCheck2 size={35} strokeWidth={1.4} aria-hidden="true" />
            <h3>Exception report</h3>
            <dl className="ed-capability-list">
              <div>
                <dt>Requested outcome</dt>
                <dd>Classify the records and document the exceptions.</dd>
              </div>
              <div>
                <dt>Approval point</dt>
                <dd>Confirm the right to create the example report.</dd>
              </div>
              <div>
                <dt>Evidence required</dt>
                <dd>Reconcile record counts and confirm the receipt.</dd>
              </div>
            </dl>
          </div>
        </section>

        <EditorialClose
          product="drive"
          title="Bring a procedure you want to make repeatable."
        />
      </div>
    </EditorialPage>
  );
}
