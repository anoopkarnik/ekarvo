"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

interface ProductsAmbientStageProps {
  className?: string;
  intensity?: "hero" | "surfaces";
}

/**
 * Procedural 2D canvas luminous contour field for the dark-emerald Products stage.
 * Draws slowly drifting topological Bezier contours with IntersectionObserver gating
 * and full prefers-reduced-motion support.
 */
export function ProductsAmbientStage({
  className,
  intensity = "hero",
}: ProductsAmbientStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    const startTime = performance.now();

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    function drawFrame(elapsedSec: number) {
      if (!ctx || width === 0 || height === 0) return;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Subtle atmospheric emerald radial washes
      const primaryGlow = ctx.createRadialGradient(
        width * (intensity === "hero" ? 0.72 : 0.78),
        height * (intensity === "hero" ? 0.42 : 0.35),
        width * 0.04,
        width * (intensity === "hero" ? 0.72 : 0.78),
        height * (intensity === "hero" ? 0.42 : 0.35),
        width * 0.62,
      );
      primaryGlow.addColorStop(0, "rgba(74, 158, 130, 0.16)");
      primaryGlow.addColorStop(0.45, "rgba(23, 107, 97, 0.09)");
      primaryGlow.addColorStop(1, "rgba(8, 27, 22, 0)");
      ctx.fillStyle = primaryGlow;
      ctx.fillRect(0, 0, width, height);

      const secondaryGlow = ctx.createRadialGradient(
        width * 0.16,
        height * 0.76,
        width * 0.02,
        width * 0.16,
        height * 0.76,
        width * 0.48,
      );
      secondaryGlow.addColorStop(0, "rgba(189, 146, 84, 0.08)");
      secondaryGlow.addColorStop(0.55, "rgba(25, 73, 57, 0.07)");
      secondaryGlow.addColorStop(1, "rgba(8, 27, 22, 0)");
      ctx.fillStyle = secondaryGlow;
      ctx.fillRect(0, 0, width, height);

      // Luminous topological contour ribbons
      const ribbonCount = intensity === "hero" ? 14 : 11;
      const phase = prefersReducedMotion ? 0.8 : elapsedSec * 0.22;

      for (let i = 0; i < ribbonCount; i++) {
        const ratio = i / (ribbonCount - 1);
        const isFocal = i === Math.floor(ribbonCount * 0.55);
        const yBase = height * (0.86 - ratio * 0.58);
        const drift = Math.sin(phase + ratio * 2.4) * (height * 0.028);
        const driftB = Math.cos(phase * 0.85 + ratio * 1.9) * (height * 0.032);

        ctx.beginPath();
        ctx.moveTo(-width * 0.08, yBase + drift);
        ctx.bezierCurveTo(
          width * 0.24,
          yBase + height * 0.14 + driftB,
          width * 0.54,
          yBase - height * 0.16 - drift,
          width * 1.08,
          height * (0.14 + ratio * 0.42) + driftB,
        );

        const grad = ctx.createLinearGradient(0, yBase, width, height * 0.2);
        grad.addColorStop(0, "rgba(64, 138, 120, 0)");
        grad.addColorStop(
          0.45,
          isFocal
            ? "rgba(143, 226, 196, 0.34)"
            : `rgba(129, 199, 163, ${0.06 + (1 - Math.abs(ratio - 0.55)) * 0.08})`,
        );
        grad.addColorStop(
          0.78,
          isFocal
            ? "rgba(235, 232, 177, 0.32)"
            : "rgba(185, 220, 206, 0.09)",
        );
        grad.addColorStop(1, "rgba(64, 138, 120, 0)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = isFocal ? 1.5 : 0.75;
        ctx.stroke();
      }

      ctx.restore();
    }

    resize();
    drawFrame(0);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0.05 },
      );
      observer.observe(canvas);
    }

    window.addEventListener("resize", resize);

    function tick(now: number) {
      if (isVisible && !prefersReducedMotion) {
        drawFrame((now - startTime) / 1000);
      }
      rafId = window.requestAnimationFrame(tick);
    }

    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener("resize", resize);
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [intensity, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
    />
  );
}
