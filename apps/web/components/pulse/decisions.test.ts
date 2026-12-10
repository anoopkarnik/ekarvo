import { describe, expect, it } from "vitest";
import { scenarioDateDefaults } from "./decisions";

describe("scenario date defaults", () => {
  it("starts tomorrow in the account timezone and keeps the selected baseline", () => {
    expect(
      scenarioDateDefaults(new Date("2026-12-10T20:00:00Z"), "Asia/Kolkata", {
        from: "2026-11-01",
        through: "2026-12-10",
      }),
    ).toEqual({
      start: "2026-12-12",
      end: "2026-12-18",
      from: "2026-11-01",
      through: "2026-12-10",
    });
  });
  it("handles month and year boundaries", () => {
    expect(
      scenarioDateDefaults(new Date("2026-12-31T12:00:00Z"), "UTC", {
        from: "2026-12-01",
        through: "2026-12-30",
      }),
    ).toEqual({
      start: "2027-01-01",
      end: "2027-01-07",
      from: "2026-12-01",
      through: "2026-12-30",
    });
  });
  it("defaults an ongoing reporting period to the latest completed day", () => {
    expect(scenarioDateDefaults(new Date("2026-12-10T12:00:00Z"), "UTC", {
      from: "2026-12-01", through: "2026-12-10",
    })).toEqual({ from: "2026-12-01", through: "2026-12-09", start: "2026-12-11", end: "2026-12-17" });
  });
});
