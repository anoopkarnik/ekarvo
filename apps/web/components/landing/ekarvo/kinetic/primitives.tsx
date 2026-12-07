"use client";

import type { ReactNode } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { SceneLifecycleState } from "./useSceneLifecycle";
import type { SceneStageSpec } from "./types";

export function KineticScene({
  label,
  eyebrow,
  title,
  lifecycle,
  theme = "dark",
  aside,
  controls = true,
  children,
}: {
  label: string;
  eyebrow?: string;
  title?: string;
  lifecycle: SceneLifecycleState;
  theme?: "dark" | "ivory" | "sage";
  aside?: ReactNode;
  controls?: boolean;
  children: ReactNode;
}) {
  return (
    <figure
      ref={lifecycle.containerRef}
      className={`ek-k-scene ek-k-scene--${theme}`}
      aria-label={label}
      data-reduced-motion={lifecycle.reducedMotion ? "true" : "false"}
      data-stage={lifecycle.stage.id}
      data-playing={lifecycle.playing ? "true" : "false"}
    >
      {(eyebrow || title || aside) && (
        <header className="ek-k-head">
          <div>
            {eyebrow && <span className="ek-k-eyebrow">{eyebrow}</span>}
            {title && <h3 className="ek-k-title">{title}</h3>}
          </div>
          {aside && <div className="ek-k-aside">{aside}</div>}
        </header>
      )}

      {children}

      {controls && (
        <SceneControls
          stages={[]}
          lifecycle={lifecycle}
          caption={lifecycle.stage.caption}
        />
      )}
    </figure>
  );
}

export function SceneViewport({
  viewBox,
  mobileFallback,
  ariaTitle,
  children,
}: {
  viewBox: string;
  mobileFallback?: ReactNode;
  ariaTitle: string;
  children: ReactNode;
}) {
  const parts = viewBox.split(/\s+/).map(Number);
  const w = parts[2] || 1000;
  const h = parts[3] || 620;

  return (
    <div className="ek-k-viewport-wrap">
      <div
        className={`ek-k-viewport${mobileFallback ? " ek-k-viewport--desktop-only" : ""}`}
        style={{ aspectRatio: `${w} / ${h}` }}
      >
        <svg
          className="ek-k-svg"
          viewBox={viewBox}
          role="img"
          aria-label={ariaTitle}
          preserveAspectRatio="xMidYMid meet"
        >
          {children}
        </svg>
      </div>
      {mobileFallback && <div className="ek-k-mobile-view">{mobileFallback}</div>}
    </div>
  );
}

export function SceneTimeline({
  stages,
  lifecycle,
}: {
  stages: readonly SceneStageSpec[];
  lifecycle: SceneLifecycleState;
}) {
  return (
    <div className="ek-k-timeline" role="group" aria-label="Scene progression">
      <div className="ek-k-stage-tabs">
        {stages.map((st, idx) => {
          const active = idx === lifecycle.stageIndex;
          return (
            <button
              key={st.id}
              type="button"
              className="ek-k-stage-btn"
              aria-pressed={active}
              onClick={() => lifecycle.goToStage(idx)}
            >
              <span className="ek-k-stage-num">0{idx + 1}</span>
              <span>{st.label}</span>
            </button>
          );
        })}
      </div>
      <div className="ek-k-progress-track" aria-hidden="true">
        <div
          className="ek-k-progress-fill"
          style={{
            transform: `scaleX(${Math.max(0.06, lifecycle.progress)})`,
          }}
        />
      </div>
    </div>
  );
}

