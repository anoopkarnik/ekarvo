"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import {
  ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight, Check, ClipboardCheck,
  FileText, GitBranch, LockKeyhole, Radio, RotateCcw, Workflow,
} from "lucide-react";

const phases = [
  { name: "Read", title: "Read the request", detail: "A service team asks to extend its standard support hours.", status: "Request captured", Icon: FileText },
  { name: "Apply", title: "Apply the procedure", detail: "The procedure requires a service owner to approve changes outside standard coverage.", status: "Rule applied", Icon: GitBranch },
  { name: "Review", title: "Hold for the service owner", detail: "Prepare the change and its supporting evidence for the person authorized to approve it.", status: "Approval required", Icon: LockKeyhole },
  { name: "Verify", title: "Check the published schedule", detail: "The new hours count as complete only when the published schedule matches the approved request.", status: "Publication evidence required", Icon: ClipboardCheck },
] as const;

export function DriveJourneyHero() {
  const [phase, setPhase] = useState(2);
  const current = phases[phase]!;
  const stage = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const cursorX = useSpring(0, { stiffness: 132, damping: 27, mass: 0.45 });
  const cursorY = useSpring(0, { stiffness: 132, damping: 27, mass: 0.45 });
  const { scrollYProgress } = useScroll({ target: stage, offset: ["start start", "end start"] });
  const stageLift = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const patternId = useId();
  const paths = [
    "M150 175 C220 175 215 242 302 242",
    "M300 242 C356 242 354 126 435 126",
    "M435 126 C542 126 460 292 558 292",
  ];

  return (
    <section className="dr-hero" aria-labelledby="dr-title">
      <div className="ed-wrap dr-hero-inner">
        <div className="dr-hero-copy">
          <p className="dr-kicker"><span /> Ekarvo Drive</p>
          <h1 id="dr-title">Turn enterprise expertise into execution.</h1>
          <p>Teach Drive how work gets done. Apply the same procedures across your tools, with clear authority to act and evidence of what happened.</p>
          <div className="dr-actions">
            <a className="dr-btn dr-btn-light" href="#capture">Explore how Drive works <ArrowDownRight size={18} aria-hidden="true" /></a>
            <Link className="dr-text-link" href="/landing/contact?product=autonomous-execution">Request a private demo <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>

        <div
          className="dr-hero-stage"
          ref={stage}
          onPointerMove={(event) => {
            if (reduced || event.pointerType !== "mouse") return;
            const frame = event.currentTarget.getBoundingClientRect();
            cursorX.set(((event.clientX - frame.left) / frame.width - 0.5) * 9);
            cursorY.set(((event.clientY - frame.top) / frame.height - 0.5) * 8);
          }}
          onPointerLeave={() => { cursorX.set(0); cursorY.set(0); }}
        >
          <motion.div className="dr-scene" style={reduced ? undefined : { y: stageLift, rotateX: cursorY, rotateY: cursorX }}>
            <svg viewBox="0 0 700 420" className="dr-scene-grid" aria-hidden="true">
              <defs>
                <pattern id={patternId} width="26" height="26" patternUnits="userSpaceOnUse">
                  <path d="M 26 0 H 0 V 26" fill="none" stroke="currentColor" strokeWidth=".65" />
                </pattern>
              </defs>
              <path d="M12 113 547 33 690 268 156 377Z" fill={`url(#${patternId})`} />
              <path d="M12 113 547 33 690 268 156 377Z M12 132 156 396 690 287 M12 151 156 415 690 306" fill="none" stroke="currentColor" />
            </svg>
            <svg viewBox="0 0 700 420" className="dr-scene-paths" aria-hidden="true">
              {paths.map((path, index) => <path key={path} d={path} className={index < phase ? "dr-path-active" : ""} />)}
              <motion.path
                key={phase}
                d={paths[Math.min(phase, paths.length - 1)]}
                className="dr-path-signal"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: reduced ? 0 : 0.7, ease: [0.24, 1, 0.38, 1] }}
              />
            </svg>
            <div className="dr-node dr-node-source" data-focused={phase === 0}>
              <span className="dr-node-icon"><FileText aria-hidden="true" size={19} /></span>
              <div><span>Request</span><strong>Extend support hours</strong></div>
            </div>
            <motion.div className="dr-node dr-node-rule" data-focused={phase === 1} animate={{ y: reduced ? 0 : phase === 1 ? -9 : 0 }} transition={{ type: "spring", stiffness: 220, damping: 24 }}>
              <span className="dr-node-icon"><Workflow aria-hidden="true" size={19} /></span>
              <div><span>Reusable expertise</span><strong>Service change · v2.3</strong></div>
            </motion.div>
            <motion.div className="dr-node dr-node-decision" data-focused={phase >= 2} animate={{ y: reduced ? 0 : phase >= 2 ? -9 : 0 }} transition={{ type: "spring", stiffness: 220, damping: 24 }}>
              <span className="dr-node-icon"><current.Icon aria-hidden="true" size={21} /></span>
              <div><span>{phase < 3 ? "Execution" : "Verification"}</span><strong>{current.status}</strong></div>
            </motion.div>
          </motion.div>

          <div className="dr-stage-controls">
            <div className="dr-steps" role="group" aria-label="Service change stages">
              {phases.map(({ name }, index) => (
                <button key={name} type="button" aria-pressed={phase === index} onClick={() => setPhase(index)}>
                  <span aria-hidden="true">{phase > index ? <Check size={13} /> : `0${index + 1}`}</span>{name}
                </button>
              ))}
            </div>
            <div className="dr-hero-result" aria-live="polite">
              <strong>{current.title}</strong><p>{current.detail}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const clauses = [
  { label: "Objective", source: "Update support hours using the service change request.", rule: "Prepare a schedule change", citation: "§ 1.1" },
  { label: "Inputs", source: "Capture the service, requested hours and effective date.", rule: "Read service, hours and date", citation: "§ 2.1" },
  { label: "Authority", source: "Extension outside standard hours requires a service owner’s approval.", rule: "Route out-of-hours changes for approval", citation: "§ 3.2" },
  { label: "Acceptance", source: "Verify the published schedule against the approved hours and effective date.", rule: "Require matching publication evidence", citation: "§ 4.1" },
] as const;

