"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  ShieldCheck,
  Workflow,
} from "lucide-react";

const stages = [
  {
    name: "Request",
    owner: "Client",
    title: "A client asks for more capacity.",
    body: "A claims follow-up engagement expands. The new work has a cutoff, and existing queues still have commitments.",
  },
  {
    name: "Plan",
    owner: "Pulse",
    title: "Find capacity that can take the work.",
    body: "Compare demand with qualified time and the cost of overtime or reassignment. Check the effect on the team giving up capacity.",
  },
  {
    name: "Prepare",
    owner: "Shared expertise",
    title: "Turn the handling rules into a repeatable procedure.",
    body: "A lead reviews the steps, the evidence required and the exceptions that need a person.",
  },
  {
    name: "Execute",
    owner: "Drive concept",
    title: "Authorize the allowed work.",
    body: "A person handles judgment calls. Rules handle repeatable checks. AI can prepare material for review within the approved scope.",
  },
  {
    name: "Verify",
    owner: "Assurance",
    title: "Check the outcome against the commitment.",
    body: "Compare accepted work, timeliness, sampled quality and cost with the agreed measures. Keep open exceptions visible.",
  },
  {
    name: "Learn",
    owner: "Shared evidence",
    title: "Use the result to plan the next intake.",
    body: "Review what affected delivery before changing the procedure, staffing assumptions or terms for the next commitment.",
  },
] as const;

export function CommitmentStory() {
  const [step, setStep] = useState(0);
  const stage = stages[step]!;
  return (
    <div
      className="ed-story"
      aria-label="Additional claims follow-up capacity scenario"
    >
      <div className="ed-story-head">
        <div>
          <FileText size={18} aria-hidden="true" /> Expanded claims follow-up
        </div>
        <span>Illustrative scenario</span>
      </div>
      <div className="ed-story-track">
        {stages.map(({ name }, index) => (
          <button
            key={name}
            type="button"
            aria-current={step === index ? "step" : undefined}
            onClick={() => setStep(index)}
          >
            <span className="ed-track-dot" aria-hidden="true">
              {index < step ? <Check size={12} /> : index + 1}
            </span>
            <span>{name}</span>
          </button>
        ))}
      </div>
      <div className="ed-story-body" aria-live="polite" aria-atomic="true">
        <div>
          <p className="ed-caption">{stage.owner}</p>
          <h3>{stage.title}</h3>
          <p>{stage.body}</p>
        </div>
        <div
          className="ed-chain"
          aria-label="Commitment, authority and evidence"
        >
          <span data-current={step < 2}>
            <FileText aria-hidden="true" /> Commitment
          </span>
          <span data-current={step >= 2 && step < 4}>
            <ShieldCheck aria-hidden="true" /> Authority
          </span>
          <span data-current={step >= 4}>
            <Workflow aria-hidden="true" /> Evidence
          </span>
        </div>
      </div>
      <div className="ed-story-controls">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep(step - 1)}
        >
          <ArrowLeft size={17} aria-hidden="true" /> Previous
        </button>
        <button
          type="button"
          disabled={step === stages.length - 1}
          onClick={() => setStep(step + 1)}
        >
          Next <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
      <noscript>
        <ol>
          {stages.slice(1).map(({ title, body }) => (
            <li key={title}>
              <strong>{title}</strong> {body}
            </li>
          ))}
        </ol>
      </noscript>
    </div>
  );
}
