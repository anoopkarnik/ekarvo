"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Pause,
  Play,
  Plus,
  Undo2,
  LockKeyhole,
} from "lucide-react";
import { productPaths } from "@/components/landing/ekarvo/editorial/Editorial";
import { mountField } from "./field";
import { WeavePrint } from "./WeavePrint";
import s from "./home.module.css";

const chapters = [
  ["opening", "Overview"],
  ["pulse", "Pulse"],
  ["authority", "Approval"],
  ["drive", "Drive"],
  ["evidence", "Evidence"],
  ["vision", "Vision"],
] as const;

function Mark() {
  return (
    <svg
      className={s.mark}
      width="50"
      height="32"
      viewBox="0 0 50 32"
      fill="none"
      aria-hidden="true"
    >
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d="M2 17 C16 17 14 3 26 3 L48 3"
          transform={`translate(0 ${i * 6})`}
          stroke="currentColor"
          strokeWidth="2.5"
        />
      ))}
    </svg>
  );
}

function Markers({ active, approved }: { active: number; approved: boolean }) {
  return (
    <>
      {active === 1 && (
        <aside className={s.legend}>
          <span>Friday’s plan</span>
          <span>100 requests per band</span>
        </aside>
      )}
      {active === 2 && (
        <span className={s.joint} aria-hidden="true">
          {approved ? <Check /> : <LockKeyhole />}
        </span>
      )}
      {active === 3 && (
        <div className={s.trail} aria-hidden="true">
          <span>SR-4082</span>
          <span>{approved ? "Read back" : "Blocked"}</span>
        </div>
      )}
      {active === 4 && (
        <div className={s.seal} aria-hidden="true">
          {approved ? <Check /> : <LockKeyhole />}
          <span>{approved ? "Role matched" : "On hold"}</span>
        </div>
      )}
    </>
  );
}
export default function OperatingFlow() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [interactive, setInteractive] = useState(false);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [approved, setApproved] = useState(true);
  const [preview, setPreview] = useState(false);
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
    () => field.current?.configure(paused, approved, preview),
    [paused, approved, preview],
  );

  function print(index: number) {
    return (
      !ready && (
        <div className={s.print} data-scene={index} aria-hidden="true">
          <WeavePrint index={index} approved={approved} preview={preview} />
          <Markers active={index} approved={approved} />
        </div>
      )
    );
  }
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
            <Markers active={active} approved={approved} />
          </div>
        )}
      </div>
      <div className={s.chapters}>
        <section id="opening" className={s.hero}>
          <div>
            <Mark />
            <h1>Expertise, woven in.</h1>
            <p>
              Ekarvo carries your team’s judgment from planning in Pulse to
              verified action in Drive.
            </p>
            <a className={s.follow} href="#pulse">
              <ArrowDown size={18} />
              Follow the work
            </a>
          </div>
        </section>
        <section id="pulse" className={s.plan}>
          <div>
            <p className={s.label}>
              Ekarvo Pulse <span /> Sample plan
            </p>
            <h2>What slips through?</h2>
            <p>
              1,200 requests are due Friday. Your teams can cover 1,000. Pulse
              shows the gap in gold.
            </p>
            <div className={s.tally}>
              <output aria-label="Requests uncovered">
                {preview ? 80 : 200}
              </output>{" "}
              uncovered
            </div>
            {interactive && (
              <button className={s.choice} onClick={() => setPreview(!preview)}>
                {preview ? <Undo2 size={17} /> : <Plus size={17} />}
                {preview ? "Undo transfer" : "Model a transfer"}
              </button>
            )}
            {interactive && (
              <p className={s.detail}>
                {preview
                  ? "The plan covers 1,120. The other team keeps its minimum staffing."
                  : "Two qualified people could cover 120 more requests."}
              </p>
            )}
            <Link className={s.link} href={productPaths.pulse}>
              Explore Ekarvo Pulse <ArrowUpRight size={17} />
            </Link>
          </div>
          {print(1)}
        </section>
        <section id="authority" className={s.authorization}>
          <div>
            <p className={s.label}>
              Sample request <span /> SR-4082
            </p>
            <h2>A handoff needs permission.</h2>
            <p>
              To help cover Friday’s gap, a colleague needs elevated access.
              Their manager signed off. The security owner has the final say.
            </p>
            {interactive ? (
              <div
                className={s.options}
                role="group"
                aria-label="Simulate the security owner's decision"
              >
                <button
                  className={s.choice}
                  aria-pressed={approved}
                  onClick={() => setApproved(true)}
                >
                  Approve access
                </button>
                <button
                  className={s.choice}
                  aria-pressed={!approved}
                  onClick={() => setApproved(false)}
                >
                  Hold
                </button>
              </div>
            ) : (
              <p>In this example the security owner approves access.</p>
            )}
            <a href="#drive" className={s.link}>
              See what happens <ArrowDown size={17} />
            </a>
          </div>
          {print(2)}
        </section>
        <section id="drive" className={s.run}>
          <div>
            <p className={s.label}>
              Ekarvo Drive <span /> Access control v4
            </p>
            <h2>
              {approved
                ? "The rule travels with the work."
                : "The request stays on hold."}
            </h2>
            <p>
              {approved
                ? "Drive follows the specialist’s procedure, applies the approved role, then reads the permissions back from the target system."
                : "Drive keeps the request with the security owner. The manager’s signature alone can’t authorize the change."}
            </p>
            <Link className={s.link} href={productPaths.drive}>
              Explore Ekarvo Drive <ArrowUpRight size={17} />
            </Link>
          </div>
          {print(3)}
        </section>
        <section id="evidence" className={s.receipt}>
          <div>
            <p className={s.label}>
              Evidence <span /> SR-4082
            </p>
            <h2>{approved ? "Access verified." : "No access granted."}</h2>
            <p>
              {approved
                ? "The assigned role matches the approval. The next shift can see who authorized it, what changed and how it was checked."
                : "The record shows why the change stopped. The next shift can pick up the review without starting over."}
            </p>
            <a href="#authority" className={s.link}>
              Revisit the decision <Undo2 size={17} />
            </a>
          </div>
          {print(4)}
        </section>
        <section id="vision" className={s.close}>
          <div>
            <Mark />
            <h2>
              What one team learns,
              <br />
              every team can use.
            </h2>
            <p>
              We’re building Ekarvo so expert judgment can travel across shifts,
              systems and borders while each team keeps authority over its work.
            </p>
            <Link href="/landing/contact" className={s.choice}>
              Bring a workflow <ArrowUpRight size={17} />
            </Link>
            <Link className={s.link} href="/landing/company">
              Our story <ArrowUpRight size={17} />
            </Link>
          </div>
          {print(5)}
        </section>
      </div>
      <nav className={s.rail} aria-label="Workflow chapters">
        {chapters.map(([id, name], i) => (
          <a
            key={id}
            href={"#" + id}
            title={name}
            aria-label={`0${i + 1} ${name}`}
            aria-current={interactive && active === i ? "step" : undefined}
          >
            <span>0{i + 1}</span>
          </a>
        ))}
        <b>
          {active > 0 && active < 5
            ? "Illustrative workflow"
            : active === 0
              ? "The Ekarvo weave"
              : "Our vision"}
        </b>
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
