"use client";

import { ClipboardCheck, FileSearch, KeyRound, Workflow } from "lucide-react";
import { useState } from "react";
import styles from "./trust.module.css";

const levels = [
  {
    name: "Understand",
    action:
      "Read within scope. Surface what changed and where the information came from.",
    control: "Set the systems, records and fields that can be read.",
    evidence: "Source, timestamp and gaps in the available data.",
    boundary: "Read only",
  },
  {
    name: "Recommend",
    action:
      "Compare responses and explain why one might fit the current constraint.",
    control:
      "A named decision owner reviews the assumptions and chooses the response.",
    evidence:
      "The alternatives, forecast implications and the owner’s decision.",
    boundary: "Decision stays with a person",
  },
  {
    name: "Assist",
    action:
      "Prepare a work item, draft a response or guide an operator through approved steps.",
    control:
      "The operator reviews the draft and controls submission and exceptions.",
    evidence: "The draft, the operator’s changes and the submitted result.",
    boundary: "Operator controls submission",
  },
  {
    name: "Execute",
    action:
      "Perform approved work inside a defined system, scope and time window.",
    control:
      "Check approved actions and limits before execution. Pause on an exception or expired approval.",
    evidence:
      "The authorization, an execution receipt and verification against acceptance criteria.",
    boundary: "Only approved actions",
  },
  {
    name: "Optimize",
    action:
      "Use reviewed outcomes to propose changes to routing, procedures or the execution method.",
    control:
      "Evaluate and approve policy changes before publishing them. Keep the existing authority ceiling.",
    evidence:
      "Comparable outcomes, the approved policy version and a way to revert it.",
    boundary: "Policy changes require review",
  },
] as const;

export function AutonomySpectrum() {
  const [level, setLevel] = useState<(typeof levels)[number]>(levels[0]);

  return (
    <section className={styles.spectrum} aria-labelledby="autonomy-title">
      <div className="ed-wrap ed-section">
        <h2 id="autonomy-title" className={styles.spectrumTitle}>
          Choose how far a system can act.
        </h2>
        <p className={styles.intro}>
          Set an authority ceiling for each workflow. A team can stay at any
          level. Moving to a higher level requires a new decision about
          permissions, oversight and evidence.
        </p>

        <fieldset className={styles.levels}>
          <legend>Explore the proposed control model</legend>
          <div>
            {levels.map((option) => (
              <label key={option.name}>
                <input
                  type="radio"
                  name="autonomy-level"
                  value={option.name}
                  checked={level === option}
                  onChange={() => setLevel(option)}
                />
                <span>{option.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={styles.readout} aria-live="polite" aria-atomic="true">
          <div className={styles.signal}>
            <KeyRound size={20} aria-hidden="true" />
            <strong>{level.boundary}</strong>
          </div>
          <dl key={level.name}>
            <div>
              <dt>
                <Workflow size={18} aria-hidden="true" /> What it can do
              </dt>
              <dd>{level.action}</dd>
            </div>
            <div>
              <dt>
                <FileSearch size={18} aria-hidden="true" /> What governs it
              </dt>
              <dd>{level.control}</dd>
            </div>
            <div>
              <dt>
                <ClipboardCheck size={18} aria-hidden="true" /> What it records
              </dt>
              <dd>{level.evidence}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
