"use client";

import { useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import {
  ArrowDown,
  ArrowRight,
  AudioLines,
  BookOpenCheck,
  Braces,
  Check,
  FileText,
  LockKeyhole,
  Monitor,
  RotateCcw,
  ShieldCheck,
  UserRoundCheck,
} from "lucide-react";
import styles from "./platform-journey.module.css";

const request = {
  id: "SR-2058",
  destination: "Priority support",
  assignment: "Transfer request",
};

const receipt = {
  id: "Q-0416",
  requestId: "SR-2058",
  destination: "Priority support",
  assignment: "Transfer request",
};

const points = [
  [68, 108],
  [68, 195],
  [68, 286],
  [559, 106],
  [559, 179],
  [559, 250],
  [559, 324],
] as const;

const steps = [
  {
    name: "Voice AI",
    icon: AudioLines,
    title: "Keep the reason attached to the request.",
    description:
      "A caller explains the deadline change. The transcript and confirmed delivery window stay with the case.",
    artifact: "Call · 14:08",
  },
  {
    name: "Documents",
    icon: FileText,
    title: "Bring the source into view.",
    description:
      "The request form supplies the case reference, service window and the team responsible for the handoff.",
    artifact: "Service request form",
  },
  {
    name: "Reusable expertise",
    icon: BookOpenCheck,
    title: "Apply the approved procedure.",
    description:
      "The routing procedure checks that an eligible team covers the new deadline and requires an owner to approve a priority transfer.",
    artifact: "Routing procedure · v3",
  },
  {
    name: "Applications",
    icon: Monitor,
    title: "Check coverage where work already happens.",
    description:
      "The receiving schedule can be read in its existing application or through its permitted API. Both surfaces describe the same coverage.",
    artifact: "Delivery desk",
  },
  {
    name: "Employee assistance",
    icon: UserRoundCheck,
    title: "Put the decision in front of its owner.",
    description:
      "The operations lead sees the requested change, source record and receiving coverage together before deciding.",
    artifact: "Operations lead",
  },
  {
    name: "Governed execution",
    icon: LockKeyhole,
    title: "Scope the action to the approval.",
    description:
      "One approval covers one transfer to the named queue. Other destinations and changes fall outside this permission.",
    artifact: "Action permission",
  },
  {
    name: "Outcome verification",
    icon: ShieldCheck,
    title: "Close only with destination evidence.",
    description:
      "The receiving system’s acknowledgment must match the case, queue and approved action.",
    artifact: "Destination evidence",
  },
] as const;

function routePath(index: number) {
  const [x, y] = points[index] ?? points[0];
  const left = x < 300;
  return left
    ? `M ${x} ${y} H 143 Q 165 ${y} 184 205 L 310 205`
    : `M 310 205 H 433 Q 459 205 481 ${y} H ${x}`;
}

const topologyLabels = [
  "Voice",
  "Documents",
  "Procedure",
  "App / API",
  "Reviewer",
  "Permission",
  "Evidence",
] as const;

const plane = "M 164 202 310 134 456 202 310 272 Z";
const face = "M 164 202 310 272 456 202 456 214 310 284 164 214 Z";
const mesh = Array.from({ length: 10 }, (_, index) => {
  const i = (index + 1) / 11;
  return `M ${164 + 146 * i} ${202 - 68 * i} l 146 70 M ${164 + 146 * i} ${202 + 70 * i} l 146 -68`;
});

function Topology({
  active,
  blocked,
  verified,
  animated,
}: {
  active: number;
  blocked: boolean;
  verified: boolean;
  animated: boolean;
}) {
  const id = useId();
  function steer(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty("--field-x", `${x * 12}px`);
    event.currentTarget.style.setProperty("--field-y", `${y * 8}px`);
  }
  return (
    <div
      className={styles.topology}
      onPointerMove={steer}
      onPointerLeave={(event) => {
        event.currentTarget.style.removeProperty("--field-x");
        event.currentTarget.style.removeProperty("--field-y");
      }}
    >
      <svg viewBox="0 34 620 340" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-plate`} x1="0" y1="0" x2="0.85" y2="1">
            <stop stopColor="#275544" />
            <stop offset="1" stopColor="#0c231d" />
          </linearGradient>
          <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="0">
            <stop stopColor="#0a211b" />
            <stop offset=".5" stopColor="#1c4135" />
            <stop offset="1" stopColor="#0c231d" />
          </linearGradient>
          <radialGradient id={`${id}-halo`}>
            <stop stopColor="#9fe2ae" stopOpacity=".32" />
            <stop offset="1" stopColor="#9fe2ae" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="310" cy="245" rx="205" ry="98" fill={`url(#${id}-halo)`} />
        {[-27, 0, 27].map((depth) => (
          <g
            key={depth}
            transform={`translate(0 ${depth})`}
            opacity={depth === -27 ? 0.52 : 1}
          >
            <path
              d={face}
              fill={`url(#${id}-face)`}
              stroke="#416e59"
              strokeWidth=".8"
            />
            <path
              d={plane}
              fill={`url(#${id}-plate)`}
              stroke="#85ad87"
              strokeWidth=".75"
            />
            {mesh.map((d) => (
              <path
                key={d}
                d={d}
                fill="none"
                stroke="#9fca99"
                strokeOpacity=".2"
                strokeWidth=".65"
              />
            ))}
          </g>
        ))}
        {points.map(([x, y], index) => (
          <g
            key={x + y}
            className={styles.route}
            data-active={active === index}
            data-held={active === index && blocked}
          >
            <path d={routePath(index)} />
            <circle cx={x} cy={y} r="8" />
            <circle cx={x} cy={y} r="2.5" />
            <text x={x} y={y - 15} textAnchor="middle">
              {topologyLabels[index]}
            </text>
          </g>
        ))}
        {animated && !blocked && (
          <g className={styles.signal} key={active}>
            <circle r="8" fill="#a9fcb2" opacity=".21" />
            <circle r="3" fill="#d9ffd9" />
            <animateMotion dur=".82s" fill="freeze" path={routePath(active)} />
          </g>
        )}
        <path
          d="M 273 201 310 183 347 201 310 219 Z"
          fill="#c9e6aa"
          stroke="#f1ffd8"
          strokeWidth="1"
        />
        <path
          d="M 273 201 310 219 347 201 347 208 310 226 273 208 Z"
          fill="#769a68"
        />
        <text x="310" y="205" textAnchor="middle" className={styles.chip}>
          {request.id}
        </text>
        {blocked && (
          <line
            x1="541"
            x2="541"
            y1={points[active]?.[1] ?? 250}
            y2={(points[active]?.[1] ?? 250) + 14}
            stroke="#ffbd86"
            strokeWidth="3"
          />
        )}
      </svg>
      <div className={styles.mapStatus} data-verified={verified}>
        {verified ? (
          <Check size={15} />
        ) : blocked ? (
          <LockKeyhole size={15} />
        ) : (
          <span />
        )}
        {verified
          ? "Evidence matched"
          : blocked
            ? "Permission required"
            : "Service request record"}
      </div>
    </div>
  );
}

export function PlatformJourney() {
  const [active, setActive] = useState(0);
  const [animated, setAnimated] = useState(false);
  const [consent, setConsent] = useState(false);
  const [surface, setSurface] = useState<"app" | "api">("app");
  const [decision, setDecision] = useState<"approved" | "returned" | null>(
    null,
  );
  const [submitted, setSubmitted] = useState(false);
  const [verified, setVerified] = useState(false);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const step = steps[active] ?? steps[0];
  const blocked =
    active >= 5 && (decision !== "approved" || (active === 6 && !submitted));

  function select(index: number, focus = false) {
    setActive(index);
    setAnimated(true);
    if (focus) buttons.current[index]?.focus({ preventScroll: true });
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const choices: Record<string, number> = {
      ArrowRight: (active + 1) % steps.length,
      ArrowLeft: (active + steps.length - 1) % steps.length,
      Home: 0,
      End: steps.length - 1,
    };
    const index = choices[event.key];
    if (index === undefined) return;
    event.preventDefault();
    select(index, true);
  }

  function decide(next: typeof decision) {
    if (submitted || next === decision) return;
    setDecision(next);
  }

  function advance() {
    if (active === steps.length - 1) {
      setConsent(false);
      setSurface("app");
      setDecision(null);
      setSubmitted(false);
      setVerified(false);
    }
    select((active + 1) % steps.length, true);
  }

  function verify() {
    setVerified(
      submitted &&
        receipt.requestId === request.id &&
        receipt.destination === request.destination &&
        receipt.assignment === request.assignment,
    );
  }

  const Icon = step.icon;
  return (
    <section className={styles.experience} aria-labelledby="platform-heading">
      <div className="ed-wrap">
        <div className={styles.intro}>
          <div>
            <p className={styles.overline}>Ekarvo Platform</p>
            <h1 id="platform-heading">
              One record.
              <br />
              Every handoff.
            </h1>
          </div>
          <div className={styles.heroCopy}>
            <p>
              See how voice, documents, people and applications carry the same
              service request from intake to verified resolution.
            </p>
            <a href="#platform-walkthrough">
              Explore the connected workflow{" "}
              <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
        <section
          className={styles.exhibit}
          id="platform-walkthrough"
          aria-label="Connected service request"
        >
          <header className={styles.exhibitHead}>
            <span>
              <span className={styles.dot} /> Service request {request.id}
            </span>
            <span>Priority transfer</span>
          </header>
          <Topology
            active={active}
            animated={animated}
            blocked={blocked}
            verified={verified}
          />
          <div
            className={styles.selectors}
            role="tablist"
            aria-label="Connected capabilities"
          >
            {steps.map(({ name, icon: StepIcon }, index) => (
              <button
                key={name}
                ref={(element) => {
                  buttons.current[index] = element;
                }}
                id={`${id}-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={active === index}
                aria-controls={`${id}-panel`}
                tabIndex={active === index ? 0 : -1}
                onClick={() => select(index)}
                onKeyDown={navigate}
              >
                <StepIcon size={17} aria-hidden="true" />
                {name}
              </button>
            ))}
          </div>
          <div
            className={styles.panel}
            id={`${id}-panel`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${active}`}
            tabIndex={0}
          >
            <div key={active} className={styles.panelTitle}>
              <p className={styles.workingTag}>
                <Icon size={16} aria-hidden="true" /> {step.artifact}
              </p>
              <h2>{step.title}</h2>
              <p>{step.description}</p>
            </div>
            <div key={step.name} className={styles.panelWork}>
              {active === 0 && (
                <>
                  <blockquote>
                    “Could you move this request to the priority team? We need
                    it reviewed before five.”
                  </blockquote>
                  <label className={styles.consent}>
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(event) => setConsent(event.target.checked)}
                    />
                    Speaker opts into accent adaptation
                  </label>
                  <p role="status">
                    {consent
                      ? "Adaptation permitted. Original transcript retained."
                      : "Original voice setting. Transcript retained."}
                  </p>
                </>
              )}
              {active === 1 && (
                <dl className={styles.facts}>
                  <div>
                    <dt>Source reference</dt>
                    <dd>{request.id}</dd>
                  </div>
                  <div>
                    <dt>Requested deadline</dt>
                    <dd>17:00</dd>
                  </div>
                  <div>
                    <dt>Requested change</dt>
                    <dd>{request.destination}</dd>
                  </div>
                </dl>
              )}
              {active === 2 && (
                <ol className={styles.checks}>
                  <li>
                    <Check size={16} aria-hidden="true" /> Confirm the amended
                    deadline.
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> Check eligible queue
                    coverage.
                  </li>
                  <li>
                    <LockKeyhole size={16} aria-hidden="true" /> Secure
                    operations lead approval.
                  </li>
                </ol>
              )}
              {active === 3 && (
                <>
                  <div
                    className={styles.actions}
                    role="group"
                    aria-label="Coverage access"
                  >
                    <button
                      type="button"
                      aria-pressed={surface === "app"}
                      onClick={() => setSurface("app")}
                    >
                      <Monitor size={15} aria-hidden="true" /> Application
                    </button>
                    <button
                      type="button"
                      aria-pressed={surface === "api"}
                      onClick={() => setSurface("api")}
                    >
                      <Braces size={15} aria-hidden="true" /> API response
                    </button>
                  </div>
                  {surface === "app" ? (
                    <dl className={styles.facts}>
                      <div>
                        <dt>Queue</dt>
                        <dd>{request.destination}</dd>
                      </div>
                      <div>
                        <dt>Today’s coverage</dt>
                        <dd>Through 18:00</dd>
                      </div>
                    </dl>
                  ) : (
                    <pre aria-label="Example coverage API response">
                      {JSON.stringify(
                        {
                          queue: request.destination,
                          coverage_ends: "18:00",
                          permission: "read",
                        },
                        null,
                        2,
                      )}
                    </pre>
                  )}
                </>
              )}
              {active === 4 && (
                <>
                  <div
                    className={styles.actions}
                    role="group"
                    aria-label="Operations lead decision"
                  >
                    <button
                      type="button"
                      aria-pressed={decision === "approved"}
                      disabled={submitted}
                      onClick={() => decide("approved")}
                    >
                      Approve transfer
                    </button>
                    <button
                      type="button"
                      aria-pressed={decision === "returned"}
                      disabled={submitted}
                      onClick={() => decide("returned")}
                    >
                      Return to sender
                    </button>
                  </div>
                  <p role="status">
                    {decision === "approved"
                      ? "Transfer approved."
                      : decision === "returned"
                        ? "Returned. Transfer remains blocked."
                        : "Awaiting operations lead approval."}
                  </p>
                </>
              )}
              {active === 5 && (
                <>
                  <dl className={styles.facts}>
                    <div>
                      <dt>Allowed action</dt>
                      <dd>{request.assignment}</dd>
                    </div>
                    <div>
                      <dt>Allowed destination</dt>
                      <dd>{request.destination}</dd>
                    </div>
                  </dl>
                  <div className={styles.actions}>
                    {!submitted &&
                      (decision === "approved" ? (
                        <button
                          type="button"
                          onClick={() => setSubmitted(true)}
                        >
                          Simulate transfer{" "}
                          <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      ) : (
                        <button type="button" onClick={() => select(4, true)}>
                          Open approval{" "}
                          <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      ))}
                  </div>
                  {submitted && (
                    <p role="status">
                      Transfer submitted in this example. Check destination
                      evidence.
                    </p>
                  )}
                </>
              )}
              {active === 6 && (
                <>
                  {submitted && (
                    <dl className={styles.facts}>
                      <div>
                        <dt>Destination acknowledgment</dt>
                        <dd>{receipt.id}</dd>
                      </div>
                      <div>
                        <dt>Reference</dt>
                        <dd>{receipt.requestId}</dd>
                      </div>
                    </dl>
                  )}
                  <div className={styles.actions}>
                    {!verified &&
                      (submitted ? (
                        <button type="button" onClick={verify}>
                          Verify the acknowledgment
                        </button>
                      ) : (
                        <button type="button" onClick={() => select(5, true)}>
                          Open execution
                        </button>
                      ))}
                  </div>
                  <p role="status">
                    {verified
                      ? "Acknowledgment matched. Transfer verified."
                      : submitted
                        ? "Evidence is ready for review."
                        : "A confirmed transfer is required."}
                  </p>
                </>
              )}
            </div>
          </div>
          <footer className={styles.exhibitFoot}>
            <span>
              {step.name}{" "}
              <span className={styles.stepCount}>
                {active + 1} / {steps.length}
              </span>
            </span>
            <button type="button" onClick={advance}>
              {active === steps.length - 1 ? (
                <>
                  Restart walkthrough <RotateCcw size={16} aria-hidden="true" />
                </>
              ) : (
                <>
                  Next capability <ArrowRight size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </footer>
        </section>
        <details className={styles.readingOrder}>
          <summary>Read the full workflow</summary>
          <ol>
            {steps.map(({ name, description }) => (
              <li key={name}>
                <strong>{name}.</strong> {description}
              </li>
            ))}
          </ol>
        </details>
      </div>
    </section>
  );
}
