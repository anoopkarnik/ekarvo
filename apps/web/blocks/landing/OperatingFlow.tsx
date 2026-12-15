"use client";

import { memo, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Pause, Play } from "lucide-react";
import { productPaths } from "@/components/landing/ekarvo/editorial/Editorial";
import { mountField } from "./field";
import s from "./home.module.css";

const chapters = ["Overview", "Pulse", "Approval", "Drive", "Evidence"];
const ids = ["opening", "pulse", "authority", "drive", "evidence"];

const Fallback = memo(function Fallback({
  chapter,
  held,
}: {
  chapter: number;
  held: boolean;
}) {
  return (
    <svg viewBox="-300 -300 600 600" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="field-rim" x2=".65" y2="1">
          <stop stopColor="#ffdfa4" />
          <stop offset=".38" stopColor="#b3ffdd" />
          <stop offset=".75" stopColor="#28ae99" />
          <stop offset="1" stopColor="#e2ffbd" />
        </linearGradient>
      </defs>
      {Array.from({ length: 56 }, (_, i) => {
        const a = (i / 56) * Math.PI * 2;
        return (
          <path
            key={i}
            stroke={held ? "#ffc477" : "url(#field-rim)"}
            opacity={i % 4 ? 0.42 : 0.9}
            strokeWidth={i % 4 ? 0.9 : 1.45}
            strokeDasharray={i % 3 ? "1 3" : undefined}
            d={Array.from({ length: 91 }, (_, j) => {
              const t = (j * Math.PI) / 45;
              const point = (x: number, y: number) =>
                (j ? "L" : "M") + Math.round(x) + " " + Math.round(y);
              const u = j / 90;
              if (chapter === 1)
                return point(
                  500 * u - 250,
                  70 * ((i % 3) - 1) +
                    30 * Math.sin(a) -
                    88 * Math.exp(-Math.pow((u - 0.62) * 6, 2)) +
                    40 * Math.sin(t * 1.6 + a * 0.65),
                );
              if (chapter === 2 || held)
                return point(
                  (held ? 96 + 22 * Math.sin(a) : 150 + 44 * Math.sin(a)) *
                    Math.cos(t) +
                    (i % 2 ? 1 : -1) * (held ? 142 : 62),
                  (150 + 44 * Math.cos(a)) * Math.sin(t),
                );
              if (chapter === 3)
                return point(
                  490 * u - 245,
                  95 * Math.sin(t * 1.55 + a * 0.3 + (i % 2) * Math.PI) -
                    160 * u +
                    80,
                );
              if (chapter === 4) {
                const radius = 72 + 33 * (i % 5) + 12 * Math.cos(a);
                return point(radius * Math.cos(t), radius * Math.sin(t));
              }
              const r = 184 + 70 * Math.cos(a + 2 * t) + 24 * Math.sin(2 * t);
              return (
                (j ? "L" : "M") +
                Math.round(r * Math.cos(t)) +
                " " +
                Math.round(
                  0.84 * r * Math.sin(t) +
                    58 * Math.sin(a + 2 * t) -
                    42 * Math.cos(t),
                )
              );
            }).join("")}
          />
        );
      })}
    </svg>
  );
});

