"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Check,
  CirclePause,
  ClipboardCheck,
  CodeXml,
  FileText,
  Layers3,
  Monitor,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import styles from "./products-story.module.css";

const stages = [
  {
    label: "Find the constraint",
    title: "200 invoices short",
    summary:
      "Next week’s request raises demand to 1,200 invoices. The current plan can handle 1,000.",
  },
  {
    label: "Build the plan",
    title: "1,200 invoices planned",
    summary:
      "Qualified staff can cover 120 more invoices. The remaining 80 are eligible for matching, subject to approval.",
  },
  {
    label: "Verify the work",
    title: "1 invoice held for review",
    summary:
      "On invoice INV-4082, the ₹48,000 base amount matches the purchase order. A ₹500 freight line needs approval.",
  },
] as const;

function moveFocus(
  event: KeyboardEvent<HTMLButtonElement>,
  index: number,
  length: number,
  select: (value: number) => void,
) {
  const target =
    event.key === "ArrowRight"
      ? (index + 1) % length
      : event.key === "ArrowLeft"
        ? (index - 1 + length) % length
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? length - 1
            : null;
  if (target === null) return;
  event.preventDefault();
  const buttons =
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
      "button",
    );
  select(target);
  buttons?.[target]?.focus();
}

function Rails({ active }: { active: boolean }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 1200 540"
      preserveAspectRatio="none"
      className={styles.rails}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="8%" x2="90%" y2="88%">
          <stop stopColor="#408a78" stopOpacity="0" />
          <stop offset=".58" stopColor="#81c7a3" stopOpacity=".7" />
          <stop offset=".82" stopColor="#ebe8b1" stopOpacity=".8" />
          <stop offset="1" stopColor="#408a78" stopOpacity="0" />
        </linearGradient>
      </defs>
      {Array.from({ length: 19 }, (_, index) => (
        <path
          key={index}
          d={`M -95 ${465 + index * 10} C 260 ${610 - index * 7} 555 ${500 - index * 5} 748 ${364 - index * 2} S 1110 ${276 - index * 4} 1260 ${71 + index * 5}`}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={index === 9 ? 1.9 : 0.65}
          opacity={index === 9 && active ? 1 : 0.45}
        />
      ))}
      <path
        d="M 505 354 C 559 354 560 403 609 403 S 677 350 735 350 L 895 350"
        fill="none"
        stroke="#a5eac0"
        strokeWidth="2"
        className={active ? styles.liveRoute : styles.route}
      />
    </svg>
  );
}

