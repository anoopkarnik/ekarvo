"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Pause,
  Play,
  Activity,
  Diamond,
  Check,
  LockKeyhole,
} from "lucide-react";
import { productPaths } from "@/components/landing/ekarvo/editorial/Editorial";
import { mountField } from "./field";
import { WeavePrint } from "./WeavePrint";
import {
  methods,
  steps,
  planFor,
  money,
  cases,
  rates,
  eligible,
  pending,
  specialist,
} from "./signals";
import s from "./home.module.css";

const chapters = [
  ["opening", "Overview"],
  ["fragments", "Workforce"],
  ["pulse", "Pulse"],
  ["drive", "Drive"],
  ["evidence", "Together"],
  ["vision", "Vision"],
] as const;
type State = { agents: number; step: number; proof: boolean; method: number };

function Markers({ index, state }: { index: number; state: State }) {
  const { agents, step, proof, method } = state;
  if (index === 1)
    return (
      <div className={s.tags}>
        {methods.map(({ title }, i) => (
          <span key={title} data-active={method === i}>
            {title}
          </span>
        ))}
      </div>
    );
  if (index === 2)
    return (
      <div className={s.dial}>
        <b>{Math.round((100 * agents) / cases)}%</b>
        <span>Autonomous</span>
      </div>
    );
  if (index === 3)
    return (
      <div className={s.procedure}>
        {step === 1 ? <LockKeyhole /> : step === 2 ? <Check /> : null}
        <span>{steps[step]!.title}</span>
      </div>
    );
  if (index === 4)
    return (
      <div className={s.gridCaption}>
        <span>{proof ? "1,140 verified" : "1,200 submitted"}</span>
        <span>{proof ? "60 awaiting proof" : "All cases counted"}</span>
      </div>
    );
  return null;
}

function Modes({
  label,
  items,
  value,
  change,
}: {
  label: string;
  items: { name: string }[];
  value: number;
  change: (choice: number) => void;
}) {
  return (
    <div role="group" aria-label={label} className={s.options}>
      {items.map(({ name }, i) => (
        <button key={name} aria-pressed={value === i} onClick={() => change(i)}>
          {name}
        </button>
      ))}
    </div>
  );
}

