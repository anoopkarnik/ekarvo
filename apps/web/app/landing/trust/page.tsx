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
    "Set the limits of delegated work and establish the evidence needed to verify a result.",
  pathname: "/landing/trust",
});

const review = [
  [
    "Data protection",
    "Identify the minimum data each workflow needs and agree where it can be processed, who can see it and how long it is retained.",
  ],
  [
    "Identity and scope",
    "Map access to account, team and job responsibilities. Review which people can act and which can see sensitive evidence.",
  ],
  [
    "Execution authority",
    "Name the approver and fix the permitted actions, systems, time window and budget before work begins.",
  ],
  [
    "Evaluation and evidence",
    "Define acceptance criteria in advance. Inspect sample results, verify against the source and keep uncertain results open.",
  ],
  [
    "Oversight and exceptions",
    "Assign an owner for stop conditions, ambiguous cases and approvals outside the agreed limits.",
  ],
  [
    "Recovery and resilience",
    "Decide when to retry, when to reconcile with the underlying system and when an operator must step in.",
  ],
] as const;

export default function TrustPage() {
  return (
    <EditorialPage active="Trust">
      <EditorialHero
        title="Make authority explicit."
        lead="Agree who can act, where their authority ends and what proves the work is complete. The control model starts with the workflow and its consequences."
      />

      <AutonomySpectrum />

      <section className={`ed-wrap ed-section ${styles.control}`}>
        <div>
          <h2>What to review before a pilot.</h2>
          <p>
            Give the operating owner, technology team and reviewer the same
            criteria for a safe trial.
          </p>
        </div>
        <dl>
          {review.map(([title, detail]) => (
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
            Agree how to investigate and recover before giving a workflow
            authority to act.
          </p>
        </div>
        <div className={styles.recovery}>
          <Disclosure
            id="missing-evidence"
            question="What happens when evidence is missing?"
          >
            <p>
              Completion cannot be established. For example, if a system sends a
              request and receives no receipt, keep the work open. The owner
              checks the receiving system for the expected state before deciding
              whether another attempt is safe.
            </p>
          </Disclosure>
          <Disclosure
            id="stopping-actions"
            question="Can an action always be stopped?"
          >
            <p>
              Pausing prevents new dispatches. Check whether any work already in
              progress took effect and record what still needs to be resolved.
            </p>
          </Disclosure>
          <Disclosure
            id="scope-changes"
            question="What happens when the scope changes?"
          >
            <p>
              Confirm the new target, limits and expected result with the
              decision owner. Material changes require fresh approval.
            </p>
          </Disclosure>
        </div>
      </section>

      <section className={styles.implemented}>
        <div className="ed-wrap ed-section">
          <h2>Controls you can inspect in Pulse.</h2>
          <p>
            Pulse checks access by workspace, account and role. Selected
            operating interventions record approvals and can be verified against
            observations after the review window closes. A verification attempt
            with insufficient observed records remains open.
          </p>
          <p>
            The autonomy spectrum illustrates the proposed controls for broader
            execution. Confirm availability and permitted scope for the workflow
            you want to evaluate.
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
