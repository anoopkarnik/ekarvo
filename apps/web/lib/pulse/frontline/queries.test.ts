import { expect, it, vi } from "vitest";
import type { Tx } from "../access";
import { getFrontlineBoard } from "./queries";

vi.mock("@workspace/database/client", () => ({ default: {} }));
vi.mock("../access", () => ({
  accountAccess: async () => ({
    account: { name: "Support" },
    grant: { role: "OPS_MANAGER" },
    bpo: { timezone: "UTC", demoRun: 1 },
    where: {},
  }),
}));

it("loads overlapping shifts and time evidence across the recovery horizon without extending the daily board", async () => {
  const empty = { findMany: async () => [] };
  const interval = (
    id: string,
    kind: string,
    from: string,
    to: string,
    status = "PUBLISHED",
  ) => ({
    id,
    kind,
    source: "test",
    externalId: id,
    workerId: "a",
    teamId: "team",
    occurredAt: new Date(from),
    payload: { start: from, end: to, status },
  });
  const tx = {
    pulseFrontlineEntry: empty,
    pulseWorker: empty,
    pulseTeam: empty,
    pulseWorkType: empty,
    pulseQueueTeam: empty,
    pulseRecord: {
      findMany: async () => [
        interval("ended", "SHIFT", "2026-11-08T20:00Z", "2026-11-09T00:00Z"),
        interval("night", "SHIFT", "2026-11-08T22:00Z", "2026-11-09T06:00Z"),
        interval(
          "today",
          "TIME_ENTRY",
          "2026-11-09T09:00Z",
          "2026-11-09T10:00Z",
        ),
        interval("tomorrow", "SHIFT", "2026-11-10T09:00Z", "2026-11-10T11:00Z"),
        interval(
          "old",
          "SHIFT",
          "2026-11-10T09:00Z",
          "2026-11-10T11:00Z",
          "REPLACED",
        ),
        interval(
          "last",
          "TIME_ENTRY",
          "2026-11-22T23:00Z",
          "2026-11-23T01:00Z",
        ),
        interval("later", "SHIFT", "2026-11-23T00:00Z", "2026-11-23T06:00Z"),
      ],
    },
  } as unknown as Tx;
  const input = {
    page: "whole-day-allocations",
    organizationId: "org",
    accountId: "account",
    operatingDate: "2026-11-09",
    from: "2026-11-09",
    through: "2026-11-22",
  } as const;
  const daily = await getFrontlineBoard("actor", input, tx);
  const recovery = await getFrontlineBoard("actor", input, tx, true);
  expect(daily.evidence.map((row) => row.id)).toEqual(["night", "today"]);
  expect(recovery.evidence.map((row) => row.id)).toEqual([
    "night",
    "today",
    "tomorrow",
    "last",
  ]);
});