export default function OperatingFlow() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [interactive, setInteractive] = useState(false);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [method, setMethod] = useState(1);
  const [agents, setAgents] = useState(300);
  const [step, setStep] = useState(0);
  const [proof, setProof] = useState(true);
  const state = { method, agents, step, proof };
  const field = useRef<ReturnType<typeof mountField> | null>(null);
  useEffect(() => {
    setInteractive(true);
    const instance = mountField(
      root.current!,
      canvas.current!,
      setActive,
      setReady,
    );
    field.current = instance;
    return () => instance.dispose();
  }, []);
  useEffect(
    () => field.current?.configure(paused, method, agents / cases, step, proof),
    [paused, method, agents, step, proof],
  );

  function print(index: number) {
    return (
      !ready && (
        <div className={s.print} data-scene={index} aria-hidden="true">
          <WeavePrint index={index} {...state} />
          <Markers index={index} state={state} />
        </div>
      )
    );
  }
  const plan = planFor(agents);
  return (
    <div className={s.story} ref={root} data-chapter={active}>
      <div
        className={s.stage}
        data-field=""
        data-renderer={ready ? "webgl" : "static"}
        aria-hidden="true"
      >
        {print(0)}
        <canvas ref={canvas} />
        {ready && (
          <div className={s.annotations}>
            <Markers index={active} state={state} />
          </div>
        )}
      </div>
      <div className={s.chapters}>
        <section id="opening" className={s.hero}>
          <div>
            <p className={s.label}>The future of enterprise delivery</p>
            <h1>
              People and agents.
              <br />
              <em>One commitment.</em>
            </h1>
            <p>
              Ekarvo is building Pulse and Drive to help enterprises decide
              where AI can act, where people take the lead and how to verify the
              result.
            </p>
            <a className={s.follow} href="#fragments">
              <ArrowDown size={18} />
              Explore the story
            </a>
          </div>
        </section>
        <section id="fragments" className={s.breaks}>
          <div>
            <p className={s.label}>The future of work</p>
            <h2>Who’s on the team?</h2>
            <p>
              A customer expects one answer. The expertise to give it lives in
              calls, documents and systems across the enterprise. How should
              people and agents share the work?
            </p>
            {interactive && (
              <Modes
                label="Explore ways of working"
                items={methods}
                value={method}
                change={setMethod}
              />
            )}
            <p role="status">{methods[method]!.copy}</p>
          </div>
          {print(1)}
        </section>
        <section id="pulse" className={s.pulse}>
          <div>
            <p className={s.label}>
              <Activity size={18} /> Ekarvo Pulse{" "}
              <span>Delivery intelligence</span>
            </p>
            <h2>Who should do the work?</h2>
            <p>
              Pulse is designed to forecast demand, match work to skills and
              capacity, and test which mix of people and agents can meet
              quality, cost and service commitments.
            </p>
            <div className={s.sample}>
              <strong>
                {interactive ? "Set autonomous share" : "Work allocation"} ·
                1,200 cases
              </strong>
              {interactive && (
                <input
                  aria-label="Autonomous cases"
                  style={{
                    backgroundImage: `linear-gradient(to right, #ffd295 ${(100 * agents) / eligible}%, #5a746a ${(100 * agents) / eligible}%)`,
                  }}
                  aria-describedby="allocation"
                  type="range"
                  min={0}
                  max={eligible}
                  step={60}
                  value={agents}
                  onChange={(event) =>
                    setAgents(event.currentTarget.valueAsNumber)
                  }
                />
              )}
              <p id="allocation" role="status">
                <span className={s.mix}>
                  <b>{specialist} human-led</b>
                  <span>{plan.assisted} assisted</span>
                  <strong>{agents} autonomous</strong>
                </span>
                {money(plan.cost)} estimated delivery cost
              </p>
              <details>
                <summary>Planning assumptions</summary>
                <p>
                  300 cases need a specialist. At most {eligible} qualify for
                  autonomous work. Unit costs are {money(rates.human)} for
                  human-led, {money(rates.assisted)} for AI-assisted and{" "}
                  {money(rates.autonomous)} for autonomous work, including
                  oversight. These are illustrative rates.
                </p>
              </details>
            </div>
            <Link className={s.link} href={productPaths.pulse}>
              Explore Ekarvo Pulse <ArrowUpRight size={17} />
            </Link>
          </div>
          {print(2)}
        </section>
        <section id="drive" className={s.drive}>
          <div id="authority">
            <p className={s.label}>
              <Diamond size={16} /> Ekarvo Drive <span>Governed execution</span>
            </p>
            <h2>Give expertise a way to act.</h2>
            <p>
              We’re building Drive so teams can teach agents a procedure once,
              set limits on their authority and check the result across calls,
              desktop applications and APIs.
            </p>
            <div className={s.sample}>
              <strong>A change of destination</strong>
              {interactive && (
                <Modes
                  label="Follow a delivery change"
                  items={steps}
                  value={step}
                  change={setStep}
                />
              )}
              <p role="status">{steps[step]!.copy}</p>
              {!interactive && (
                <p>
                  Agents seek approval before changing the route and check the
                  carrier’s record to confirm it.
                </p>
              )}
            </div>
            <Link className={s.link} href={productPaths.drive}>
              Explore Ekarvo Drive <ArrowUpRight size={17} />
            </Link>
          </div>
          {print(3)}
        </section>
        <section id="evidence" className={s.together}>
          <div>
            <p className={s.label}>Pulse + Drive</p>
            <h2>What counts as done?</h2>
            <p>
              Use Pulse to plan or Drive to execute. Together, they can bring
              evidence of what actually happened back into the next decision
              about staffing, automation and cost.
            </p>
            <div className={s.sample}>
              <strong>Your plan at day’s end</strong>
              <p role="status">
                <b>${(proof ? plan.verified : plan.submitted).toFixed(2)}</b>{" "}
                per {proof ? "verified" : "submitted"} case
                <br />
                {money(plan.cost)} divided by{" "}
                {proof ? "1,140 verified results" : "1,200 submissions"}.{" "}
                {pending} still need proof.
              </p>
              {interactive && (
                <button
                  className={s.switch}
                  aria-pressed={proof}
                  onClick={() => setProof(!proof)}
                >
                  <span />
                  Require evidence
                </button>
              )}
            </div>
            <Link className={s.link} href="/landing/products">
              See how they work together <ArrowUpRight size={17} />
            </Link>
          </div>
          {print(4)}
        </section>
        <section id="vision" className={s.close}>
          <div>
            <p className={s.label}>The autonomous execution company</p>
            <h2>
              Let expertise travel.
              <br />
              Keep authority local.
            </h2>
            <p>
              Our vision is an independent system for enterprise delivery.
              Expertise travels across borders, languages and AI providers. Each
              team sets its own limits and builds on what others have proven.
            </p>
            <Link href="/landing/contact" className={s.choice}>
              Request a private demo <ArrowUpRight size={17} />
            </Link>
            <Link className={s.link} href="/landing/company">
              Our story <ArrowUpRight size={17} />
            </Link>
          </div>
          {print(5)}
        </section>
      </div>
      <nav className={s.rail} aria-label="Story chapters">
        {chapters.map(([id, name], i) => (
          <a
            key={id}
            href={"#" + id}
            title={name}
            aria-label={`0${i + 1} ${name}`}
            aria-current={interactive && active === i ? "step" : undefined}
          >
            <span>0{i + 1}</span>
            <b>{name}</b>
          </a>
        ))}
        {ready && (
          <button
            aria-label={paused ? "Resume motion" : "Pause motion"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        )}
      </nav>
    </div>
  );
}
