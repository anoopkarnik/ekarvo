import { describe, expect, it } from "vitest";
import {
  changedLevers,
  coveragePct,
  marginBridge,
  roleOvertimeLimit,
  selectedStage,
  selectedWorkflow,
  stageForStatus,
  workflowsFor,
} from "./presentation";

describe("pulse presentation helpers", () => {
  it("falls back to detect for unknown stages", () => {
    expect(selectedStage("verify")).toBe("verify");
    expect(selectedStage("bogus")).toBe("detect");
    expect(selectedStage(null)).toBe("detect");
  });

  it("never offers margin recovery to roles without financial access", () => {
    expect(workflowsFor("TEAM_LEAD")).not.toContain("MARGIN_RECOVERY");
    expect(workflowsFor("OPS_MANAGER")).toContain("MARGIN_RECOVERY");
    expect(selectedWorkflow("MARGIN_RECOVERY", "TEAM_LEAD")).toBe(
      "SERVICE_RECOVERY",
    );
    expect(selectedWorkflow("MARGIN_RECOVERY", "COO_EXECUTIVE")).toBe(
      "MARGIN_RECOVERY",
    );
  });

  it("maps intervention status to journey stage", () => {
    expect(stageForStatus(undefined)).toBe("decide");
    expect(stageForStatus("PROPOSED")).toBe("decide");
    expect(stageForStatus("REJECTED")).toBe("decide");
    expect(stageForStatus("APPROVED")).toBe("act");
    expect(stageForStatus("IN_PROGRESS")).toBe("act");
    expect(stageForStatus("COMPLETED")).toBe("verify");
    expect(stageForStatus("VERIFIED")).toBe("verify");
  });

  it("returns no coverage without demand evidence", () => {
    expect(coveragePct({ capacityHours: 90, demandHours: 100 })).toBe(90);
    expect(coveragePct({ capacityHours: 90, demandHours: 0 })).toBeNull();
  });

  it("caps overtime at the stricter of policy and client limit", () => {
    expect(roleOvertimeLimit("TEAM_LEAD", { TEAM_LEAD: 60 })).toBe(40);
    expect(roleOvertimeLimit("OPS_MANAGER", { OPS_MANAGER: 100 })).toBe(100);
    expect(roleOvertimeLimit("COO_EXECUTIVE", {})).toBe(220);
  });

  it("builds a margin bridge that ends at contribution", () => {
    const steps = marginBridge({ revenue: 100, labor: 60, overhead: 15 });
    expect(steps.map((s) => s.key)).toEqual([
      "revenue",
      "labor",
      "overhead",
      "contribution",
    ]);
    expect(steps[1]).toMatchObject({ value: -60, start: 40, end: 100 });
    expect(steps[2]).toMatchObject({ value: -15, start: 25, end: 40 });
    expect(steps[3]).toMatchObject({ value: 25, start: 0, end: 25 });
    expect(
      marginBridge({ revenue: 10, labor: 20, overhead: 0 })[3],
    ).toMatchObject({ value: -10, start: -10, end: 0 });
  });

  it("lists only levers that change the baseline", () => {
    expect(
      changedLevers({
        overtimeHours: 20,
        redeployFte: 0,
        sopRollout: true,
        auditPct: 0,
        donorTeamId: undefined,
      }),
    ).toEqual([
      ["overtimeHours", 20],
      ["sopRollout", true],
    ]);
  });
});
