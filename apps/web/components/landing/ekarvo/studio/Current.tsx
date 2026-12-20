"use client";
import { useEffect, useRef } from "react";
import s from "./studio.module.css";

// A family of continuous curves. The two colors meet at the handoff.
export function Current({ mode }: { mode: "pulse" | "drive" | "both" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d");
    if (!ctx) return;
    let width = 0,
      height = 0,
      id = 0,
      last = 0,
      visible = false;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function draw(now: number) {
      id = 0;
      if (!media.matches && visible) id = requestAnimationFrame(draw);
      if (now && now - last < 32) return;
      last = now;
      const c = ctx!,
        t = now * 0.00039,
        pi = Math.PI;
      c.clearRect(0, 0, width, height);
      c.globalCompositeOperation = "lighter";
      const color = c.createLinearGradient(0, 0, width, 0);
      color.addColorStop(0, mode === "drive" ? "#eb7921" : "#08bea2");
      color.addColorStop(0.48, mode === "drive" ? "#ffd593" : "#96ffdc");
      color.addColorStop(0.76, mode === "pulse" ? "#33d4cd" : "#ffc46a");
      color.addColorStop(1, mode === "pulse" ? "#2883d2" : "#e67616");
      c.strokeStyle = color;
      c.fillStyle = color;
      for (let j = 0; j < 84; j++) {
        const f = j / 83,
          angle = f * pi * 2 + 0.54 * t;
        c.beginPath();
        for (let i = 0; i <= 150; i++) {
          const u = i / 150,
            x = u * width;
          const lobe = Math.sin(u * pi * 2);
          const amplitude =
            mode === "both"
              ? 0.24 * lobe
              : 0.22 * Math.sin(pi * (u * 2.1 - 0.17));
          const wave = Math.sin(u * 9 + t + angle * 0.52);
          const rise =
            mode === "drive" ? 0.86 - 0.57 * u : mode === "pulse" ? 0.68 : 0.49;
          const y =
            height *
            (rise +
              amplitude * wave +
              0.06 * Math.cos(13 * u - t + angle) +
              0.09 * Math.sin(7 * u + t * 0.55));
          if (!i) c.moveTo(x, y);
          else c.lineTo(x, y);
          if (j % 3 === 0 && (i * 7 + j) % 11 === 0) {
            c.globalAlpha = 0.42;
            c.fillRect(
              x,
              y + height * 0.045 * Math.sin(i * 37 + j * 15 + t),
              1.4,
              1.4,
            );
          }
        }
        c.lineWidth = j % 7 ? 0.7 : 1.25;
        c.globalAlpha = 0.08 + 0.16 * (0.5 + 0.5 * Math.sin(angle));
        c.stroke();
        if (j % 5 === 0) {
          c.setLineDash([1, 14 + (j % 9)]);
          c.lineDashOffset = -now * 0.024 - j;
          c.lineWidth = 2;
          c.globalAlpha = 0.72;
          c.stroke();
          c.setLineDash([]);
        }
      }
    }
    function redraw() {
      cancelAnimationFrame(id);
      draw(0);
    }
    const resize = new ResizeObserver(() => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const d = Math.min(devicePixelRatio, 1.6);
      canvas.width = width * d;
      canvas.height = height * d;
      ctx.scale(d, d);
      redraw();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      redraw();
    });
    resize.observe(canvas);
    observer.observe(canvas);
    media.addEventListener("change", redraw);
    return () => {
      cancelAnimationFrame(id);
      observer.disconnect();
      resize.disconnect();
      media.removeEventListener("change", redraw);
    };
  }, [mode]);
  return <canvas className={s.current} ref={ref} aria-hidden="true" />;
}
