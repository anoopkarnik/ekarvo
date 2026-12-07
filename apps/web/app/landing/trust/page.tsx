import Link from "next/link";
import { createSeoMetadata } from "@/lib/seo";
import {
  EditorialClose,
  EditorialHero,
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
      "Limit workflow inputs to the minimum records required and agree where processing occurs and how long outputs are kept.",
    mechanism: "Field-level redaction & workflow-scoped retention windows",
    owner: "Enterprise Data Owner",
  },
  {
    title: "Identity and access",
    tag: "Tenant isolation",
    detail:
      "Enforce tenant workspace, user identity and role boundaries so operational data stays compartmentalized.",
    mechanism: "Workspace-scoped sessions & role-based queue permissions",
    owner: "Identity Administrator",
  },
  {
    title: "Execution permissions",
    tag: "Signed limits",
    detail:
      "Name the approver and fix permitted applications, write limits and time windows before actions proceed.",
    mechanism: "Tolerance caps, idempotency keys & read-only fallback",
    owner: "Finance / Operations Controller",
  },
  {
    title: "Human oversight",
    tag: "Named escalation",
    detail:
      "Assign accountable owners for exception queues, stop conditions and discretionary financial adjustments.",
    mechanism: "Mandatory rationale capture before above-cap posting",
    owner: "Queue Supervisor",
  },
  {
    title: "Evaluations",
    tag: "Pre-scope audit",
    detail:
      "Verify behavior against agreed business rules and sample audits prior to expanding workflow scope.",
    mechanism: "De-identified benchmark packs & reviewer agreement checks",
    owner: "Quality & Compliance Lead",
  },
  {
    title: "Exception management",
    tag: "Visible holds",
    detail:
      "Hold conflicting fields or missing receipts open visibly for specialist review rather than silently closing items.",
    mechanism: "Explicit hold states preventing silent auto-completion",
    owner: "Exception Specialist",
  },
  {
    title: "Recovery",
    tag: "Safe stop",
    detail:
      "Pause queued execution cleanly, inspect submitted steps and reconcile open items without corrupting downstream ledgers.",
    mechanism: "Queue kill-switch & destination-receipt reconciliation lock",
    owner: "Operations Duty Lead",
  },
] as const;

export default function TrustPage() {
  return (
    <EditorialPage active="Trust">
      <EditorialHero
        title="Intelligence with enterprise control."
        lead="Follow an invoice through a permission boundary, a human decision and a source-system receipt."
      />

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
                    <dt>Enforcement mechanism</dt>
                    <dd>{mechanism}</dd>
                  </div>
                  <div>
                    <dt>Accountable owner</dt>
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
            The invoice example above models Drive execution boundaries. Review
            which permissions, evidence and recovery controls apply to the
            workflow you want to evaluate.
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
