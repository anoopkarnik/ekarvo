import { describe, expect, it } from "vitest";
import {
  commitmentStatus,
  parseCommitmentLines,
  validateCommitment,
  type Commitment,
} from "./service-commitments";

const base: Commitment = {
  date: "2026-11-09",
  reference: "MSA-7.2",
  owner: "Jordan Malik",
  source: "ticket-feed",
  asOf: "2026-11-09T15:00:00+05:30",
  threshold: 90,
  refreshMinutes: 60,
  exclusionRules: ["PAYER-OUTAGE"],
  items: [
    { id: "C-1", due: "12:00", actual: "11:30" },
    { id: "C-2", due: "13:00", projected: "13:30" },
    { id: "C-3", due: "14:00", exclusion: "PAYER-OUTAGE" },
  ],
};
const now = new Date("2026-11-09T15:10:00+05:30");

describe("service targets", () => {
  it("classifies cases and flags a current estimate below target as at risk", () => {
    const view = commitmentStatus(base, now);
    expect(view.rows.map((row) => row.outcome)).toEqual([
      "On time",
      "Late",
      "Excluded",
    ]);
    expect(view).toMatchObject({
      eligible: 2,
      onTime: 1,
      attainment: 50,
      actualAttainment: null,
    });
    expect(view.risk).toBe("At risk");
    expect(
      commitmentStatus(base, new Date("2026-11-09T17:00:00+05:30")).risk,
    ).toBe("Stale estimate");
  });
  it("needs an estimate for every eligible case and honours authorized pauses", () => {
    expect(
      commitmentStatus({ ...base, items: [{ id: "A", due: "12:00" }] }, now)
        .risk,
    ).toBe("Insufficient evidence");
    const paused = {
      ...base,
      items: [
        {
          id: "A",
          due: "12:00",
          actual: "12:20",
          pauseMinutes: 30,
          pauseRef: "P-1",
        },
      ],
    };
    expect(commitmentStatus(paused, now)).toMatchObject({
      attainment: 100,
      risk: "Target met",
    });
  });
  it("rejects undeclared exclusions, duplicate cases and future completions", () => {
    expect(() =>
      validateCommitment(
        { ...base, items: [{ id: "A", due: "12:00", exclusion: "OTHER" }] },
        now,
      ),
    ).toThrow("Cite a declared contract rule");
    expect(() =>
      validateCommitment(
        {
          ...base,
          items: [
            { id: "A", due: "12:00" },
            { id: "A", due: "13:00" },
          ],
        },
        now,
      ),
    ).toThrow("duplicate");
    expect(() =>
      validateCommitment(
        { ...base, items: [{ id: "A", due: "16:00", actual: "15:30" }] },
        now,
      ),
    ).toThrow("future");
  });
  it("parses the pasted case format", () => {
    expect(
      parseCommitmentLines(
        "C-9 | 10:00 | | 09:50\nC-10 | 11:00 | 11:05 | | | 15 | P-2",
      ),
    ).toEqual([
      { id: "C-9", due: "10:00", actual: "09:50" },
      {
        id: "C-10",
        due: "11:00",
        projected: "11:05",
        pauseMinutes: 15,
        pauseRef: "P-2",
      },
    ]);
  });
});
