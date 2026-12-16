import { memo } from "react";
import { pending } from "./signals";

type Props = {
  index: number;
  lens: number;
  proof: boolean;
  method: number;
  step: number;
};
const mint = "#70fcd6",
  gold = "#ffbe68";

// SVG equivalents of the six views for reduced motion, no JS and WebGL loss.
export const WeavePrint = memo(function WeavePrint({
  index,
  lens,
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
  if (index === 2 || index === 3) {
    const pulse = index === 2;
    const view = pulse ? lens : step;
    const count = view === 1 ? 45 : 60;
    return (
      <svg viewBox="-128 -128 256 256" fill="none" strokeWidth=".85">
        {Array.from({ length: count }, (_, i) => {
          const a = i / count;
          const stroke = (pulse ? a > 0.81 : a < 0.57) ? gold : mint;
          const style = {
            stroke,
            opacity: i % 5 === 0 ? 0.94 : 0.58,
            strokeDasharray: i % 4 === 0 ? "1 2" : undefined,
          };
          if (view === 1) {
            const y = (Math.floor(i / 15) - 1) * 65;
            const h = ((i % 15) - 7) * 3.2;
            return (
              <path
                key={i}
                {...style}
                d={
                  pulse
                    ? `M-122 12 C-50 ${-32 + h} -54 ${-14 + h} -22 ${h * 0.4} S44 ${y + h - 15} 120 ${y + h}`
                    : `M-124 0 C-65 ${h} -36 ${y * 1.52 + h} 0 ${y + h} S90 0 124 0`
                }
              />
            );
          }
          if (view === 2)
            return (
              <ellipse
                key={i}
                {...style}
                rx={96 - i * 0.21}
                ry={65 + i * 0.15}
                transform={`rotate(${360 * a})`}
              />
            );
          if (pulse) {
            const y = 184 * (a - 0.5);
            const rx = Math.sqrt(92 * 92 - y * y);
            return (
              <ellipse
                key={i}
                {...style}
                cx="0"
                cy={y}
                rx={rx}
                ry={rx * 0.27}
                transform="rotate(-20)"
              />
            );
          }
          const side = i < 30 ? 1 : -1;
          const offset = (i % 30) - 15;
          return (
            <path
              key={i}
              {...style}
              transform="rotate(-43)"
              d={`M-119 ${offset} c25 ${58 * side} 56 ${58 * side} 80 0 s54 ${-58 * side} 80 0 s54 ${58 * side} 80 0`}
            />
          );
        })}
        {pulse &&
          view === 0 &&
          [20, -38].map((rotation) => (
            <ellipse
              key={rotation}
              rx="127"
              ry="32"
              stroke={gold}
              transform={`rotate(${rotation})`}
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
