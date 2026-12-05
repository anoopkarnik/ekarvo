"use client";

import { useEffect, useRef } from "react";

const TURN = 2 * Math.PI;
const SIDES = 12;
const STEPS = 140;
const SMALL_SCREEN = 900;

const clamp = (value: number) => Math.max(0, Math.min(1, value));

interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface ProjectedPoint extends Point3D {
  sx: number;
  sy: number;
}

interface DustMote {
  angle: number;
  orbitScale: number;
  yBias: number;
  speed: number;
  size: number;
  phase: number;
  alpha: number;
}

function makeRibbon(breathPhase = 0): Point3D[] {
  const grid: Point3D[] = [];
  for (let row = 0; row <= STEPS; row++) {
    const angle = (row / STEPS) * TURN;
    const wave = 0.055 * Math.sin(3 * angle - breathPhase * 1.4);
    const radius = 1.72 + 0.2 * Math.cos(3 * angle + 0.45) + wave;
    const twist = 1.5 * angle + 0.65 + 0.09 * Math.sin(angle * 2 + breathPhase);
    const edge = 0.56 + 0.07 * Math.sin(2 * angle + 0.6);
    for (let column = 0; column <= SIDES; column++) {
      const u = (2 * column) / SIDES - 1;
      const offset = u * edge;
      const distance = radius + offset * Math.cos(twist);
      grid.push({
        x: distance * Math.cos(angle),
        y: 0.83 * distance * Math.sin(angle),
        z:
          offset * Math.sin(twist) +
          0.23 * Math.sin(2 * angle + 0.3) +
          0.06 * Math.cos(angle * 4 + breathPhase * 0.9),
      });
    }
  }
  return grid;
}

function makeDustMotes(): DustMote[] {
  return Array.from({ length: 24 }, (_, idx) => {
    const seed = (idx * 73 + 19) % 100;
    return {
      angle: (idx / 24) * TURN,
      orbitScale: 1.45 + (seed / 100) * 1.9,
      yBias: ((idx % 7) - 3) * 0.12,
      speed: (idx % 2 === 0 ? 1 : -0.75) * (0.06 + (seed / 100) * 0.09),
      size: 0.9 + (seed % 4) * 0.45,
      phase: idx * 0.65,
      alpha: 0.16 + (seed % 5) * 0.07,
    };
  });
}

function projectRibbon(
  grid: Point3D[],
  rx: number,
  ry: number,
  rz: number,
  centerX: number,
  centerY: number,
  scale: number,
): ProjectedPoint[] {
  const cosX = Math.cos(rx), sinX = Math.sin(rx);
  const cosY = Math.cos(ry), sinY = Math.sin(ry);
  const cosZ = Math.cos(rz), sinZ = Math.sin(rz);
  return grid.map((point) => {
    const pitchY = point.y * cosX - point.z * sinX;
    const pitchZ = point.y * sinX + point.z * cosX;
    const yawX = point.x * cosY + pitchZ * sinY;
    const z = pitchZ * cosY - point.x * sinY;
    const x = yawX * cosZ - pitchY * sinZ;
    const y = yawX * sinZ + pitchY * cosZ;
    const perspective = (8 / (8 - z)) * scale;
    return { x, y, z, sx: centerX + x * perspective, sy: centerY + y * perspective };
  });
}

function faceLighting(a: ProjectedPoint, b: ProjectedPoint, d: ProjectedPoint): {
  key: number;
  rim: number;
} {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
  const vx = d.x - a.x, vy = d.y - a.y, vz = d.z - a.z;
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const length = Math.hypot(nx, ny, nz) || 1;
  const key = Math.abs((nx * -0.32 + ny * -0.63 + nz * 0.67) / length);
  const rim = Math.abs((nx * 0.72 + ny * 0.34 + nz * 0.52) / length);
  return { key, rim };
}

