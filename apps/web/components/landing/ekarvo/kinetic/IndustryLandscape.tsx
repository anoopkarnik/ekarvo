"use client";

import {
  Activity,
  ArrowRight,
  AudioLines,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  FileSpreadsheet,
  Files,
  GitCompareArrows,
  Route,
  ShieldAlert,
  SquareActivity,
  Timer,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import styles from "./industry-landscape.module.css";

const scenarios = [
  {
    id: "healthcare",
    name: "Healthcare RCM",
    title: "Protect the denial follow-up deadline.",
    challenge:
      "A surge in expiring denials creates more eligible work than the queue can clear before payer cutoff.",
    pilotScope: "Single payer denial queue (e.g. CARC 197 / 16) with a daily 17:00 IST submission window.",
    stages: [
      [
        "Triage by filing deadline",
        "Separate claims due today from the backlog and confirm EOB remittance + prior auth evidence.",
      ],
      [
        "Compare staffing responses",
        "Use Pulse to weigh a time-bound shift transfer against overtime while keeping donor queue SLAs intact.",
      ],
      [
        "Verify clearinghouse receipt",
        "Supervisor confirms payer acknowledgement IDs before closing each claim in the billing ledger.",
      ],
    ],
    measure:
      "Claims accepted before payer cutoff, repeat denials and incremental recovery cost.",
    inputs:
      "835 EOB remittances, filing deadline register, shift qualification records and reviewed appeal rules.",
    product: "operations-os",
  },
  {
    id: "managed",
    name: "Managed Services and BPM",
    title: "Price the next client commitment.",
    challenge:
      "A client expands scope while L1/L2 engineers cover shared accounts with overlapping SLA breach timers.",
    pilotScope: "One shared ITSM incident queue with tiered SLA commitments and documented runbooks.",
    stages: [
      [
        "Triage by breach window",
        "Rank incoming tickets like INC-4410 by remaining SLA minutes and match against verified runbooks.",
      ],
      [
        "Compare coverage plans",
        "Use Pulse to compare dedicated pod staffing with pooled escalation capacity against the rate card.",
      ],
      [
        "Audit escalation handoffs",
        "Reconcile resolved incidents, engineer hours and cross-account SLA attainment after the first cycle.",
      ],
    ],
    measure:
      "SLA attainment, cost per resolved ticket and variance to planned account margin.",
    inputs:
      "ITSM arrival patterns, SLA matrix, runbook library, account boundaries and rate card.",
    product: "operations-os",
  },
  {
    id: "bpm",
    name: "BPM contact operations",
    title: "Resolve the repeat call.",
    challenge:
      "A caller has already shared the same information twice. The next agent needs clarity normalization and policy in one place.",
    pilotScope: "One high-repeat support queue where policy exceptions drive avoidable callbacks.",
    stages: [
      [
        "Surface prior contact",
        "Bring earlier transcript context and multi-region clarity normalization directly into the live console.",
      ],
      [
        "Apply policy card",
        "Display the exact verified procedure beside the active call timer before asking for duplicate documents.",
      ],
      [
        "Record the disposition",
        "Confirm case closure with customer acknowledgement and carry reason codes to the next shift.",
      ],
    ],
    measure:
      "Repeat contact rate within 7 days, average hold time and QA disposition agreement.",
    inputs:
      "Approved contact history, voice clarity consent rules, routing tags and current SOP cards.",
    product: "platform",
  },
  {
    id: "gcc",
    name: "Global Capability Centres",
    title: "Extend expert coverage across hubs.",
    challenge:
      "Month-end intercompany consolidation depends on a handful of specialists in one hub while another hub has capacity.",
    pilotScope: "One intercompany pair (e.g. Entity IN-01 / UK-04) during the T+3 close checklist.",
    stages: [
      [
        "Isolate variance gates",
        "Separate routine reference matches from FX or intercompany differences requiring specialist sign-off.",
      ],
      [
        "Run guided handoff",
        "Use Drive to attach approved close procedures and escalation thresholds directly to the consolidation pack.",
      ],
      [
        "Verify entity sign-off",
        "Compare reviewer agreement across hubs before expanding permissions or close scope.",
      ],
    ],
    measure:
      "Hub qualification time, intercompany close duration and sampled reviewer agreement.",
    inputs:
      "Entity trial balances, intercompany policy guide, de-identified evaluation packs and role definitions.",
    product: "platform",
  },
  {
    id: "shared",
    name: "Enterprise Shared Services",
    title: "Protect the close window.",
    challenge:
      "Invoice and GRN mismatches spike before close. Exceptions pull senior reviewers away from clearing standard payables.",
    pilotScope: "One vendor payables category with high 3-way match volume and recurring freight/quantity deltas.",
    stages: [
      [
        "Run 3-way line match",
        "Compare PO-8910, GRN-3302 and INV-7034 automatically to isolate the exact mismatched line.",
      ],
      [
        "Protect reviewer capacity",
        "Clear policy-compliant invoices in parallel and route only variance lines with evidence to controllers.",
      ],
      [
        "Confirm ledger posting",
        "Reconcile ERP posting receipts against the AP close checklist before closing the period.",
      ],
    ],
    measure:
      "Invoices cleared before close cutoff, unresolved exception aging and rework hours.",
    inputs:
      "PO/GRN exports, invoice PDFs, documented tolerance ceilings and ERP receipt rules.",
    product: "platform",
  },
] as const;

type Scenario = (typeof scenarios)[number];

function HealthcareSurface({ stage }: { stage: number }) {
  const claims = [
    { id: "CLM-2017", payer: "Aetna Commercial", carc: "CARC 197 · Precert", amount: "$4,820", due: "Due 17:00 today" },
    { id: "CLM-2051", payer: "UHC Choice", carc: "CARC 27 · Eligibility", amount: "$2,190", due: "Due tomorrow" },
    { id: "CLM-2062", payer: "BCBS Federal", carc: "CARC 16 · Missing EOB", amount: "$6,450", due: "Hold · Evidence gap" },
  ] as const;
  const activeClaim = claims[stage] ?? claims[0];

  return (
    <div className={styles.surfaceRcm}>
      <div className={styles.surfaceChrome}>
        <span className={styles.chromeTitle}>
          <SquareActivity size={16} aria-hidden="true" /> Denials Clearinghouse · EOB Remittance Viewer
        </span>
        <span className={styles.countdownPill}>
          <Timer size={13} aria-hidden="true" /> Payer cutoff: 04h 12m
        </span>
      </div>
      <div className={styles.cutoffTrack} aria-hidden="true">
        <div className={styles.cutoffFill} style={{ width: stage === 0 ? "62%" : stage === 1 ? "79%" : "94%" }} />
      </div>
      <div className={styles.rcmGrid}>
        <div className={styles.claimList}>
          {claims.map((c, i) => (
            <div key={c.id} className={styles.claimRow} data-active={i === stage}>
              <div>
                <strong>{c.id}</strong>
                <span>{c.payer} · {c.carc}</span>
              </div>
              <div className={styles.claimRight}>
                <strong>{c.amount}</strong>
                <small>{c.due}</small>
              </div>
            </div>
          ))}
        </div>
        <aside className={styles.eobPanel}>
          <span className={styles.monoLabel}>835 EOB Remittance · {activeClaim.id}</span>
          <dl>
            <div><dt>Remark</dt><dd>{activeClaim.carc}</dd></div>
            <div><dt>Billed</dt><dd>{activeClaim.amount}</dd></div>
            <div>
              <dt>Action</dt>
              <dd>
                {stage === 0 && "Attach prior auth packet"}
                {stage === 1 && "Route to certified RCM pod"}
                {stage === 2 && "Verify clearinghouse ACK #8841"}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

function ManagedSurface({ stage }: { stage: number }) {
  const tiers = [
    { tier: "L1 Triage", owner: "Service Desk", status: stage === 0 ? "Active · 04m" : "Cleared" },
    { tier: "L2 Runbook", owner: "Infra Pod B", status: stage === 1 ? "RB-204 Matched" : stage > 1 ? "Verified" : "Queued" },
    { tier: "L3 Escalation", owner: "Storage On-Call", status: stage === 2 ? "Closed + Signed" : "Standby" },
  ];

  return (
    <div className={styles.surfaceItsm}>
      <div className={styles.surfaceChrome}>
        <span className={styles.chromeTitle}>
          <Activity size={16} aria-hidden="true" /> ITSM Incident Triage &amp; SLA Escalation Matrix
        </span>
        <span className={styles.breachPill}>
          <Clock size={13} aria-hidden="true" /> INC-4410 · Sev-1 · 18m left
        </span>
      </div>
      <div className={styles.itsmBody}>
        <div className={styles.escalationMatrix}>
          {tiers.map((t, i) => (
            <div key={t.tier} className={styles.tierBox} data-active={i === stage}>
              <span className={styles.monoLabel}>{t.tier}</span>
              <strong>{t.owner}</strong>
              <small>{t.status}</small>
            </div>
          ))}
        </div>
        <div className={styles.runbookCard}>
          <FileSpreadsheet size={16} aria-hidden="true" />
          <div>
            <strong>Runbook RB-204 · Storage Volume Saturation</strong>
            <p>
              {stage === 0 && "Correlating INC-4410 telemetry against prior Sev-1 storage incidents."}
              {stage === 1 && "Comparing dedicated L2 shift allocation vs. pooled cross-account engineer."}
              {stage === 2 && "Post-incident log verified; SLA attainment 99.4% preserved across donor account."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function BpmSurface({ stage }: { stage: number }) {
  return (
    <div className={styles.surfaceBpm}>
      <div className={styles.surfaceChrome}>
        <span className={styles.chromeTitle}>
          <AudioLines size={16} aria-hidden="true" /> Live Customer Conversation &amp; Agent Co-pilot
        </span>
        <span className={styles.holdPill}>
          <Timer size={13} aria-hidden="true" /> Hold: 00:42 · Limit 02:00
        </span>
      </div>
      <div className={styles.bpmSplit}>
        <div className={styles.transcriptStream}>
          <div className={styles.utterance} data-active={stage === 0}>
            <span className={styles.monoLabel}>Caller · Multi-region clarity normalized</span>
            <p>“I sent the KYC declaration form Tuesday morning. Why is the case still asking for upload?”</p>
          </div>
          <div className={styles.utterance} data-active={stage >= 1}>
            <span className={styles.monoLabel}>Co-pilot · Prior contact #8821 linked</span>
            <p>Receipt CONF-992 verified on Tuesday 10:14 IST. Pending manual reviewer sign-off only.</p>
          </div>
        </div>
        <aside className={styles.policyCard} data-active={stage >= 1}>
          <span className={styles.monoLabel}>Real-time Policy · CALL-31</span>
          <strong>Do not request duplicate document upload</strong>
          <p>
            {stage === 0 && "Pulling prior call transcript and attachment receipt into active view."}
            {stage === 1 && "Confirm receipt CONF-992 verbally and trigger expedited back-office release."}
            {stage === 2 && "Disposition logged: Repeat-contact root cause resolved; follow-up SMS queued."}
          </p>
        </aside>
      </div>
    </div>
  );
}

function GccSurface({ stage }: { stage: number }) {
  return (
    <div className={styles.surfaceGcc}>
      <div className={styles.surfaceChrome}>
        <span className={styles.chromeTitle}>
          <Building2 size={16} aria-hidden="true" /> Month-End Close &amp; Multi-Entity Consolidation Pack
        </span>
        <span className={styles.entityPill}>IN-01 ⇄ UK-04 · T+3 Close</span>
      </div>
      <div className={styles.gccGrid}>
        <div className={styles.entityCard} data-active={stage === 0}>
          <span className={styles.monoLabel}>Entity IN-01 · Bengaluru</span>
          <strong>₹4,82,10,000</strong>
          <small>Intercompany receivable · Matched</small>
        </div>
        <div className={styles.entityCard} data-active={stage === 1}>
          <span className={styles.monoLabel}>Entity UK-04 · London</span>
          <strong>£4,48,920</strong>
          <small>Intercompany payable · FX Δ £1,240</small>
        </div>
        <div className={styles.varianceGate} data-active={stage === 2}>
          <ShieldAlert size={16} aria-hidden="true" />
          <div>
            <strong>Intercompany variance gate</strong>
            <small>
              {stage === 0 && "342 routine ledger pairs auto-reconciled."}
              {stage === 1 && "UK-04 FX delta (£1,240) routed with Drive close guide to Hub-2."}
              {stage === 2 && "Cross-hub specialist sign-off recorded · Consolidation pack locked."}
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}

function SharedSurface({ stage }: { stage: number }) {
  const docs = [
    { doc: "PO-8910", label: "Purchase Order", qty: "120 units", amount: "₹1,84,000", state: "Matched" },
    { doc: "GRN-3302", label: "Goods Receipt", qty: "120 units", amount: "Received WH-2", state: "Matched" },
    { doc: "INV-7034", label: "Supplier Invoice", qty: "120 units", amount: "₹1,85,450", state: "+₹1,450 freight" },
  ];

  return (
    <div className={styles.surfaceShared}>
      <div className={styles.surfaceChrome}>
        <span className={styles.chromeTitle}>
          <GitCompareArrows size={16} aria-hidden="true" /> Procurement AP &amp; 3-Way Match Desk · INV-7034
        </span>
        <span className={styles.matchPill}>
          <FileCheck2 size={13} aria-hidden="true" /> 3-Way Match
        </span>
      </div>
      <div className={styles.threeWayGrid}>
        {docs.map((item, i) => (
          <div key={item.doc} className={styles.matchCard} data-active={i === stage} data-delta={i === 2}>
            <span className={styles.monoLabel}>{item.label}</span>
            <strong>{item.doc}</strong>
            <p>{item.qty} · {item.amount}</p>
            <small>{item.state}</small>
          </div>
        ))}
      </div>
      <div className={styles.matchSummary}>
        <CheckCircle2 size={15} aria-hidden="true" />
        <span>
          {stage === 0 && "PO-8910 & GRN-3302 quantities align at 120 units; isolating freight line delta."}
          {stage === 1 && "Standard lines cleared; +₹1,450 freight variance queued for AP controller."}
          {stage === 2 && "Variance approved · ERP voucher AP-9014 matched before 18:00 close."}
        </span>
      </div>
    </div>
  );
}

function WorkArtifact({ scenario, stage }: { scenario: Scenario; stage: number }) {
  return (
    <div className={styles.artifact} data-environment={scenario.id}>
      {scenario.id === "healthcare" && <HealthcareSurface stage={stage} />}
      {scenario.id === "managed" && <ManagedSurface stage={stage} />}
      {scenario.id === "bpm" && <BpmSurface stage={stage} />}
      {scenario.id === "gcc" && <GccSurface stage={stage} />}
      {scenario.id === "shared" && <SharedSurface stage={stage} />}
    </div>
  );
}

const stageIcons = [CalendarClock, Route, ClipboardCheck] as const;

export function IndustryLandscape() {
  const [scenario, select] = useState<Scenario>(scenarios[0]);
  const [stage, setStage] = useState(0);

  return (
    <div className={styles.layout}>
      <fieldset className={styles.options}>
        <legend>Select a delivery environment</legend>
        {scenarios.map((option) => (
          <label key={option.id}>
            <input
              type="radio"
              name="industry-example"
              checked={option === scenario}
              onChange={() => {
                select(option);
                setStage(0);
              }}
            />
            <span>
              {option.name}
              <ArrowRight size={17} aria-hidden="true" />
            </span>
          </label>
        ))}
      </fieldset>

      <article
        className={styles.workspace}
        aria-labelledby="industry-example-title"
      >
        <header className={styles.workspaceHeader}>
          <p className={styles.context}>
            Operating environment · {scenario.name}
          </p>
          <h3 id="industry-example-title" aria-live="polite">
            {scenario.title}
          </h3>
          <p>{scenario.challenge}</p>
        </header>

        <WorkArtifact key={scenario.id} scenario={scenario} stage={stage} />

        <ol className={styles.steps} aria-label="Explore the workflow">
          {scenario.stages.map(([title], index) => {
            const Icon = stageIcons[index]!;
            return (
              <li key={title}>
                <button type="button" aria-pressed={stage === index} onClick={() => setStage(index)}>
                  <Icon size={17} aria-hidden="true" />
                  <span>{title}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className={styles.stageDetail} aria-live="polite">{scenario.stages[stage]?.[1]}</p>

        <dl className={styles.requirements}>
          <div>
            <dt>Pilot scope</dt>
            <dd>{scenario.pilotScope}</dd>
          </div>
          <div>
            <dt>What to measure</dt>
            <dd>{scenario.measure}</dd>
          </div>
          <div>
            <dt>What to bring</dt>
            <dd>{scenario.inputs}</dd>
          </div>
        </dl>

        <Link
          className="ed-link"
          href={`/landing/contact?product=${scenario.product}`}
        >
          Discuss this workflow <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </article>
    </div>
  );
}
