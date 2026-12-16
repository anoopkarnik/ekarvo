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
  CornerUpRight,
} from "lucide-react";
import { productPaths } from "@/components/landing/ekarvo/editorial/Editorial";
import { mountField } from "./field";
import { WeavePrint } from "./WeavePrint";
import { signals, amount, heights } from "./signals";
import s from "./home.module.css";

const chapters = [
  ["opening", "Overview"],
  ["fragments", "Fragmentation"],
  ["pulse", "Pulse"],
  ["drive", "Drive"],
  ["evidence", "Together"],
  ["vision", "Vision"],
] as const;
const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];

function Markers({
  index,
  matched,
  lens,
}: {
  index: number;
  matched: boolean;
  lens: number;
}) {
  if (index === 1)
    return (
      <div className={s.tags}>
        <span>Work queues</span>
        <span>Team knowledge</span>
        <span>Business systems</span>
      </div>
    );
  if (index === 2)
    return (
      <div className={s.chart}>
        {heights(lens).map((v, i) => (
          <div key={i} style={{ left: i * 25 + "%" }}>
            <span style={{ bottom: v * 100 + "%" }}>{amount(lens, i)}</span>
            <b>{days[i]}</b>
          </div>
        ))}
      </div>
    );
  if (index === 3)
    return (
      <div className={s.path}>
        <span>Invoice</span>
        <span>Order</span>
        <span>Receipt</span>
        <span>{matched ? "Match" : "Exception"}</span>
        <span data-review={matched ? undefined : ""}>
          {matched ? <Check /> : <CornerUpRight />}
          {matched ? "Verified" : "Review"}
        </span>
      </div>
    );
  if (index === 4)
    return (
      <div className={s.loop}>
        <span>Pulse</span>
        <span>Drive</span>
      </div>
    );
  return null;
}

export default function OperatingFlow() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [interactive, setInteractive] = useState(false);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [matched, setMatched] = useState(true);
  const [lens, setLens] = useState(0);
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
    () => field.current?.configure(paused, matched, lens),
    [paused, matched, lens],
  );

  function print(index: number) {
    return (
      !ready && (
        <div className={s.print} data-scene={index} aria-hidden="true">
          <WeavePrint index={index} matched={matched} lens={lens} />
          <Markers index={index} matched={matched} lens={lens} />
        </div>
      )
    );
  }
  const metric = signals[lens]!;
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
            <Markers index={active} matched={matched} lens={lens} />
          </div>
        )}
      </div>
      <div className={s.chapters}>
        <section id="opening" className={s.hero}>
          <div>
            <p className={s.label}>Intelligent delivery infrastructure</p>
            <h1>
              An enterprise <br />
              that acts <em>as one.</em>
            </h1>
            <p>
              <strong>Ekarvo Pulse</strong> shows where delivery is at risk.{" "}
              <strong>Ekarvo Drive</strong> turns expert procedures into
              autonomous action your teams can govern and verify.
            </p>
            <a className={s.follow} href="#fragments">
              <ArrowDown size={18} />
              Explore the story
            </a>
          </div>
        </section>
        <section id="fragments" className={s.breaks}>
          <div>
            <p className={s.label}>Fragmented operations</p>
            <h2>
              One commitment.
              <br />
              Too many handoffs.
            </h2>
            <p>
              A deadline sits in a queue. A specialist knows the exception rule.
              Another system holds the proof. Every shift has to put the pieces
              back together.
            </p>
          </div>
          {print(1)}
        </section>
        <section id="pulse" className={s.pulse}>
          <div>
            <p className={s.label}>
              <Activity size={18} /> Ekarvo Pulse{" "}
              <span>Operational intelligence</span>
            </p>
            <h2>See the whole operation.</h2>
            <p>
              Pulse connects demand, skills, quality and cost so leaders can
              test a plan and teams can see where delivery is at risk.
            </p>
            <div className={s.sample}>
              <strong>One week in claims operations</strong>
              {interactive && (
                <div
                  className={s.options}
                  role="group"
                  aria-label="Compare sample performance measures"
                >
                  {signals.map(({ name }, i) => (
                    <button
                      key={name}
                      aria-pressed={lens === i}
                      onClick={() => setLens(i)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
              <p role="status">
                <b>
                  {amount(lens, 0)} → {amount(lens, 4)} {metric.label}.
                </b>{" "}
                {metric.insight}
                <span className="sr-only">
                  {days.map((day, i) => day + " " + amount(lens, i)).join(", ")}
                </span>
              </p>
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
              <Diamond size={16} /> Ekarvo Drive{" "}
              <span>Autonomous execution</span>
            </p>
            <h2>Autonomy with authority.</h2>
            <p>
              Drive runs approved procedures across documents, apps and APIs. It
              routes exceptions to people and verifies changes in the target
              system.
            </p>
            <div className={s.sample}>
              <strong>Invoice validation</strong>
              {interactive && (
                <div
                  className={s.options}
                  role="group"
                  aria-label="Try an invoice scenario"
                >
                  <button
                    aria-pressed={matched}
                    onClick={() => setMatched(true)}
                  >
                    Matched invoice
                  </button>
                  <button
                    aria-pressed={!matched}
                    onClick={() => setMatched(false)}
                  >
                    Price mismatch
                  </button>
                </div>
              )}
              <p role="status">
                {matched ? (
                  <>
                    <b>Record verified.</b> Invoice, order and receipt agree.
                    Drive confirms the ledger entry.
                  </>
                ) : (
                  <>
                    <b>Sent for review.</b> The price exceeds the order. Drive
                    waits for the buyer before posting.
                  </>
                )}
              </p>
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
            <h2>Let each outcome inform the next decision.</h2>
            <p>
              Start with either product. Combine them to find where rework
              drains capacity in Pulse and run earlier checks with Drive.
            </p>
            <p>
              Teams can compare verified outcomes with the plan, refine the
              procedure and approve it for the next shift.
            </p>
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
              What one team learns,
              <br />
              every team can use.
            </h2>
            <p>
              We’re building Ekarvo so expertise can travel across global
              delivery networks while each team keeps authority over its work.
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
