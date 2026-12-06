"use client";

import { useMutation } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileCheck2,
  GitCompareArrows,
  Layers,
  ScanLine,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { privateDemoRequestSchema } from "@/lib/marketing/request-schema";
import { useTRPC } from "@/trpc/client";
import styles from "./private-demo.module.css";

const details = [
  { name: "name", label: "Name", autoComplete: "name", maxLength: 120 },
  {
    name: "email",
    label: "Business email",
    autoComplete: "email",
    maxLength: 254,
  },
  {
    name: "organization",
    label: "Organization",
    autoComplete: "organization",
    maxLength: 200,
  },
  {
    name: "role",
    label: "Role",
    autoComplete: "organization-title",
    maxLength: 120,
  },
] as const;

type Result =
  | { kind: "error"; message: string; contactFallback?: boolean }
  | { kind: "success"; message: string };

interface WalkthroughStep {
  icon: LucideIcon;
  title: string;
  detail: string;
}

interface WalkthroughContent {
  eyebrow: string;
  summary: string;
  focusItems: readonly string[];
  steps: readonly WalkthroughStep[];
}

const walkthroughByInterest: Record<string, WalkthroughContent> = {
  "operations-os": {
    eyebrow: "Ekarvo Pulse · Operational intelligence",
    summary:
      "Preview live capacity, delivery risk, and unit-economics views tailored to your constraint.",
    focusItems: [
      "Utilization & shortfall",
      "Donor-team trade-offs",
      "Contribution margin",
    ],
    steps: [
      {
        icon: ScanLine,
        title: "Scope the capacity or SLA pressure",
        detail:
          "Bring the account, queue, or margin decision where visibility drops before delivery slips.",
      },
      {
        icon: Activity,
        title: "Inspect live Pulse views & metrics",
        detail:
          "Compare reallocation vs. overtime trade-offs, donor-team spare capacity, and cost impact.",
      },
      {
        icon: ClipboardCheck,
        title: "Set pilot verification criteria",
        detail:
          "Agree on baseline periods and completed-work metrics that prove measurable improvement.",
      },
    ],
  },
  "autonomous-execution": {
    eyebrow: "Ekarvo Drive · Governed execution",
    summary:
      "Walk through INV-4082 style exception boundaries, controller approvals, and evidence receipts.",
    focusItems: [
      "INV-4082 boundary rules",
      "Controller approvals",
      "Evidence receipts",
    ],
    steps: [
      {
        icon: FileCheck2,
        title: "Define the outcome contract",
        detail:
          "Map intake checks, variance tolerances, and what counts as verified completion.",
      },
      {
        icon: ShieldCheck,
        title: "Preview INV-4082 exception boundaries",
        detail:
          "See how out-of-tolerance variances pause for controller approval with source-linked rationale.",
      },
      {
        icon: ClipboardCheck,
        title: "Verify custody & receipt controls",
        detail:
          "Confirm how missing destination receipts hold completion open until evidence reconciles.",
      },
    ],
  },
  platform: {
    eyebrow: "Shared Platform · Handoff governance",
    summary:
      "Examine how planning decisions in Pulse become scoped, auditable execution in Drive.",
    focusItems: [
      "Multi-system handoffs",
      "Unified authority ceiling",
      "Closed-loop receipts",
    ],
    steps: [
      {
        icon: GitCompareArrows,
        title: "Trace the planning-to-execution handoff",
        detail:
          "Pinpoint where context fragments between operational planning and frontline system actions.",
      },
      {
        icon: Layers,
        title: "Inspect multi-system handoff governance",
        detail:
          "See how Pulse recommendations become Drive contracts under unified permission boundaries.",
      },
      {
        icon: ClipboardCheck,
        title: "Align deployment & audit milestones",
        detail:
          "Review read/write boundaries, escalation routing, and pilot verification criteria.",
      },
    ],
  },
  partnership: {
    eyebrow: "Enterprise Partnership · Co-design",
    summary:
      "Structure reusable enterprise expertise across client accounts, practices, or global delivery hubs.",
    focusItems: [
      "Multi-hub delivery",
      "Reusable playbooks",
      "Shared SLA governance",
    ],
    steps: [
      {
        icon: ScanLine,
        title: "Review client or multi-hub commitments",
        detail:
          "Bring the service commitment or recurring workflow you want to scale consistently.",
      },
      {
        icon: Layers,
        title: "Package reusable expertise",
        detail:
          "See how domain playbooks translate into Pulse visibility and governed Drive execution.",
      },
      {
        icon: ClipboardCheck,
        title: "Structure the joint pilot",
        detail:
          "Agree on rollout governance, team enablement milestones, and shared outcome criteria.",
      },
    ],
  },
  "not-sure": {
    eyebrow: "Ekarvo Walkthrough · Tailored session",
    summary:
      "Bring a delivery decision — we’ll map where operational intelligence or governed execution fits.",
    focusItems: [
      "Scenario trade-offs",
      "Authority boundaries",
      "Pilot criteria",
    ],
    steps: [
      {
        icon: ScanLine,
        title: "Identify the decision",
        detail: "Tell us which part of delivery you want to improve.",
      },
      {
        icon: CalendarClock,
        title: "Walk through the options",
        detail:
          "See how Ekarvo handles the constraints in a comparable scenario.",
      },
      {
        icon: ClipboardCheck,
        title: "Define what success looks like",
        detail:
          "Agree on a workflow and what you would need to see in a pilot.",
      },
    ],
  },
};

