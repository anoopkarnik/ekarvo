import React from "react";
import { ArrowUpRight } from "lucide-react";
import { createSeoMetadata } from "@/lib/seo";
import { MarketingShell } from "@/components/landing/ekarvo/marketing/MarketingShell";
import { Disclosure } from "@/components/landing/ekarvo/marketing/Disclosure";
import { Icon } from "@/components/landing/ekarvo/marketing/Icon";
import { MarketingCTA } from "@/components/landing/ekarvo/marketing/primitives";
import { SpatialScene } from "@/components/landing/ekarvo/marketing/SpatialScene";
import { CapabilityAtlas } from "@/components/landing/ekarvo/marketing/CapabilityAtlas";
import { DecisionProof } from "@/components/landing/ekarvo/marketing/DecisionProof";
import { PulseCanvas } from "@/app/(auth)/sign-in/PulseCanvas";
import { PULSE_SEVEN_PILLARS } from "@/lib/ekarvo/capabilities";
import "../../marketing-interactions.css";
import "./pulse-product.css";

const title = "Ekarvo Pulse — Ekarvo";
const seo = createSeoMetadata({
  title,
  description:
    "Ekarvo Pulse. A connected operating picture for enterprise operations, from demand and capacity to quality and economics.",
  pathname: "/landing/products/operations-os",
});
export const metadata = {
  ...seo,
  title,
  openGraph: { ...seo.openGraph, title },
  twitter: { ...seo.twitter, title },
};

