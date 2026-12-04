import { describe, expect, it } from "vitest";
import {
  PULSE_DEMO_DATA_VERSION,
  prototypeAccountId,
  prototypeWorkerId,
} from "@workspace/database/pulse-prototype";
import { demoFrontlineEntries, demoFrontlineObservations } from "./demo";
import { entryInScope } from "./state";

const organizationId = "fixture-bpo";
const scope = {
  organizationId,
  accountId: prototypeAccountId(organizationId, "meridian"),
  demoDataVersion: PULSE_DEMO_DATA_VERSION,
  demoScene: "scene-meridian-continuous",
  demoRun: 3,
};

describe("Pulse demo frontline scenes", () => {
  it("keeps provenance and account identity on synthetic board records", () => {
    const entries = demoFrontlineEntries(scope);
    expect(entries.filter(({ kind }) => kind === "CANDIDATE")).toHaveLength(6);
    expect(
      entries.filter(({ kind }) => kind === "SHIFT").length,
    ).toBeGreaterThan(1);
    expect(
      entries.every(
        (row) =>
          row.id.startsWith(`${scope.accountId}:scene:3:`) &&
          row.teamId.startsWith(`${scope.accountId}:team:`),
      ),
    ).toBe(true);
    expect(
      demoFrontlineObservations(entries).every(
        ({ source }) => source === "pulse-prototype-scene",
      ),
    ).toBe(true);
    expect(demoFrontlineEntries({ ...scope, demoDataVersion: null })).toEqual(
      [],
    );
    expect(
      demoFrontlineEntries({
        ...scope,
        accountId: prototypeAccountId(organizationId, "sterling"),
      }),
    ).toEqual([]);
  });

  it("turns the board's approved absence into schedule-origin leave", () => {
    const absences = demoFrontlineEntries(scope).filter(
      (row) => row.kind === "LEAVE" && row.details.origin === "schedule",
    );
    expect(absences).toHaveLength(1);
    expect(absences[0]).toMatchObject({
      status: "APPROVED",
      operatingDate: "2026-11-09",
      workerId: prototypeWorkerId(organizationId, "meridian", "p2"),
    });
    expect(+absences[0]!.endsAt! - +absences[0]!.startsAt!).toBe(480 * 60_000);
  });

  it("scope checks fixture ownership and uses distinct IDs after reset", () => {
    const operator = {
      role: "OPERATOR",
      workerId: prototypeWorkerId(organizationId, "meridian", "p1"),
      teamIds: [],
    };
    const mine = demoFrontlineEntries(scope).filter((row) =>
      entryInScope(row, operator),
    );
    expect(mine.some((row) => row.kind === "WORK")).toBe(true);
    expect(mine.every((row) => row.workerId === operator.workerId)).toBe(true);
    const newIds = new Set(
      demoFrontlineEntries({ ...scope, demoRun: 4 }).map(({ id }) => id),
    );
    expect(mine.some(({ id }) => newIds.has(id))).toBe(false);
  });
});
