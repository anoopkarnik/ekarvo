import { expect, it, vi } from "vitest";
import { readRecoveryBoard } from "./recovery-board";
import { previewCoverage } from "./recovery-preview";

vi.mock("@workspace/database/client", () => ({ default: {} }));
vi.mock("./access", () => ({
  accountAccess: async () => ({ grant: { role: "OPS_MANAGER" }, bpo: {} }),
}));
const at = (hour: number) =>
  new Date(Date.UTC(2026, 10, 9, hour)).toISOString();
vi.mock("./operating-model", () => ({
  resolveQueueOperatingContext: async () => ({
    productivityStandard: {
      unitsPerHour: 10,
      workUnit: "claim",
      version: "v1",
      minimumProficiency: 2,
      protectedQaMinutesPerShift: 30,
    },
    deadlineVersions: [],
  }),
  readBatches: async (_tx: unknown, _access: unknown, queue: { id: string }) =>
    queue.id === "recipient"
      ? [
          {
            id: "urgent",
            units: 50,
            remainingUnits: 50,
            arrivedAt: at(11),
            priority: 1,
            deadline: { kind: "known", dueAt: at(13) },
          },
        ]
      : [],
}));
vi.mock("./frontline/queries", () => ({
  getFrontlineBoard: async () => ({
    timezone: "UTC",
    queues: ["donor", "recipient"].map((id) => ({
      id,
      name: id,
      requiredSkill: id,
    })),
    queuePerformance: ["donor", "recipient"].map((id) => ({ id, backlog: 0 })),
    entries: [
      {
        id: "batch",
        kind: "WORK",
        status: "QUEUED",
        workTypeId: "recipient",
        details: { units: "50" },
        dueAt: at(13),
      },
      ...["recipient", "donor"].map((workTypeId) => ({
        id: workTypeId,
        workTypeId,
        workerId: workTypeId,
        kind: "SHIFT",
        status: "PUBLISHED",
        startsAt: at(9),
        endsAt: at(13),
      })),
    ],
    workers: ["donor", "recipient"].map((id) => ({ id, name: id })),
    certifications: [
      {
        workerId: "recipient",
        skill: "recipient",
        proficiency: 1,
        effectiveAt: at(8),
        validUntil: at(19),
      },
      {
        workerId: "donor",
        skill: "recipient",
        proficiency: 2,
        effectiveAt: at(8),
        validUntil: at(19),
      },
    ],
    evidence: [],
  }),
}));

it("finds registered batch demand without imported work items and applies qualifications and QA to a live board", async () => {
  const board = await readRecoveryBoard("ops", {
    organizationId: "org",
    accountId: "account",
    operatingDate: "2026-11-09",
  });
  expect(board?.recipient.id).toBe("recipient");
  expect(board?.donor.id).toBe("donor");
  expect(
    previewCoverage(board!, {
      from: 0,
      to: 60,
      minimumCoverage: 0,
    })?.candidates.find((c) => c.workerId === "donor")?.eligibility,
  ).toBe("protectedTime");
  const preview = previewCoverage(board!, {
    from: 60,
    to: 180,
    minimumCoverage: 0,
  });
  expect(preview?.selected).toBe("donor");
  expect(preview?.uncovered.recipient).toEqual({ before: 50, after: 40 });
  expect(preview?.impact.donorConsumedUnits).toBe(0);
  expect(preview?.impact.donorHeadroomBefore).toBeNull();
});
