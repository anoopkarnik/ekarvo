import styles from "./home.module.css";

// The incoming strands converge on Pulse. A common path carries the
// decision to Drive, where the strands leave in an ordered bundle.
function Strands({ stage }: { stage: "in" | "between" | "out" }) {
  return Array.from({ length: 53 }, (_, i) => {
    const t = (i - 26) / 26;
    const bend = Math.round(95 * Math.sin(i / 13));
    const d =
      stage === "in"
        ? `M-100 ${300 + t * 205} C60 ${130 + bend + 180 * t} 100 ${530 - bend} 235 ${345 + t * 42}`
        : stage === "between"
          ? `M235 ${345 + t * 42} C345 ${304 + t * 38} 380 ${250 + t * 35} 495 ${206 + t * 35}`
          : `M495 ${206 + t * 35} C620 ${160 + t * 42} 695 ${122 + t * 61} 900 ${42 + t * 75}`;
    return (
      <path
        key={i}
        d={d}
        stroke={i % 7 === 0 ? "#efffcb" : "currentColor"}
        strokeWidth={i % 7 === 0 ? 1.6 : 0.85}
        opacity={0.82 - Math.abs(t) * 0.55}
        className={i % 13 === 0 ? styles.signal : undefined}
      />
    );
  });
}

function Gate({ x, y, pulse }: { x: number; y: number; pulse?: boolean }) {
  const color = pulse ? "#c5ffac" : "#80ffe6";
  return (
    <g transform={`translate(${x} ${y})`} color={color}>
      <g transform="skewY(26)">
        {[-24, -16, -8, 0].map((offset) => (
          <rect
            key={offset}
            x={-93 + offset}
            y={-130 - offset}
            width="186"
            height="260"
            rx="15"
            fill="url(#glass)"
            stroke={offset === 0 ? "url(#rim)" : color}
            strokeWidth={offset === 0 ? 2 : 1}
            opacity={offset === 0 ? 1 : 0.48}
          />
        ))}
        <rect
          x="-85"
          y="-122"
          width="170"
          height="244"
          rx="11"
          stroke={color}
          strokeOpacity=".32"
        />
        <rect x="-81" y="-118" width="162" height="236" fill="url(#dots)" />
        <circle r="86" fill="url(#light)" />
        <g
          stroke="#effff0"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {pulse ? (
            <path d="M-46 0H-22L-9 -39L9 39L22 0H46" />
          ) : (
            <path d="M0 -44L40 0L0 44L-40 0ZM-14 -16L0 0L-14 16" />
          )}
        </g>
      </g>
    </g>
  );
}

export default function OperatingFlow() {
  return (
    <svg
      className={styles.flow}
      aria-hidden="true"
      viewBox="0 0 730 560"
      fill="none"
    >
      <defs>
        <linearGradient id="glass" x2=".85" y2="1">
          <stop stopColor="#d3ffed" stopOpacity=".58" />
          <stop offset=".24" stopColor="#408f78" stopOpacity=".65" />
          <stop offset=".65" stopColor="#083731" stopOpacity=".91" />
          <stop offset="1" stopColor="#6cd6ab" stopOpacity=".5" />
        </linearGradient>
        <linearGradient id="rim" x2=".6" y2="1">
          <stop stopColor="white" />
          <stop offset=".46" stopColor="#7ddab4" />
          <stop offset="1" stopColor="#ecfff7" />
        </linearGradient>
        <radialGradient id="light">
          <stop stopColor="#87ffca" stopOpacity=".45" />
          <stop offset="1" stopColor="#47edaa" stopOpacity="0" />
        </radialGradient>
        <pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r=".8" fill="white" opacity=".35" />
        </pattern>
      </defs>
      <g stroke="#a8fbd2" strokeOpacity=".23" strokeDasharray="4 6">
        <path d="M0 296L730 -94M0 638L730 248M235 0V560M495 0V560" />
      </g>
      <g color="#baffad">
        <Strands stage="in" />
      </g>
      <g color="#76fdd3">
        <Strands stage="out" />
      </g>
      <Gate x={495} y={206} />
      <g color="#99ffd5">
        <Strands stage="between" />
      </g>
      <Gate x={235} y={345} pulse />
      <g stroke="#d9ffe6">
        <path d="M235 198V108H203M495 360V454H530" />
        <circle cx="235" cy="198" r="4" fill="#d9ffe6" />
        <circle cx="495" cy="360" r="4" fill="#d9ffe6" />
      </g>
      <g fill="#ebfff4" fontSize="23" fontWeight="500">
        <text x="190" y="115" textAnchor="end">
          Pulse
        </text>
        <text x="543" y="461">
          Drive
        </text>
      </g>
    </svg>
  );
}
