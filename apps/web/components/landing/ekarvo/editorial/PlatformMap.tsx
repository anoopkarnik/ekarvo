"use client";

import { useState } from "react";
import {
  Binary,
  Boxes,
  ClipboardList,
  Layers3,
  Monitor,
  Plug,
} from "lucide-react";

const layers = [
  {
    name: "Enterprise experience",
    icon: Monitor,
    nodes: [
      "Workspace",
      "Conversational interface",
      "Voice",
      "Embedded assistance",
    ],
  },
  {
    name: "Products",
    icon: Layers3,
    nodes: ["Pulse", "Drive"],
  },
  {
    name: "Enterprise work and commercial model",
    icon: ClipboardList,
    nodes: [
      "Work and service commitments",
      "Capacity and expertise",
      "Commercial terms",
    ],
  },
  {
    name: "Shared platform",
    icon: Binary,
    nodes: [
      "Reusable expertise",
      "Operational context",
      "Execution optimization",
      "Governance and assurance",
    ],
  },
  {
    name: "Connectivity and execution",
    icon: Plug,
    nodes: [
      "APIs and application interaction",
      "Documents and external tools",
      "Communication",
    ],
  },
  {
    name: "Enterprise environment",
    icon: Boxes,
    nodes: ["Existing systems", "People and teams", "Technology"],
  },
] as const;

const modes = {
  Business: {
    nodes: [0, 0, 0, 1, 1, 1],
    summary:
      "Start with a service commitment. Trace it through Pulse to the context and people needed to deliver it.",
  },
  Technology: {
    nodes: [3, 1, 1, 2, 0, 0],
    summary:
      "Follow a step from embedded assistance through Drive to an approved connection. Existing systems retain their own records.",
  },
  Governance: {
    nodes: [1, 1, 2, 3, 2, 1],
    summary:
      "Follow a proposed action through scope, authority and evidence to the accountable person who can review it.",
  },
} as const;

type Mode = keyof typeof modes;

export function PlatformMap() {
  const [mode, setMode] = useState<Mode>("Business");
  const path = modes[mode];

  return (
    <figure className="ed-platform-map" aria-label="Ekarvo target architecture">
      <figcaption>Target architecture</figcaption>
      <div
        className="ed-platform-controls"
        role="group"
        aria-label="Explore the architecture"
      >
        {(Object.keys(modes) as Mode[]).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={mode === name}
            onClick={() => setMode(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <p className="ed-platform-summary" aria-live="polite">
        {path.summary}
      </p>
      <ol className="ed-platform-layers">
        {layers.map(({ name, icon: Icon, nodes }, index) => (
          <li key={name}>
            <div className="ed-platform-layer-title">
              <Icon size={21} strokeWidth={1.5} aria-hidden="true" />
              <h3>{name}</h3>
            </div>
            <ul className="ed-platform-nodes">
              {nodes.map((node, nodeIndex) => (
                <li
                  key={node}
                  data-highlight={path.nodes[index] === nodeIndex || undefined}
                >
                  {node}
                  {path.nodes[index] === nodeIndex && (
                    <span className="sr-only"> (in selected path)</span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </figure>
  );
}
