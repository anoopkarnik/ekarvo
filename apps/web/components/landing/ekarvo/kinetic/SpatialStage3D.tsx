"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import * as THREE from "three";

export type SpatialStageVariant =
  | "products-hero"
  | "products-surfaces"
  | "pulse-ivory"
  | "pulse-roles"
  | "drive-hero";

interface SpatialStage3DProps {
  variant?: SpatialStageVariant;
  className?: string;
  mouseX?: number;
  mouseY?: number;
}

interface VariantPalette {
  isLight: boolean;
  primaryParticle: string;
  secondaryParticle: string;
  accentGold: string;
  ribbonStroke: string;
  ribbonFill: string;
  glowColor: string;
  ringColor: string;
}

const PALETTES: Record<SpatialStageVariant, VariantPalette> = {
  "products-hero": {
    isLight: false,
    primaryParticle: "#6CE7B8",
    secondaryParticle: "#2D9D78",
    accentGold: "#F0C572",
    ribbonStroke: "rgba(143, 226, 196, 0.34)",
    ribbonFill: "rgba(38, 130, 99, 0.16)",
    glowColor: "rgba(74, 178, 140, 0.22)",
    ringColor: "rgba(155, 226, 194, 0.14)",
  },
  "products-surfaces": {
    isLight: false,
    primaryParticle: "#78EDC2",
    secondaryParticle: "#2A8F6E",
    accentGold: "#F2C97D",
    ribbonStroke: "rgba(148, 232, 200, 0.30)",
    ribbonFill: "rgba(31, 114, 88, 0.14)",
    glowColor: "rgba(62, 168, 132, 0.20)",
    ringColor: "rgba(165, 234, 205, 0.16)",
  },
  "pulse-ivory": {
    isLight: true,
    primaryParticle: "#176B61",
    secondaryParticle: "#479982",
    accentGold: "#BD883E",
    ribbonStroke: "rgba(23, 107, 97, 0.28)",
    ribbonFill: "rgba(23, 107, 97, 0.085)",
    glowColor: "rgba(143, 210, 186, 0.24)",
    ringColor: "rgba(23, 107, 97, 0.12)",
  },
  "pulse-roles": {
    isLight: true,
    primaryParticle: "#156358",
    secondaryParticle: "#5FA992",
    accentGold: "#B47D33",
    ribbonStroke: "rgba(21, 99, 88, 0.22)",
    ribbonFill: "rgba(185, 220, 206, 0.16)",
    glowColor: "rgba(165, 216, 196, 0.22)",
    ringColor: "rgba(23, 107, 97, 0.10)",
  },
  "drive-hero": {
    isLight: false,
    primaryParticle: "#8FE2C4",
    secondaryParticle: "#2E8A6E",
    accentGold: "#F4CA7B",
    ribbonStroke: "rgba(143, 226, 196, 0.36)",
    ribbonFill: "rgba(25, 108, 86, 0.22)",
    glowColor: "rgba(85, 192, 152, 0.22)",
    ringColor: "rgba(185, 220, 206, 0.16)",
  },
};

function canCreateWebGL(): boolean {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return false;
  }
  let probe: HTMLCanvasElement | null = null;
  try {
    probe = document.createElement("canvas");
    const gl =
      probe.getContext("webgl2", {
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      }) ||
      probe.getContext("webgl", {
        alpha: true,
        antialias: true,
      });
    if (!gl || gl.isContextLost?.()) {
      return false;
    }
    try {
      gl.getExtension?.("WEBGL_lose_context")?.loseContext();
    } catch {
      // Best-effort context release on the disposable probe canvas.
    }
    return true;
  } catch {
    return false;
  } finally {
    if (probe) {
      probe.width = 0;
      probe.height = 0;
    }
  }
}

/**
 * Interactive 3D volumetric wave, orbital lattice, and luminous particle visualization.
 * Uses Three.js WebGL when hardware/driver support is present, and seamlessly falls back
 * to a real 3D perspective-projected Canvas renderer without logging WebGL failures.
 */