export default function PulsePage() {
  return (
    <MarketingShell active="Products">
      <div className="pulse-product-page">
        <section className="operations-landing">
          <div className="pulse-hero-ambient" aria-hidden="true">
            <PulseCanvas />
          </div>
          <div className="container product-editorial-title">
            <p className="product-category">
              EKARVO PULSE · LIVE OPERATING INTELLIGENCE
            </p>
            <h1>See the whole operation.</h1>
            <div className="product-editorial-summary">
              <p>
                Spot queue backlog before cutoff slips. Reallocate qualified
                people, factor leave and overtime, and verify the actual outcome.
              </p>
              <div className="actions">
                <a
                  className="button"
                  href="/landing/contact?product=operations-os"
                >
                  Request private walkthrough <Icon icon={ArrowUpRight} />
                </a>
                <a className="button secondary" href="/landing/demo#operations">
                  Try the capacity simulation <Icon icon={ArrowUpRight} />
                </a>
                <a className="product-link" href="/sign-in">
                  Sign in to workspace <Icon icon={ArrowUpRight} />
                </a>
              </div>
            </div>
          </div>
          <SpatialScene
            mode="operations"
            eager
            label="Demand, capacity, quality and cost connected across one live operational desk."
          />
        </section>

        <nav
          className="product-anchor-nav glass glass-1 reveal-up"
          aria-label="Ekarvo Pulse page sections"
        >
          <div className="container">
            <a href="#seven-pillars">Seven pillars</a>
            <a href="#workflow-example">Operating loop</a>
            <a href="#role-desks">Role desks</a>
            <a href="#capabilities">Capabilities</a>
            <a href="#how-it-connects">Shared foundation</a>
          </div>
        </nav>

        <section className="marketing-section container reveal-up">
          <p className="company-statement reveal-up">
            Every shift change moves staffing, quality and margin together.{" "}
            <em>Pulse keeps one live record across all four.</em>
          </p>
        </section>

        <section
          className="marketing-section container reveal-stagger"
          id="seven-pillars"
        >
          <div className="marketing-heading">
            <div>
              <p className="product-category">SEVEN CAPABILITY PILLARS</p>
              <h2>Enterprise operating intelligence from forecast to close.</h2>
            </div>
            <p>
              Structured around seven operational disciplines. Detailed internal
              models and role workflows are shared during private evaluations.
            </p>
          </div>
          <div className="principles-grid reveal-stagger">
            {PULSE_SEVEN_PILLARS.map((item) => (
              <article
                key={item.pillar}
                className="glass glass-2 micro-lift reveal-up"
              >
                <p className="product-category">{item.label.toUpperCase()}</p>
                <h3>{item.headline}</h3>
                <p>{item.outcomeSummary}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="example-section" id="workflow-example">
          <div className="container example-layout reveal-stagger">
            <div className="example-copy reveal-up">
              <p className="product-category reveal-fade">
                THE OPERATING DECISION
              </p>
              <h2 className="reveal-up">
                Capacity is short. Which response holds the commitment?
              </h2>
              <p className="reveal-up">
                When incoming cases exceed staffed hours, planners need real
                numbers: active qualifications, approved leave overlap, overtime
                cost and what the donor queue loses before approving a move.
              </p>
              <p className="reveal-up">
                Ekarvo Pulse connects those signals across four role-based
                operating desks. Leadership approves the move, Operations adjusts
                queues and leave, and Outcome Reviewers verify closed results.
              </p>
              <a
                className="product-link micro-press reveal-up"
                href="/landing/contact?product=operations-os"
              >
                Discuss an operating decision <Icon icon={ArrowUpRight} />
              </a>
            </div>
            <div
              className="example-panel glass glass-3 reveal-up"
              aria-label="Capacity decision workflow"
            >
              <p className="example-kicker reveal-fade">
                SIGNAL → DECISION → PROOF
              </p>
              <ol className="example-flow reveal-stagger">
                <li className="reveal-up">
                  <span>SIGNAL</span>
                  <strong>Live intake, staffing and approved leave.</strong>
                  <p>
                    Measure net productive hours per queue without double-counting
                    overlapping absences.
                  </p>
                </li>
                <li className="reveal-up">
                  <span>DECISION</span>
                  <strong>Qualified transfer vs. scoped overtime.</strong>
                  <p>
                    Compare dollar contribution, SLA headroom and donor impact
                    before dispatching a shift change.
                  </p>
                </li>
                <li className="reveal-up">
                  <span>VERIFICATION</span>
                  <strong>Independent close and outcome attestation.</strong>
                  <p>
                    Financial postings and outcome verification stay separated by
                    role grant so forecasts meet real ledger numbers.
                  </p>
                </li>
              </ol>
            </div>
          </div>
        </section>

        <section
          className="marketing-section quiet-section reveal-stagger"
          id="role-desks"
        >
          <div className="container">
            <div className="marketing-heading">
              <div>
                <p className="product-category">LIVE ROLE-CONNECTED DESKS</p>
                <h2>Four desks. One ledger.</h2>
              </div>
              <p>
                Every user signs in to a scoped workspace built around their
                actual authority — with separation between operational decisions,
                controller close and independent verification.
              </p>
            </div>
            <div className="principles-grid reveal-stagger">
              <article className="glass glass-2 micro-lift reveal-up">
                <p className="product-category">LEADERSHIP & GOVERNANCE</p>
                <h3>Portfolio, Margin & Independent Review</h3>
                <p>
                  Compare account risk windows, model cross-queue tradeoffs,
                  attest closed periods as Finance Controller, and verify results
                  independently.
                </p>
              </article>
              <article className="glass glass-2 micro-lift reveal-up">
                <p className="product-category">OPERATIONS LEAD</p>
                <h3>Queue Targets, Leave & Intraday Shifts</h3>
                <p>
                  Set queue-level throughput targets, apply single or multi-day
                  leave with live capacity updates, and reallocate qualified
                  operators before cutoffs breach.
                </p>
              </article>
              <article className="glass glass-2 micro-lift reveal-up">
                <p className="product-category">SENIOR & OPERATOR</p>
                <h3>Batch Dispatch, QA & Coaching Loop</h3>
                <p>
                  Track daily receipts, assign case batches, review completed
                  output independently, and route defects into targeted practice.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section
          className="marketing-section container"
          aria-labelledby="proof-heading"
        >
          <div className="marketing-heading">
            <div>
              <p className="product-category">INTERACTIVE WALKTHROUGH</p>
              <h2 id="proof-heading">Follow the decision through.</h2>
            </div>
            <p>
              Step through a complete decision loop from initial queue signal to
              closed-period verification and coaching.
            </p>
          </div>
          <DecisionProof />
          <noscript>
            <p className="small-copy">
              Compare the response, authorize the scope, record the action, verify
              the evidence and retain the learning. The interactive example
              requires JavaScript.
            </p>
          </noscript>
        </section>

        <section className="marketing-section container" id="capabilities">
          <div className="marketing-heading">
            <div>
              <p className="product-category">EKARVO PULSE MODULES</p>
              <h2>See the work in context.</h2>
            </div>
            <p>
              Inspect the live modules across planning, delivery, quality and
              economics — and sign in to operate the Meridian workspace firsthand.
            </p>
          </div>
          <CapabilityAtlas />
          <noscript>
            <div className="example-panel">
              <h3>Plan. Operate. Develop. Optimize.</h3>
              <p>
                Pulse connects the operating picture across planning, live
                delivery, QA development and cost control.
              </p>
              <a
                className="product-link"
                href="/landing/contact?product=operations-os"
              >
                Discuss a workflow <Icon icon={ArrowUpRight} />
              </a>
            </div>
          </noscript>
        </section>

        <section
          className="marketing-section quiet-section reveal-stagger"
          id="how-it-connects"
        >
          <div className="container editorial-feature reveal-stagger">
            <div className="editorial-image-window glass glass-2 reveal-scale">
              <SpatialScene
                mode="platform"
                label="Live operational records connect intake, shifts, quality and financial close."
              />
            </div>
            <div className="reveal-up">
              <p className="product-category reveal-fade">
                ONE CONNECTED FOUNDATION
              </p>
              <h2 className="reveal-up">
                Keep existing systems. Unify the operating truth.
              </h2>
              <p className="reveal-up">
                Import queue rosters, work receipts and billing models into one
                relational Postgres ledger — without invasive surveillance or
                disrupting source ticketing tools.
              </p>
              <a
                className="product-link micro-press reveal-up"
                href="/landing/platform"
              >
                Explore the shared platform <Icon icon={ArrowUpRight} />
              </a>
            </div>
          </div>
        </section>

        <section className="marketing-section container reveal-stagger">
          <div className="marketing-copy-columns reveal-stagger">
            <div className="reveal-up">
              <h2 className="reveal-up">
                Practical rollout.
                <br />
                Verified Day-1 impact.
              </h2>
              <p className="lead reveal-up">
                Onboard a live client workspace in one step and trace every unit,
                hour and dollar back to source receipts.
              </p>
            </div>
            <div className="faq reveal-up">
              <Disclosure question="What is the starting point?">
                <p>
                  One queue group with an accountable lead, published shift
                  schedules and a real delivery cutoff. Launch on Day-1 and
                  expand modules as needed.
                </p>
              </Disclosure>
              <Disclosure question="Does this replace the existing stack?">
                <p>
                  Pulse connects intake, capacity planning, QA and billing
                  reconciliation over your existing ticket/CRM workflows without
                  employee-monitoring clutter.
                </p>
              </Disclosure>
              <Disclosure question="How do we evaluate fit?">
                <p>
                  Start with the work, the decision and the desired outcome. Use
                  discovery to establish supported scope, data requirements and
                  the implementation path for your operation.
                </p>
              </Disclosure>
            </div>
          </div>
        </section>

        <MarketingCTA
          title="Experience Pulse in a private walkthrough."
          body="Review your capacity commitments, staffing risks, and controller reconciliation inside an isolated synthetic scenario."
          href="/landing/contact?product=operations-os"
          ctaLabel="Request a private demonstration"
          artwork={
            <picture className="film-closing-art" aria-hidden="true">
              <img
                src="/images/cinematic/study-evidence-dark.webp"
                alt=""
                width={1440}
                height={640}
                loading="lazy"
                decoding="async"
              />
            </picture>
          }
        />
      </div>
    </MarketingShell>
  );
}
