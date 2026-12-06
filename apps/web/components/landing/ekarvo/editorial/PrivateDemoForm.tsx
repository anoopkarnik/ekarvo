"use client";

import { useMutation } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2 } from "lucide-react";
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

export function PrivateDemoForm({ interest }: { interest: string }) {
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
              <select
                id="demo-product"
                name="product"
                defaultValue={interest}
                aria-invalid={Boolean(errors.product)}
                aria-describedby={description("product")}
                required
              >
                <option value="operations-os">Pulse</option>
                <option value="autonomous-execution">Drive</option>
                <option value="platform">The Ekarvo platform</option>
                <option value="partnership">Enterprise partnership</option>
                <option value="not-sure">Other</option>
              </select>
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