export function SpatialStage3D({
  variant = "products-hero",
  className,
  mouseX = 0,
  mouseY = 0,
}: SpatialStage3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: mouseX, y: mouseY });
  const webglSupportedRef = useRef<boolean | null>(null);
  const [stageMode, setStageMode] = useState<"webgl" | "fallback-2d">("webgl");
  const prefersReducedMotion = Boolean(useReducedMotion());

  pointerRef.current.x = mouseX;
  pointerRef.current.y = mouseY;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    const palette = PALETTES[variant];
    const startTime = performance.now();
    let rafId = 0;
    let isVisible = true;
    let disposed = false;

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0.04 },
      );
      observer.observe(canvas);
    }

    let resizeObserver: ResizeObserver | null = null;
    const observeResize = (onResize: () => void) => {
      window.addEventListener("resize", onResize);
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(onResize);
        resizeObserver.observe(canvas);
      }
      return () => {
        window.removeEventListener("resize", onResize);
        resizeObserver?.disconnect();
        resizeObserver = null;
      };
    };

    // Probe WebGL on a disposable canvas so the mounted canvas stays clean if probing fails.
    if (stageMode === "webgl") {
      if (webglSupportedRef.current === null) {
        webglSupportedRef.current = canCreateWebGL();
      }
      if (webglSupportedRef.current) {
        let renderer: THREE.WebGLRenderer | null = null;
        let geo: THREE.BufferGeometry | null = null;
        let mat: THREE.PointsMaterial | null = null;
        let curveGeo: THREE.BufferGeometry | null = null;
        let curveMat: THREE.LineBasicMaterial | null = null;
        const disposeGLResources = () => {
          geo?.dispose();
          mat?.dispose();
          curveGeo?.dispose();
          curveMat?.dispose();
          renderer?.dispose();
        };

        try {
          renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
          });

          const scene = new THREE.Scene();
          const camera = new THREE.PerspectiveCamera(44, 1.7, 0.1, 100);
          camera.position.set(0, 3.2, 11.5);
          camera.lookAt(0, -0.35, 0);

          const cols = 48;
          const rows = 24;
          const totalPts = cols * rows;
          const positions = new Float32Array(totalPts * 3);
          const colors = new Float32Array(totalPts * 3);
          const c1 = new THREE.Color(palette.primaryParticle);
          const c2 = new THREE.Color(palette.secondaryParticle);
          const cGold = new THREE.Color(palette.accentGold);

          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const idx = (r * cols + c) * 3;
              const x = ((c / (cols - 1)) - 0.5) * 18;
              const z = ((r / (rows - 1)) - 0.5) * 10;
              positions[idx] = x;
              positions[idx + 1] = 0;
              positions[idx + 2] = z;

              const mix = (c / (cols - 1)) * 0.7 + (r / (rows - 1)) * 0.3;
              const col = c === Math.floor(cols * 0.62) && r % 4 === 0
                ? cGold
                : c2.clone().lerp(c1, mix);
              colors[idx] = col.r;
              colors[idx + 1] = col.g;
              colors[idx + 2] = col.b;
            }
          }

          geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
          geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

          mat = new THREE.PointsMaterial({
            size: palette.isLight ? 0.085 : 0.095,
            vertexColors: true,
            transparent: true,
            opacity: palette.isLight ? 0.45 : 0.78,
          });

          const waveMesh = new THREE.Points(geo, mat);
          waveMesh.position.y = -1.1;
          waveMesh.rotation.x = -0.18;
          scene.add(waveMesh);

          // Luminous 3D orbital curve
          const curvePts: THREE.Vector3[] = [];
          for (let i = 0; i <= 64; i++) {
            const t = (i / 64) * Math.PI * 2;
            curvePts.push(
              new THREE.Vector3(
                Math.cos(t) * 6.4,
                Math.sin(t * 2) * 0.85,
                Math.sin(t) * 3.4,
              ),
            );
          }
          curveGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
          curveMat = new THREE.LineBasicMaterial({
            color: palette.primaryParticle,
            transparent: true,
            opacity: palette.isLight ? 0.25 : 0.34,
          });
          const orbitRing = new THREE.Line(curveGeo, curveMat);
          orbitRing.rotation.z = 0.22;
          scene.add(orbitRing);

          const renderGL = (elapsed: number) => {
            if (!renderer || !geo || disposed) return;
            const t = prefersReducedMotion ? 0.9 : elapsed * 0.85;
            const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < cols; c++) {
                const i = r * cols + c;
                const x = posAttr.getX(i);
                const z = posAttr.getZ(i);
                const y =
                  Math.sin(x * 0.45 + t) * 0.68 +
                  Math.cos(z * 0.65 - t * 0.8) * 0.42;
                posAttr.setY(i, y);
              }
            }
            posAttr.needsUpdate = true;

            orbitRing.rotation.y = prefersReducedMotion ? 0.4 : t * 0.14;
            camera.position.x += (pointerRef.current.x * 1.15 - camera.position.x) * 0.05;
            camera.position.y += (3.1 - pointerRef.current.y * 0.65 - camera.position.y) * 0.05;
            camera.lookAt(0, -0.35, 0);

            renderer.render(scene, camera);
          };

          const resizeGL = () => {
            if (!canvas || !renderer || disposed) return;
            const rect = canvas.getBoundingClientRect();
            const w = Math.max(1, rect.width);
            const h = Math.max(1, rect.height);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderGL(prefersReducedMotion ? 0 : (performance.now() - startTime) / 1000);
          };

          resizeGL();
          const stopResize = observeResize(resizeGL);

          const tickGL = (now: number) => {
            if (disposed) return;
            if (isVisible && !prefersReducedMotion) {
              renderGL((now - startTime) / 1000);
            }
            rafId = window.requestAnimationFrame(tickGL);
          };
          if (!prefersReducedMotion) {
            rafId = window.requestAnimationFrame(tickGL);
          }

          return () => {
            disposed = true;
            stopResize();
            if (rafId) window.cancelAnimationFrame(rafId);
            observer?.disconnect();
            disposeGLResources();
          };
        } catch {
          // WebGLRenderer may have locked this canvas before throwing; swap to a fresh 2D canvas.
          disposeGLResources();
          observer?.disconnect();
          webglSupportedRef.current = false;
          if (!disposed) {
            setStageMode("fallback-2d");
          }
          return () => {
            disposed = true;
            observer?.disconnect();
          };
        }
      }
    }

    // 2D Perspective-Projected 3D Volumetric Wave & Particle Fallback Engine
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) {
      observer?.disconnect();
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize2D = () => {
      if (!canvas || disposed) return;
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };

    const cols = 38;
    const rows = 16;

    const draw2D = (elapsed: number) => {
      if (!ctx || width === 0 || height === 0) return;
      const t = prefersReducedMotion ? 1.1 : elapsed * 0.72;
      const mx = pointerRef.current.x * 28;
      const my = pointerRef.current.y * 16;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Soft depth bloom
      const rad = ctx.createRadialGradient(
        width * (variant === "drive-hero" ? 0.66 : 0.56) + mx * 0.6,
        height * 0.45 + my * 0.6,
        width * 0.03,
        width * 0.56,
        height * 0.48,
        width * 0.62,
      );
      rad.addColorStop(0, palette.glowColor);
      rad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, width, height);

      // Perspective camera projection constants
      const fov = 520;
      const camY = -140 + my;
      const camZ = 480;
      const project = (x3: number, y3: number, z3: number) => {
        const dz = z3 + camZ;
        if (dz <= 40) return null;
        const scale = fov / dz;
        return {
          x: width * 0.5 + (x3 - mx * 1.4) * scale,
          y: height * 0.58 + (y3 - camY) * scale,
          scale,
          depth: Math.max(0.15, Math.min(1, 1 - (z3 + 220) / 520)),
        };
      };

      // Sculpted 3D silk contour ribbons
      for (let r = 0; r < 6; r++) {
        const zWorld = -180 + r * 72;
        ctx.beginPath();
        let started = false;
        for (let s = 0; s <= 44; s++) {
          const u = s / 44;
          const xWorld = (u - 0.5) * width * 1.45;
          const yWave =
            Math.sin(u * Math.PI * 3.1 + t + r * 0.65) * 34 +
            Math.cos(r * 0.9 - t * 0.6) * 20;
          const p = project(xWorld, 35 + yWave, zWorld);
          if (!p) continue;
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        }
        ctx.strokeStyle = palette.ribbonStroke;
        ctx.lineWidth = r === 2 || r === 3 ? 1.55 : 0.85;
        ctx.stroke();
      }

      // 3D particle wave lattice + luminous accent quanta
      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1);
        const zWorld = -200 + v * 400;
        for (let c = 0; c < cols; c++) {
          const u = c / (cols - 1);
          const xWorld = (u - 0.5) * width * 1.38;
          const yWave =
            Math.sin(u * Math.PI * 3.4 + t + v * 2.1) * 38 +
            Math.cos(v * Math.PI * 2.2 - t * 0.85) * 22;
          const p = project(xWorld, 42 + yWave, zWorld);
          if (!p) continue;
          const isAccent = (c + r * 3) % 19 === 0;
          ctx.beginPath();
          ctx.arc(p.x, p.y, (isAccent ? 2.4 : 1.35) * p.scale, 0, Math.PI * 2);
          ctx.globalAlpha = palette.isLight
            ? 0.16 + p.depth * 0.34
            : 0.22 + p.depth * 0.58;
          ctx.fillStyle = isAccent
            ? palette.accentGold
            : c % 2 === 0
              ? palette.primaryParticle
              : palette.secondaryParticle;
          ctx.fill();
        }
      }

      // Rotating 3D orbital ellipse
      ctx.globalAlpha = 1;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const ang = (i / 72) * Math.PI * 2 + (prefersReducedMotion ? 0.5 : t * 0.18);
        const ox = Math.cos(ang) * (width * 0.34);
        const oz = Math.sin(ang) * 190;
        const oy = Math.sin(ang * 2) * 36 - 48;
        const p = project(ox, oy, oz);
        if (!p) continue;
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = palette.ringColor;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.restore();
    };

    const render2DFrame = (elapsed: number) => {
      try {
        draw2D(elapsed);
        return true;
      } catch {
        return false;
      }
    };

    const onResize2D = () => {
      resize2D();
      render2DFrame(prefersReducedMotion ? 0 : (performance.now() - startTime) / 1000);
    };

    onResize2D();
    const stopResize2D = observeResize(onResize2D);

    const tick2D = (now: number) => {
      if (disposed) return;
      if (isVisible && !prefersReducedMotion) {
        if (!render2DFrame((now - startTime) / 1000)) {
          return;
        }
      }
      rafId = window.requestAnimationFrame(tick2D);
    };
    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(tick2D);
    }

    return () => {
      disposed = true;
      stopResize2D();
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [variant, prefersReducedMotion, stageMode]);

  return (
    <canvas
      key={stageMode}
      ref={canvasRef}
      data-visual-stage="3d"
      data-variant={variant}
      className={className}
      aria-hidden="true"
    />
  );
}
