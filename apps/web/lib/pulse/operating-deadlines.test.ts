import { describe, expect, it } from "vitest";
import {
  localOperatingWindow,
  resolveDeadline,
  type DeadlinePolicy,
  type ServiceCalendar,
} from "./operating-deadlines";

const relative = (
  amount: number,
  unit: "minutes" | "hours" | "days",
  clock: "elapsed" | "business",
): DeadlinePolicy => ({ kind: "relative", amount, unit, clock });

const serviceCalendar: ServiceCalendar = {
  timezone: "America/New_York",
  weeklyWindows: [1, 2, 3, 4, 5].map((weekday) => ({
    weekday,
    start: "09:00",
    end: "17:00",
  })),
  businessDayMinutes: 420,
  closures: ["2026-03-09"],
};

describe("resolveDeadline", () => {
  it("resolves independent four- and seven-day commitments from the same receipt", () => {
    const arrival = "2026-12-14T09:00:00+05:30";
    expect(resolveDeadline(relative(4, "days", "elapsed"), arrival)).toEqual({
      kind: "known",
      dueAt: "2026-12-18T03:30:00.000Z",
    });
    expect(resolveDeadline(relative(7, "days", "elapsed"), arrival)).toEqual({
      kind: "known",
      dueAt: "2026-12-21T03:30:00.000Z",
    });
  });

  it("distinguishes explicit no deadline, missing policy, and a valid absolute commitment", () => {
    expect(resolveDeadline({ kind: "none" }, "unknown")).toEqual({
      kind: "none",
    });
    expect(resolveDeadline(undefined, "2026-12-14T09:00:00Z")).toMatchObject({
      kind: "unresolved",
    });
    expect(
      resolveDeadline(
        { kind: "absolute", dueAt: "2026-12-20T09:00:00+05:30" },
        "unknown",
      ),
    ).toEqual({ kind: "known", dueAt: "2026-12-20T03:30:00.000Z" });
  });

  it("rejects impossible local dates, implicit offsets, and invalid duration", () => {
    for (const invalid of [
      "2026-02-30T09:00:00Z",
      "2026-03-02T09:00:00",
      "2026-03-02T24:00:00Z",
    ]) {
      expect(
        resolveDeadline(relative(1, "days", "elapsed"), invalid),
      ).toMatchObject({
        kind: "unresolved",
      });
    }
    expect(
      resolveDeadline(relative(0, "days", "elapsed"), "2026-03-02T09:00:00Z"),
    ).toMatchObject({ kind: "unresolved" });
  });

  it("uses configured business-day minutes across a closure, weekend, and DST", () => {
    expect(
      resolveDeadline(
        relative(1, "days", "business"),
        "2026-03-06T20:00:00Z",
        serviceCalendar,
      ),
    ).toEqual({ kind: "known", dueAt: "2026-03-10T18:00:00.000Z" });
  });

  it("accrues repeated service minutes without consuming the closed portion of the fold", () => {
    expect(
      resolveDeadline(
        relative(40, "minutes", "business"),
        "2026-11-01T05:15:00Z",
        {
          timezone: "America/New_York",
          weeklyWindows: [{ weekday: 0, start: "01:15", end: "01:45" }],
        },
      ),
    ).toEqual({ kind: "known", dueAt: "2026-11-01T06:25:00.000Z" });
  });

  it("counts the previous weekday again when the local clock folds across midnight", () => {
    expect(
      resolveDeadline(
        relative(10, "minutes", "business"),
        "2006-10-29T02:30:00Z",
        {
          timezone: "America/St_Johns",
          weeklyWindows: [
            { weekday: 6, start: "23:00", end: "24:00" },
            { weekday: 0, start: "00:00", end: "00:10" },
          ],
        },
      ),
    ).toEqual({ kind: "known", dueAt: "2006-10-29T02:40:00.000Z" });
  });

  it("keeps overlapping local windows from accruing twice", () => {
    expect(
      resolveDeadline(
        relative(7, "hours", "business"),
        "2026-12-14T14:00:00Z",
        {
          timezone: "America/New_York",
          weeklyWindows: [
            { weekday: 1, start: "09:00", end: "13:00" },
            { weekday: 1, start: "11:00", end: "17:00" },
          ],
        },
      ),
    ).toEqual({ kind: "known", dueAt: "2026-12-14T21:00:00.000Z" });
  });

  it("applies closures to local dates within an overnight service window", () => {
    const calendar = {
      timezone: "Asia/Kolkata",
      weeklyWindows: [{ weekday: 1, start: "22:00", end: "02:00" }],
      closures: ["2026-12-15"],
    };
    expect(
      resolveDeadline(
        relative(2, "hours", "business"),
        "2026-12-14T16:30:00Z",
        calendar,
      ),
    ).toEqual({ kind: "known", dueAt: "2026-12-14T18:30:00.000Z" });
    expect(
      resolveDeadline(
        relative(3, "hours", "business"),
        "2026-12-14T16:30:00Z",
        calendar,
      ),
    ).toEqual({ kind: "known", dueAt: "2026-12-21T17:30:00.000Z" });
  });

  it("does not invent a calendar or business-day duration", () => {
    const arrival = "2026-12-14T14:00:00Z";
    expect(
      resolveDeadline(relative(1, "hours", "business"), arrival),
    ).toMatchObject({
      kind: "unresolved",
    });
    expect(
      resolveDeadline(relative(1, "days", "business"), arrival, {
        ...serviceCalendar,
        businessDayMinutes: undefined,
      }),
    ).toMatchObject({ kind: "unresolved" });
  });
});

