import { describe, expect, it } from "vitest";
import {
  answerGroundedWorkspaceQuery,
  buildAuthorizedCommands,
  filterCommandItems,
} from "./workspace-service";

describe("Unified Enterprise Workspace helpers", () => {
  const sampleSnapshot = {
    hasPulseAccess: true,
    isAdmin: false,
    isSeededDemo: true,
    accounts: [
      {
        accountId: "acc-1",
        code: "MRD-PA",
        name: "Meridian Prior Auth",
        vertical: "Healthcare",
        targetSla: 96,
        fenced: false,
        role: "COO_EXECUTIVE" as const,
        activeInterventions: 2,
        verifiedOutcomes: 4,
      },
    ],
    decisionInbox: [
      {
        id: "dec-1",
        organizationId: "org-1",
        accountId: "acc-1",
        accountName: "Meridian Prior Auth",
        accountCode: "MRD-PA",
        scenarioName: "Cross-Skill Surge Buffer",
        workflow: "REALLOCATE",
        status: "COMPLETED",
        ownerId: "user-1",
        isOwner: true,
        canApprove: false,
        updatedAt: "2026-12-05T12:00:00.000Z",
        baselineSummary: "arrivals: 14800",
        resultSummary: "gapHours: 0",
      },
    ],
    replayTimeline: [],
  };

  it("excludes admin-only destinations for non-admin users in command bar", () => {
    const commands = buildAuthorizedCommands(sampleSnapshot);
    expect(commands.some((c) => c.href === "/admin/bpos")).toBe(false);
    expect(commands.some((c) => c.href === "/pulse")).toBe(true);
    expect(commands.some((c) => c.href === "/studio")).toBe(true);
    expect(filterCommandItems(commands, "MRD-PA")).toHaveLength(2);
  });

  it("includes admin routes only when isAdmin is true", () => {
    const commands = buildAuthorizedCommands({
      ...sampleSnapshot,
      isAdmin: true,
    });
    expect(commands.some((c) => c.href === "/admin/bpos")).toBe(true);
  });

  it("answers Ask Ekarvo queries strictly from observed snapshot counts with citations", () => {
    const reply = answerGroundedWorkspaceQuery(
      sampleSnapshot,
      "What decisions are pending verification?",
    );
    expect(reply.answer).toContain("1 matching decision");
    expect(reply.answer).toContain("1 awaiting independent verification");
    expect(reply.citations).toEqual([
      "MRD-PA: Cross-Skill Surge Buffer [COMPLETED]",
    ]);
  });

  it("routes only matching evidence and preserves the selected account", () => {
    const snapshot = { ...sampleSnapshot, decisionInbox: [
      { ...sampleSnapshot.decisionInbox[0]!, id: "other", status: "PROPOSED" },
      ...sampleSnapshot.decisionInbox,
    ] };
    const reply = answerGroundedWorkspaceQuery(snapshot, "What needs verification?");
    expect(reply.links).toEqual(["/pulse?account=acc-1&page=decision-history&observation=dec-1"]);
    expect(reply.citations).toHaveLength(1);
    expect(buildAuthorizedCommands(snapshot).find(c => c.id === "acc-acc-1")?.href).toBe("/pulse?account=acc-1");
    expect(answerGroundedWorkspaceQuery(snapshot, "actual SLA breaches").citations).toEqual([]);
  });
});
