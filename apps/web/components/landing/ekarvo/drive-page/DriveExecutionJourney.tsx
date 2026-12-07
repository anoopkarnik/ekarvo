"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "framer-motion";
import {
  AppWindow, ArrowDown, ArrowRight, ArrowUpRight, ChevronDown, CircleCheck,
  CodeXml, FileCheck2, FileText, Headphones, LockKeyhole, RotateCcw, UserRoundCheck,
} from "lucide-react";
import { DriveMechanismExample } from "../editorial/DriveMechanismExample";
import { EkarvoVoiceMark } from "../kinetic/EkarvoVoiceMark";
import { DriveRecordedCall } from "./DriveRecordedCall";
import { DriveVerificationWorkspace } from "./DriveVerificationWorkspace";

const modes = [
  { id: "application", name: "Applications", Icon: AppWindow, title: "Read the service schedule", method: "Read the current hours in the scheduling workspace.", action: "Read schedule", result: "Current hours captured" },
  { id: "api", name: "APIs", Icon: CodeXml, title: "Confirm the permitted hours", method: "Check the service record through a read-only connection.", action: "Inspect response", result: "Active record confirmed" },
  { id: "document", name: "Documents", Icon: FileText, title: "Extract the approval requirement", method: "Link the approval requirement to the exact passage in the procedure.", action: "Trace the approval rule", result: "Authority rule traced to § 3.2" },
  { id: "voice", name: "Voice", Icon: Headphones, title: "Capture the request in conversation", method: "Pull the requested hours and date from a call for the reviewer to confirm.", action: "Extract request details", result: "Requested hours and date captured" },
  { id: "human", name: "Human + AI", Icon: UserRoundCheck, title: "Hand the decision to the service owner", method: "Give the service owner the proposed change, approval rule and source records.", action: "Prepare review packet", result: "Review packet prepared" },
] as const;

type Mode = (typeof modes)[number]["id"];

function ExecutionSurface({ mode, checked }: { mode: Mode; checked: boolean }) {
  switch (mode) {
    case "application":
      return (
        <div className="dr-app-sheet">
          <div className="dr-app-nav"><span>Scheduling workspace</span><strong>Service schedules</strong></div>
          <div className="dr-app-content">
            <span>Support operations</span><h3>Service desk</h3>
            <dl>
              <div data-found={checked}><dt>Published hours</dt><dd>08:00–18:00</dd></div>
              <div><dt>Requested hours</dt><dd>08:00–20:00</dd></div>
              <div><dt>Effective date</dt><dd>12 January</dd></div>
            </dl>
          </div>
        </div>
      );
    case "api":
      return (
        <div className="dr-api-sheet">
          <p><strong>GET</strong> <code>/service-schedules/SD-104</code></p>
          <pre aria-label="Example schedule API response"><code>{'{\n  "service": "Service desk",\n  "status": "active",\n  "hours": "08:00–18:00",\n  "revision": 17\n}'}</code></pre>
          {checked && <span className="dr-api-result"><CircleCheck size={15} aria-hidden="true" /> Revision 17 matches the active schedule</span>}
        </div>
      );
    case "document":
      return (
        <div className="dr-procedure-sheet">
          <span>Service change procedure · v2.3</span>
          <h3>Approval authority</h3>
          <blockquote data-found={checked}>Extension outside standard hours requires a service owner’s approval.</blockquote>
          {checked && <span>§ 3.2 · Service owner approval</span>}
        </div>
      );
    case "voice":
      return (
        <div className="dr-voice-sheet">
          <div><span><Headphones size={15} aria-hidden="true" /> Call transcript</span><span>Service desk</span></div>
          <div className="dr-voice-line">
            <Image className="dr-voice-avatar" src="/images/marketing/jordan-malik.webp" alt="" width={40} height={40} unoptimized />
            <p><strong>Jordan Malik · Operations lead</strong> Can you extend the desk to 8 p.m. from 12 January?</p>
          </div>
          <div className="dr-voice-line">
            <EkarvoVoiceMark className="dr-voice-avatar" />
            <p><strong>Ekarvo</strong> I have 8 a.m. to 8 p.m. starting 12 January. I’ll include the service-owner approval in the review packet.</p>
          </div>
          {checked && <div className="dr-voice-facts"><span>Hours · 08:00–20:00</span><span>Effective · 12 January</span></div>}
        </div>
      );
    case "human":
      return (
        <div className="dr-review-sheet">
          <span><LockKeyhole size={18} aria-hidden="true" /> Service owner approval</span>
          <h3>Extend support by two hours</h3>
          <p>08:00–20:00 from 12 January</p>
          <ul><li>Published schedule · revision 17</li><li>Approval requirement · procedure § 3.2</li></ul>
          {checked && <strong>Ready for the service owner’s decision</strong>}
        </div>
      );
  }
}