export default function OperatingFlow() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [interactive, setInteractive] = useState(false);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [approved, setApproved] = useState(true);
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
    () => field.current?.configure(paused, approved),
    [paused, approved],
  );
  return (
    <div ref={root} className={s.story}>
      <div
        className={s.stage}
        data-field=""
        data-renderer={ready ? "webgl" : "static"}
      >
        <div className={s.art} aria-hidden="true">
          <Fallback
            chapter={ready ? 0 : active}
            held={!ready && !approved && active >= 2}
          />
          <canvas ref={canvas} />
          {active === 4 && approved && <span className={s.verify}>19:00</span>}
        </div>
      </div>
      <div className={s.chapters}>
        <section id="opening">
          <div>
            <p className={s.tag}>Enterprise operations</p>
            <h1>
              Work moves <em>as one.</em>
            </h1>
            <p>
              Across teams, tools and time zones, Pulse finds the gaps in your
              plan. Drive carries out approved changes and verifies the result.
            </p>
            <a className={s.action} href="#pulse">
              Follow the work <ArrowDown size={19} />
            </a>
          </div>
        </section>
        <section id="pulse">
          <div>
            <p className={s.tag}>Ekarvo Pulse · Example</p>
            <h2>
              Friday’s gap <em>is 200 cases.</em>
            </h2>
            <p>
              Pulse brings three queues into one plan. Of the 1,200 cases due
              Friday, qualified staff can cover 1,000. The rest need a decision.
            </p>
            <Link className={s.action} href={productPaths.pulse}>
              Explore Ekarvo Pulse <ArrowUpRight size={18} />
            </Link>
          </div>
        </section>
        <section id="authority">
          <div>
            <p className={s.tag}>Service owner · Your decision</p>
            <h2>
              Two more hours. <em>Your call.</em>
            </h2>
            <p>
              Support normally closes at 17:00. Only you can approve the team’s
              request to stay open until 19:00.
            </p>
            {interactive ? (
              <div
                className={s.choice}
                role="group"
                aria-label="Simulate the service owner’s decision"
              >
                <button
                  aria-pressed={approved}
                  onClick={() => setApproved(true)}
                >
                  Approve extension
                </button>
                <button
                  aria-pressed={!approved}
                  onClick={() => setApproved(false)}
                >
                  Hold
                </button>
              </div>
            ) : (
              <p>In this example, the owner approves the extension.</p>
            )}
            <a className={s.next} href="#drive">
              See what happens <ArrowDown size={16} />
            </a>
          </div>
        </section>
        <section id="drive">
          <div>
            <p className={s.tag}>
              Ekarvo Drive · {approved ? "Approved" : "On hold"}
            </p>
            <h2>
              {approved ? (
                <>
                  One decision. <em>Two systems.</em>
                </>
              ) : (
                <>
                  The change <em>stops here.</em>
                </>
              )}
            </h2>
            <p>
              {approved
                ? "Drive follows the team’s procedure to update the support schedule, then reads the public service page to check what customers actually see."
                : "Without the service owner’s approval, Drive leaves the schedule untouched. The proposed extension stays with the owner for review."}
            </p>
            <Link className={s.action} href={productPaths.drive}>
              Explore Ekarvo Drive <ArrowUpRight size={18} />
            </Link>
          </div>
        </section>
        <section id="evidence">
          <div>
            <p className={s.tag}>
              Evidence · {approved ? "Hours verified" : "No change"}
            </p>
            <h2>
              Support closes <em>at {approved ? "19:00" : "17:00"}.</em>
            </h2>
            <p>
              {approved
                ? "The published hours match the request. To find out if the team cleared the backlog, check actual deliveries in Pulse."
                : "The original closing time stands. The gap remains visible in Pulse, where the lead can look for qualified staff on another team."}
            </p>
            <Link href="/landing/contact" className={s.action}>
              Bring your workflow <ArrowUpRight size={18} />
            </Link>
            <a className={s.next} href="#authority">
              Revisit the decision
            </a>
          </div>
        </section>
      </div>
      <nav className={s.rail} aria-label="Workflow chapters">
        {chapters.map((name, i) => (
          <a
            key={name}
            href={"#" + ids[i]}
            aria-label={"0" + (i + 1) + " " + name}
            aria-current={interactive && active === i ? "step" : undefined}
          >
            <span>0{i + 1}</span>
            <b>{name}</b>
          </a>
        ))}
        {ready && (
          <button
            type="button"
            aria-label={paused ? "Resume motion" : "Pause motion"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        )}
      </nav>
    </div>
  );
}
