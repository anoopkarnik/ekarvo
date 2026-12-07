"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import {
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  AudioLines,
  BookOpenCheck,
  Braces,
  Check,
  CircleAlert,
  FileText,
  Layers,
  LockKeyhole,
  MessageSquare,
  Monitor,
  ReceiptText,
  ScanLine,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";
import { PlatformCanvasField } from "./PlatformCanvasField";
import styles from "./platform-journey.module.css";

const invoice = {
  id: "INV-5182",
  order: "PO-2181",
  base: 142_500,
  freight: 3_990,
  tolerance: 0.02,
};

const ledgerReceipt = {
  id: "AP-0742",
  invoiceId: "INV-5182",
  amount: 146_490,
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const freightRate = invoice.freight / invoice.base;
const freightCeiling = invoice.base * invoice.tolerance;
const excessFreight = invoice.freight - freightCeiling;
const total = invoice.base + invoice.freight;

const steps = [
  { title: "Ask", object: "Close queue · 120", icon: MessageSquare, point: [10, 24] },
  { title: "Read", object: "INV-5182 PDF", icon: FileText, point: [9, 69] },
  { title: "Listen", object: "Carrier call", icon: AudioLines, point: [13, 87] },
  { title: "Check", object: "PO-2181 ERP", icon: Monitor, point: [89, 22] },
  {
    title: "Review",
    object: "Operator assist",
    icon: UserRoundCheck,
    point: [91, 68],
  },
  {
    title: "Verify",
    object: "AP-0742 gate",
    icon: ReceiptText,
    point: [87, 86],
  },
] as const;

type Decision = "approved" | "returned" | null;
type CheckSurface = "app" | "api";

function StepHeading({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <>
      <h2 className={styles.stepHeading}>{title}</h2>
      <p className={styles.stepNote}>{children}</p>
    </>
  );
}

function Status({
  children,
  kind = "held",
}: {
  children: ReactNode;
  kind?: "held" | "verified";
}) {
  const Icon = kind === "verified" ? Check : LockKeyhole;

  return (
    <p className={styles.status} data-kind={kind}>
      <Icon size={15} aria-hidden="true" />
      {children}
    </p>
  );
}

function Queue({ onOpenInvoice }: { onOpenInvoice: () => void }) {
  return (
    <>
      <p className={styles.workingTag}>Close queue</p>
      <StepHeading title="What is holding this invoice?">
        Two invoices in the close queue need review. Open the freight exception
        to see the charge.
      </StepHeading>
      <div
        className={styles.queue}
        aria-label="118 ready for posting review, 2 held"
      >
        <div className={styles.queueLabels}>
          <span>
            <strong>118</strong> ready for review
          </span>
          <span>
            <strong>2</strong> held
          </span>
        </div>
        <div className={styles.queueBar} aria-hidden="true">
          <span />
          <span />
        </div>
      </div>
      <button className={styles.queueRow} type="button" onClick={onOpenInvoice}>
        <FileText size={20} aria-hidden="true" />
        <span className={styles.queueItem}>
          <strong>{invoice.id}</strong>
          <span>Freight above tolerance</span>
        </span>
        <span className={styles.holdBadge}>
          Held <ArrowRight size={12} aria-hidden="true" />
        </span>
      </button>
    </>
  );
}

function Invoice() {
  return (
    <>
      <p className={styles.workingTag}>Invoice PDF</p>
      <StepHeading title="Read the invoice">
        Document intelligence carries each extracted amount with its source row.
      </StepHeading>
      <dl className={styles.invoiceLines}>
        <div>
          <dt>Item subtotal</dt>
          <dd>{currency.format(invoice.base)}</dd>
        </div>
        <div data-emphasis="true">
          <dt>
            <ScanLine size={15} aria-hidden="true" /> Freight
          </dt>
          <dd>{currency.format(invoice.freight)}</dd>
        </div>
        <div>
          <dt>Invoice total</dt>
          <dd>{currency.format(total)}</dd>
        </div>
      </dl>
    </>
  );
}

function Call({
  adapted,
  onAdapt,
}: {
  adapted: boolean;
  onAdapt: (enabled: boolean) => void;
}) {
  return (
    <>
      <p className={styles.workingTag}>Vendor call transcript</p>
      <StepHeading title="Ask about the freight">
        Voice AI brings the vendor’s explanation into the same invoice record.
      </StepHeading>
      <blockquote className={styles.transcript}>
        <strong>
          <AudioLines size={17} aria-hidden="true" /> Supplier representative
        </strong>
        <p>
          “The invoice includes {currency.format(invoice.freight)} in freight.
          The delivery was rerouted.”
        </p>
      </blockquote>
      <div className={styles.consent}>
        <label>
          <input
            type="checkbox"
            checked={adapted}
            onChange={(event) => onAdapt(event.currentTarget.checked)}
          />
          <span>Speaker opts into accent adaptation</span>
        </label>
        <p aria-live="polite">
          {adapted
            ? "Voice adaptation permitted in this example. Original transcript retained."
            : "Original voice setting. Transcript retained."}
        </p>
      </div>
    </>
  );
}

function PurchaseCheck({
  surface,
  onSurface,
}: {
  surface: CheckSurface;
  onSurface: (surface: CheckSurface) => void;
}) {
  return (
    <>
      <p className={styles.workingTag}>Scoped access · Read only</p>
      <StepHeading title="Check the purchase order">
        Apply the freight rule from the approved payables procedure.
      </StepHeading>
      <div
        className={styles.surfaceSwitch}
        role="group"
        aria-label="Purchase order access"
      >
        <button
          type="button"
          aria-pressed={surface === "app"}
          onClick={() => onSurface("app")}
        >
          <Monitor size={15} aria-hidden="true" /> Application
        </button>
        <button
          type="button"
          aria-pressed={surface === "api"}
          onClick={() => onSurface("api")}
        >
          <Braces size={15} aria-hidden="true" /> API response
        </button>
      </div>
      {surface === "app" ? (
        <dl className={styles.match}>
          <div>
            <dt>{invoice.order} · Freight limit</dt>
            <dd>{(invoice.tolerance * 100).toFixed(1)}%</dd>
          </div>
          <div>
            <dt>{invoice.id} · Freight charged</dt>
            <dd>{(freightRate * 100).toFixed(1)}%</dd>
          </div>
        </dl>
      ) : (
        <pre
          className={styles.response}
          aria-label="Example purchase order API response"
        >
          {JSON.stringify(
            {
              purchase_order: invoice.order,
              freight_limit_percent: invoice.tolerance * 100,
            },
            null,
            2,
          )}
        </pre>
      )}
      <p className={styles.rule}>
        <BookOpenCheck size={15} aria-hidden="true" /> Payables rule: send
        over-tolerance freight to the controller.
      </p>
    </>
  );
}

function Review({
  decision,
  onDecision,
}: {
  decision: Decision;
  onDecision: (decision: Decision) => void;
}) {
  return (
    <>
      <p className={styles.workingTag}>Employee assistance</p>
      <StepHeading title="Bring the exception to a controller">
        The controller receives the source invoice, purchase order and supplier
        explanation together.
      </StepHeading>
      <div className={styles.variance}>
        <span>
          <CircleAlert size={16} aria-hidden="true" /> Freight above the limit
        </span>
        <strong>{currency.format(excessFreight)}</strong>
      </div>
      <div
        className={styles.actions}
        role="group"
        aria-label="Example controller decision"
      >
        <button
          type="button"
          aria-pressed={decision === "approved"}
          onClick={() => onDecision("approved")}
        >
          Approve variance
        </button>
        <button
          type="button"
          aria-pressed={decision === "returned"}
          onClick={() => onDecision("returned")}
        >
          Return for correction
        </button>
      </div>
      <div aria-live="polite">
        {decision === "approved" && (
          <Status kind="verified">Variance approved. Receipt pending.</Status>
        )}
        {decision === "returned" && (
          <Status>Returned. Posting stays blocked.</Status>
        )}
        {decision === null && (
          <Status>Posting held until a controller decides.</Status>
        )}
      </div>
    </>
  );
}

function Evidence({
  decision,
  verified,
  onVerify,
  onReview,
}: {
  decision: Decision;
  verified: boolean;
  onVerify: () => void;
  onReview: () => void;
}) {
  return (
    <>
      <p className={styles.workingTag}>Evidence</p>
      <StepHeading title="Verify against the ledger">
        The example is complete only when the approved invoice and amount match
        the ledger receipt.
      </StepHeading>
      <dl className={styles.match}>
        <div>
          <dt>Controller approval</dt>
          <dd>
            {decision === "approved"
              ? "Recorded"
              : decision === "returned"
                ? "Returned"
                : "Required"}
          </dd>
        </div>
        <div>
          <dt>Matching ledger receipt</dt>
          <dd>{verified ? ledgerReceipt.id : "Pending"}</dd>
        </div>
      </dl>
      <div aria-live="polite">
        {verified ? (
          <Status kind="verified">
            {ledgerReceipt.invoiceId} · {currency.format(ledgerReceipt.amount)}{" "}
            matches
          </Status>
        ) : (
          <button
            className={styles.evidenceAction}
            type="button"
            onClick={decision === "approved" ? onVerify : onReview}
          >
            {decision === "approved"
              ? "Check example receipt"
              : "Open controller review"}{" "}
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </>
  );
}

function route(point: readonly [number, number]) {
  const [x, y] = point;
  const finish = x < 50 ? 19 : 81;
  const bend = (x + finish) / 2;
  return `M ${x} ${y} C ${bend} ${y}, ${bend} 50, ${finish} 50`;
}

function ArtifactField({
  active,
  animate,
  decision,
  verified,
  adapted,
  surface,
}: {
  active: number;
  animate: boolean;
  decision: Decision;
  verified: boolean;
  adapted: boolean;
  surface: CheckSurface;
}) {
  const highlight = useId();
  const activeStep = steps[active] ?? steps[0];
  const ActiveIcon = activeStep.icon;
  const canReadReceipt = decision === "approved";
  const blocked = active === 5 && !canReadReceipt;
  return (
    <div className={styles.artifacts} aria-hidden="true">
      <div className={styles.scanGrid} />
      <PlatformCanvasField
        activeStep={active}
        animate={animate}
        blocked={blocked}
        verified={verified}
        adapted={adapted}
        surface={surface}
      />
      <svg
        className={styles.routes}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={highlight}>
            <stop stopColor="#a2e8cf" stopOpacity=".9" />
            <stop offset="1" stopColor="#a2e8cf" stopOpacity=".35" />
          </linearGradient>
        </defs>
        {steps.map(({ title, point }, index) => (
          <path
            d={route(point)}
            key={title}
            stroke={active === index ? `url(#${highlight})` : "currentColor"}
            strokeWidth={active === index ? 1.8 : 1}
            vectorEffect="non-scaling-stroke"
            data-blocked={index === 5 && !canReadReceipt}
          />
        ))}
        {animate && !blocked && (
          <path
            key={active}
            className={styles.transfer}
            d={route(activeStep.point)}
            pathLength="1"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      {steps.map(({ icon: Icon, object, point }, index) => (
        <div
          key={object}
          className={styles.artifact}
          data-active={active === index}
          data-held={index === 5 && !canReadReceipt}
          style={{ left: `${point[0]}%`, top: `${point[1]}%` }}
        >
          <Icon size={19} strokeWidth={1.45} />
          <span>{object}</span>
          {verified && index === 5 && <Check size={13} />}
        </div>
      ))}
      <div className={styles.mobileArtifact} data-blocked={blocked}>
        <ActiveIcon size={20} strokeWidth={1.5} />
        <span>{activeStep.object}</span>
        <span
          className={styles.mobileRoute}
          key={active}
          data-transfer={animate && !blocked}
        />
        {blocked ? <LockKeyhole size={15} /> : <ArrowDownRight size={16} />}
      </div>
    </div>
  );
}

export function PlatformJourney() {
  const [active, setActive] = useState(0);
  const [interacted, setInteracted] = useState(false);
  const [adapted, setAdapted] = useState(false);
  const [surface, setSurface] = useState<CheckSurface>("app");
  const [decision, setDecision] = useState<Decision>(null);
  const [verified, setVerified] = useState(false);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const id = useId();
  const shouldFocus = useRef(false);
  const nextStep = steps[active + 1];

  useEffect(() => {
    if (shouldFocus.current) {
      shouldFocus.current = false;
      tabs.current[active]?.focus({ preventScroll: true });
    }
  }, [active]);

  function select(next: number, focus = false) {
    if (next === active && focus)
      tabs.current[next]?.focus({ preventScroll: true });
    shouldFocus.current = focus && next !== active;
    setInteracted(true);
    setActive(next);
  }

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    const nextByKey: Record<string, number> = {
      ArrowRight: (active + 1) % steps.length,
      ArrowLeft: (active + steps.length - 1) % steps.length,
      Home: 0,
      End: steps.length - 1,
    };
    const next = nextByKey[event.key];
    if (next !== undefined) {
      event.preventDefault();
      select(next, true);
    }
  }

  function decide(next: Decision) {
    if (next !== decision) {
      setVerified(false);
      setDecision(next);
    }
  }

  function verify() {
    setVerified(
      decision === "approved" &&
        ledgerReceipt.invoiceId === invoice.id &&
        ledgerReceipt.amount === total,
    );
  }

  return (
    <section className={styles.experience} aria-labelledby="platform-heading">
      <div className={`ed-wrap ${styles.composition}`}>
        <div className={styles.intro}>
          <p className={styles.overline}>Ekarvo Platform</p>
          <h1 id="platform-heading">One record through every handoff.</h1>
          <p>
            Follow a freight exception from the close queue to the ledger. Keep
            the conversation, source documents and approvals attached to the
            work.
          </p>
          <a href="#platform-walkthrough" className={styles.introLink}>
            Follow the invoice <ArrowDown size={17} aria-hidden="true" />
          </a>
        </div>

        <div className={styles.exhibit} id="platform-walkthrough">
          <div className={styles.exhibitHead}>
            <span>Accounts payable · Connected operations field</span>
            <span>Interactive scenario</span>
          </div>
          <div className={styles.atelier}>
            <ArtifactField
              active={active}
              animate={interacted}
              decision={decision}
              verified={verified}
              adapted={adapted}
              surface={surface}
            />
            <div className={styles.record}>
              <div className={styles.recordHead}>
                <span>
                  <ReceiptText size={16} aria-hidden="true" /> {invoice.id}
                </span>
                <span data-verified={verified}>
                  {verified ? "Receipt matched" : "Freight exception"}
                </span>
              </div>
              <div
                className={styles.workSurface}
                key={active}
                role="tabpanel"
                id={`${id}-panel`}
                aria-labelledby={`${id}-tab-${active}`}
                tabIndex={0}
              >
                {active === 0 && (
                  <Queue onOpenInvoice={() => select(1, true)} />
                )}
                {active === 1 && <Invoice />}
                {active === 2 && (
                  <Call adapted={adapted} onAdapt={setAdapted} />
                )}
                {active === 3 && (
                  <PurchaseCheck surface={surface} onSurface={setSurface} />
                )}
                {active === 4 && (
                  <Review decision={decision} onDecision={decide} />
                )}
                {active === 5 && (
                  <Evidence
                    decision={decision}
                    verified={verified}
                    onVerify={verify}
                    onReview={() => select(4, true)}
                  />
                )}
              </div>
            </div>
          </div>
          <div className={styles.timeline}>
            <div role="tablist" aria-label="Invoice walkthrough">
              {steps.map(({ title, icon: Icon }, index) => (
                <button
                  key={title}
                  ref={(element) => {
                    tabs.current[index] = element;
                  }}
                  id={`${id}-tab-${index}`}
                  role="tab"
                  type="button"
                  aria-selected={index === active}
                  aria-controls={`${id}-panel`}
                  tabIndex={index === active ? 0 : -1}
                  onClick={() => select(index)}
                  onKeyDown={onTabKey}
                >
                  <Icon size={16} strokeWidth={1.65} aria-hidden="true" />{" "}
                  {title}
                </button>
              ))}
            </div>
            <button
              className={styles.next}
              type="button"
              aria-label={
                nextStep ? `Next: ${nextStep.title}` : "Restart walkthrough"
              }
              onClick={() => {
                if (!nextStep) {
                  setAdapted(false);
                  setSurface("app");
                  setDecision(null);
                  setVerified(false);
                }
                select((active + 1) % steps.length, true);
              }}
            >
              {nextStep ? (
                <ArrowRight size={19} aria-hidden="true" />
              ) : (
                <ArrowDownRight size={19} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

const voiceSamples = [
  {
    id: "carrier",
    label: "Bengaluru carrier · Freight reroute",
    region: "Kannada-inflected English · Warehouse dispatch",
    raw: "Sir, three nine nine zero extra came on five one eight two because hosur highway closed, lorry went via sarjapur.",
    normalized:
      "Invoice INV-5182 includes ₹3,990 freight surcharge due to Hosur highway reroute via Sarjapur.",
    entities: [
      ["Invoice", "INV-5182"],
      ["Freight charge", "₹3,990 (2.8%)"],
      ["Reason code", "ROUTE_DIVERSION"],
      ["Policy gate", "Above 2.0% ceiling -> Controller review"],
    ],
    waveform: [24, 52, 38, 78, 64, 42, 85, 54, 32, 68, 74, 40, 58, 30, 48, 22],
  },
  {
    id: "payer",
    label: "Chennai payer desk · Denial status",
    region: "Tamil-inflected English · Payer IVR + agent",
    raw: "Claim two zero one seven is pending only for prior auth sheet, once uploaded before five pm today it will clear.",
    normalized:
      "Claim CLM-2017 is held for missing prior authorization attachment. Clearinghouse cutoff: 17:00 IST today.",
    entities: [
      ["Claim ID", "CLM-2017"],
      ["Hold reason", "PRIOR_AUTH_MISSING"],
      ["Filing window", "17:00 IST today"],
      ["Policy gate", "Priority triage -> RCM specialist"],
    ],
    waveform: [30, 44, 72, 58, 46, 82, 62, 36, 70, 88, 52, 40, 64, 48, 34, 26],
  },
  {
    id: "supplier",
    label: "Pune supplier · Tax code variance",
    region: "Marathi-inflected English · AP vendor desk",
    raw: "HSN code on line four was typed old one by mistake, PO two one eight one has updated nine nine six five.",
    normalized:
      "Purchase order PO-2181 specifies HSN 9965 on line 4; supplier invoice carried legacy HSN code.",
    entities: [
      ["Purchase order", "PO-2181"],
      ["Corrected HSN", "9965 (Freight services)"],
      ["Discrepancy", "Line 4 tax code mismatch"],
      ["Policy gate", "Hold posting -> Request credit/amendment"],
    ],
    waveform: [20, 60, 48, 66, 84, 50, 38, 74, 60, 44, 76, 56, 42, 62, 30, 24],
  },
] as const;

const capabilityPillars = [
  {
    id: "documents",
    label: "Document intelligence",
    icon: ScanLine,
    headline: "Line-level extraction anchored to the source document.",
    summary:
      "Every extracted figure stays linked to its PDF row, bounding coordinates, and purchase order reference so reviewers verify facts in one click.",
    fields: [
      { key: "Document", value: "INV-5182 (Tax Invoice)", source: "Header · p.1", state: "verified" },
      { key: "Item subtotal", value: "₹1,42,500", source: "Line 1-3 · p.1", state: "verified" },
      { key: "Freight surcharge", value: "₹3,990 (2.8%)", source: "Line 4 · p.1", state: "flagged" },
      { key: "PO reference", value: "PO-2181 (2.0% cap)", source: "Footer · p.1", state: "verified" },
    ],
  },
  {
    id: "expertise",
    label: "Reusable expertise",
    icon: BookOpenCheck,
    headline: "Capture specialist judgment once. Apply it across every queue.",
    summary:
      "Approved operating rules sit beside the transaction instead of living only in senior reviewers' heads or static wikis.",
    fields: [
      { key: "Rule ID", value: "AP-FREIGHT-02 · v4.1", source: "Owner: Finance Controller", state: "verified" },
      { key: "Deterministic check", value: "Freight <= 2.0% of base", source: "Auto-clear with receipt", state: "verified" },
      { key: "Escalation trigger", value: "2.0% < Freight <= 5.0%", source: "Route with call transcript", state: "flagged" },
      { key: "Reuse footprint", value: "Applied across 4 AP hubs", source: "118 / 120 cleared pre-cutoff", state: "verified" },
    ],
  },
  {
    id: "governance",
    label: "Application & API governance",
    icon: ShieldCheck,
    headline: "Least-privilege execution across desktop UIs and APIs.",
    summary:
      "Whether reading an enterprise portal or posting via REST API, Ekarvo enforces scoped credentials, dry-run checks, and destination receipt verification.",
    fields: [
      { key: "Credential scope", value: "Read PO · Draft voucher only", source: "No direct ledger write", state: "verified" },
      { key: "Desktop assist", value: "Masked PII fields · Guided step", source: "Operator confirms submit", state: "verified" },
      { key: "API idempotency", value: "Key: ekarvo-inv-5182-v1", source: "Blocks duplicate posting", state: "verified" },
      { key: "Close condition", value: "Destination receipt AP-0742", source: "Required before done", state: "flagged" },
    ],
  },
] as const;

export function PlatformTechnologyExplorer() {
  const [voiceIndex, setVoiceIndex] = useState(0);
  const [adaptationOn, setAdaptationOn] = useState(true);
  const [pillarIndex, setPillarIndex] = useState(0);
  const [execSurface, setExecSurface] = useState<"ui" | "api">("api");

  const sample = voiceSamples[voiceIndex] ?? voiceSamples[0];
  const pillar = capabilityPillars[pillarIndex] ?? capabilityPillars[0];

  return (
    <section
      className={`ed-wrap ${styles.techMatrix}`}
      aria-labelledby="tech-environment-heading"
    >
      <div className={styles.techHeader}>
        <div>
          <p className={styles.overline}>Connected technology environment</p>
          <h2 id="tech-environment-heading">
            Built around real operational objects, not isolated models.
          </h2>
        </div>
        <p className={styles.techLead}>
          Explore how Voice AI, document intelligence, reusable rules and
          governed application access share one accountable record.
        </p>
      </div>

      <div className={styles.techGrid}>
        <article
          className={styles.voiceCard}
          aria-labelledby="voice-adaptation-heading"
        >
          <div className={styles.cardTop}>
            <div>
              <p className={styles.cardTag}>
                <AudioLines size={15} aria-hidden="true" /> Voice AI &amp; Accent
                Adaptation
              </p>
              <h3 id="voice-adaptation-heading">
                Turn regional call nuance into auditable case context.
              </h3>
            </div>
            <label className={styles.adaptToggle}>
              <input
                type="checkbox"
                checked={adaptationOn}
                onChange={(e) => setAdaptationOn(e.currentTarget.checked)}
              />
              <span>Clarity &amp; entity normalization</span>
            </label>
          </div>

          <div
            className={styles.sampleTabs}
            role="group"
            aria-label="Select voice conversation sample"
          >
            {voiceSamples.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={voiceIndex === idx}
                onClick={() => setVoiceIndex(idx)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className={styles.waveformStrip} aria-hidden="true">
            <span>{sample.region}</span>
            <div className={styles.waveBars}>
              {sample.waveform.map((height, idx) => (
                <i
                  key={idx}
                  data-adapted={adaptationOn}
                  style={{
                    height: `${adaptationOn ? Math.max(20, Math.round(height * 0.78)) : height}%`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className={styles.voiceColumns}>
            <div className={styles.voicePane}>
              <span className={styles.paneLabel}>Original utterance (retained)</span>
              <p>“{sample.raw}”</p>
            </div>
            <div
              className={styles.voicePane}
              data-highlighted={adaptationOn}
            >
              <span className={styles.paneLabel}>
                <Sparkles size={13} aria-hidden="true" />{" "}
                {adaptationOn
                  ? "Normalized intent for operator"
                  : "Normalization paused — raw stream only"}
              </span>
              <p>
                {adaptationOn
                  ? sample.normalized
                  : "Enable clarity normalization to resolve spoken numerals, regional phrasing and entity IDs."}
              </p>
            </div>
          </div>

          <dl className={styles.entityGrid}>
            {sample.entities.map(([label, val]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{adaptationOn ? val : "Pending normalization"}</dd>
              </div>
            ))}
          </dl>
        </article>

        <article
          className={styles.pillarCard}
          aria-labelledby="capability-pillars-heading"
        >
          <div className={styles.cardTop}>
            <div>
              <p className={styles.cardTag}>
                <Layers size={15} aria-hidden="true" /> Execution &amp; Expertise
                Matrix
              </p>
              <h3 id="capability-pillars-heading">{pillar.headline}</h3>
            </div>
          </div>

          <div
            className={styles.pillarTabs}
            role="tablist"
            aria-label="Platform capabilities"
          >
            {capabilityPillars.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={pillarIndex === idx}
                  onClick={() => setPillarIndex(idx)}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <p className={styles.pillarSummary}>{pillar.summary}</p>

          {pillar.id === "governance" && (
            <div
              className={styles.execToggle}
              role="group"
              aria-label="Execution channel inspection"
            >
              <button
                type="button"
                aria-pressed={execSurface === "ui"}
                onClick={() => setExecSurface("ui")}
              >
                <Monitor size={14} aria-hidden="true" /> Desktop UI assist
              </button>
              <button
                type="button"
                aria-pressed={execSurface === "api"}
                onClick={() => setExecSurface("api")}
              >
                <Braces size={14} aria-hidden="true" /> Signed API payload
              </button>
            </div>
          )}

          <dl className={styles.fieldTable}>
            {pillar.fields.map((field) => (
              <div key={field.key} data-state={field.state}>
                <dt>{field.key}</dt>
                <dd>
                  <strong>
                    {pillar.id === "governance" &&
                    field.key === "API idempotency" &&
                    execSurface === "ui"
                      ? "Screen state hash · dom-inv-5182"
                      : field.value}
                  </strong>
                  <span>{field.source}</span>
                </dd>
              </div>
            ))}
          </dl>
        </article>
      </div>
    </section>
  );
}

