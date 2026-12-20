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
import { methods, pulseViews, driveViews } from "./signals";
import s from "./home.module.css";

const chapters = [
  ["opening", "Overview"],
  ["fragments", "Workforce"],
  ["pulse", "Pulse"],
  ["drive", "Drive"],
] as const;
type State = { lens: number; step: number; proof: boolean; method: number };

function Markers({ index, state }: { index: number; state: State }) {
  const { lens, step } = state;
  if (index === 1)
    return (
      <div className={s.tags}>
        {methods.map(({ title }) => (
          <span key={title} data-active="true">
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
  return null;
}

export default function OperatingFlow() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [interactive, setInteractive] = useState(false);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [frame, setFrame] = useState(0);
  const state = {
    method: 1,
    lens: active === 2 ? frame : 0,
    step: active === 3 ? frame : 0,
    proof: true,
  };
  useEffect(() => {
    if (!ready || paused || active < 2 || frame === 2) return;
    const timer = window.setTimeout(() => setFrame(frame + 1), 5300);
    return () => window.clearTimeout(timer);
  }, [ready, paused, active, frame]);
  const field = useRef<ReturnType<typeof mountField> | null>(null);
  useEffect(() => {
    setInteractive(true);
    const instance = mountField(
      root.current!,
      canvas.current!,
      (chapter) => {
        setActive(chapter);
        setFrame(0);
      },
      setReady,
    );
    field.current = instance;
    return () => instance.dispose();
  }, []);
  useEffect(
    () =>
      field.current?.configure(
        paused,
        state.method,
        state.lens,
        state.step,
        state.proof,
      ),
    [paused, state.method, state.lens, state.step, state.proof],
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
              Forecast demand across teams. Test a new staffing plan, give
              people an assistant in the moment and turn mistakes into practice
              for the next assignment.
            </p>
            <p className={s.insight} role="note">
              See where human judgment matters and where agents can take the
              lead.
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
              Show Drive how an expert works. Agents can then read documents,
              operate software, coordinate field teams and bring exceptions back
              to the right person.
            </p>
            <p className={s.insight} role="note">
              Drive verifies the result. Pulse uses it to improve the next plan.
            </p>
            <Link className={s.link} href={productPaths.drive}>
              Explore Ekarvo Drive <ArrowUpRight size={17} />
            </Link>
            <Link href="/landing/products" className={s.link}>
              See Pulse + Drive together <ArrowUpRight size={17} />
            </Link>
          </div>
          {print(3)}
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