const destinations = [
  { label: "Operations portal", detail: "Prepare the change where service owners review requests.", Icon: Workflow },
  { label: "Shared service desk", detail: "Give the reviewer the required checks and approval rule in their case queue.", Icon: Radio },
  { label: "Workflow API", detail: "Apply the same version and evidence criteria to a connected workflow.", Icon: GitBranch },
] as const;

export function DriveKnowledgeFlow() {
  const [active, setActive] = useState(2);
  const [destination, setDestination] = useState(0);
  const [replay, setReplay] = useState(0);
  const reduced = useReducedMotion();
  const selected = clauses[active]!;
  const chosen = destinations[destination]!;
  const channels = [
    "M0 35 C54 35 58 53 112 53",
    "M0 104 C53 104 64 116 112 116",
    "M0 171 C54 171 58 179 112 179",
    "M0 241 C54 241 58 242 112 242",
  ];
  return (
    <section id="capture" className="dr-section dr-capture" aria-labelledby="dr-capture-title">
      <div className="ed-wrap">
        <header className="dr-section-intro">
          <div><p className="dr-kicker">Knowledge &amp; expertise</p><h2 id="dr-capture-title">Turn a procedure into something your teams can run.</h2></div>
          <p>Select a clause to see how it becomes an instruction. Every instruction stays linked to the original procedure.</p>
        </header>

        <div className="dr-extraction">
          <div className="dr-source-document">
            <header><FileText size={21} aria-hidden="true" /><div><strong>Service change procedure</strong><span>Source document · v2.3</span></div></header>
            {clauses.map(({ label, source, citation }, index) => (
              <button key={label} aria-pressed={active === index} type="button" onClick={() => setActive(index)}>
                <span className="dr-doc-clause"><strong>{label}</strong><span>{citation}</span></span><span>{source}</span>
              </button>
            ))}
          </div>

          <motion.div key={replay} className="dr-extraction-channel" aria-hidden="true">
            <svg viewBox="0 0 112 275" preserveAspectRatio="none">
              {channels.map((path, index) => (
                <motion.path
                  key={path}
                  d={path}
                  data-active={index === active}
                  initial={reduced ? false : { pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: reduced ? 0 : 0.47, delay: reduced ? 0 : index * 0.085 }}
                />
              ))}
              <motion.path key={active} d={channels[active]} className="dr-channel-sweep" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 0.65 }} />
            </svg>
          </motion.div>

          <div className="dr-rulebook">
            <header><Workflow size={22} aria-hidden="true" /><div><strong>Service change</strong><span>Reusable expertise · v2.3</span></div></header>
            {clauses.map(({ label, rule }, index) => (
              <button key={label} aria-pressed={active === index} type="button" onClick={() => setActive(index)}>
                <span>{label}</span><strong>{rule}</strong>
                {active === index && <motion.span className="dr-rule-highlight" layoutId="dr-rule-highlight" transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 235, damping: 27 }} />}
              </button>
            ))}
          </div>
        </div>

        <div className="dr-extraction-caption">
          <p aria-live="polite"><strong>{selected.citation} · {selected.label}</strong> {selected.rule}.</p>
          <button className="dr-flat-button" type="button" onClick={() => setReplay(replay + 1)}><RotateCcw size={15} aria-hidden="true" /> Replay extraction</button>
        </div>

        <div className="dr-deploy" id="reuse">
          <div><p className="dr-kicker">Reuse</p><h3>One procedure, three places to use it.</h3><p>Keep the approval rule and evidence requirements intact when work moves to a different system.</p></div>
          <div className="dr-destinations">
            <div role="group" aria-label="Reuse destinations">
              {destinations.map(({ label, Icon }, index) => <button key={label} type="button" aria-pressed={destination === index} onClick={() => setDestination(index)}><Icon size={19} aria-hidden="true" /> {label}<ArrowRight size={16} aria-hidden="true" /></button>)}
            </div>
            <p aria-live="polite"><span>Service change · v2.3</span>{chosen.detail}</p>
          </div>
        </div>
        <a className="dr-text-link dr-next" href="#execution-modes">Open the execution workspace <ArrowDown size={16} aria-hidden="true" /></a>
      </div>
    </section>
  );
}
