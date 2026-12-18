import { expect, it } from "vitest";
import { additionalProtection } from "./operating-protection";

it("reserves only outstanding QA and training, excluding a partial absence and duplicated entries", () => {
  const span = (from: number, to: number) => ({ workerId: "a", from, to });
  const qa = { ...span(50, 70), kind: "qa" as const };
  expect(
    additionalProtection(
      [span(0, 120), span(15, 105)],
      [
        span(0, 30),
        span(45, 55),
        qa,
        qa,
        { ...span(95, 105), kind: "training" },
      ],
      { protectedQaMinutesPerShift: 35, protectedTrainingMinutesPerShift: 20 },
    ),
  ).toEqual([
    { ...span(30, 45), kind: "qa" },
    { ...span(70, 75), kind: "qa" },
    { ...span(75, 85), kind: "training" },
  ]);
});

it("caps protection at each worker's available time and leaves unconfigured shifts unchanged", () => {
  const shifts = [
    { workerId: "a", from: 0, to: 15 },
    { workerId: "a", from: 90, to: 120 },
  ];
  expect(additionalProtection(shifts, [], {})).toEqual([]);
  expect(
    additionalProtection(shifts, [], { protectedQaMinutesPerShift: 60 }),
  ).toEqual(shifts.map((row) => ({ ...row, kind: "qa" })));
});
