"use client";

import { BookOpenCheck, Building2, MapPin } from "lucide-react";
import { useId, useState } from "react";
import styles from "./company.module.css";

const workstations = [
  [390, 247], [475, 267], [560, 287], [645, 307], [730, 327],
  [320, 281], [405, 301], [490, 321], [575, 341], [660, 361],
] as const;

const corridors = [
  { name: "NCR", x: 356, y: 122, focus: "Shared finance & close" },
  { name: "Pune", x: 468, y: 102, focus: "AP & procurement hubs" },
  { name: "Hyderabad", x: 616, y: 92, focus: "Healthcare RCM & clinical ops" },
  { name: "Bengaluru", x: 760, y: 112, focus: "GCC & engineering operations" },
  { name: "Chennai", x: 926, y: 126, focus: "Global support & treasury" },
] as const;

const buildings = [
  [3, 42, 134], [49, 53, 109], [108, 31, 158], [147, 51, 76],
  [203, 48, 106], [259, 66, 133], [333, 58, 89], [399, 64, 115],
  [472, 63, 102], [543, 45, 77], [596, 64, 116], [669, 47, 93],
  [726, 54, 139], [788, 61, 106], [857, 38, 154], [904, 49, 99],
  [962, 47, 131], [1017, 64, 85], [1090, 59, 115], [1158, 41, 146],
] as const;

const views = [
  {
    name: "Staffed delivery",
    detail:
      "Capacity scales linearly with headcount; teams coordinate each shift and pass specialist judgment between people.",
    icon: Building2,
  },
  {
    name: "Intelligent delivery",
    detail:
      "Corridors connect to one reusable expertise hub—carrying reviewed procedures into the work while keeping judgment with people.",
    icon: BookOpenCheck,
  },
] as const;

function Desk({ x, y, paired }: { x: number; y: number; paired: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-21 1 7-11l43 13-28 13Z" fill="#537b68" />
      <path d="M-21 1v8l43 13v-7ZM22 15v7L50 9V2Z" fill="#102f29" />
      <path d="M-13 12v16m45-11v15m11-21v13" stroke="#41675a" strokeWidth="2" />
      <path d="M2-21 23-15v15L2-6Z" fill="#0b1e1c" stroke="#87b498" strokeWidth=".9" />
      <path d="M5-17 19-13v7L5-10Z" fill={paired ? "#d1efad" : "#8bb59a"} />
      <path d="M11-4v6m-5 0 11 3" stroke="#afc8a4" strokeWidth="1.3" />
      <path d="M11 16c-4-8 4-14 11-14s13 9 11 16l-8 7-12-3Z" fill="#b48a62" />
      <circle cx="22" cy="4" r="5.1" fill="#e6b48a" />
      <path d="M13 23v7l11 4 10-8v-8" fill="#1d3e33" stroke="#769477" strokeWidth="1.1" />
    </g>
  );
}

