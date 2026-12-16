import { memo } from "react";
import { cases, specialist, pending } from "./signals";

type Props = {
  index: number;
  agents: number;
  proof: boolean;
  method: number;
  step: number;
};
const mint = "#70fcd6",
  gold = "#ffbe68";

// SVG equivalents of the six views for reduced motion, no JS and WebGL loss.
export const WeavePrint = memo(function WeavePrint({
  index,
  agents,
  proof,
  method,
  step,
}: Props) {
  if (index === 4) {
    const held = proof ? pending / 30 : 0;
    return (
      <svg viewBox="0 0 400 300" preserveAspectRatio="none">
        <defs>
          <pattern
            id="cases"
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="5" cy="5" r="2.4" fill={mint} />
          </pattern>
          <pattern
            id="held"
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="5" cy="5" r="2.4" fill={gold} />
          </pattern>
        </defs>
        <rect width={400 - held * 10} height="300" fill="url(#cases)" />
        {proof && (
          <rect x="410" width={held * 10} height="300" fill="url(#held)" />
        )}
      </svg>
    );
  }
  if (index === 2) {
    const start = specialist / cases;
    return (
      <svg viewBox="-100 -100 200 200">
        {[start, 1 - start - agents / cases, agents / cases].map(
          (fraction, i) =>
            fraction > 0 && (
              <circle
                key={i}
                r="78"
                fill="none"
                transform="rotate(-90)"
                pathLength="1"
                stroke={[mint, "#b5d5c9", gold][i]}
                strokeWidth="17"
                strokeDasharray={`${fraction - 0.009} 1`}
                strokeDashoffset={-[0, start, 1 - agents / cases][i]!}
              />
            ),
        )}
      </svg>
    );
  }
  if (index === 3 && step === 2) {
    return (
      <svg viewBox="-100 -100 200 200">
        {Array.from({ length: 24 }, (_, i) => (
          <circle
            key={i}
            r={56 + i * 1.42}
            stroke={i > 19 ? gold : mint}
            strokeWidth=".7"
            strokeDasharray={i % 3 ? "" : "1 2"}
            fill="none"
            opacity={0.7 - i * 0.015}
          />
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" fill="none">
      <defs>
        <linearGradient id={`ribbon-${index}`}>
          {[mint, "#a5ffdf", "#fff8d7", gold, "#ffae43"].map((color, i) => (
            <stop key={i} stopColor={color} offset={i / 4} />
          ))}
        </linearGradient>
      </defs>
      {Array.from({ length: index ? 66 : 100 }, (_, i) => {
        const lane = Math.floor(i / 22),
          f = (i % 22) - 11,
          v = i / 66;
        let d = "",
          color = `url(#ribbon-${index})`,
          opacity = i % 5 ? 0.64 : 0.88;
        if (index === 0) {
          const a = i / 100;
          d =
            i < 70
              ? `M0 ${310 + a * 826} C258 ${988 - 376 * a} 362 ${454 + 560 * a} 500 695 S836 ${1022 - a * 909} 1000 ${322 + a * 627}`
              : `M0 ${1140 + i} Q500 ${232 + 1.1 * (i - 70) ** 2} 1000 ${1140 + i}`;
        } else if (index === 1) {
          const x = 45 + 325 * lane;
          d = `M${x} ${742 + f * 6} q137 ${-210 + f * 9} 260 ${f * 4}`;
          color = [mint, "#fff7d1", gold][lane]!;
          if (lane !== method) opacity *= 0.28;
        } else if (index === 3) {
          d =
            step === 0
              ? `M0 500 C250 ${485 + f * 7} 250 ${300 + v * 630} 350 500 S450 ${960 - v * 600} 500 500 S625 ${128 + v * 480} 694 500 S818 ${398 + v * 295} 1000 500`
              : `M0 ${240 * lane + 260 + f * 6} C310 ${240 * lane + 260 + f * 6} 268 500 500 500 S750 ${391 + v * 236} 1000 500`;
        } else
          d = `M0 ${631 + v * 231} C350 ${537 + v * 490} 633 ${1120 - v * 580} 1000 ${675 + v * 267}`;
        return (
          <path
            key={i}
            d={d}
            stroke={color}
            opacity={opacity}
            strokeWidth={i % 5 ? 1.2 : 2.6}
            strokeDasharray={i % 4 ? "" : "2 5"}
          />
        );
      })}
    </svg>
  );
});