export function ProductsHero() {
  const [step, setStep] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const horizon = useTransform(scrollYProgress, [0, 1], [0, 65]);
  const stage = stages[step]!;
  const tabId = useId();
  return (
    <section
      className={styles.hero}
      aria-labelledby="products-hero-heading"
      ref={heroRef}
    >
      <motion.div
        aria-hidden="true"
        className={styles.horizon}
        style={{ y: prefersReducedMotion ? 0 : horizon }}
      />
      <div className="ed-wrap">
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}>Ekarvo products</p>
            <h1 id="products-hero-heading">
              Scale delivery, <br />
              not just headcount.
            </h1>
          </div>
          <div className={styles.introAside}>
            <p>
              Plan what your operation can deliver. Put approved work in motion.
              See the evidence behind the result.
            </p>
            <div className={styles.heroActions}>
              <Link className={styles.heroDemo} href="/landing/contact">
                Request a private demo{" "}
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <a className={styles.heroLink} href="#products-conversation">
                Hear the decision <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <div
          className={styles.stageNav}
          role="tablist"
          aria-label="Explore the invoice scenario"
        >
          {stages.map(({ label }, index) => (
            <button
              key={label}
              type="button"
              role="tab"
              id={`${tabId}-tab-${index}`}
              aria-controls={`${tabId}-panel`}
              aria-selected={step === index}
              tabIndex={step === index ? 0 : -1}
              onClick={() => setStep(index)}
              onKeyDown={(event) =>
                moveFocus(event, index, stages.length, setStep)
              }
            >
              <span aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id={`${tabId}-panel`}
          aria-labelledby={`${tabId}-tab-${step}`}
          className={styles.composition}
          data-step={step}
        >
          <Rails active={step > 0 && !prefersReducedMotion} />
          <div className={styles.pulseWindow}>
            <div className={styles.windowTop}>
              <div>
                <Activity size={17} aria-hidden="true" /> <strong>Pulse</strong>
              </div>
              <span>Capacity planning</span>
            </div>
            <div className={styles.pulseBody}>
              <span className={styles.label}>Accounts payable / next week</span>
              <h2>Can we take 200 more invoices?</h2>
              <div className={styles.gaugeLegend}>
                <span>1,000 existing capacity</span>
                <span>1,200 demand</span>
              </div>
              <div className={styles.gauge} aria-hidden="true">
                <span />
                <span data-present={step > 0} />
                <span data-present={step > 0} />
              </div>
              <div className={styles.amounts}>
                <span>
                  <strong>1,000</strong> Existing capacity
                </span>
                <span>
                  <strong>+120</strong> Qualified staffing
                </span>
                <span>
                  <strong>+80</strong> Eligible for matching
                </span>
              </div>
              <Link
                href="/landing/products/operations-os"
                className={styles.productLink}
              >
                Explore Ekarvo Pulse{" "}
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className={styles.handoff} aria-hidden="true">
            <Layers3 size={21} />
          </div>
          <div className={styles.driveWindow}>
            <div className={styles.windowTop}>
              <div>
                <Layers3 size={17} aria-hidden="true" /> <strong>Drive</strong>
              </div>
              <span>Invoice reconciliation</span>
            </div>
            <div className={styles.driveBody}>
              <div className={styles.invoiceHeading}>
                <FileText size={24} aria-hidden="true" />
                <div>
                  <strong>Invoice INV-4082</strong>
                  <span>Northstar Logistics · PO-8841</span>
                </div>
              </div>
              <dl className={styles.invoiceRows}>
                <div>
                  <dt>Approved base amount</dt>
                  <dd>
                    ₹48,000 <Check size={15} aria-label="matched" />
                  </dd>
                </div>
                <div data-warn={step === 2}>
                  <dt>Unlisted freight</dt>
                  <dd>
                    ₹500 <CirclePause size={15} aria-label="review required" />
                  </dd>
                </div>
                <div>
                  <dt>Invoice total</dt>
                  <dd>₹48,500</dd>
                </div>
              </dl>
              <Link
                href="/landing/products/autonomous-execution"
                className={styles.productLink}
              >
                Explore Ekarvo Drive{" "}
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <motion.div
            key={step}
            className={styles.receipt}
            initial={prefersReducedMotion ? false : { opacity: 0.45, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24 }}
          >
            {step === 2 ? (
              <CirclePause size={17} aria-hidden="true" />
            ) : (
              <Activity size={17} aria-hidden="true" />
            )}
            <div>
              <strong>{stage.title}</strong>
              <p>{stage.summary}</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

const surfaces = [
  {
    name: "Applications",
    icon: Monitor,
    object: "Purchase ledger",
    detail: "Find the authorizing record.",
    status: "PO located",
    footer: "The purchase order is the source for authorized charges.",
  },
  {
    name: "Documents",
    icon: FileText,
    object: "Tax invoice",
    detail: "Compare the invoice with its purchase order.",
    status: "Freight identified",
    footer: "The ₹500 freight charge appears only on the invoice.",
  },
  {
    name: "APIs",
    icon: CodeXml,
    object: "Ledger validation",
    detail: "Check matched fields against the posting rules.",
    status: "Review required",
    footer: "The reconciliation returns a hold status until review.",
  },
  {
    name: "Voice AI",
    icon: AudioLines,
    object: "Supplier call",
    detail: "Clarify what created the additional charge.",
    status: "Context captured",
    footer: "Supplier context can accompany the approval request.",
  },
  {
    name: "Employee assistance",
    icon: UsersRound,
    object: "Controller review",
    detail: "Bring the business rule and evidence to the reviewer.",
    status: "Decision pending",
    footer: "Only an authorized reviewer can clear the posting hold.",
  },
] as const;

function SurfaceArtifact({ selected }: { selected: number }) {
  if (selected === 0)
    return (
      <div className={styles.ledger}>
        <div>
          <span>Purchase order</span>
          <strong>PO-8841</strong>
        </div>
        <div>
          <span>Supplier</span>
          <strong>Northstar Logistics</strong>
        </div>
        <div>
          <span>Approved amount</span>
          <strong>₹48,000</strong>
        </div>
        <div>
          <span>Freight line</span>
          <strong>—</strong>
        </div>
      </div>
    );
  if (selected === 1)
    return (
      <div className={styles.document}>
        <FileText size={28} aria-hidden="true" />
        <span className={styles.label}>Northstar Logistics</span>
        <strong>Invoice INV-4082</strong>
        <div>
          <span>Original charge</span>
          <b>₹48,000</b>
        </div>
        <div>
          <span>Freight surcharge</span>
          <b>₹500</b>
        </div>
        <div>
          <span>Total</span>
          <b>₹48,500</b>
        </div>
      </div>
    );
  if (selected === 2)
    return (
      <div className={styles.code}>
        <span>Reconciliation response</span>
        <code>
          {"{"}
          <br />
          &nbsp; <i>invoice</i>: <em>"INV-4082"</em>,<br />
          &nbsp; <i>base_amount_matched</i>: <em>true</em>,<br />
          &nbsp; <i>unlisted_freight_inr</i>: <em>500</em>,<br />
          &nbsp; <i>posting_status</i>: <em>"HELD"</em>
          <br />
          {"}"}
        </code>
      </div>
    );
  if (selected === 3)
    return (
      <div className={styles.dialogue}>
        <div>
          <AudioLines size={24} aria-hidden="true" />
          <span>Call transcript excerpt · Example</span>
        </div>
        <p>
          <b>Accounts payable</b> “Can you explain the ₹500 on the freight
          line?”
        </p>
        <p>
          <b>Supplier</b> “It was an expedited shipment. I can send the
          receipt.”
        </p>
      </div>
    );
  return (
    <div className={styles.humanReview}>
      <span>
        <ShieldCheck size={22} aria-hidden="true" /> Posting permissions
      </span>
      <strong>Review ₹500 in unlisted freight</strong>
      <p>
        Rule applied: an invoice with an unlisted charge stays on hold until an
        authorized reviewer records a decision.
      </p>
      <div>
        <ClipboardCheck size={17} aria-hidden="true" /> Invoice and purchase
        order attached
      </div>
    </div>
  );
}

export function ProductsSurfaces() {
  const [selected, setSelected] = useState(0);
  const active = surfaces[selected]!;
  const prefersReducedMotion = useReducedMotion();
  const id = useId();
  return (
    <section
      className={styles.surfaces}
      aria-labelledby="products-surfaces-heading"
    >
      <div className="ed-wrap">
        <header className={styles.surfaceHeadline}>
          <h2 id="products-surfaces-heading">
            Follow one invoice
            <br />
            across five surfaces.
          </h2>
          <p>
            The purchase order, document and supplier conversation carry
            different pieces of evidence. Follow each one to the approval
            boundary.
          </p>
        </header>
        <div className={styles.surfaceBoard}>
          <div
            className={styles.surfaceNav}
            role="tablist"
            aria-label="Invoice operating surfaces"
          >
            {surfaces.map(({ name, icon: Icon }, index) => (
              <button
                key={name}
                type="button"
                role="tab"
                id={`${id}-tab-${index}`}
                aria-controls={`${id}-panel`}
                aria-selected={selected === index}
                tabIndex={selected === index ? 0 : -1}
                onClick={() => setSelected(index)}
                onKeyDown={(event) =>
                  moveFocus(event, index, surfaces.length, setSelected)
                }
              >
                <Icon size={19} aria-hidden="true" />
                <span>{name}</span>
                {selected === index && (
                  <motion.span
                    className={styles.activeIndicator}
                    layoutId={
                      prefersReducedMotion
                        ? undefined
                        : "product-surface-active"
                    }
                  />
                )}
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            id={`${id}-panel`}
            aria-labelledby={`${id}-tab-${selected}`}
            className={styles.surfaceContent}
          >
            <motion.div
              key={selected}
              className={styles.artifactFrame}
              initial={prefersReducedMotion ? false : { opacity: 0.6, x: 9 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.24 }}
            >
              <span>{active.object}</span>
              <SurfaceArtifact selected={selected} />
            </motion.div>
            <div className={styles.surfaceReceipt}>
              <span className={styles.label}>Invoice INV-4082</span>
              <h3>{active.detail}</h3>
              <p>{active.footer}</p>
              <div>
                <active.icon size={15} aria-hidden="true" /> {active.status}
              </div>
              {selected < surfaces.length - 1 && (
                <button type="button" onClick={() => setSelected(selected + 1)}>
                  Next · {surfaces[selected + 1]!.name}{" "}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