describe("localOperatingWindow", () => {
  it("converts an overnight shift across the spring DST transition", () => {
    const span = localOperatingWindow(
      "2026-03-07",
      "22:00",
      "06:00",
      "America/New_York",
    );
    expect(span).toEqual({
      start: Date.parse("2026-03-08T03:00:00Z"),
      end: Date.parse("2026-03-08T10:00:00Z"),
    });
  });

  it("includes both occurrences of an ambiguous fall-back boundary", () => {
    expect(
      localOperatingWindow("2026-11-01", "01:15", "01:45", "America/New_York"),
    ).toEqual({
      start: Date.parse("2026-11-01T05:15:00Z"),
      end: Date.parse("2026-11-01T06:45:00Z"),
    });
  });

  it("does not turn a spring-forward gap into a longer overnight shift", () => {
    expect(
      localOperatingWindow("2026-03-08", "02:15", "04:00", "America/New_York"),
    ).toEqual({
      start: Date.parse("2026-03-08T07:00:00Z"),
      end: Date.parse("2026-03-08T08:00:00Z"),
    });
  });
});

describe("recurring cutoff deadlines", () => {
  it.each([
    // Monday 01:00 UTC is still Sunday in New York, before Monday's closure.
    ["2026-03-09T00:00:00Z", "2026-03-09T01:00:00.000Z"],
    // Tuesday 01:00 UTC falls inside Monday's closure after the DST change.
    ["2026-03-10T00:00:00Z", "2026-03-11T01:00:00.000Z"],
  ])("checks the service calendar date for a UTC cutoff after %s", (arrival, dueAt) => {
    expect(
      resolveDeadline(
        { kind: "recurring", cadence: "daily", cutoffTime: "01:00", timezone: "UTC" },
        arrival,
        serviceCalendar,
      ),
    ).toEqual({ kind: "known", dueAt });
  });

  it("keeps the cutoff weekday in the contract zone when a service closure skips a week", () => {
    expect(
      resolveDeadline(
        {
          kind: "recurring",
          cadence: "weekly",
          weekday: 2,
          cutoffTime: "01:00",
          timezone: "UTC",
        },
        "2026-03-10T00:00:00Z",
        serviceCalendar,
      ),
    ).toEqual({ kind: "known", dueAt: "2026-03-17T01:00:00.000Z" });
  });

  it("resolves daily cutoffs across closures and weekly cutoffs", () => {
    const calendar = {
      timezone: "America/New_York",
      weeklyWindows: [{ weekday: 1, start: "09:00", end: "17:00" }],
      closures: ["2026-03-09"],
      businessDayMinutes: 480,
    };
    expect(
      resolveDeadline(
        { kind: "recurring", cadence: "daily", cutoffTime: "17:00" },
        "2026-03-09T14:00:00Z",
        calendar,
      ),
    ).toEqual({
      kind: "known",
      dueAt: "2026-03-10T21:00:00.000Z",
    });
    expect(
      resolveDeadline(
        {
          kind: "recurring",
          cadence: "weekly",
          weekday: 5,
          cutoffTime: "16:30",
          timezone: "UTC",
        },
        "2026-03-10T10:00:00Z",
      ),
    ).toEqual({
      kind: "known",
      dueAt: "2026-03-13T16:30:00.000Z",
    });
  });
});
