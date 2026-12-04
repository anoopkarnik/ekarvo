import { describe, expect, it } from "vitest";
import {
  entryInScope,
  entryTransition,
  frontlineMetrics,
  frontlinePageAllowed,
  intakeTotals,
  overlaps,
  shiftWindow,
} from "./state";

describe("Pulse frontline permissions and workflow", () => {
  const row = {
    kind: "WORK",
    status: "ASSIGNED",
    teamId: "team-a",
    workerId: "worker-a",
  } as const;
  const operator = {
    role: "OPERATOR",
    workerId: "worker-a",
    teamIds: [],
  } as const;
  const senior = {
    role: "TEAM_LEAD",
    workerId: null,
    teamIds: ["team-a"],
  } as const;
  it("shows only a worker's own records and only assigned teams to senior staff", () => {
    expect(entryInScope(row, operator)).toBe(true);
    expect(entryInScope({ ...row, workerId: "worker-b" }, operator)).toBe(
      false,
    );
    expect(entryInScope({ ...row, teamId: "team-b" }, senior)).toBe(false);
    expect(frontlinePageAllowed("qa-desk", operator.role)).toBe(false);
    expect(frontlinePageAllowed("operations-desk", senior.role)).toBe(false);
    expect(frontlinePageAllowed("contract-margin", "COO_EXECUTIVE")).toBe(true);
    expect(frontlinePageAllowed("operations-desk", "COO_EXECUTIVE")).toBe(
      false,
    );
  });
  it("moves work through completion, failed independent QA and rework", () => {
    expect(entryTransition(row, "start", operator)).toBe("IN_PROGRESS");
    expect(
      entryTransition({ ...row, status: "IN_PROGRESS" }, "complete", operator),
    ).toBe("AWAITING_QA");
    expect(
      entryTransition({ ...row, status: "AWAITING_QA" }, "fail", senior),
    ).toBe("REWORK");
    expect(
      entryTransition({ ...row, status: "REWORK" }, "assign", senior),
    ).toBe("ASSIGNED");
    expect(
      entryTransition({ ...row, status: "AWAITING_QA" }, "pass", operator),
    ).toBeUndefined();
  });
  it("lets a lead approve or withdraw a lesson and only its learner complete it", () => {
    const lesson = { ...row, kind: "LESSON", status: "DRAFT" } as const;
    expect(entryTransition(lesson, "approveLesson", operator)).toBeUndefined();
    expect(entryTransition(lesson, "approveLesson", senior)).toBe("PUBLISHED");
    expect(entryTransition(lesson, "completeLesson", operator)).toBeUndefined();
    const published = { ...lesson, status: "PUBLISHED" } as const;
    expect(entryTransition(published, "completeLesson", operator)).toBe(
      "COMPLETED",
    );
    expect(
      entryTransition(
        { ...published, workerId: "worker-b" },
        "completeLesson",
        operator,
      ),
    ).toBeUndefined();
    expect(entryTransition(published, "withdrawLesson", senior)).toBe(
      "WITHDRAWN",
    );
    expect(
      entryTransition(
        { ...lesson, status: "COMPLETED" },
        "withdrawLesson",
        senior,
      ),
    ).toBeUndefined();
  });
  it("lets leads edit a candidate's lifecycle until it is allocated", () => {
    const candidate = {
      ...row,
      kind: "CANDIDATE",
      status: "TRAINING",
    } as const;
    expect(entryTransition(candidate, "updateCandidate", senior)).toBe(
      "TRAINING",
    );
    expect(
      entryTransition(candidate, "updateCandidate", operator),
    ).toBeUndefined();
    expect(
      entryTransition(
        { ...candidate, status: "READY" },
        "updateCandidate",
        senior,
      ),
    ).toBeUndefined();
  });
  it("requires an authorized reviewer for leave and a supported onboarding step", () => {
    const leave = { ...row, kind: "LEAVE", status: "PENDING" } as const;
    expect(entryTransition(leave, "approve", operator)).toBeUndefined();
    expect(entryTransition(leave, "withdraw", operator)).toBe("WITHDRAWN");
    expect(entryTransition(leave, "approve", senior)).toBe("APPROVED");
    expect(
      entryTransition(
        { ...row, kind: "CANDIDATE", status: "PENDING" },
        "clear",
        senior,
      ),
    ).toBeUndefined();
  });
  it("keeps receipt drafts out of review and limits review to the assigned team", () => {
    const receipt = { ...row, kind: "INTAKE", status: "DRAFT" };
    expect(entryTransition(receipt, "recordIntake", operator)).toBe("PENDING");
    expect(entryTransition(receipt, "approveIntake", senior)).toBeUndefined();
    const pending = { ...receipt, status: "PENDING" };
    expect(entryTransition(pending, "approveIntake", senior)).toBe("APPROVED");
    expect(entryTransition(pending, "returnIntake", senior)).toBe("RETURNED");
    expect(entryTransition(pending, "approveIntake", operator)).toBeUndefined();
    expect(
      entryTransition(
        { ...pending, teamId: "team-b" },
        "approveIntake",
        senior,
      ),
    ).toBeUndefined();
    expect(
      entryTransition(
        { ...receipt, status: "RETURNED" },
        "recordIntake",
        operator,
      ),
    ).toBe("PENDING");
  });
  it("counts only approved receipt units and flags unsigned intake before close", () => {
    expect(
      intakeTotals([
        { status: "APPROVED", details: { units: 18 } },
        { status: "APPROVED", details: { units: 2 } },
        { status: "PENDING", details: { units: 100 } },
        { status: "DRAFT", details: { units: 20 } },
        { status: "RETURNED", details: { units: 10 } },
      ]),
    ).toEqual({ approvedUnits: 20, unresolved: 3 });
  });
  it("preserves adjacent shifts and uses the local operating day", () => {
    const first = shiftWindow("2026-11-09", "07:00", "09:00", "Asia/Kolkata");
    const next = shiftWindow("2026-11-09", "09:00", "17:00", "Asia/Kolkata");
    expect(first.start.toISOString()).toBe("2026-11-09T01:30:00.000Z");
    expect(overlaps(first, next)).toBe(false);
    expect(() =>
      shiftWindow("2026-11-09", "17:00", "09:00", "Asia/Kolkata"),
    ).toThrow();
  });
  it("reports an absent denominator as unavailable", () => {
    expect(
      frontlineMetrics([], [], {
        start: new Date("2026-11-09"),
        end: new Date("2026-11-10"),
        asOf: new Date("2026-11-10"),
      }),
    ).toMatchObject({
      sla: null,
      qaPass: null,
      utilization: null,
    });
  });
});
