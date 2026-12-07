import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialPage,
} from "@/components/landing/ekarvo/editorial/Editorial";
import { AutonomySpectrum } from "@/components/landing/ekarvo/editorial/AutonomySpectrum";
import { Disclosure } from "@/components/landing/ekarvo/marketing/Disclosure";
import styles from "@/components/landing/ekarvo/editorial/trust.module.css";

export const metadata = createSeoMetadata({
  title: "Trust and control — Ekarvo",
  description:
    "Intelligence with enterprise control. Define what technology can access, what it can do and when people must remain involved.",
  pathname: "/landing/trust",
});

const considerations = [
  {
    title: "Data protection",
    tag: "Minimized scope",
    detail:
      "Limit workflow inputs to the records required, then agree where processing occurs and how long outputs are kept.",
    mechanism: "Eligible fields, processing location and retention limits",
    owner: "Enterprise Data Owner",
  },
  {
    title: "Identity and access",
    tag: "Scoped access",
    detail:
      "Define which workspace, user and role can read or change each record.",
    mechanism: "Workspace access and role permissions",
    owner: "Identity Administrator",
  },
  {
    title: "Execution permissions",
    tag: "Action limits",
    detail:
      "Name the approver and fix permitted applications, write limits and time windows before actions proceed.",
    mechanism: "Action limits, approval records and retry rules",
    owner: "Process owner",
  },
  {
    title: "Human oversight",
    tag: "Named escalation",
    detail:
      "Assign accountable owners for exception queues, stop conditions and discretionary changes.",
    mechanism: "Decision rationale and named approver",
    owner: "Queue Supervisor",
  },
  {
    title: "Evaluations",
    tag: "Pre-scope audit",
    detail:
      "Verify behavior against agreed business rules and sample audits prior to expanding workflow scope.",
    mechanism: "Representative cases and reviewer agreement checks",
    owner: "Quality & Compliance Lead",
  },
  {
    title: "Exception management",
    tag: "Visible holds",
    detail:
      "Hold conflicting fields or missing receipts open visibly for specialist review rather than silently closing items.",
    mechanism: "Open status until source evidence is available",
    owner: "Exception Specialist",
  },
  {
    title: "Recovery",
    tag: "Safe stop",
    detail:
      "Pause queued execution cleanly, inspect submitted steps and reconcile open items before attempting another action.",
    mechanism: "Pause control and reconciliation of in-flight work",
    owner: "Operations Duty Lead",
  },
] as const;

export default function TrustPage() {
  return (
    <EditorialPage active="Trust">
      <section className={styles.hero} aria-labelledby="trust-heading">
        <div className={`ed-wrap ${styles.heroInner}`}>
          <div>
            <p className={styles.heroLabel}>Trust and control</p>
            <h1 id="trust-heading">
              Authority first.
              <br />
              Evidence at the end.
            </h1>
          </div>
          <div>
            <p>
              Set who can act, what they can change and how the receiving system
              confirms the result.
            </p>
            <a href="#authority-workbench" className="ed-link">
              Test an approval boundary{" "}
              <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <AutonomySpectrum />

      <section className={`ed-wrap ed-section ed-rule ${styles.control}`}>
        <div>
          <h2>Control at every step.</h2>
          <p>
            Give the operating owner, technology team and reviewer one explicit
            record of permitted access, stop conditions and oversight.
          </p>
        </div>
        <div className={styles.controlPanels}>
          {considerations.map(({ title, tag, detail, mechanism, owner }) => (
            <details key={title} className={styles.controlCard}>
              <summary>
                <div>
                  <span className={styles.controlTag}>{tag}</span>
                  <strong>{title}</strong>
                </div>
                <span className={styles.inspectHint}>Inspect boundary</span>
              </summary>
              <div className={styles.controlBody}>
                <p>{detail}</p>
                <dl className={styles.controlFacts}>
                  <div>
                    <dt>Control to agree</dt>
                    <dd>{mechanism}</dd>
                  </div>
                  <div>
                    <dt>Typical owner</dt>
                    <dd>{owner}</dd>
                  </div>
                </dl>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className={`ed-wrap ed-section ed-rule ${styles.control}`}>
        <div>
          <h2>When the outcome is uncertain.</h2>
          <p>
            Agree how to investigate and recover before giving any workflow
            permission to act.
          </p>
        </div>
        <div className={styles.recovery}>
          <Disclosure
            id="missing-evidence"
            question="What happens when evidence is missing?"
          >
            <p>
              Completion cannot be established. For example, if a request
              receives no confirmation receipt, the work item remains open until
              the receiving system is checked.
            </p>
            <div className={styles.recoveryMeta}>
              <span>State: OPEN_FOR_RECONCILIATION</span>
              <span>Retry: Blocked until destination check</span>
            </div>
          </Disclosure>
          <Disclosure
            id="stopping-actions"
            question="Can an action always be stopped?"
          >
            <p>
              A pause stops new submissions immediately. For work already sent,
              the operator checks the receiving system before retrying or
              reversing anything.
            </p>
            <div className={styles.recoveryMeta}>
              <span>State: QUEUE_PAUSED</span>
              <span>In-flight items: Locked for receipt audit</span>
            </div>
          </Disclosure>
          <Disclosure
            id="scope-changes"
            question="What happens when the scope changes?"
          >
            <p>
              Material updates to targets, thresholds or permitted actions
              require explicit sign-off from the decision owner before the next
              batch runs.
            </p>
            <div className={styles.recoveryMeta}>
              <span>State: RULE_VERSION_PENDING</span>
              <span>Active ceiling: Previous limit stays enforced</span>
            </div>
          </Disclosure>
        </div>
      </section>

      <section className={styles.implemented}>
        <div className="ed-wrap ed-section">
          <h2>Controls you can inspect in Pulse.</h2>
          <p>
            Pulse scopes access to the workspace, account and role. Selected
            interventions record approvals and can be verified against observed
            work after the review window closes.
          </p>
          <p>
            The service request above illustrates a Drive approval path. Confirm
            the permissions, data handling, evidence and recovery controls for
            your workflow before production use.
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