export function PrivateDemoForm({
  interest,
  onInterestChange,
}: {
  interest: string;
  onInterestChange?: (interest: string) => void;
}) {
  const trpc = useTRPC();
  const request = useMutation(
    trpc.support.requestPrivateDemo.mutationOptions(),
  );
  const [ready, setReady] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result>();
  const resultRef = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const requestId = useRef<string | null>(null);

  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;

    requestId.current ??= window.crypto.randomUUID();
    const parsed = privateDemoRequestSchema.safeParse({
      ...Object.fromEntries(new FormData(event.currentTarget)),
      requestId: requestId.current,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        nextErrors[String(issue.path[0])] = issue.message;
      }
      setErrors(nextErrors);
      setResult({
        kind: "error",
        message: "Check the marked fields and try again.",
      });
      return;
    }

    setErrors({});
    setResult(undefined);
    pending.current = true;
    try {
      const confirmation = await request.mutateAsync(parsed.data);
      if (confirmation.accepted !== true) {
        throw new Error("Demo request acceptance was not confirmed");
      }
      setResult({
        kind: "success",
        message:
          "Thanks. We received your request. We’ll use the business email you provided to follow up.",
      });
    } catch (error) {
      const code =
        typeof error === "object" && error !== null
          ? (error as { data?: { code?: string } }).data?.code
          : undefined;
      setResult({
        kind: "error",
        message:
          code === "TOO_MANY_REQUESTS"
            ? "Too many requests. Wait a minute and try again."
            : code === "PRECONDITION_FAILED"
              ? "Online requests are temporarily unavailable. Your entries are still here."
              : "We couldn’t confirm your request. Your entries are still here. Please try again.",
        contactFallback: code === "PRECONDITION_FAILED",
      });
    } finally {
      pending.current = false;
    }
  }

  const description = (name: string) =>
    errors[name] ? `demo-${name}-error` : undefined;
  const fieldError = (name: string) =>
    errors[name] && (
      <p id={`demo-${name}-error`} className={styles.fieldError}>
        {errors[name]}
      </p>
    );

  return (
    <div className={styles.panel}>
      {result && (
        <div
          className={result.kind === "success" ? styles.success : styles.error}
          ref={resultRef}
          role={result.kind === "success" ? "status" : "alert"}
          tabIndex={-1}
        >
          {result.kind === "success" && (
            <CheckCircle2 size={26} aria-hidden="true" />
          )}
          <div>
            <p>{result.message}</p>
            {result.kind === "success" ? (
              <a className={styles.resultLink} href="/landing/demo">
                Explore the public examples
              </a>
            ) : result.contactFallback ? (
              <a className={styles.resultLink} href="/landing/legal/contact-us">
                Find our contact details
              </a>
            ) : null}
          </div>
        </div>
      )}
      {result?.kind !== "success" && (
        <form
          aria-label="Private demo request"
          className="ed-form"
          method="post"
          noValidate
          onChange={() => {
            requestId.current = null;
          }}
          onSubmit={submit}
        >
          <h2 className={styles.formTitle}>Request a private demo</h2>
          <p className={styles.formIntro}>Tell us a little about the work you want to improve.</p>
          <fieldset
            className={styles.fields}
            disabled={!ready || request.isPending}
          >
            {details.map(({ name, label, autoComplete, maxLength }) => (
              <div key={name}>
                <label htmlFor={`demo-${name}`}>{label}</label>
                <input
                  id={`demo-${name}`}
                  name={name}
                  type={name === "email" ? "email" : "text"}
                  autoComplete={autoComplete}
                  maxLength={maxLength}
                  aria-invalid={Boolean(errors[name])}
                  aria-describedby={description(name)}
                  required
                />
                {fieldError(name)}
              </div>
            ))}
            <div className={styles.full}>
              <label htmlFor="demo-product">Area of interest</label>
              <div className={styles.selectWrap}>
                <select
                  id="demo-product"
                  name="product"
                  defaultValue={interest}
                  aria-invalid={Boolean(errors.product)}
                  aria-describedby={description("product")}
                  onChange={(event) => onInterestChange?.(event.target.value)}
                  required
                >
                  <option value="operations-os">Ekarvo Pulse</option>
                  <option value="autonomous-execution">Ekarvo Drive</option>
                  <option value="platform">The Ekarvo platform</option>
                  <option value="partnership">Enterprise partnership</option>
                  <option value="not-sure">Other</option>
                </select>
                <ChevronDown
                  className={styles.selectArrow}
                  size={17}
                  aria-hidden="true"
                />
              </div>
              {fieldError("product")}
            </div>
            <div className={styles.full}>
              <label htmlFor="demo-workflow">Operational challenge</label>
              <textarea
                id="demo-workflow"
                name="workflow"
                rows={4}
                maxLength={2000}
                placeholder="What work, decision, or service commitment would you like to improve?"
                aria-invalid={Boolean(errors.workflow)}
                aria-describedby={description("workflow")}
                required
              />
              {fieldError("workflow")}
            </div>
            <div className={styles.full}>
              <label htmlFor="demo-criteria">
                What would a good outcome look like? <span>(optional)</span>
              </label>
              <textarea
                id="demo-criteria"
                name="criteria"
                rows={2}
                maxLength={1000}
                aria-invalid={Boolean(errors.criteria)}
                aria-describedby={description("criteria")}
              />
              {fieldError("criteria")}
            </div>
            <div className={styles.honeypot} aria-hidden="true">
              <label htmlFor="demo-website">Website</label>
              <input
                id="demo-website"
                name="website"
                type="text"
                autoComplete="off"
                tabIndex={-1}
              />
            </div>
            <p className={`${styles.full} ed-muted ${styles.privacy}`}>
              We use your details to respond to your request. Please leave out
              customer records, patient information, credentials and
              confidential data. Read our{" "}
              <a href="/landing/legal/privacy-policy">privacy notice</a>.
            </p>
            <div className={styles.full}>
              <button type="submit" className="ed-btn">
                {request.isPending ? "Sending…" : "Request a private demo"}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </fieldset>
          <noscript>
            <p>
              Enable JavaScript to send this form, or use the email details on
              our <a href="/landing/legal/contact-us">contact page</a>.
            </p>
          </noscript>
        </form>
      )}
    </div>
  );
}

