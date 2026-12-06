"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Cable,
  ClipboardCheck,
  FileCheck2,
  SlidersHorizontal,
} from "lucide-react";

const routes = [
  {
    title: "Fields to validate",
    channel: "Document and API",
    input:
      "A document supplies the fields. An authorized API can confirm reference values.",
    method: "Deterministic rules",
    reason:
      "Use an exact comparison where the checks and allowed responses are known.",
    evidence:
      "Retain the validation result. Route incomplete or conflicting fields to an exception owner.",
  },
  {
    title: "Free-text response",
    channel: "Voice and application",
    input:
      "An authorized call summary or application note supplies free-text context.",
    method: "AI-assisted preparation",
    reason:
      "Prepare a source-linked summary for a person to check before any approved update.",
    evidence: "Retain the reviewed summary and the evidence the reviewer used.",
  },
  {
    title: "Policy exception",
    channel: "Queue and application",
    input:
      "An application presents a case outside the scope of the standard procedure.",
    method: "Human judgment",
    reason:
      "Send the case and relevant policy to the accountable reviewer for a decision.",
    evidence:
      "Record the reviewer’s decision, reason and next authorized action.",
  },
] as const;

export function DriveMechanismExample() {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const selected = routes[index]!;

  return (
    <div className="ed-drive-route" aria-label="Illustrative processing routes">
      <div className="ed-choice" role="group" aria-label="Choose an example">
        {routes.map(({ title }, option) => (
          <button
            key={title}
            type="button"
            disabled={!ready}
            aria-pressed={option === index}
            onClick={() => setIndex(option)}
          >
            {title}
          </button>
        ))}
      </div>
      <div
        className="ed-drive-route-flow"
        aria-live="polite"
        aria-atomic="true"
      >
        <div>
          <Cable size={27} strokeWidth={1.5} aria-hidden="true" />
          <h3>{selected.channel}</h3>
          <p>{selected.input}</p>
        </div>
        <ArrowRight
          className="ed-drive-route-arrow"
          size={20}
          aria-hidden="true"
        />
        <div>
          <SlidersHorizontal size={27} strokeWidth={1.5} aria-hidden="true" />
          <h3>{selected.method}</h3>
          <p>{selected.reason}</p>
        </div>
        <ArrowRight
          className="ed-drive-route-arrow"
          size={20}
          aria-hidden="true"
        />
        <div>
          <ClipboardCheck size={27} strokeWidth={1.5} aria-hidden="true" />
          <h3>Evidence to keep</h3>
          <p>{selected.evidence}</p>
        </div>
      </div>
      <noscript>
        <ul>
          {routes.slice(1).map(({ title, method, reason, evidence }) => (
            <li key={title}>
              <strong>
                {title} · {method}.
              </strong>{" "}
              {reason} {evidence}
            </li>
          ))}
        </ul>
      </noscript>
    </div>
  );
}