const traceBase = [
  { label: "Confirm current schedule", action: "Read revision 17", evidence: "Service record SD-104 · 08:00–18:00" },
  { label: "Approve extended hours", action: "Held for service owner", evidence: "Required by procedure v2.3 · § 3.2" },
  { label: "Verify published schedule", action: "Publication check held", evidence: "Requires matching hours and effective date" },
] as const;

type Review = "pending" | "approved" | "returned";
type Evidence = "unchecked" | "missing" | "verified";

export function DriveExecutionJourney() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [completed, setCompleted] = useState<Partial<Record<Mode, boolean>>>({});
  const [review, setReview] = useState<Review>("pending");
  const [evidence, setEvidence] = useState<Evidence>("unchecked");
  const [trace, setTrace] = useState(1);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const mode = modes[active]!;
  const checked = Boolean(completed[mode.id]);
  const traces = [
    { ...traceBase[0], status: "verified" },
    {
      ...traceBase[1],
      action: review === "approved" ? "Service owner approved" : review === "returned" ? "Returned to requester" : traceBase[1].action,
      evidence: review === "approved" ? "Approval record A-104 · Service owner · 08:00–20:00" : review === "returned" ? "Review decision · Requester to revise hours" : traceBase[1].evidence,
      status: review === "approved" ? "verified" : review === "returned" ? "returned" : "waiting",
    },
    {
      ...traceBase[2],
      action: evidence === "verified" ? "Hours and date match" : evidence === "missing" ? "Destination receipt missing" : review === "approved" ? "Ready to check publication" : traceBase[2].action,
      evidence: evidence === "verified" ? "Publication P-104 · 08:00–20:00 · 12 January" : traceBase[2].evidence,
      status: evidence === "verified" ? "verified" : evidence === "missing" ? "missing" : "waiting",
    },
  ];
  const selectedTrace = traces[trace]!;
  const verificationCount = traces.filter(({ status }) => status === "verified").length;

  return (
    <MotionConfig reducedMotion="user">
      <section className="dr-section dr-execute" id="execution-modes" aria-labelledby="dr-execute-title">
        <div className="ed-wrap">
          <header className="dr-section-intro">
            <div><p className="dr-kicker">Multimodal execution</p><h2 id="dr-execute-title">Work across the tools you already use.</h2></div>
            <p>Follow the same service request through five environments. Each step adds something the next person or system can use.</p>
          </header>

          <div className="dr-workbench">
            <div className="dr-workbench-header">
              <span><span className="dr-workbench-mark" /> Service desk · Request SD-104</span>
              <span>Service change · v2.3</span>
            </div>
            <div
              className="dr-mode-tabs"
              role="tablist"
              aria-label="Execution environments"
              onKeyDown={(event) => {
                const next = event.key === "ArrowRight" ? (active + 1) % modes.length
                  : event.key === "ArrowLeft" ? (active - 1 + modes.length) % modes.length
                  : event.key === "Home" ? 0 : event.key === "End" ? modes.length - 1 : -1;
                if (next < 0) return;
                event.preventDefault();
                setActive(next);
                event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
              }}
            >
              {modes.map(({ id, name, Icon }, index) => (
                <button key={id} type="button" id={`dr-tab-${id}`} role="tab" aria-controls="dr-surface" aria-selected={active === index} tabIndex={active === index ? 0 : -1} onClick={() => setActive(index)}>
                  {active === index && <motion.span className="dr-tab-selected" layoutId="dr-tab-selected" transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 290, damping: 32 }} />}
                  <Icon size={19} aria-hidden="true" />{name}
                </button>
              ))}
            </div>
            <div className="dr-workbench-body" role="tabpanel" id="dr-surface" aria-labelledby={`dr-tab-${mode.id}`}>
              <div className="dr-mode-frame">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.div className="dr-mode-pane" key={mode.id} initial={reduced ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={reduced ? undefined : { opacity: 0, x: -16 }} transition={{ duration: reduced ? 0 : 0.27, ease: [0.22, 1, 0.36, 1] }}>
                    <ExecutionSurface mode={mode.id} checked={checked} />
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="dr-mode-summary">
                <p className="dr-kicker">Execution activity</p>
                <h3>{mode.title}</h3>
                <p>{mode.method}</p>
                <button type="button" className="dr-btn dr-btn-light" onClick={() => setCompleted({ ...completed, [mode.id]: true })}>{mode.action}<ArrowRight size={17} aria-hidden="true" /></button>
                <div className="dr-mode-result" role="status">
                  {checked && <motion.span initial={reduced ? false : { x: -9, opacity: 0 }} animate={{ x: 0, opacity: 1 }}><CircleCheck size={16} aria-hidden="true" />{mode.result}</motion.span>}
                </div>
              </div>
            </div>
            <a className="dr-text-link dr-workbench-exit" href="#verify">Follow the request into review <ArrowDown size={16} aria-hidden="true" /></a>
          </div>
        </div>
      </section>

      <section className="dr-section dr-verification" id="verify" aria-labelledby="dr-verify-title">
        <div className="ed-wrap">
          <header className="dr-section-intro">
            <div><p className="dr-kicker">Outcome assurance</p><h2 id="dr-verify-title">See the evidence behind every completed step.</h2></div>
            <p>Review the service change, then check what the scheduling workspace actually published. The request stays open until the destination confirms the approved change.</p>
          </header>

          <div className="dr-evidence-desk">
            <div className="dr-traces" role="group" aria-label="Requirements and observed actions">
              <div className="dr-trace-header"><span>Requirement</span><span>Observed action</span></div>
              {traces.map(({ label, action, status }, index) => (
                <button key={label} type="button" aria-pressed={trace === index} onClick={() => setTrace(index)}>
                  <span>{status === "verified" ? <CircleCheck size={19} aria-hidden="true" /> : <LockKeyhole size={18} aria-hidden="true" />}{label}</span>
                  <span>{action}</span>
                </button>
              ))}
              <p className="dr-proof-progress" role="status"><strong>{verificationCount} of 3 requirements verified.</strong> {verificationCount === 3 ? "Outcome accepted." : "Request open."}</p>
            </div>
            <section className="dr-evidence" aria-label="Supporting evidence">
              <p className="dr-kicker"><FileCheck2 size={17} aria-hidden="true" /> Supporting evidence</p>
              <div aria-live="polite"><h3>{selectedTrace.label}</h3><p>{selectedTrace.evidence}</p></div>
              {review === "pending" && <div className="dr-review-actions">
                <button type="button" className="dr-btn dr-btn-light" onClick={() => { setReview("approved"); setTrace(2); }}>Record example approval <ArrowRight size={16} aria-hidden="true" /></button>
                <button type="button" className="dr-flat-button" onClick={() => { setReview("returned"); setTrace(1); }}>Return for revision</button>
              </div>}
              {review === "approved" && evidence !== "verified" && <div className="dr-review-actions">
                <button type="button" className="dr-btn dr-btn-light" onClick={() => { setEvidence("verified"); setTrace(2); }}>Check matching receipt <ArrowRight size={16} aria-hidden="true" /></button>
                <button type="button" className="dr-flat-button" onClick={() => { setEvidence("missing"); setTrace(2); }}>Check missing receipt</button>
              </div>}
              {review !== "pending" && <button type="button" className="dr-flat-button" onClick={() => { setReview("pending"); setEvidence("unchecked"); setTrace(1); }}><RotateCcw size={15} aria-hidden="true" /> Reset example</button>}
            </section>
          </div>

          <div id="capabilities" className="dr-mechanisms">
            <div>
              <p className="dr-kicker">Execution controls</p>
              <h3>Choose the right method for each decision.</h3>
              <p>Compare exact rules, AI assistance and a decision reserved for a person.</p>
              <Link className="dr-text-link" href="/landing/demo#execution">Run the report simulation <ArrowUpRight size={16} aria-hidden="true" /></Link>
            </div>
            <DriveMechanismExample />
          </div>

          <details id="verify-invoice" className="dr-invoice" open={invoiceOpen} onToggle={(event) => setInvoiceOpen(event.currentTarget.open)}>
            <summary><span>Explore an accounts payable example</span><ChevronDown size={19} aria-hidden="true" /></summary>
            {invoiceOpen && <DriveInvoiceContext />}
          </details>

          <div id="explore-drive" className="dr-trust-link">
            <p>Explore the controls behind approval, exceptions and outcome verification.</p>
            <Link className="dr-text-link" href="/landing/trust">Review enterprise controls <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}

function DriveInvoiceContext() {
  const [stage, setStage] = useState(0);
  return (
    <div>
      <div className="dr-invoice-intro">
        <div>
          <p className="dr-kicker">Invoice INV-4082 · Northstar Logistics</p>
          <h3>{["Match the invoice to the purchase order", "The ₹48,000 base amount matches", "₹500 requires approval"][stage]}</h3>
          <p>{["Compare the ₹48,500 invoice with the approved ₹48,000 purchase order.", "A ₹500 freight surcharge is outside the approved amount.", "Posting stays on hold until the controller approves the surcharge."][stage]}</p>
          <div className="dr-review-actions">
            <button className="dr-flat-button" type="button" onClick={() => setStage(1)}>Match purchase order</button>
            <button className="dr-flat-button" type="button" onClick={() => setStage(2)}>Review unlisted freight</button>
          </div>
        </div>
        <DriveRecordedCall />
      </div>
      <DriveVerificationWorkspace />
    </div>
  );
}
