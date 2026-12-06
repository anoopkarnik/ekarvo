"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowDown,
  ArrowUpRight,
  CircleCheck,
  FileText,
  LockKeyhole,
} from "lucide-react";
import styles from "./product-case.module.css";

const capacityPlans = [
  {
    name: "Current plan",
    staff: 0,
    automation: 0,
    explanation:
      "The current team can process 1,000 invoices. That leaves 200 invoices beyond the plan.",
  },
  {
    name: "Move qualified staff",
    staff: 120,
    automation: 0,
    explanation:
      "Transfer qualified time only after confirming that the source queue can meet its commitment.",
  },
  {
    name: "Add eligible work",
    staff: 120,
    automation: 80,
    explanation:
      "The remaining 80 invoices qualify for matching under approved rules. Coverage depends on staffing and rule approval.",
  },
] as const;

export function PulseCaseHero() {
  const [selected, setSelected] = useState(0);
  const demand = 1200;
  const existing = 1000;
  const plan = capacityPlans[selected]!;
  const planned = existing + plan.staff + plan.automation;
  const gap = demand - planned;

  return (
    <section className={styles.pulse} aria-labelledby="case-pulse-title">
      <div className={`ed-wrap ${styles.container}`}>
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}>Ekarvo Pulse</p>
            <h1 id="case-pulse-title">
              Run the operation with the whole picture.
            </h1>
          </div>
          <div>
            <p>
              See if you can take on more work before you commit. Plan around
              qualified people, work due and the cost of delivering it.
            </p>
            <div className={styles.links}>
            <Link href="/sign-in" className="ed-btn">
                Open Pulse <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <a href="#capabilities-carousel" className="ed-link">
                Explore the suites <ArrowDown size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
        <div className={styles.window}>
          <header className={styles.barTitle}>
            <Activity size={19} aria-hidden="true" />
            <strong>Pulse</strong>
            <span>Accounts payable / Next week</span>
          </header>
          <div className={styles.body}>
            <div className={styles.prompt}>
              <h2>Can we take 200 more invoices?</h2>
              <p>
                Compare the planned coverage against the 1,200-invoice
                commitment.
              </p>
            </div>
            <div className={styles.capacityGrid}>
              <div className={styles.chart}>
                <div className={styles.chartLabels}>
                  <span>Planned capacity</span>
                  <span>1,200 invoices due</span>
                </div>
                <div
                  role="img"
                  aria-label={`Demand versus qualified capacity: ${planned} planned of ${demand} invoices`}
                  className={styles.chartTrack}
                >
                  <span style={{ width: `${(existing / demand) * 100}%` }} />
                  <span style={{ width: `${(plan.staff / demand) * 100}%` }} />
                  <span
                    style={{ width: `${(plan.automation / demand) * 100}%` }}
                  />
                </div>
                <dl className={styles.legend}>
                  <div>
                    <dt>Existing capacity</dt>
                    <dd>1,000</dd>
                  </div>
                  <div>
                    <dt>Qualified staffing</dt>
                    <dd>{plan.staff}</dd>
                  </div>
                  <div>
                    <dt>Rule-eligible work</dt>
                    <dd>{plan.automation}</dd>
                  </div>
                </dl>
              </div>
              <div className={styles.options}>
                <div role="group" aria-label="Change capacity plan">
                  {capacityPlans.map(({ name }, index) => (
                    <button
                      type="button"
                      key={name}
                      aria-pressed={selected === index}
                      onClick={() => setSelected(index)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div aria-live="polite" className={styles.consequence}>
                  <strong>
                    {gap ? `${gap} invoices short` : "1,200 invoices planned"}
                  </strong>
                  <p>{plan.explanation}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <details className={styles.sourceView}>
          <summary>View the Pulse Decision Lab workspace</summary>
          <Image
            src="/images/public-products/pulse-decision.webp"
            alt="Pulse Decision Lab showing the current plan, available workforce capacity and the delivery gap"
            width={1137}
            height={978}
            sizes="(max-width: 760px) 90vw, 680px"
          />
        </details>
      </div>
    </section>
  );
}

const reviewStates = [
  {
    name: "Read invoice",
    headline: "Identify the source fields",
    detail:
      "Invoice INV-4082 lists Northstar Logistics, PO-8841 and two separate charges.",
  },
  {
    name: "Match purchase order",
    headline: "The ₹48,000 base amount matches",
    detail:
      "The supplier and purchase-order amount agree. PO-8841 contains no freight line.",
  },
  {
    name: "Review unlisted freight",
    headline: "₹500 requires approval",
    detail:
      "The purchase order does not authorize this line. Posting remains on hold until the controller records a decision.",
  },
] as const;

export function DriveCaseHero() {
  const [stage, setStage] = useState(2);
  const state = reviewStates[stage]!;

  return (
    <section className={styles.drive} aria-labelledby="case-drive-title">
      <div className={`ed-wrap ${styles.container} ${styles.driveLayout}`}>
        <div className={styles.driveIntro}>
          <p className={styles.eyebrow}>Ekarvo Drive</p>
          <h1 id="case-drive-title">
            Turn enterprise expertise into execution.
          </h1>
          <p>
            Apply the approved procedure to real work objects. Show the source,
            stop at each approval boundary and verify the result against
            evidence.
          </p>
          <a href="#capture" className="ed-btn">
            Explore Drive <ArrowDown size={17} aria-hidden="true" />
          </a>
        </div>
        <div className={styles.window}>
          <header className={styles.barTitle}>
            <FileText size={19} aria-hidden="true" />
            <strong>Drive</strong>
            <span>{stage === 2 ? "Approval required" : "Invoice reconciliation example"}</span>
          </header>
          <div className={styles.body}>
            <div className={styles.driveWork}>
              <div className={styles.invoice}>
                <span className={styles.eyebrow}>Invoice</span>
                <strong>INV-4082</strong>
                <span>Northstar Logistics · PO-8841</span>
                <dl>
                  <div>
                    <dt>Transport</dt>
                    <dd>₹48,000</dd>
                  </div>
                  <div data-freight>
                    <dt>Freight</dt>
                    <dd>₹500</dd>
                  </div>
                  <div>
                    <dt>Total</dt>
                    <dd>₹48,500</dd>
                  </div>
                </dl>
              </div>
              <div className={styles.decision} aria-live="polite">
                {stage === 2 ? (
                  <LockKeyhole aria-hidden="true" />
                ) : (
                  <CircleCheck aria-hidden="true" />
                )}
                <h2>{state.headline}</h2>
                <p>{state.detail}</p>
                <a className="ed-link" href="#capture">
                  Trace the procedure <ArrowDown size={16} aria-hidden="true" />
                </a>
              </div>
            </div>
            <div
              className={styles.stages}
              role="group"
              aria-label="Invoice processing stages"
            >
              {reviewStates.map(({ name }, index) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={stage === index}
                  onClick={() => setStage(index)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
