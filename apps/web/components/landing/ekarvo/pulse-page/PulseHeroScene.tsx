"use client";

import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { Activity, ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { useRef, type PointerEvent } from "react";
import { operatingWeek } from "./planningExample";

export type PulseSuiteId =
  | "plan"
  | "deliver"
  | "perform"
  | "assure"
  | "develop"
  | "economics"
  | "transform";

const timeline = [
  { day: "Mon", demand: 620, capacity: 640 },
  { day: "Tue", demand: 760, capacity: 752 },
  { day: "Wed", demand: 850, capacity: 812 },
  { day: "Thu", demand: 1040, capacity: 939 },
  {
    day: "Fri",
    demand: operatingWeek.demand,
    capacity: operatingWeek.regularCapacity,
  },
] as const;
const chartXs = [41, 148, 255, 362, 469];
const toY = (volume: number) => 212 - (volume / 1300) * 192;

function capacityBar(x: number, top: number) {
  return `M ${x - 21} 212 V ${top + 4} Q ${x - 21} ${top} ${x - 17} ${top} H ${x + 17} Q ${x + 21} ${top} ${x + 21} ${top + 4} V 212 Z`;
}

const contours = Array.from({ length: 21 }, (_, row) => {
  const lift = row * 8.2;
  return `M -60 ${314 + lift} C 185 ${336 + lift}, 260 ${64 + lift}, 529 ${180 + lift} S 887 ${404 + lift}, 1290 ${74 + lift}`;
});

export function PulseHeroScene({
  capacity,
  onPreview,
}: {
  capacity: number;
  onPreview: () => void;
}) {
  const prefersReduced = Boolean(useReducedMotion());
  const surface = useRef<HTMLDivElement>(null);
  const opening = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: opening,
    offset: ["start start", "end start"],
  });
  const contourY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const gap = Math.max(0, operatingWeek.demand - capacity);
  const chartPath = timeline
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${chartXs[index]} ${toY(point.demand)}`,
    )
    .join(" ");

  function moveSurface(event: PointerEvent<HTMLDivElement>) {
    if (prefersReduced || event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    surface.current?.style.setProperty("--pulse-tilt-x", `${y * -2}deg`);
    surface.current?.style.setProperty("--pulse-tilt-y", `${x * 2.8}deg`);
  }

  function resetSurface() {
    surface.current?.style.removeProperty("--pulse-tilt-x");
    surface.current?.style.removeProperty("--pulse-tilt-y");
  }

  return (
    <section
      ref={opening}
      className="pulse-opening"
      aria-labelledby="case-pulse-title"
    >
      <motion.svg
        className="pulse-contours"
        style={prefersReduced ? undefined : { y: contourY }}
        viewBox="0 0 1200 530"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="pulse-contour-light">
            <stop stopColor="#77c3a2" stopOpacity="0" />
            <stop offset=".44" stopColor="#77c3a2" stopOpacity=".4" />
            <stop offset=".73" stopColor="#a4dfb3" stopOpacity=".16" />
            <stop offset="1" stopColor="#77c3a2" stopOpacity=".57" />
          </linearGradient>
        </defs>
        {contours.map((path, index) => (
          <path
            key={path}
            d={path}
            stroke="url(#pulse-contour-light)"
            fill="none"
            opacity={1 - index * 0.023}
          />
        ))}
      </motion.svg>

      <div className="ed-wrap pulse-opening-grid">
        <div className="pulse-opening-copy">
          <p className="pulse-kicker">
            <Activity size={16} aria-hidden="true" /> Ekarvo Pulse
          </p>
          <h1 id="case-pulse-title">
            Run the operation with the whole picture.
          </h1>
          <p>
            See what’s due, what your teams can deliver, and what it costs to
            close the gap.
          </p>
          <div className="pulse-opening-actions">
            <a className="pulse-cta" href="#workflow-example">
              Explore a decision <ArrowDown size={17} aria-hidden="true" />
            </a>
            <Link className="pulse-inline-link" href="/sign-in">
              Open Pulse <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div
          className="pulse-stage"
          onPointerMove={moveSurface}
          onPointerLeave={resetSurface}
        >
          <div className="pulse-opening-screen" ref={surface}>
            <div className="pulse-screen-bar">
              <span>
                <Activity size={14} aria-hidden="true" /> Pulse / Capacity
                planning
              </span>
              <span>Next week</span>
            </div>
            <div className="pulse-screen-body">
              <div className="pulse-screen-metrics">
                <div>
                  <span>Projected gap by Friday</span>
                  <strong aria-live="polite">
                    {gap.toLocaleString("en-US")} <small>items</small>
                  </strong>
                </div>
                <span className="pulse-screen-commitment">
                  <i /> 1,200 items due
                </span>
              </div>
              <svg
                className="pulse-opening-chart"
                viewBox="0 0 510 256"
                role="img"
                aria-label={`Friday demand is 1,200 items. The selected plan covers ${capacity.toLocaleString("en-US")} items.`}
              >
                {[54, 93, 132, 171, 210].map((y) => (
                  <path
                    key={y}
                    d={`M 20 ${y} H 491`}
                    stroke="currentColor"
                    opacity=".13"
                  />
                ))}
                <rect x="423" width="88" height="219" rx="7" fill="#e6eee1" />
                {timeline.map((point, index) => {
                  const x = chartXs[index] ?? 41;
                  const isFriday = index === timeline.length - 1;
                  const y = toY(isFriday ? capacity : point.capacity);
                  return (
                    <g key={point.day}>
                      {isFriday && (
                        <rect
                          x={x - 21}
                          y={toY(point.demand)}
                          width="42"
                          height={212 - toY(point.demand)}
                          rx="4"
                          fill="#e3bb87"
                        />
                      )}
                      <motion.path
                        fill={isFriday ? "#176653" : "#8ab4a0"}
                        d={capacityBar(x, y)}
                        initial={false}
                        animate={{ d: capacityBar(x, y) }}
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { type: "spring", damping: 29, stiffness: 180 }
                        }
                      />
                      <text x={x} y="243" textAnchor="middle">
                        {point.day}
                      </text>
                    </g>
                  );
                })}
                <path
                  d={chartPath}
                  fill="none"
                  stroke="#283a31"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
                {timeline.map((point, index) => (
                  <circle
                    key={point.day}
                    cx={chartXs[index]}
                    cy={toY(point.demand)}
                    r={index === 4 ? 5 : 3}
                    fill="#283a31"
                    stroke="#f5f5ed"
                    strokeWidth="1.6"
                  />
                ))}
              </svg>
              <div className="pulse-screen-footer">
                <div>
                  <span className="pulse-legend">
                    <i /> Demand
                  </span>
                  <span className="pulse-legend pulse-legend-capacity">
                    <i /> Planned capacity
                  </span>
                </div>
                <button type="button" onClick={onPreview}>
                  {capacity === operatingWeek.regularCapacity
                    ? "Preview reallocation"
                    : "Restore current plan"}{" "}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
