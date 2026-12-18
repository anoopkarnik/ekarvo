import { describe, expect, it } from "vitest";
import {
  allocationWindow,
  partitionSchedule,
  scheduleClock,
  scheduleSpan,
} from "./schedule";

const day = "2026-11-09";
const span = (start: string, end: string) =>
  scheduleSpan(`${day}T${start}:00Z`, `${day}T${end}:00Z`)!;
const shift = (start: string, end: string, label = "Intake") => ({
  ...span(start, end),
  label,
  kind: "planned" as const,
});

describe("published allocation intervals", () => {
  it("counts only scheduled minutes, including early and split shifts", () => {
    const result = partitionSchedule([
      shift("06:00", "08:00"),
      shift("18:00", "20:00", "Support"),
      { ...span("00:00", "23:59"), kind: "leave" },
    ]);
    expect(result.map(({ kind, from, to }) => [kind, to - from])).toEqual([
      ["leave", 120],
      ["leave", 120],
    ]);
  });

  it("partitions overlapping evidence once and never adds off-shift time", () => {
    const rows = [
      shift("06:00", "10:00"),
      { ...span("05:00", "08:00"), kind: "observed" },
      { ...span("07:00", "09:00"), kind: "qa" },
      { ...span("08:00", "08:30"), kind: "leave" },
      { ...span("10:00", "11:00"), kind: "observed" },
    ] as const;
    const result = partitionSchedule(rows);
    expect(result.map(({ kind, from, to }) => [kind, to - from])).toEqual([
      ["observed", 60],
      ["qa", 60],
      ["leave", 30],
      ["qa", 30],
      ["planned", 60],
    ]);
    expect(partitionSchedule([...rows].reverse())).toEqual(result);
    expect(partitionSchedule(rows.slice(1))).toEqual([]);
    expect(scheduleSpan(null, "invalid")).toBeNull();
    expect(span("09:00", "08:00")).toBeNull();
  });

  it("retains the complete overnight shift and accounts for the repeated DST hour", () => {
    const night = scheduleSpan(
      "2026-10-31T22:00:00-04:00",
      "2026-11-01T06:00:00-05:00",
    )!;
    const clock = scheduleClock("America/New_York", "2026-10-31");
    expect(clock(night.from)).toBe("22:00");
    expect(clock(night.to)).toBe("06:00 (+1)");
    expect(night.to - night.from).toBe(540);
  });

  it("accepts a next-day split only within the originating overnight shift", () => {
    const block = {
      start: new Date("2026-11-09T22:00Z"),
      end: new Date("2026-11-10T06:00Z"),
    };
    const inside = (from: string, through: string) =>
      allocationWindow(block, day, from, through, "UTC");
    expect(inside("02:00", "06:00")).toEqual({
      start: new Date("2026-11-10T02:00Z"),
      end: block.end,
    });
    expect(inside("23:00", "01:00")?.end.toISOString()).toBe(
      "2026-11-10T01:00:00.000Z",
    );
    expect(inside("02:00", "06:01")).toBeNull();
    expect(inside("01:00", "01:00")).toBeNull();
    expect(inside("", "06:00")).toBeNull();
  });
});
