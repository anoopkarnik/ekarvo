import Link from "next/link";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialHero,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { AutonomySpectrum } from "@/components/landing/ekarvo/editorial/AutonomySpectrum";
import { Disclosure } from "@/components/landing/ekarvo/marketing/Disclosure";
import "@/components/landing/ekarvo/kinetic/kinetic.css";
import styles from "@/components/landing/ekarvo/editorial/trust.module.css";

export const metadata = createSeoMetadata({
  title: "Trust and control — Ekarvo",
  description:
    "Intelligence with enterprise control. Define what technology can access, what it can do and when people must remain involved.",
  pathname: "/landing/trust",
});

const considerations = [
  [
    "Data protection",
    "Limit workflow inputs to the minimum records required and agree where processing occurs and how long outputs are kept.",
  ],
  [
    "Identity and access",
    "Enforce tenant workspace, user identity and role boundaries so operational data stays compartmentalized.",
  ],
  [
    "Execution permissions",
    "Name the approver and fix permitted applications, write limits and time windows before actions proceed.",
  ],
  [
    "Human oversight",
    "Assign accountable owners for exception queues, stop conditions and discretionary financial adjustments.",
  ],
  [
    "Evaluations",
    "Verify behavior against agreed business rules and sample audits prior to expanding workflow scope.",
  ],
  [
    "Exception management",
    "Hold conflicting fields or missing receipts open visibly for specialist review rather than silently closing items.",
  ],
  [
    "Recovery",
    "Pause queued execution cleanly, inspect submitted steps and reconcile open items without corrupting downstream ledgers.",
  ],
] as const;

export default function TrustPage() {
  return (
    <EditorialPage active="Trust">
      {/* P7.1 — Hero */}
      <EditorialHero
        title="Intelligence with enterprise control."
        lead="Define what technology can access, what it can do and when people must remain involved."
      />

      {/* P7.2 & P7.3 — Authority Boundary & Assurance */}
      <AutonomySpectrum />

      {/* P7.4 — Enterprise Considerations (7 compact sections) */}
      <section className={`ed-wrap ed-section ed-rule ${styles.control}`}>
        <div>
          <h2>Enterprise governance considerations.</h2>
          <p>
            Give the operating owner, technology team and reviewer one explicit record of permitted access and oversight.
          </p>
        </div>
        <dl>
          {considerations.map(([title, detail]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={`ed-wrap ed-section ed-rule ${styles.control}`}>
        <div>
          <h2>When the outcome is uncertain.</h2>
          <p>
            Agree how to investigate and recover before giving any workflow permission to act.
          </p>
        </div>
        <div className={styles.recovery}>
          <Disclosure
            id="missing-evidence"
            question="What happens when evidence is missing?"
          >
            <p>
              Completion cannot be established. For example, if a request receives no confirmation receipt, the work item remains open until the receiving system is checked.
            </p>
          </Disclosure>
          <Disclosure
            id="stopping-actions"
            question="Can an action always be stopped?"
          >
            <p>
              Pausing immediately halts new dispatches while recording any work already submitted for operator reconciliation.
            </p>
          </Disclosure>
          <Disclosure
            id="scope-changes"
            question="What happens when the scope changes?"
          >
            <p>
              Material updates to targets, thresholds or permitted actions require explicit sign-off from the decision owner.
            </p>
          </Disclosure>
        </div>
      </section>

      <section className={styles.implemented}>
        <div className="ed-wrap ed-section">
          <h2>Controls verified inside Pulse today.</h2>
          <p>
            Pulse enforces tenant workspace, account and role authorization across every session, logs intervention approvals and leaves unverified attempts open rather than assuming success.
          </p>
          <p>
            Broader workflow delegation for Ekarvo Drive is designed around the same explicit perimeter, owner sign-off and verified receipt model.
          </p>
          <Link href="/landing/legal/privacy-policy">
            Read the website privacy notice
          </Link>
        </div>
      </section>

      <EditorialClose title="Review the controls for your workflow." />
    </EditorialPage>
  );
}
