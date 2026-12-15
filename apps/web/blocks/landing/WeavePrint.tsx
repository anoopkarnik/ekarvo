import { memo } from "react";

// Server-rendered linework for devices without a GPU and readers who opt out of motion.
export const WeavePrint = memo(function WeavePrint({
  index,
  approved,
  preview,
}: {
  index: number;
  approved: boolean;
  preview: boolean;
}) {
  return (
    <svg viewBox="0 0 1200 800" preserveAspectRatio="none" fill="none">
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
      {Array.from({ length: index === 0 ? 144 : 72 }, (_, n) => {
        const i = index === 0 ? n : n * 2;
        const v = i / 144,
          b = Math.floor(i / 12),
          f = i % 12;
        const gold =
          index === 1
            ? i >= (preview ? 134 : 120)
            : index >= 2 && index <= 4
              ? !approved
              : i >= 120;
        let d = `M-10 ${205 + v * 270} C260 ${770 - 310 * v} 384 ${412 + 290 * v} 626 ${528 + 130 * v} S1020 ${140 + 600 * v} 1210 ${265 + 234 * v}`;
        if (index === 1) {
          const y = 160 + 28 * b + f * 1.25 + (b >= 10 ? 48 : 0);
          d = `M610 ${y + 55 * Math.sin(v * 18)} C760 ${y - 105} 900 ${y + 143} 1150 ${y}`;
        }
        if (index === 2)
          d = `M0 ${395 + v * 310} Q330 ${715 - v * 140} ${approved ? 600 : 504} 572 M${approved ? 600 : 696} 572 Q900 ${426 + v * 174} 1200 ${408 + v * 280}`;
        if (index === 3)
          d = `M48 552 C192 ${280 + v * 410} 414 ${28 + v * 268} ${approved ? 560 : 300} ${approved ? 216 : 368}`;
        if (index === 4) {
          const r = 112 + v * 65;
          d =
            `M${882 - r} 384 a${r} ${r} 0 1 1 ${2 * r} 0` +
            (approved ? `a${r} ${r} 0 1 1 ${-2 * r} 0` : "");
        }
        if (index === 5)
          d = `M0 ${492 + v * 260} C410 ${410 + 400 * v} 824 ${894 - 368 * v} 1200 ${530 + 162 * v}`;
        return (
          <path
            key={i}
            d={d}
            stroke={`url(#silk-${index}-${gold ? 1 : 0})`}
            strokeWidth={f === 0 ? 2 : 0.9}
            opacity={f === 0 ? 0.94 : 0.58}
            strokeDasharray={i % 4 ? "" : "2 3"}
          />
        );
      })}
    </svg>
  );
});
