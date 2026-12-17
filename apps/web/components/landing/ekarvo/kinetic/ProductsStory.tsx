"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
  useMotionValue,
  useSpring,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Check,
  CircleDot,
  CodeXml,
  FileText,
  Layers3,
  Monitor,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import styles from "./operations-relay.module.css";

const pulse = "/landing/products/operations-os";
const drive = "/landing/products/autonomous-execution";
const spring = { type: "spring", stiffness: 260, damping: 30 } as const;
const demand = 1200;
const baseline = 1000;
const reassigned = 120;
const eligible = 80;

const stages = [
  {
    title: "See the constraint",
    detail: "A request surge leaves next week 200 cases short.",
    allocation: baseline,
    state: "Capacity gap",
  },
  {
    title: "Build the plan",
    detail:
      "Reassign qualified capacity for 120 cases and check which of the remaining 80 can run under policy.",
    allocation: baseline + reassigned,
    state: "Eligibility review",
  },
  {
    title: "Verify the work",
    detail:
      "Eligible cases follow the standard path. Requests outside policy stay with a reviewer.",
    allocation: baseline + reassigned + eligible,
    state: "Exception held",
  },
] as const;

const stations = [
  {
    name: "Documents",
    icon: FileText,
    title: "Read the request",
    detail:
      "Extract the requested access, the requester and the stated business reason.",
    artifact: "Access request · SR-4082",
    facts: [
      ["Requested change", "Elevated access"],
      ["Business reason", "Coverage handover"],
      ["Manager sign-off", "Attached"],
    ],
    stage: "Three fields extracted",
  },
  {
    name: "Applications",
    icon: Monitor,
    title: "Find the source record",
    detail:
      "Open the matching service record and check what the requester already has.",
    artifact: "Service desk · SR-4082",
    facts: [
      ["Current access", "Standard"],
      ["Requested access", "Elevated"],
      ["Assigned team", "Service operations"],
    ],
    stage: "Request matched",
  },
  {
    name: "APIs",
    icon: CodeXml,
    title: "Check the rule",
    detail:
      "Look up the policy for this access tier and retain the rule used for the decision.",
    artifact: "Policy service · SR-4082",
    facts: [
      ["Policy revision", "Access control v4"],
      ["Requested tier", "Elevated"],
      ["Required approval", "Security owner"],
    ],
    stage: "Additional approval required",
  },
  {
    name: "Voice",
    icon: AudioLines,
    title: "Explain the hold",
    detail:
      "An operator can ask why the request is waiting and hear which decision is still needed.",
    artifact: "Operator conversation · SR-4082",
    facts: [
      ["Question", "What is blocking this request?"],
      ["Answer", "Security owner approval"],
      ["Evidence", "Access control v4"],
    ],
    stage: "Reason available",
  },
  {
    name: "Human assistance",
    icon: UsersRound,
    title: "Put the decision in the right hands",
    detail:
      "The security owner receives the request, applicable policy and supporting evidence.",
    artifact: "Approval queue · SR-4082",
    facts: [
      ["Sent for review", "Elevated access"],
      ["Reviewer", "Security owner"],
      ["Change applied", "Pending decision"],
    ],
    stage: "Awaiting approval",
  },
] as const;

function number(value: number) {
  return value.toLocaleString("en-US");
}

function handleArrowNavigation(
  event: KeyboardEvent<HTMLButtonElement>,
  index: number,
  count: number,
  select: (index: number) => void,
) {
  const keys: Record<string, number> = {
    ArrowRight: (index + 1) % count,
    ArrowLeft: (index + count - 1) % count,
    Home: 0,
    End: count - 1,
  };
  const target = keys[event.key];
  if (target === undefined) return;
  event.preventDefault();
  select(target);
  event.currentTarget.parentElement
    ?.querySelectorAll("button")
    [target]?.focus();
}