function paintRibbon(
  context: CanvasRenderingContext2D,
  points: ProjectedPoint[],
  flowPhase: number,
) {
  const faces: Array<{
    a: ProjectedPoint;
    b: ProjectedPoint;
    c: ProjectedPoint;
    d: ProjectedPoint;
    column: number;
    angle: number;
    z: number;
  }> = [];

  for (let row = 0; row < STEPS; row++) {
    for (let column = 0; column < SIDES; column++) {
      const index = row * (SIDES + 1) + column;
      const a = points[index]!;
      const b = points[index + 1]!;
      const c = points[index + SIDES + 2]!;
      const d = points[index + SIDES + 1]!;
      faces.push({
        a,
        b,
        c,
        d,
        column,
        angle: (row / STEPS) * TURN,
        z: (a.z + b.z + c.z + d.z) / 4,
      });
    }
  }

  faces.sort((first, second) => first.z - second.z);

  for (const face of faces) {
    const { a, b, c, d, column, z, angle } = face;
    const { key: lighting, rim: rimLight } = faceLighting(a, b, d);
    const forward = clamp((z + 1.75) / 3.5);
    const glint = lighting ** 6.5;
    const caustic = Math.pow(Math.max(0, Math.sin(angle * 2 - flowPhase * 1.15)), 4) * 0.35;
    const tint = (1 + Math.sin(angle + 0.95 + flowPhase * 0.25)) / 2;
    const light = 0.28 + 0.62 * lighting + 0.16 * rimLight;

    const red = Math.round(7 + 17 * light + 82 * glint + 24 * caustic);
    const green = Math.round(38 + 124 * light + 62 * glint + 22 * forward + 34 * caustic);
    const blue = Math.round(62 + 95 * light + 38 * glint - 38 * tint + 20 * rimLight);

    context.beginPath();
    context.moveTo(a.sx, a.sy);
    context.lineTo(b.sx, b.sy);
    context.lineTo(c.sx, c.sy);
    context.lineTo(d.sx, d.sy);
    context.closePath();
    context.fillStyle = `rgba(${red},${green},${blue},${0.66 + 0.24 * forward})`;
    context.fill();

    // Subtle interior wire grid + luminous crystal rim contours
    const isOuterRim = column === 0 || column === SIDES - 1;
    const isInnerSpline = column === 4 || column === 8;
    if (isOuterRim || isInnerSpline) {
      const from = column === SIDES - 1 ? b : a;
      const to = column === SIDES - 1 ? c : d;
      context.beginPath();
      context.moveTo(from.sx, from.sy);
      context.lineTo(to.sx, to.sy);
      context.strokeStyle = `rgba(188,255,233,${
        (isOuterRim ? 0.34 : 0.11) + 0.42 * glint + caustic * 0.45
      })`;
      context.lineWidth = isOuterRim ? 1.3 : 0.65;
      context.stroke();
    }
  }
}

function paintOrbit(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  phase: number,
  foreground: boolean,
) {
  const tilt = -0.38 + Math.sin(phase * 0.25) * 0.03;
  const arcs: Array<[number, number, number, number, number]> = foreground
    ? [
        [2.75, 1.62, 0.36, 1.95, 0.16],
        [3.05, 1.8, 0.53, 1.62, -0.11],
      ]
    : [
        [2.64, 1.58, 2.57, 5.95, 0.12],
        [2.98, 1.85, 3.28, 5.65, -0.09],
        [3.25, 2.04, 3.54, 4.9, 0.07],
      ];

  context.save();
  context.translate(x, y);
  context.rotate(tilt);

  for (const [rx, ry, start, end, drift] of arcs) {
    const offset = phase * drift;
    const sweep = context.createLinearGradient(-rx * scale, 0, rx * scale, 0);
    sweep.addColorStop(0, "#84d5cc0a");
    sweep.addColorStop(0.45, foreground ? "#92f2dd5c" : "#91e9de46");
    sweep.addColorStop(1, "#97f7d90d");
    context.beginPath();
    context.ellipse(0, 0, rx * scale, ry * scale, 0, start + offset, end + offset);
    context.strokeStyle = sweep;
    context.lineWidth = foreground ? 1.15 : 0.95;
    context.stroke();
  }

  const lights: Array<[number, number, number, number]> = foreground
    ? [
        [2.75, 1.62, 0.95, 0.22],
        [3.05, 1.8, 1.35, -0.18],
      ]
    : [
        [2.64, 1.58, 3.15, 0.18],
        [2.98, 1.85, 4.42, -0.14],
        [3.25, 2.04, 4.63, 0.11],
      ];

  for (const [rx, ry, baseAngle, speed] of lights) {
    const position = baseAngle + phase * speed + 0.12 * Math.sin(phase * 0.9 + baseAngle);
    const left = Math.cos(position) * rx * scale;
    const top = Math.sin(position) * ry * scale;

    // Soft bloom halo around each orbiting signal node
    const halo = context.createRadialGradient(left, top, 0, left, top, 12);
    halo.addColorStop(0, foreground ? "rgba(173, 244, 219, 0.45)" : "rgba(154, 210, 222, 0.3)");
    halo.addColorStop(1, "rgba(173, 244, 219, 0)");
    context.fillStyle = halo;
    context.beginPath();
    context.arc(left, top, 12, 0, TURN);
    context.fill();

    // Crisp diamond core
    context.beginPath();
    context.moveTo(left, top - 3.2);
    context.lineTo(left + 3.2, top);
    context.lineTo(left, top + 3.2);
    context.lineTo(left - 3.2, top);
    context.closePath();
    context.fillStyle = foreground ? "#d2fff0d9" : "#9ee3eaab";
    context.fill();
  }

  context.restore();
}