export function PrivateDemoWorkspace({
  interest,
  supportEmail,
}: {
  interest: string;
  supportEmail: string;
}) {
  const [selectedInterest, setSelectedInterest] = useState(interest);
  const [hasSwitched, setHasSwitched] = useState(false);
  const reduce = useReducedMotion();
  const walkthrough =
    walkthroughByInterest[selectedInterest] ?? walkthroughByInterest["not-sure"]!;

  function handleInterestChange(nextInterest: string) {
    setHasSwitched(true);
    setSelectedInterest(nextInterest);
  }

  return (
    <div className={`ed-wrap ${styles.layout}`}>
      <div className={styles.introduction}>
        <h1 id="contact-title">Let’s talk about your operation.</h1>
        <p className={styles.lead}>
          Bring a delivery decision you’re facing. We’ll show you how Ekarvo
          could help you make it, put it into practice and verify what happened.
        </p>
      </div>

      <PrivateDemoForm
        interest={interest}
        onInterestChange={handleInterestChange}
      />

      <div className={styles.guide}>
        <div className={styles.agenda} aria-live="polite">
          <div className={styles.agendaHead}>
            <h2 className={styles.nextTitle}>Your walkthrough</h2>
            <span className={styles.agendaBadge}>{walkthrough.eyebrow}</span>
          </div>
          <motion.div
            key={selectedInterest}
            initial={reduce || !hasSwitched ? false : { opacity: 0.25, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className={styles.agendaSummary}>{walkthrough.summary}</p>
            <ol className={styles.notes}>
              {walkthrough.steps.map(({ icon: StepIcon, title, detail }) => (
                <li key={title}>
                  <StepIcon size={20} aria-hidden="true" />
                  <div>
                    <strong>{title}</strong>
                    <p>{detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <ul className={styles.focusList} aria-label="Session focus areas">
              {walkthrough.focusItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </motion.div>
        </div>

        <div className={styles.secondary}>
          {supportEmail && (
            <p>
              Direct inquiry{" "}
              <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
            </p>
          )}
          <Link className="ed-link" href="/landing/demo">
            Try an interactive example <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          <Link className="ed-link" href="/landing/legal/contact-us">
            Legal &amp; registered office details{" "}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
