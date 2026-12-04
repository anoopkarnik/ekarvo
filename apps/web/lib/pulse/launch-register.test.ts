import { describe, expect, it } from "vitest";
import { cohortWeeks, type RegisterStarter } from "./launch-register";

const roster: RegisterStarter[] = [
  {
    queue: "q1",
    cohort: "Cohort A",
    stage: "Live Certified",
    targetStart: "2026-11-09",
  },
  {
    queue: "q2",
    cohort: "Cohort A",
    stage: "Live Certified",
    targetStart: "2026-11-09",
  },
  {
    queue: "q1",
    cohort: "Cohort B",
    stage: "Supervised Nesting",
    targetStart: "2026-11-11",
  },
  {
    queue: "q1",
    cohort: "Cohort B",
    stage: "Classroom Training",
    targetStart: "2026-11-11",
  },
  {
    queue: "q2",
    cohort: "Wave 3",
    stage: "Background Verification",
    targetStart: "2026-11-16",
  },
  {
    queue: "q3",
    cohort: "Wave 3",
    stage: "Background Verification",
    targetStart: "2026-11-16",
  },
];

describe("launch register cohort weeks", () => {
  it("matches the prototype's onboarding capacity for the demo roster", () => {
    const rows = cohortWeeks(
      roster,
      ["2026-11-09", "2026-11-16"],
      [{ date: "2026-11-11", from: 0, to: 240 }],
    );
    expect(rows).toHaveLength(10);
    expect(rows.slice(0, 3)).toEqual([
      expect.objectContaining({
        queue: "q1",
        cohort: "Cohort A",
        paidHours: 40,
      }),
      expect.objectContaining({
        queue: "q2",
        cohort: "Cohort A",
        paidHours: 40,
      }),
      expect.objectContaining({
        queue: "q1",
        cohort: "Cohort B",
        paidHours: 48,
        trainingHours: 20,
        supervisedHours: 10,
      }),
    ]);
    expect(rows[7]).toMatchObject({
      week: "2026-11-16",
      cohort: "Cohort B",
      paidHours: 80,
      trainingHours: 40,
      supervisedHours: 20,
    });
    expect(rows[3]).toMatchObject({ cohort: "Wave 3", paidHours: 0 });
  });
});