function FieldRibbons() {
  const id = useId();

  return (
    <svg
      className={styles.ribbons}
      viewBox="0 0 1200 560"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#2e9a80" stopOpacity="0" />
          <stop offset=".42" stopColor="#79d4b4" />
          <stop offset=".72" stopColor="#77c3a6" />
          <stop offset="1" stopColor="#e3c389" stopOpacity="0" />
        </linearGradient>
      </defs>
      {Array.from({ length: 22 }, (_, i) => {
        const n = i / 21;
        return (
          <path
            key={i}
            d={`M-110 ${510 - 120 * n} C 155 ${370 + 95 * n} 220 ${550 - 92 * n} 510 ${445 - 150 * n} S 870 ${72 + 185 * n} 1300 ${148 - 145 * n}`}
            fill="none"
            stroke={`url(#${id})`}
            strokeOpacity={0.1 + n * 0.26}
            strokeWidth={n > 0.9 ? 1.5 : 0.75}
          />
        );
      })}
    </svg>
  );
}

export function ProductsHero() {
  const [active, setActive] = useState(0);
  const root = useRef<HTMLElement>(null);
  const hintId = useId();
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: root,
    offset: ["start start", "end start"],
  });
  const drift = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateY = useSpring(pointerX, { stiffness: 110, damping: 25 });
  const rotateX = useSpring(pointerY, { stiffness: 110, damping: 25 });
  const sceneScale = useTransform(scrollYProgress, [0, 0.7], [1, 0.96]);
  const sceneLift = useTransform(scrollYProgress, [0, 0.7], [0, -26]);
  const current = stages[active]!;
  const gap = demand - current.allocation;

  return (
    <section
      className={styles.hero}
      ref={root}
      aria-labelledby="products-hero-title"
    >
      <div className={`ed-wrap ${styles.heroIntro}`}>
        <div>
          <p className={styles.eyebrow}>Ekarvo Products</p>
          <h1 id="products-hero-title">
            Scale delivery, <br />
            not just headcount.
          </h1>
        </div>
        <div className={styles.heroAction}>
          <p>
            See what your teams can deliver. Put their expertise to work across
            the systems they already use.
          </p>
          <Link className={styles.primaryLink} href="/landing/contact">
            Request a private demo <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
          <a
            href="#products-conversation"
            className={styles.downLink}
            aria-label="Go to the conversation"
          >
            <ArrowDown size={21} aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className={`ed-wrap ${styles.experience}`}>
        <LayoutGroup>
          <motion.figure
            className={styles.scene}
            style={
              reduce
                ? undefined
                : { rotateX, rotateY, scale: sceneScale, y: sceneLift }
            }
            onPointerMove={(event) => {
              if (reduce || event.pointerType !== "mouse") return;
              const bounds = event.currentTarget.getBoundingClientRect();
              pointerX.set(
                ((event.clientX - bounds.left) / bounds.width - 0.5) * 3,
              );
              pointerY.set(
                ((event.clientY - bounds.top) / bounds.height - 0.5) * -2,
              );
            }}
            onPointerLeave={() => {
              pointerX.set(0);
              pointerY.set(0);
            }}
            data-step={active}
            aria-label="An operating decision moving from Pulse to Drive"
          >
            <motion.div
              className={styles.field}
              style={reduce ? undefined : { y: drift }}
            >
              <FieldRibbons />
            </motion.div>
            <svg
              viewBox="0 0 1200 440"
              preserveAspectRatio="none"
              className={styles.transfer}
              aria-hidden="true"
            >
              <path d="M 540 185 C 587 185 602 263 668 263" />
              {!reduce && (
                <circle className={styles.traveller} r="4">
                  <animateMotion
                    dur="3.6s"
                    repeatCount="indefinite"
                    path="M 540 185 C 587 185 602 263 668 263"
                  />
                </circle>
              )}
              {active === 2 && !reduce && (
                <motion.circle
                  r="5"
                  initial={{ cx: 540, cy: 185, opacity: 0 }}
                  animate={{
                    cx: [540, 583, 623, 668],
                    cy: [185, 207, 250, 263],
                    opacity: [0, 1, 1, 0],
                  }}
                  transition={{
                    duration: 0.72,
                    times: [0, 0.27, 0.68, 1],
                    ease: "easeInOut",
                  }}
                />
              )}
            </svg>
            <motion.div
              className={`${styles.surface} ${styles.pulse}`}
              animate={
                reduce
                  ? undefined
                  : { x: active === 2 ? -8 : 0, y: active === 1 ? -8 : 0 }
              }
              transition={spring}
            >
              <header className={styles.surfaceHead}>
                <span>
                  <Activity size={18} aria-hidden="true" /> Pulse
                </span>
                <span>Capacity plan</span>
              </header>
              <div className={styles.surfaceBody}>
                <div className={styles.surfaceHeading}>
                  <h2>Can we cover next week?</h2>
                  <span>Service operations</span>
                </div>
                <div
                  className={styles.meter}
                  role="img"
                  aria-label={`${number(current.allocation)} of ${number(demand)} requests planned`}
                >
                  <div className={styles.base} style={{ flexGrow: baseline }} />
                  <motion.div
                    className={styles.reassigned}
                    initial={false}
                    animate={{ flexGrow: active >= 1 ? reassigned : 0 }}
                    transition={reduce ? { duration: 0 } : spring}
                  />
                  <motion.div
                    className={styles.eligible}
                    initial={false}
                    animate={{ flexGrow: active === 2 ? eligible : 0 }}
                    transition={reduce ? { duration: 0 } : spring}
                  />
                  <motion.div
                    className={styles.short}
                    initial={false}
                    animate={{ flexGrow: gap }}
                    transition={reduce ? { duration: 0 } : spring}
                  />
                </div>
                <div className={styles.planStats}>
                  <div>
                    <strong>{number(current.allocation)}</strong>
                    <span>
                      {active === 2 ? "Conditionally planned" : "Planned"}
                    </span>
                  </div>
                  <div>
                    <strong>{gap || "0"}</strong>
                    <span>Planning gap</span>
                  </div>
                </div>
                <div className={styles.inlineFoot}>
                  {active < 2 && (
                    <motion.span
                      layoutId={reduce ? undefined : "ek-operating-decision"}
                      className={styles.decision}
                    >
                      <CircleDot size={13} aria-hidden="true" /> {current.state}
                    </motion.span>
                  )}
                  <Link href={pulse}>
                    Explore Ekarvo Pulse{" "}
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </motion.div>
            <motion.div
              className={`${styles.surface} ${styles.drive}`}
              animate={
                reduce
                  ? undefined
                  : { x: active === 2 ? 6 : 0, y: active === 2 ? -12 : 0 }
              }
              transition={spring}
            >
              <header className={styles.surfaceHead}>
                <span>
                  <Layers3 size={18} aria-hidden="true" /> Drive
                </span>
                <span>Policy check</span>
              </header>
              <div className={styles.surfaceBody}>
                <div className={styles.surfaceHeading}>
                  <h2>Verify each request.</h2>
                  <span>SR-4082</span>
                </div>
                <div className={styles.checklist}>
                  <span>
                    <Check size={15} aria-hidden="true" /> Request matched
                  </span>
                  <span>
                    <Check size={15} aria-hidden="true" /> Access tier checked
                  </span>
                  <span>
                    <ShieldCheck size={16} aria-hidden="true" />{" "}
                    {active === 2
                      ? "Security review required"
                      : "Approval rule ready"}
                  </span>
                </div>
                <div className={styles.inlineFoot}>
                  {active === 2 && (
                    <motion.span
                      layoutId={reduce ? undefined : "ek-operating-decision"}
                      className={styles.decision}
                    >
                      <CircleDot size={13} aria-hidden="true" /> {current.state}
                    </motion.span>
                  )}
                  <Link href={drive}>
                    Explore Ekarvo Drive{" "}
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.figure>
        </LayoutGroup>
        <div
          className={styles.stageRail}
          role="group"
          aria-label="Follow the operating decision"
        >
          {stages.map((stage, index) => (
            <button
              key={stage.title}
              type="button"
              aria-label={stage.title}
              aria-describedby={`${hintId}-${index}`}
              aria-pressed={active === index}
              onClick={() => setActive(index)}
              onKeyDown={(event) =>
                handleArrowNavigation(event, index, stages.length, setActive)
              }
            >
              <span>{stage.title}</span>
              <span id={`${hintId}-${index}`}>{stage.detail}</span>
            </button>
          ))}
        </div>
        <p className={styles.live} aria-live="polite">
          {current.detail}
        </p>
      </div>
    </section>
  );
}

