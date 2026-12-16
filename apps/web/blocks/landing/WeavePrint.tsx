import { memo } from "react";
import { heights } from "./signals";

// Scalable linework travels with each chapter when animation is unavailable.
export const WeavePrint = memo(function WeavePrint({
  index,
  matched,
  lens,
}: {
  index: number;
  matched: boolean;
  lens: number;
}) {
  const series = heights(lens);
  return (
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" fill="none">
      <defs>
        {["#84ffe0", "#ffd088"].map((color, i) => (
          <linearGradient key={color} id={`silk-${index}-${i}`}>
            {[0, 0.18, 0.31, 0.55, 0.78, 0.9, 1].map((x, j) => (
              <stop
                key={x}
                offset={x}
                stopColor={color}
                stopOpacity={j % 2 ? 1 : 0.23}
              />
            ))}
          </linearGradient>
        ))}
      </defs>
      {Array.from({ length: 60 }, (_, i) => {
        const v = i / 60,
          g = Math.floor(i / 20),
          d = ((i % 20) - 10) * 2;
        const gold = index === 3 ? !matched || g === 2 : i >= 48;
        let path = "";
        if (index === 0) {
          const a = 1 - v;
          path = `M508 681 C${145 - 190 * v} ${505 + 100 * v} ${98 + 98 * v} ${100 - v * 60} 355 80 S${610 + 170 * v} ${1022 + 135 * a} 312 831 S${861 - 110 * v} ${146 + 100 * v} 924 435 S${645 + 105 * v} ${805 - 140 * v} 508 681`;
        } else if (index === 1) {
          const x = g * 353;
          path = `M${x} ${710 + d * 3} q140 ${-224 + v * 242} 294 ${d * 4}`;
        } else if (index === 2) {
          path = "M560 " + (610 - series[0]! * 280);
          for (let n = 1; n < 5; n++)
            path += ` C${515 + n * 90} ${610 - series[n - 1]! * 280 + i - 30} ${515 + n * 90} ${610 - series[n]! * 280 + i - 30} ${560 + n * 90} ${610 - series[n]! * 280}`;
        } else if (index === 3) {
          const y = 270 + 190 * g + d;
          path = `M130 ${y} C215 ${y} 218 ${460 + d} 285 460 S380 ${(matched ? 460 : 263) + d * 2} 440 ${matched ? 460 : 263}`;
        } else if (index === 4) {
          path = `M735 460 C${480 + d} ${-95 + d * 5} ${480 + d} ${1015 - d * 5} 735 460 S${990 - d} ${1015 - d * 5} 735 460`;
        } else
          path = `M0 ${620 + v * 205} C340 ${580 + v * 470} 637 ${1080 - v * 513} 1000 ${680 + v * 221}`;
        return (
          <path
            key={i}
            d={path}
            stroke={`url(#silk-${index}-${gold ? 1 : 0})`}
            strokeWidth={i % 6 ? 1.6 : 3}
            opacity={i % 6 ? 0.61 : 0.94}
            strokeDasharray={i % 4 ? "" : "2 4"}
          />
        );
      })}
    </svg>
  );
});
