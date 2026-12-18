import { expect, it } from "vitest";
import { parseRecord } from "./schemas";

const base = {
  externalId: "entry", workerId: "person", teamId: "team",
  occurredAt: "2026-12-18T23:30:00+05:30",
};
const qa = {
  ...base, category: "PROTECTED_QA", workTypeId: "queue",
  start: base.occurredAt, end: "2026-12-19T00:15:00+05:30",
  hours: 0.75, hourlyRate: 15,
};
it("retains reserved intervals and queue attribution across staging and publication", () => {
  const staged = parseRecord("TIME_ENTRY", qa);
  expect(parseRecord("TIME_ENTRY", staged)).toMatchObject(qa);
  expect(parseRecord("TIME_ENTRY", { ...base, category: "LEAVE", hours: 2, hourlyRate: 15 })).not.toHaveProperty("start");
  for (const invalid of [{ end: undefined }, { hours: 2 }, { end: qa.start, hours: 0 }])
    expect(() => parseRecord("TIME_ENTRY", { ...qa, ...invalid })).toThrow();
});
it("retains a measured proficiency and keeps missing evidence unknown", () => {
  const cert = { ...base, skill: "claims", validUntil: qa.end };
  for (const [raw, expected] of [["3", 3], [0, 0], ["", undefined]] as const)
    expect(parseRecord("CERTIFICATION", { ...cert, proficiency: raw }).proficiency).toBe(expected);
  expect(() => parseRecord("CERTIFICATION", { ...cert, proficiency: 11 })).toThrow();
});