function paintDustMotes(
  context: CanvasRenderingContext2D,
  motes: DustMote[],
  centerX: number,
  centerY: number,
  scale: number,
  elapsedSec: number,
) {
  for (const mote of motes) {
    const theta = mote.angle + elapsedSec * mote.speed;
    const px = centerX + Math.cos(theta) * mote.orbitScale * scale * 1.15;
    const py =
      centerY +
      Math.sin(theta) * mote.orbitScale * scale * 0.62 +
      mote.yBias * scale +
      Math.sin(elapsedSec * 0.7 + mote.phase) * 8;
    const pulse = 0.65 + 0.35 * Math.sin(elapsedSec * 1.5 + mote.phase);
    context.beginPath();
    context.arc(px, py, mote.size, 0, TURN);
    context.fillStyle = `rgba(175, 247, 224, ${(mote.alpha * pulse).toFixed(3)})`;
    context.fill();
  }
}

export function PulseCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = canvas?.parentElement;
    if (!canvas || !stage) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const motes = makeDustMotes();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerMotion = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );

    let width = 0;
    let height = 0;
    let frame = 0;
    let elapsedSec = 0;
    let lastTimestamp = 0;
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

    const paint = () => {
      if (!width || !height) return;
      const compact = width <= SMALL_SCREEN;
      const centerX = width * (compact ? 0.5 : 0.408) + pointer.x * (compact ? 10 : 28);
      const centerY = height * (compact ? 0.255 : 0.43) + pointer.y * (compact ? 8 : 22);
      const scale = compact
        ? Math.min(width * 0.193, 122)
        : Math.min(width * 0.127, height * 0.166);

      // Continuous multi-harmonic rotation & breathing phases
      const phase = elapsedSec * 0.52;
      const breathPhase = elapsedSec * 0.85;
      const pitchBase = 0.64 + 0.1 * Math.sin(phase * 0.75);
      const yawBase = -0.22 + phase * 0.38;
      const rollBase = -0.39 + 0.14 * Math.sin(phase * 0.55);

      context.clearRect(0, 0, width, height);

      // Ambient luminous teal core behind sculpture
      const glow = context.createRadialGradient(
        centerX + pointer.x * 16,
        centerY - scale * 0.17 + pointer.y * 12,
        scale * 0.35,
        centerX,
        centerY,
        scale * 3.45,
      );
      glow.addColorStop(0, "rgba(38, 132, 118, 0.32)");
      glow.addColorStop(0.54, "rgba(28, 84, 94, 0.20)");
      glow.addColorStop(1, "rgba(11, 41, 46, 0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      paintDustMotes(context, motes, centerX, centerY, scale, elapsedSec);
      paintOrbit(context, centerX, centerY, scale, phase, false);

      const ribbon = makeRibbon(breathPhase);
      const points = projectRibbon(
        ribbon,
        pitchBase + pointer.y * 0.16,
        yawBase - pointer.x * 0.22,
        rollBase + pointer.x * 0.05,
        centerX,
        centerY,
        scale,
      );
      paintRibbon(context, points, breathPhase);
      paintOrbit(context, centerX, centerY, scale, phase, true);
    };

    const canAnimate = () => !document.hidden && !reduced.matches;

    const loop = (now: number) => {
      frame = 0;
      if (!canAnimate() || !width || !height) return;
      const dt = lastTimestamp ? Math.min(0.05, (now - lastTimestamp) / 1000) : 0.016;
      lastTimestamp = now;
      elapsedSec += dt;

      pointer.x += (pointer.targetX - pointer.x) * 0.07;
      pointer.y += (pointer.targetY - pointer.y) * 0.07;
      paint();
      frame = requestAnimationFrame(loop);
    };

    const synchronize = () => {
      if (canAnimate()) {
        if (!frame) {
          lastTimestamp = 0;
          frame = requestAnimationFrame(loop);
        }
      } else {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        if (reduced.matches) {
          pointer.x = pointer.y = pointer.targetX = pointer.targetY = 0;
          paint();
        }
      }
    };

    const resize = () => {
      const bounds = stage.getBoundingClientRect();
      width = Math.round(bounds.width);
      height = Math.round(bounds.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
      synchronize();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !pointerMotion.matches || !canAnimate()) return;
      pointer.targetX = Math.max(-1, Math.min(1, (event.clientX / Math.max(1, width)) * 2 - 1));
      pointer.targetY = Math.max(-1, Math.min(1, (event.clientY / Math.max(1, height)) * 2 - 1));
    };

    const onPointerLeave = () => {
      pointer.targetX = 0;
      pointer.targetY = 0;
    };

    stage.addEventListener("pointermove", onPointerMove, { passive: true });
    stage.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", synchronize);
    reduced.addEventListener("change", synchronize);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    observer?.observe(stage);
    resize();

    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", synchronize);
      reduced.removeEventListener("change", synchronize);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="pulse-auth-sculpture" aria-hidden="true" />
      <div className="pulse-auth-shade" aria-hidden="true" />
    </>
  );
}