export function SceneControls({
  stages,
  lifecycle,
  caption,
}: {
  stages: readonly SceneStageSpec[];
  lifecycle: SceneLifecycleState;
  caption?: string;
}) {
  return (
    <figcaption className="ek-k-controls">
      <div className="ek-k-controls-left">
        <button
          type="button"
          className="ek-k-icon-btn"
          onClick={lifecycle.togglePlay}
          aria-label={lifecycle.playing ? "Pause scene animation" : "Play scene animation"}
          disabled={lifecycle.reducedMotion}
        >
          {lifecycle.playing ? (
            <Pause size={16} aria-hidden="true" />
          ) : (
            <Play size={16} aria-hidden="true" />
          )}
          <span>{lifecycle.playing ? "Pause" : "Play"}</span>
        </button>
        <button
          type="button"
          className="ek-k-icon-btn"
          onClick={lifecycle.replay}
          aria-label="Replay scene from beginning"
        >
          <RotateCcw size={16} aria-hidden="true" />
          <span>Replay</span>
        </button>
        {stages.length > 0 && (
          <div className="ek-k-stage-pills" role="group" aria-label="Animation stages">
            {stages.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                className="ek-k-pill"
                aria-pressed={idx === lifecycle.stageIndex}
                onClick={() => lifecycle.goToStage(idx)}
              >
                {st.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {caption && (
        <p className="ek-k-live-caption" aria-live="polite">
          {caption}
        </p>
      )}
    </figcaption>
  );
}

export function ReducedMotionScene({
  summary,
  items,
}: {
  summary: string;
  items: readonly { label: string; detail: string }[];
}) {
  return (
    <div className="ek-k-reduced">
      <p className="ek-k-reduced-summary">{summary}</p>
      <dl className="ek-k-reduced-list">
        {items.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.detail}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function ScrollScene({
  id,
  className = "",
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`ek-k-scroll-section ${className}`.trim()}>
      {children}
    </section>
  );
}

/** Procedural vector packet representing a tracked commitment or work item across scenes. */
export function WorkObject({
  x,
  y,
  idLabel,
  sublabel,
  tone = "sage",
  scale = 1,
  opacity = 1,
}: {
  x: number;
  y: number;
  idLabel: string;
  sublabel?: string;
  tone?: "sage" | "teal" | "amber" | "risk" | "ivory";
  scale?: number;
  opacity?: number;
}) {
  const palette = {
    sage: { fill: "#B9DCCE", stroke: "#102F29", ink: "#102F29" },
    teal: { fill: "#176B61", stroke: "#B9DCCE", ink: "#F3F1EB" },
    amber: { fill: "#E7BA78", stroke: "#4B300A", ink: "#2A1B05" },
    risk: { fill: "#B44C2E", stroke: "#FAD7CB", ink: "#FFF8F5" },
    ivory: { fill: "#F3F1EB", stroke: "#176B61", ink: "#102F29" },
  }[tone];

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      style={{ opacity, transition: "opacity 280ms ease" }}
    >
      <rect
        x={-48}
        y={-22}
        width={96}
        height={44}
        rx={6}
        fill={palette.fill}
        stroke={palette.stroke}
        strokeWidth={1.6}
      />
      <rect
        x={-40}
        y={-14}
        width={10}
        height={10}
        rx={2}
        fill={palette.stroke}
        opacity={0.25}
      />
      <text
        x={-24}
        y={-5}
        fill={palette.ink}
        fontSize={11.5}
        fontWeight={700}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {idLabel}
      </text>
      {sublabel && (
        <text
          x={-40}
          y={12}
          fill={palette.ink}
          fontSize={10}
          fontWeight={500}
          opacity={0.86}
        >
          {sublabel}
        </text>
      )}
    </g>
  );
}

/** Procedural conduit with optional directional pulse. */
export function SignalPath({
  d,
  active = false,
  tone = "teal",
  dashed = false,
  strokeWidth = 2.2,
  pulseOffset = 0,
}: {
  d: string;
  active?: boolean;
  tone?: "teal" | "sage" | "amber" | "risk" | "muted";
  dashed?: boolean;
  strokeWidth?: number;
  pulseOffset?: number;
}) {
  const color = {
    teal: "#176B61",
    sage: "#B9DCCE",
    amber: "#D28A2B",
    risk: "#B44C2E",
    muted: "#395951",
  }[tone];

  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={active ? strokeWidth : Math.max(1.2, strokeWidth - 0.6)}
        strokeOpacity={active ? 0.92 : 0.28}
        strokeDasharray={dashed ? "5 5" : undefined}
        strokeLinecap="round"
      />
      {active && (
        <path
          d={d}
          fill="none"
          stroke={tone === "risk" ? "#FAD7CB" : "#F3F1EB"}
          strokeWidth={strokeWidth}
          strokeDasharray="16 90"
          strokeDashoffset={-pulseOffset * 180}
          strokeLinecap="round"
          strokeOpacity={0.78}
        />
      )}
    </g>
  );
}

/** Composite geometric Skill Module: 5 concentric architectural layers, never stacked text cards. */
export function SkillModule({
  x,
  y,
  code = "SKL-RCM-04",
  assembly = 1,
  verified = true,
}: {
  x: number;
  y: number;
  code?: string;
  assembly?: number;
  verified?: boolean;
}) {
  const rings = [
    { label: "Permissions", r: 78, color: "#176B61", threshold: 0.72 },
    { label: "Evaluation", r: 62, color: "#2D8A7B", threshold: 0.56 },
    { label: "Constraints", r: 46, color: "#68B49E", threshold: 0.4 },
    { label: "Domain rules", r: 30, color: "#B9DCCE", threshold: 0.24 },
  ];

  return (
    <g transform={`translate(${x}, ${y})`}>
      {rings.map((ring) => {
        const visible = assembly >= ring.threshold;
        const scale = visible ? 1 : 0.88;
        return (
          <g
            key={ring.label}
            transform={`scale(${scale})`}
            style={{ opacity: visible ? 1 : 0.16, transition: "opacity 240ms ease" }}
          >
            <polygon
              points={`0,${-ring.r} ${ring.r * 0.92},${-ring.r * 0.45} ${ring.r * 0.92},${ring.r * 0.45} 0,${ring.r} ${-ring.r * 0.92},${ring.r * 0.45} ${-ring.r * 0.92},${-ring.r * 0.45}`}
              fill="#0D2722"
              fillOpacity={0.45}
              stroke={ring.color}
              strokeWidth={1.8}
            />
          </g>
        );
      })}
      <circle
        r={16}
        fill={verified && assembly >= 0.65 ? "#B9DCCE" : "#176B61"}
        stroke="#F3F1EB"
        strokeWidth={1.5}
      />
      <text
        y={-88}
        textAnchor="middle"
        fill="#F3F1EB"
        fontSize={12}
        fontWeight={700}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {code}
      </text>
      <text
        y={98}
        textAnchor="middle"
        fill="#B9DCCE"
        fontSize={11}
        fontWeight={500}
      >
        {verified && assembly >= 0.65
          ? "Authority & evaluation verified"
          : "Assembling reusable expertise"}
      </text>
    </g>
  );
}

export function EnterpriseNode({
  x,
  y,
  w = 144,
  h = 48,
  title,
  meta,
  highlighted = false,
  tone = "default",
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  title: string;
  meta?: string;
  highlighted?: boolean;
  tone?: "default" | "accent" | "warning" | "muted";
}) {
  const fill =
    highlighted
      ? "#B9DCCE"
      : tone === "accent"
        ? "#143D35"
        : tone === "warning"
          ? "#3A2218"
          : "#11332C";
  const stroke =
    highlighted
      ? "#F3F1EB"
      : tone === "warning"
        ? "#B44C2E"
        : "#2E5B50";
  const textInk = highlighted ? "#102F29" : "#F3F1EB";
  const metaInk = highlighted ? "#204A3F" : "#9EC6B6";

  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        rx={5}
        fill={fill}
        stroke={stroke}
        strokeWidth={highlighted ? 2 : 1.2}
      />
      <text
        x={12}
        y={meta ? 20 : h / 2 + 4}
        fill={textInk}
        fontSize={12}
        fontWeight={650}
      >
        {title}
      </text>
      {meta && (
        <text x={12} y={36} fill={metaInk} fontSize={10.5} fontWeight={500}>
          {meta}
        </text>
      )}
    </g>
  );
}

export function ProductWindow({
  badge,
  title,
  subtitle,
  tone = "light",
  children,
}: {
  badge: string;
  title: string;
  subtitle?: string;
  tone?: "light" | "forest";
  children: ReactNode;
}) {
  return (
    <div className={`ek-k-window ek-k-window--${tone}`}>
      <div className="ek-k-window-bar">
        <div className="ek-k-window-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <span className="ek-k-window-title">{title}</span>
        <span className="ek-k-window-badge">{badge}</span>
      </div>
      {subtitle && <p className="ek-k-window-sub">{subtitle}</p>}
      <div className="ek-k-window-body">{children}</div>
    </div>
  );
}

export function ConversationSurface({
  speaker,
  time,
  text,
  citation,
}: {
  speaker: "Operator" | "Ekarvo";
  time: string;
  text: string;
  citation?: string;
}) {
  return (
    <div className={`ek-k-turn ek-k-turn--${speaker.toLowerCase()}`}>
      <div className="ek-k-turn-meta">
        <strong>{speaker}</strong>
        <span>{time}</span>
      </div>
      <p>{text}</p>
      {citation && <span className="ek-k-citation">{citation}</span>}
    </div>
  );
}

export function EvidenceTrace({
  receiptId,
  items,
}: {
  receiptId: string;
  items: readonly { label: string; value: string; status?: "ok" | "warn" }[];
}) {
  return (
    <div className="ek-k-evidence" role="region" aria-label={`Verification evidence ${receiptId}`}>
      <div className="ek-k-evidence-head">
        <span>VERIFICATION RECEIPT</span>
        <code>{receiptId}</code>
      </div>
      <dl className="ek-k-evidence-grid">
        {items.map((item) => (
          <div key={item.label} data-status={item.status ?? "ok"}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
