"use client";

import { useEffect, useRef } from "react";
import styles from "./platform-journey.module.css";

interface PlatformCanvasFieldProps {
  activeStep: number;
  animate: boolean;
  blocked: boolean;
  verified: boolean;
  adapted: boolean;
  surface: "app" | "api";
}

interface NodeCoord {
  xPct: number;
  yPct: number;
  label: string;
  tag: string;
}

const NODES: readonly NodeCoord[] = [
  { xPct: 10, yPct: 24, label: "Close queue", tag: "120 batch" },
  { xPct: 9, yPct: 69, label: "INV-5182 PDF", tag: "OCR + table" },
  { xPct: 13, yPct: 87, label: "Carrier call", tag: "Voice AI" },
  { xPct: 89, yPct: 22, label: "PO-2181 ERP", tag: "API / UI" },
  { xPct: 91, yPct: 68, label: "Operator assist", tag: "Controller" },
  { xPct: 87, yPct: 86, label: "AP-0742 ledger", tag: "Receipt gate" },
];

export function PlatformCanvasField({
  activeStep,
  animate,
  blocked,
  verified,
  adapted,
  surface,
}: PlatformCanvasFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    activeStep,
    animate,
    blocked,
    verified,
    adapted,
    surface,
  });
  stateRef.current = { activeStep, animate, blocked, verified, adapted, surface };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      return;
    }
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let frameId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 320);
      height = Math.max(rect.height, 260);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    resize();
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);

    const draw = (now: number) => {
      if (!ctx) return;
      const {
        activeStep: step,
        blocked: isBlocked,
        verified: isVerified,
        adapted: isAdapted,
        surface: activeSurface,
      } = stateRef.current;

      const t = reducedMotion ? 0 : now * 0.001;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Subtle perspective field rings centered around the orchestrator card
      const cx = width * 0.5;
      const cy = height * 0.5;

      for (let ring = 1; ring <= 3; ring += 1) {
        const rx = width * (0.16 + ring * 0.11);
        const ry = height * (0.19 + ring * 0.12);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle =
          ring === 2
            ? "rgba(185, 220, 206, 0.12)"
            : "rgba(185, 220, 206, 0.06)";
        ctx.lineWidth = 1;
        ctx.setLineDash(ring === 3 ? [4, 7] : []);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Draw luminous splines & travelling data packets from business objects to center
      NODES.forEach((node, index) => {
        const nx = (node.xPct / 100) * width;
        const ny = (node.yPct / 100) * height;
        const targetX = nx < cx ? cx - width * 0.24 : cx + width * 0.24;
        const targetY = cy;
        const ctrlX = (nx + targetX) * 0.5;
        const isCurrent = index === step;
        const isLockedNode = index === 5 && isBlocked;

        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.bezierCurveTo(ctrlX, ny, ctrlX, targetY, targetX, targetY);

        if (isLockedNode) {
          ctx.strokeStyle = "rgba(189, 146, 84, 0.55)";
          ctx.setLineDash([5, 5]);
        } else if (isCurrent) {
          ctx.strokeStyle = isVerified && index === 5
            ? "rgba(183, 242, 217, 0.85)"
            : "rgba(185, 220, 206, 0.65)";
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = "rgba(185, 220, 206, 0.14)";
          ctx.setLineDash([]);
        }
        ctx.lineWidth = isCurrent ? 1.8 : 1;
        ctx.stroke();
        ctx.setLineDash([]);

        // Ambient or active packet pulse along spline
        if (!reducedMotion && !isLockedNode && (isCurrent || index % 2 === step % 2)) {
          const speed = isCurrent ? 0.55 : 0.22;
          const u = (t * speed + index * 0.17) % 1;
          const inv = 1 - u;
          const px =
            inv * inv * inv * nx +
            3 * inv * inv * u * ctrlX +
            3 * inv * u * u * ctrlX +
            u * u * u * targetX;
          const py =
            inv * inv * inv * ny +
            3 * inv * inv * u * ny +
            3 * inv * u * u * targetY +
            u * u * u * targetY;

          const radius = isCurrent ? 4.2 : 2.4;
          const glow = ctx.createRadialGradient(px, py, 0, px, py, radius * 4);
          glow.addColorStop(
            0,
            isCurrent ? "rgba(183, 242, 217, 0.95)" : "rgba(185, 220, 206, 0.45)",
          );
          glow.addColorStop(1, "rgba(183, 242, 217, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, radius * 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = isCurrent ? "#e9fff4" : "#b9dcce";
          ctx.beginPath();
          ctx.arc(px, py, radius * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }

        // Acoustic wave modulation when Voice AI (step 2) is active
        if (index === 2 && step === 2) {
          const bars = 7;
          for (let b = 0; b < bars; b += 1) {
            const phase = t * 5 + b * 0.85;
            const amp = isAdapted
              ? 4 + Math.sin(phase) * 3.5
              : 6 + Math.sin(phase * 1.9) * 6;
            const bx = nx - 18 + b * 6;
            const by = ny - 34;
            ctx.fillStyle = isAdapted
              ? "rgba(183, 242, 217, 0.72)"
              : "rgba(189, 146, 84, 0.7)";
            ctx.fillRect(bx, by - amp, 3, amp * 2);
          }
        }

        // API / Application pulse indicator near PO-2181 node
        if (index === 3 && step === 3) {
          ctx.fillStyle =
            activeSurface === "api"
              ? "rgba(183, 242, 217, 0.85)"
              : "rgba(189, 146, 84, 0.85)";
          ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
          ctx.textAlign = "center";
          ctx.fillText(
            activeSurface === "api" ? "REST · READ" : "UI · SCOPED",
            nx,
            ny - 28,
          );
        }
      });

      // Governed approval boundary ring on central record
      if (step === 4 || step === 5) {
        const ringColor = isVerified
          ? "rgba(183, 242, 217, 0.55)"
          : isBlocked
            ? "rgba(189, 146, 84, 0.6)"
            : "rgba(185, 220, 206, 0.35)";
        ctx.beginPath();
        ctx.roundRect(
          cx - width * 0.27,
          cy - height * 0.38,
          width * 0.54,
          height * 0.76,
          6,
        );
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 1.5;
        ctx.setLineDash(isBlocked ? [6, 6] : []);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();

      if (!reducedMotion) {
        frameId = window.requestAnimationFrame(draw);
      }
    };

    if (reducedMotion) {
      draw(0);
    } else {
      frameId = window.requestAnimationFrame(draw);
    }

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      observer?.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvasField}
      aria-hidden="true"
    />
  );
}
