"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  Check,
  Diamond,
  Pause,
  Play,
  RotateCcw,
  FileText,
  Mic,
  Monitor,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { useInView, useReducedMotion } from "framer-motion";
import { productPaths } from "../editorial/Editorial";
import { Current } from "./Current";
import s from "./studio.module.css";

function useFilm(count: number) {
  const ref = useRef<HTMLDivElement>(null),
    visible = useInView(ref, { amount: 0.22 }),
    reduce = useReducedMotion();
  const [manual, setManual] = useState<boolean | null>(null),
    [index, setIndex] = useState(0);
  const playing = manual ?? (visible && !reduce);
  useEffect(() => {
    if (!visible || !playing) return;
    const timer = window.setTimeout(() => setIndex((index + 1) % count), 5600);
    return () => window.clearTimeout(timer);
  }, [count, visible, playing, index]);
  return {
    ref,
    index,
    playing,
    select: (i: number) => {
      setManual(false);
      setIndex(i);
    },
    toggle: () => setManual(!playing),
  };
}
const chain = [
  [
    "Listen",
    "A team lead requests two more hours of coverage. Drive extracts the time, service and effective date from the call.",
    "Extend coverage to 8 PM",
    "Voice · 12 January",
  ],
  [
    "Look up",
    "The scheduling agent finds the current hours and the person accountable for changing them.",
    "08:00 – 18:00",
    "Scheduling system · Rev 17",
  ],
  [
    "Apply policy",
    "Drive checks the proposed change against procedure 3.2. Two extra hours need an owner’s approval.",
    "Owner sign-off required",
    "Policy library · 3.2",
  ],
  [
    "Request approval",
    "The agent prepares the change and sends the owner the evidence. The live schedule stays untouched.",
    "Waiting for the owner",
    "Change request · SD-104",
  ],
] as const;
const icons = [Mic, Monitor, FileText, ShieldCheck];
function Engine() {
  const film = useFilm(4),
    step = chain[film.index]!;
  return (
    <div className={s.engine} ref={film.ref}>
      <div className={s.orbit}>
        <svg aria-hidden="true" viewBox="0 0 600 400">
          {Array.from({ length: 38 }, (_, i) => (
            <ellipse
              key={i}
              cx="300"
              cy="200"
              rx={167 + i * 2.6}
              ry={61 + i * 2.3}
              transform={`rotate(${-28 + i * 1.43} 300 200)`}
              fill="none"
              stroke="#ffcf86"
              opacity={i % 9 ? 0.19 : 0.66}
              strokeWidth={i % 9 ? 0.7 : 1.3}
            />
          ))}
          <circle
            cx="300"
            cy="200"
            r="140"
            stroke="#ffe4ac"
            strokeDasharray="1 8"
            fill="none"
          />
        </svg>
        <div key={step[2]} className={s.core}>
          <Diamond size={30} />
          <strong>{step[2]}</strong>
          <span>{step[3]}</span>
        </div>
      </div>
      <div className={s.steps}>
        {chain.map(([name], i) => {
          const Icon = icons[i]!;
          return (
            <button
              key={name}
              aria-pressed={film.index === i}
              onClick={() => film.select(i)}
            >
              <Icon size={17} />
              {name}
            </button>
          );
        })}
        <button
          onClick={film.toggle}
          aria-label={film.playing ? "Pause execution" : "Play execution"}
        >
          {film.playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
      </div>
      <div className={s.explain} key={step[0]}>
        {step[1]}
      </div>
    </div>
  );
}
const skills = [
  [
    "Onboarding",
    "Start from the signed offer. Give new hires the standard tools for their role.",
    "Read the role and start date",
    "Provision the standard accounts",
    "Send elevated access to Security",
    "Verify the first sign-in",
  ],
  [
    "Field service",
    "Check certification before dispatch. The job closes when the site lead signs.",
    "Read the work order",
    "Match the nearest certified technician",
    "Escalate an expired certification",
    "Check the signed completion report",
  ],
  [
    "Purchasing",
    "Match the invoice with the order and receipt. Ask me about any price difference.",
    "Extract the order and invoice",
    "Match line items against the receipt",
    "Hold price differences for the buyer",
    "Verify the ledger entry",
  ],
] as const;
function Skills() {
  const film = useFilm(3),
    skill = skills[film.index]!;
  return (
    <section className={s.studio} id="capture">
      <div className={s.bound}>
        <span className={s.label}>Drive / Skill capture</span>
        <h2>
          What does your best
          <br /> operator know?
        </h2>
        <div className={s.edit} ref={film.ref}>
          <div>
            <p>
              Record a walkthrough. Explain where you pause and why. Drive turns
              those decisions into instructions agents can follow, with the
              original recording and policy attached.
            </p>
            <div className={s.choices}>
              {skills.map(([name], i) => (
                <button
                  key={name}
                  aria-pressed={film.index === i}
                  onClick={() => film.select(i)}
                >
                  {name} <ArrowRight size={18} />
                </button>
              ))}
            </div>
          </div>
          <div className={s.training} key={skill[0]}>
            <span className={s.label}>
              <Mic size={16} /> Expert walkthrough
            </span>
            <blockquote>“{skill[1]}”</blockquote>
            <span className={s.label}>
              <Workflow size={16} /> {skill[0]} skill
            </span>
            <ol>
              {skill.slice(2).map((line, i) => (
                <li key={line} style={{ animationDelay: i * 0.36 + "s" }}>
                  <span>0{i + 1}</span>
                  {line}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
function Verification() {
  const [decision, setDecision] = useState<
    "pending" | "approved" | "returned" | "missing" | "verified"
  >("pending");
  const approved = ["approved", "missing", "verified"].includes(decision),
    done = decision === "verified";
  const reset = () => setDecision("pending");
  return (
    <section className={s.checks} id="verify">
      <div className={s.bound}>
        <span className={s.label}>Drive / Execution replay</span>
        <h2>
          The last word belongs
          <br /> to the system of record.
        </h2>
        <div className={s.edit}>
          <div>
            <p>
              Step into the owner’s seat. The team wants to extend service until
              8 PM on 12 January. Approve the change, then see what happens if
              the scheduling system never confirms it.
            </p>
            <Link href="/landing/products">
              See Pulse + Drive together <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className={s.record}>
            <span className={s.label}>SD-104 / Schedule change</span>
            <h3>
              {done
                ? "Outcome accepted"
                : decision === "returned"
                  ? "Returned for revision"
                  : decision === "missing"
                    ? "Destination receipt missing"
                    : approved
                      ? "Waiting for publication"
                      : "Awaiting your approval"}
            </h3>
            {[
              "Requested hours · 08:00 – 20:00",
              "Service owner approval",
              "Published hours and start date",
            ].map((v, i) => (
              <div className={s.person} key={v}>
                {v}
                {i === 0 || (i === 1 && approved) || done ? (
                  <Check size={19} />
                ) : (
                  <span>Pending</span>
                )}
              </div>
            ))}
            <p role="status">
              {done
                ? "Receipt P-104 matches. Pulse can now plan coverage against the verified schedule."
                : decision === "returned"
                  ? "The schedule stays unchanged. The requester can revise the hours."
                  : decision === "missing"
                    ? "Keep the request open. Pulse still uses the original schedule."
                    : approved
                      ? "2 of 3 requirements verified."
                      : "1 of 3 requirements verified."}
            </p>
            <div className={s.actions}>
              {decision === "pending" ? (
                <>
                  <button onClick={() => setDecision("approved")}>
                    Approve change
                  </button>
                  <button onClick={() => setDecision("returned")}>
                    Return for revision
                  </button>
                </>
              ) : approved && !done ? (
                <>
                  <button onClick={() => setDecision("verified")}>
                    Check matching receipt
                  </button>
                  <button onClick={() => setDecision("missing")}>
                    Check missing receipt
                  </button>
                </>
              ) : null}
              {decision !== "pending" && (
                <button onClick={reset}>
                  <RotateCcw size={14} />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
export function DriveStory() {
  return (
    <>
      <section className={s.night + " " + s.gold}>
        <Current mode="drive" />
        <div className={s.grid}>
          <div className={s.intro}>
            <span className={s.label}>
              <Diamond size={17} /> Ekarvo Drive
            </span>
            <h1>
              Teach once.
              <br />{" "}
              <em>
                Put agents <br />
                to work.
              </em>
            </h1>
            <p>
              Show Drive how your experts make decisions. Agents carry that
              knowledge across calls, documents and applications, stopping where
              your authority ends.
            </p>
            <a className={s.cta} href="#verify">
              Take the controls <ArrowDown size={16} />
            </a>
            <Link href="/landing/contact?product=autonomous-execution">
              Request a private demo <ArrowUpRight size={16} />
            </Link>
          </div>
          <Engine />
        </div>
      </section>
      <Skills />
      <Verification />
    </>
  );
}

const relay = [
  [
    "Forecast",
    "Pulse",
    "1,200",
    "requests next week",
    "Demand exceeds the team’s capacity by 200. Pulse finds the shortfall before anyone promises a date.",
  ],
  [
    "Reassign",
    "Pulse",
    "120",
    "covered by specialists",
    "An AI assistant finds 24 available hours across two qualified people. Their other commitments stay covered.",
  ],
  [
    "Delegate",
    "Drive",
    "80",
    "requests routed to agents",
    "Once the lead approves, Drive checks each record against the routing policy. It sends exceptions to a person.",
  ],
  [
    "Verify",
    "Drive",
    "78",
    "verified automatically",
    "Two requests lack receipts. Drive holds them for review and returns the evidence for the other 78.",
  ],
  [
    "Learn",
    "Pulse + Drive",
    "1,198",
    "verified · 2 still open",
    "Pulse keeps both exceptions in the next forecast. The missed checks become practice material for the team.",
  ],
] as const;
export function ProductsStory() {
  const film = useFilm(5),
    step = relay[film.index]!;
  return (
    <>
      <section className={s.night + " " + s.panorama}>
        <Current mode="both" />
        <div className={s.overview}>
          <span className={s.label}>Ekarvo Pulse + Drive</span>
          <h1>
            Work that <em>learns.</em>
          </h1>
          <p>
            Pulse brings people, AI assistants and agents into one plan. Drive
            puts that plan to work. Every verified result shapes what happens
            next.
          </p>
          <a href="#handoff" className={s.cta}>
            Follow 1,200 requests <ArrowDown size={17} />
          </a>
        </div>
        <div className={s.twins}>
          <Link href={productPaths.pulse}>
            <Activity />
            Explore Ekarvo Pulse <ArrowUpRight size={18} />
          </Link>
          <Link href={productPaths.drive}>
            <Diamond />
            Explore Ekarvo Drive <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
      <section id="handoff" className={s.checks}>
        <div className={s.bound} ref={film.ref}>
          <span className={s.label}>One week / Five decisions</span>
          <h2>Who takes the next 200?</h2>
          <div className={s.relay}>
            <div className={s.measure} key={step[0]}>
              <span className={s.label}>{step[1]}</span>
              <strong>{step[2]}</strong>
              {step[3]}
            </div>
            <div className={s.sequence}>
              <p key={step[4]}>{step[4]}</p>
              <div className={s.steps}>
                {relay.map(([name], i) => (
                  <button
                    key={name}
                    aria-pressed={film.index === i}
                    onClick={() => film.select(i)}
                  >
                    {name}
                  </button>
                ))}
                <button
                  aria-label={film.playing ? "Pause story" : "Play story"}
                  onClick={film.toggle}
                >
                  {film.playing ? <Pause size={16} /> : <Play size={16} />}
                </button>
              </div>
              <Link
                href={
                  film.index < 2
                    ? productPaths.pulse
                    : film.index === 4
                      ? productPaths.pulse + "#studio"
                      : productPaths.drive
                }
              >
                {film.index < 2
                  ? "Hear the planning conversation"
                  : film.index === 4
                    ? "Generate a coaching video"
                    : "Run the approval check"}{" "}
                <ArrowUpRight size={18} />
              </Link>
              <Link href="/landing/contact" className={s.demo}>
                Request a private demo <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