export function ProductsSurfaces() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const selection = stations[active]!;
  const points = [
    [68, 112],
    [211, 48],
    [380, 91],
    [526, 55],
    [645, 141],
  ] as const;
  const [x, y] = points[active]!;
  return (
    <section className={styles.fabric} aria-labelledby="connected-work-title">
      <div className="ed-wrap">
        <div className={styles.fabricHead}>
          <div>
            <p className={styles.eyebrow}>Connected capabilities</p>
            <h2 id="connected-work-title">Follow the work.</h2>
          </div>
          <p>
            One request moves across five places. Its source, rules and approval
            history stay attached.
          </p>
        </div>
        <div className={styles.fabricGrid}>
          <div className={styles.fabricRail}>
            <div
              className={styles.stationGroup}
              role="group"
              aria-label="Choose a work surface"
            >
              {stations.map(({ name, icon: StationIcon }, index) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={active === index}
                  onClick={() => setActive(index)}
                  onKeyDown={(event) =>
                    handleArrowNavigation(
                      event,
                      index,
                      stations.length,
                      setActive,
                    )
                  }
                >
                  <StationIcon size={19} aria-hidden="true" />
                  <span>{name}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              ))}
            </div>
            <Link href="/landing/platform" className={styles.textLink}>
              Explore the platform <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className={styles.flow}>
            <svg
              className={styles.flowMap}
              viewBox="0 0 708 181"
              aria-hidden="true"
            >
              <path d="M-28 166 Q 41 140 68 112 C 116 68 154 40 211 48 S 307 114 380 91 S 484 39 526 55 S 597 123 645 141 Q 691 159 740 129" />
              {points.map(([cx, cy]) => (
                <circle key={cx} cx={cx} cy={cy} r="6" />
              ))}
              <motion.circle
                r="14"
                initial={false}
                animate={{ cx: x, cy: y }}
                transition={reduced ? { duration: 0 } : spring}
                className={styles.markerHalo}
              />
              <motion.circle
                r="6.5"
                initial={false}
                animate={{ cx: x, cy: y }}
                transition={reduced ? { duration: 0 } : spring}
                className={styles.marker}
              />
            </svg>
            <AnimatePresence
              initial={false}
              mode={reduced ? "sync" : "popLayout"}
            >
              <motion.article
                className={styles.artifact}
                key={selection.name}
                initial={reduced ? false : { opacity: 0, y: 13, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: 0 } }
                    : { opacity: 0, y: -9 }
                }
                transition={spring}
              >
                <div className={styles.artifactCopy}>
                  <span className={styles.eyebrow}>{selection.artifact}</span>
                  <h3>{selection.title}</h3>
                  <p>{selection.detail}</p>
                </div>
                <dl>
                  {selection.facts.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <span className={styles.artifactStatus}>
                  <CircleDot size={14} aria-hidden="true" /> {selection.stage}
                </span>
              </motion.article>
            </AnimatePresence>
            <p className={styles.live} role="status">
              {selection.stage}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
