"use client";

import { useId, useState } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  ClipboardCheck,
  MessagesSquare,
} from "lucide-react";
import styles from "./company.module.css";

const chapters = [
  {
    name: "Capture",
    icon: MessagesSquare,
    title: "Turn judgment into a procedure.",
    detail:
      "A specialist records the checks, evidence and exceptions behind a recurring decision.",
  },
  {
    name: "Review",
    icon: BookOpenCheck,
    title: "Give the procedure a scope.",
    detail:
      "A reviewer confirms where it applies, who may use it and when to escalate.",
  },
  {
    name: "Apply",
    icon: ClipboardCheck,
    title: "Carry the procedure into another team.",
    detail:
      "Another team follows the reviewed steps in its own tools and captures the result for the next review.",
  },
] as const;

const routes = [
  "M120 133 C186 133 222 180 322 180",
  "M322 180 C414 180 458 103 532 103",
  "M322 180 C414 180 458 256 532 256",
] as const;

export function DeliveryPanorama() {
  const [chapter, setChapter] = useState(0);
  const id = useId();
  const current = chapters[chapter]!;

  return (
    <figure className={styles.panorama} data-chapter={chapter}>
      <div className={styles.network}>
        <svg
          viewBox="0 0 652 350"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={`${id}-grid`}
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M24 0H0V24"
                fill="none"
                stroke="#b9dcce"
                strokeOpacity=".13"
              />
            </pattern>
            <radialGradient id={`${id}-light`}>
              <stop stopColor="#5c8d76" stopOpacity=".36" />
              <stop offset="1" stopColor="#5c8d76" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path d="M0 0H652V350H0Z" fill={`url(#${id}-grid)`} />
          <ellipse
            cx="322"
            cy="180"
            rx="255"
            ry="165"
            fill={`url(#${id}-light)`}
          />
          <g fill="none" stroke="#accabb" strokeOpacity=".18">
            {[54, 77, 100, 125].map((radius) => (
              <circle key={radius} cx="322" cy="180" r={radius} />
            ))}
          </g>
          {routes.map((route, index) => (
            <g key={route}>
              <path d={route} className={styles.route} />
              {chapter === (index === 0 ? 1 : 2) && (
                <path d={route} pathLength="1" className={styles.transfer} />
              )}
            </g>
          ))}
        </svg>
        <div className={styles.sourceNode} data-active={chapter === 0}>
          <MessagesSquare aria-hidden="true" size={19} />
          <span>Specialist</span>
        </div>
        <div className={styles.libraryNode} data-active={chapter === 1}>
          <BookOpenCheck aria-hidden="true" size={22} />
          <span>Reviewed procedure</span>
        </div>
        <div className={styles.teamNode} data-active={chapter === 2}>
          <ClipboardCheck aria-hidden="true" size={18} />
          <span>Team A</span>
        </div>
        <div className={styles.secondTeamNode} data-active={chapter === 2}>
          <ClipboardCheck aria-hidden="true" size={18} />
          <span>Team B</span>
        </div>
      </div>
      <figcaption className={styles.caption}>
        <div
          className={styles.chapterControls}
          role="group"
          aria-label="How expertise travels"
        >
          {chapters.map(({ name, icon: Icon }, index) => (
            <button
              key={name}
              type="button"
              aria-pressed={chapter === index}
              onClick={() => setChapter(index)}
            >
              <Icon aria-hidden="true" size={16} />
              {name}
            </button>
          ))}
        </div>
        <div className={styles.chapterDescription} aria-live="polite">
          <ArrowRight size={19} aria-hidden="true" />
          <div>
            <strong>{current.title}</strong>
            <p>{current.detail}</p>
          </div>
        </div>
      </figcaption>
    </figure>
  );
}
