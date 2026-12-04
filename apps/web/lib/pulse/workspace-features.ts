import { z } from "zod";
import type { Prisma } from "@workspace/database/prisma";

const percent = z.number().finite().min(0).max(100);
export const automationInputs = z.object({
  weeklyUnits: z.number().int().min(1).max(10_000_000),
  baselineMinutes: z.number().finite().positive().max(1440),
  coveragePct: percent,
  handbackPct: percent,
  reviewMinutes: z.number().finite().min(0).max(1440),
  processingRate: z.number().finite().positive().max(1_000_000),
  runtimeCost: z.number().finite().min(0).max(100_000),
  laborRate: z.number().finite().min(0).max(100_000),
});

export function automationPreview(input: z.infer<typeof automationInputs>) {
  const attempted = Math.round((input.weeklyUnits * input.coveragePct) / 100);
  const handbacks = Math.round((attempted * input.handbackPct) / 100);
  const successful = attempted - handbacks;
  const humanHours =
    ((input.weeklyUnits - successful) * input.baselineMinutes +
      successful * input.reviewMinutes) /
    60;
  const releasedHours =
    (input.weeklyUnits * input.baselineMinutes) / 60 - humanHours;
  const runtimeSpend = attempted * input.runtimeCost;
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    attempted,
    handbacks,
    successful,
    humanHours: round(humanHours),
    releasedHours: round(releasedHours),
    runtimeHours: round(attempted / input.processingRate),
    runtimeSpend: round(runtimeSpend),
    weeklyNet: round(releasedHours * input.laborRate - runtimeSpend),
  };
}

export function activeRunEvidence(run: number): Prisma.PulseRecordWhereInput {
  return {
    OR: [
      { source: { not: { startsWith: "pulse-frontline:" } } },
      { source: `pulse-frontline:${run}` },
    ],
  };
}

export function evidenceSource(source: string, seeded = false) {
  return seeded ||
    source.startsWith("pulse-prototype:") ||
    source === "pulse-demo"
    ? "synthetic"
    : "observed";
}

export function reservedPulseSource(source: string) {
  const key = source.trim().toLowerCase();
  return (
    key === "pulse-demo" ||
    key.startsWith("pulse-frontline:") ||
    key.startsWith("pulse-prototype:")
  );
}

export function reportingDate(now: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"]
    .map((part) => parts.find(({ type }) => type === part)?.value)
    .join("-");
}

export function reportingDayOffset(day: string, offset: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export const demoScenes = [
  "reset-baseline",
  "scene-meridian-executive-demo",
  "scene-meridian-intake",
  "scene-meridian-work-qa",
  "scene-meridian-settlement",
  "scene-meridian-continuous",
] as const;