export function DeliveryPanorama() {
  const [view, setView] = useState(1);
  const [activeCorridor, setActiveCorridor] = useState<number>(3);
  const ids = useId();
  const connected = view === 1;
  const currentCorridor = corridors[activeCorridor] ?? corridors[3];

  return (
    <figure className={styles.panorama} data-connected={connected}>
      <div className={styles.scene}>
        <svg viewBox="0 0 1200 445" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id={`${ids}-sky`} x2="0" y2="1">
              <stop stopColor="#0a2728" />
              <stop offset=".57" stopColor="#3c6656" />
              <stop offset="1" stopColor="#ddb989" />
            </linearGradient>
            <linearGradient id={`${ids}-earth`} x2="0" y2="1">
              <stop stopColor="#284c3e" />
              <stop offset="1" stopColor="#061c1a" />
            </linearGradient>
            <linearGradient id={`${ids}-glass`} x1="0" x2="1" y1="0" y2="1">
              <stop stopColor="#557866" />
              <stop offset=".6" stopColor="#30554b" />
              <stop offset="1" stopColor="#0e3129" />
            </linearGradient>
            <radialGradient id={`${ids}-daylight`}>
              <stop stopColor="#ffe0ad" stopOpacity=".78" />
              <stop offset="1" stopColor="#ffdc9e" stopOpacity="0" />
            </radialGradient>
            <pattern id={`${ids}-windows`} width="9" height="10" patternUnits="userSpaceOnUse">
              <rect x="2" y="2" width="3.5" height="4" rx=".4" fill="#b8ce9d" fillOpacity=".48" />
            </pattern>
          </defs>
          <rect width="1200" height="270" fill={`url(#${ids}-sky)`} />
          <ellipse cx="864" cy="177" rx="172" ry="115" fill={`url(#${ids}-daylight)`} />
          <circle cx="864" cy="176" r="33" fill="#f5cf9c" opacity=".82" />
          <path d="M0 199c128-59 225-53 339-14s168 0 239-28 126-12 195 7 104 22 179 9 158-14 248 11v111H0Z" fill="#23483d" opacity=".62" />
          {buildings.map(([x, width, height], index) => {
            const y = 261 - height;
            return (
              <g key={x} opacity={index % 3 === 0 ? .79 : .94}>
                <path d={`M${x} ${y}h${width}l12 8v${height - 8}H${x}Z`} fill="#1c3e36" />
                <rect x={x + 2} y={y + 8} width={width - 2} height={height - 12} fill={`url(#${ids}-windows)`} />
                <path d={`M${x - 2} ${y}h${width + 4}m-${width / 2} 0v-8`} stroke="#82a88d" strokeOpacity=".54" />
              </g>
            );
          })}
          <path d="M0 264h1200v181H0Z" fill={`url(#${ids}-earth)`} />
          <g stroke="#7da88b" opacity=".32" strokeWidth=".8">
            {Array.from({ length: 25 }, (_, i) => <path key={i} d={`M600 240 ${i * 116 - 720} 445`} />)}
            {[273, 289, 308, 331, 363, 401, 442].map((y) => <path key={y} d={`M0 ${y}h1200`} />)}
          </g>
          <path d="m232 293 261-137 511 120-260 142Z" fill="#081e18" opacity=".42" transform="translate(10 12)" />
          <path d="m232 285 261-129 511 120-260 135Z" fill={`url(#${ids}-glass)`} stroke="#85a890" strokeWidth="1.7" />
          <path d="M232 285v13l512 124v-11ZM744 411v11l260-135v-11Z" fill="#102c25" stroke="#8ba98b" strokeWidth="1.3" />
          <path d="m247 278 245-120v-48L247 233Z" fill="#85aa97" fillOpacity=".22" stroke="#82ae97" strokeWidth="1.4" />
          <path d="m492 158 492 117v-48L492 110Z" fill="#91b49a" fillOpacity=".17" stroke="#82ae97" strokeWidth="1.4" />
          {[0, .2, .4, .6, .8, 1].map((ratio) => <path key={ratio} d={`M${492 + ratio * 492} ${110 + ratio * 117}v48 M${247 + ratio * 245} ${233 - ratio * 123}v45`} stroke="#a3c5ac" strokeOpacity=".76" strokeWidth="1.25" />)}
          <path d="m455 192 401 96m-462-61 401 96m-466-64 402 96" stroke="#a2c195" opacity=".54" />
          {workstations.map(([x, y], index) => <Desk key={x} x={x} y={y} paired={connected && index !== 9} />)}

          {/* Corridor expertise transfer arcs to central library hub (827, 239) */}
          <g className={styles.capabilityLinks} fill="none" stroke="#ddf3a6" strokeWidth="1.6">
            <path className={styles.transferArc} d="M416 230C458 178 536 181 610 202S789 204 818 223" />
            <path className={styles.transferArc} d="M497 249C543 182 602 167 692 178s118 32 136 62" />
            <path className={styles.transferArc} d="M583 269C607 216 686 194 764 207s62 43 55 70" />
            <path className={styles.transferArc} d="M666 287C695 249 743 241 806 253" />
            <path className={styles.transferArc} d="M757 306C790 279 812 278 837 284" />
            {corridors.map((node, idx) => (
              <path
                key={node.name}
                className={styles.corridorArc}
                data-selected={idx === activeCorridor}
                d={`M ${node.x} ${node.y} Q ${(node.x + 827) / 2} ${Math.min(node.y, 239) - 24} 827 239`}
              />
            ))}
          </g>

          {/* India delivery corridor skyline nodes */}
          {corridors.map((node, idx) => {
            const isSelected = idx === activeCorridor;
            return (
              <g key={node.name} transform={`translate(${node.x} ${node.y})`}>
                <circle
                  r={isSelected ? 7 : 4.5}
                  fill={connected ? (isSelected ? "#f5cf9c" : "#b9dcce") : "#6f9284"}
                  stroke="#0a2728"
                  strokeWidth="1.8"
                />
                <rect
                  x="-42"
                  y="-27"
                  width="84"
                  height="18"
                  rx="3"
                  fill={isSelected ? "#102f29" : "#0e2923"}
                  stroke={isSelected ? "#f5cf9c" : "#5e8777"}
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y="-15"
                  textAnchor="middle"
                  fill={isSelected ? "#f5cf9c" : "#dceae2"}
                  fontSize="10"
                  fontWeight="650"
                >
                  {node.name}
                </text>
              </g>
            );
          })}

          <g className={styles.libraryScene} transform="translate(827 239)">
            <path d="M-31 35-4 20l47 13-26 15Z" fill="#15382d" stroke="#d4eea6" />
            <path d="M-31 26-4 11l47 13-26 15Z" fill="#2d5c46" stroke="#d4eea6" />
            <path d="M-31 17-4 2l47 13-26 15Z" fill="#9fb687" stroke="#d4eea6" />
            <path d="m-18 17 19-10 27 8-18 10Z" fill="#e7f6c7" />
            <circle cx="7" cy="16" r="3.7" fill="#15382d" />
          </g>
          <g className={styles.capabilityLinks} fill="#ecf8c5">
            <circle cx="416" cy="230" r="2.7" /><circle cx="497" cy="249" r="2.7" />
            <circle cx="583" cy="269" r="2.7" /><circle cx="666" cy="287" r="2.7" />
            <circle cx="757" cy="306" r="2.7" /><circle cx="1043" cy="121" r="4" />
          </g>
        </svg>
        <div className={styles.sceneLabel}>
          <span>India’s delivery corridors</span>
          <strong>
            {connected
              ? "Shared reusable expertise across hubs"
              : "Staffed delivery · shift-by-shift coordination"}
          </strong>
        </div>
        <div className={styles.corridorPillBar} role="group" aria-label="Inspect delivery corridor">
          {corridors.map((c, idx) => (
            <button
              key={c.name}
              type="button"
              aria-pressed={activeCorridor === idx}
              onClick={() => setActiveCorridor(idx)}
            >
              <MapPin size={12} aria-hidden="true" /> {c.name}
            </button>
          ))}
        </div>
      </div>
      <figcaption className={styles.panoramaCaption}>
        <div className={styles.sceneControls} role="group" aria-label="Compare models of delivery">
          {views.map(({ name, icon: Icon }, index) => (
            <button key={name} type="button" aria-pressed={index === view} onClick={() => setView(index)}>
              <Icon size={17} aria-hidden="true" /> {name}
            </button>
          ))}
        </div>
        <p aria-live="polite">
          <strong>{currentCorridor.name}:</strong> {currentCorridor.focus} — {views[view]?.detail}
        </p>
      </figcaption>
    </figure>
  );
}
