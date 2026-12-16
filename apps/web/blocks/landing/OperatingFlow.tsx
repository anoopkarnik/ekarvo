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
} from "lucide-react";
import { productPaths } from "@/components/landing/ekarvo/editorial/Editorial";
import { mountField } from "./field";
import { WeavePrint } from "./WeavePrint";
import {
  methods,
  pulseViews,
  driveViews,
  planFor,
  money,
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
type State = { lens: number; step: number; proof: boolean; method: number };

function Markers({ index, state }: { index: number; state: State }) {
  const { lens, step, proof, method } = state;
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
  if (index === 2 || index === 3) {
    const pulse = index === 2;
    const position = pulse ? lens : step;
    const view = (pulse ? pulseViews : driveViews)[position]!;
    return (
      <div className={s.instrument} data-product={pulse ? "pulse" : "drive"}>
        {!pulse && step === 2 && <Check className={s.confirm} />}
        <div className={s.readout} key={view.name}>
          <span>
            0{position + 1} / {view.caption}
          </span>
          <div>
            {view.labels.map((label) => (
              <b key={label}>{label}</b>
            ))}
          </div>
        </div>
      </div>
    );
  }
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
  const [lens, setLens] = useState(0);
  const [agents, setAgents] = useState(300);
  const [step, setStep] = useState(0);
  const [proof, setProof] = useState(true);
  const state = { method, lens, step, proof };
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
    () => field.current?.configure(paused, method, lens, step, proof),
    [paused, method, lens, step, proof],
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
    <div
      className={s.story}
      ref={root}
      data-chapter={active}
      data-motion={ready && !paused}
    >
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
              <em>One enterprise.</em>
            </h1>
            <p>
              <a href="#pulse">Pulse</a> models the decisions that shape your
              operations. <a href="#drive">Drive</a> turns human expertise into
              autonomous action across your enterprise.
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
            <h2>Where does expertise live?</h2>
            <p>
              In the calls your people take. In the exceptions they catch. In
              decisions that never make it into a manual. What if every team
              could draw on that judgment?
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
            <p className={s.label}>Operational intelligence</p>
            <h2>
              <Activity aria-hidden="true" />
              Pulse
            </h2>
            <h3>See the consequences before you decide.</h3>
            <p>
              Forecast demand. Match work to the skills of people and AI agents.
              See how a change in one team affects service and margin across the
              business.
            </p>
            {interactive && (
              <Modes
                label="Explore Pulse"
                items={pulseViews}
                value={lens}
                change={setLens}
              />
            )}
            <p role="status" className={s.insight}>
              <span key={lens}>{pulseViews[lens]!.copy}</span>
            </p>
            <Link className={s.link} href={productPaths.pulse}>
              Explore Ekarvo Pulse <ArrowUpRight size={17} />
            </Link>
          </div>
          {print(2)}
        </section>
        <section id="drive" className={s.drive}>
          <div id="authority">
            <p className={s.label}>Governed autonomous execution</p>
            <h2>
              <Diamond aria-hidden="true" />
              Drive
            </h2>
            <h3>Let one expert teach an entire enterprise.</h3>
            <p>
              Give teams of AI agents the skills to act across calls, documents
              and software. Set the rules for when a person takes over.
            </p>
            {interactive && (
              <Modes
                label="Explore Drive"
                items={driveViews}
                value={step}
                change={setStep}
              />
            )}
            <p role="status" className={s.insight}>
              <span key={step}>{driveViews[step]!.copy}</span>
            </p>
            <Link className={s.link} href={productPaths.drive}>
              Explore Ekarvo Drive <ArrowUpRight size={17} />
            </Link>
          </div>
          {print(3)}
        </section>
        <section id="evidence" className={s.together}>
          <div>
            <p className={s.label}>Pulse + Drive</p>
            <h2>What did it take to deliver?</h2>
            <p>
              Use Pulse to plan or Drive to execute. Connect them to measure the
              cost of each verified outcome and put that knowledge into the next
              plan.
            </p>
            <div className={s.sample}>
              <strong>Cost of 1,200 cases</strong>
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
              <details
                className={s.allocation}
                onToggle={({ currentTarget }) => {
                  // Keep the expanded controls above the sticky chapter rail.
                  if (currentTarget.open)
                    currentTarget.scrollIntoView({ block: "nearest" });
                  else if (currentTarget.contains(document.activeElement))
                    currentTarget.closest("section")?.scrollIntoView();
                }}
              >
                <summary>
                  {interactive ? "Change the workforce mix" : "Workforce mix"}
                </summary>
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
                <p id="allocation" aria-live="polite">
                  <span className={s.mix}>
                    <b>{specialist} human-led</b>
                    <span>{plan.assisted} assisted</span>
                    <strong>{agents} autonomous</strong>
                  </span>
                  {money(plan.cost)} estimated delivery cost
                </p>
                <details
                  onToggle={({ currentTarget }) => {
                    if (currentTarget.open)
                      currentTarget.scrollIntoView({ block: "nearest" });
                  }}
                >
                  <summary>Planning assumptions</summary>
                  <p>
                    300 cases need a specialist. At most {eligible} qualify for
                    autonomous work. Unit costs are {money(rates.human)} for
                    human-led, {money(rates.assisted)} for AI-assisted and{" "}
                    {money(rates.autonomous)} for autonomous work, including
                    oversight. These are illustrative rates.
                  </p>
                </details>
              </details>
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
              The enterprise that
              <br />
              learns as it works.
            </h2>
            <p>
              People define the outcome. Agents carry the work across systems.
              Every team can build on what others have proven, with the freedom
              to choose its tools and set its own rules.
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
