import { expect, it } from "vitest";
import * as fixture from "./pulsePrototype";

it("uses the ten prototype accounts and the three original core accounts", () => {
  const { accounts } = fixture.buildPulsePrototypeSeed("demo");
  expect(accounts.map((account) => account.name)).toEqual([
    "Meridian Healthcare",
    "Northstar Financial",
    "Sterling Health",
    "Atlas Insurance",
    "Beacon Assurance",
    "Summit Services",
    "Horizon Care CX",
    "Vanguard Commercial Lending",
    "Aegis Specialty Pharmacy",
    "Crest P&C Subrogation",
  ]);
  expect(
    accounts.filter((account) => account.demoTier === "core"),
  ).toHaveLength(3);
});

it("keeps one stable source ID for every Meridian operator and queue", () => {
  const seed = fixture.buildPulsePrototypeSeed("demo");
  const meridian = fixture.prototypeAccountId("demo", "meridian");
  const operators = fixture.pulsePrototype.meridian.operators;
  expect(operators).toHaveLength(100);
  expect(seed.teams.filter((team) => team.accountId === meridian)).toHaveLength(
    4,
  );
  expect(
    seed.workTypes.filter((queue) => queue.accountId === meridian),
  ).toHaveLength(45);
  expect(fixture.pulsePrototype.meridian.archetypes).toHaveLength(25);
  expect(seed.workers).toContainEqual(
    expect.objectContaining({
      id: fixture.prototypeWorkerId("demo", "meridian", "p1"),
      name: "Asha Rao",
    }),
  );
  expect(seed.workTypes).toContainEqual(
    expect.objectContaining({
      id: fixture.prototypeQueueId("demo", "meridian", "q1"),
      archetype: "Technical & Billing Denial Management",
      standardMinutes: 6,
    }),
  );
  expect(
    seed.queueTeams.every(
      (ownership) =>
        seed.workTypes.some(
          (queue) =>
            queue.id === ownership.workTypeId &&
            queue.accountId === ownership.accountId,
        ) &&
        seed.teams.some(
          (team) =>
            team.id === ownership.teamId &&
            team.accountId === ownership.accountId,
        ),
    ),
  ).toBe(true);
});

it("uses observed source rows and keeps modeled history in the source fixture", () => {
  const seed = fixture.buildPulsePrototypeSeed("demo");
  expect(seed).toEqual(fixture.buildPulsePrototypeSeed("demo"));
  expect(fixture.pulsePrototype.history.meridian).toHaveLength(52);
  expect(fixture.pulsePrototype.forward.meridian[0]).toMatchObject({
    weekStart: "2026-11-09",
    provenance: "modeled-forecast",
    queueRows: expect.arrayContaining([
      expect.objectContaining({ queueId: "q1" }),
    ]),
  });
  expect(fixture.pulsePrototype.quality.meridian.current).toHaveLength(240);
  expect(
    seed.records.some(
      (record) =>
        record.kind === "SHIFT" &&
        record.payload.start === "2026-11-09T03:30:00.000Z",
    ),
  ).toBe(true);
  expect(
    seed.records.some(
      (record) =>
        record.kind === "TIME_ENTRY" &&
        record.payload.provenance === "synthetic-observation",
    ),
  ).toBe(true);
  expect(
    seed.records.some(
      (record) => record.payload.provenance === "modeled-fixture",
    ),
  ).toBe(false);
  expect(Object.keys(fixture.pulsePrototype.scenes)).toHaveLength(6);
});

it("keeps the executive demand shock and Sterling donor relief in the demo forecast", () => {
  const executive =
    fixture.pulsePrototype.scenes["scene-meridian-executive-demo"]
      .forecastDeltas;
  const baseline =
    fixture.pulsePrototype.scenes["reset-baseline"].forecastDeltas;
  expect(baseline).toEqual({});
  const original = fixture.pulsePrototype.forward.meridian[0]!.queueRows.find(
    (row) => row.queueId === "q1",
  )!;
  const changed = executive.meridian[0]!.queueRows.find(
    (row) => row.queueId === "q1",
  );
  expect(changed?.baseIncoming).toBeGreaterThan(original.baseIncoming);
  const donor = fixture.pulsePrototype.forward.sterling[0]!.queueRows.find(
    (row) => row.queueId === "st-elg",
  )!;
  expect(
    executive.sterling[0]!.queueRows.find((row) => row.queueId === "st-elg")
      ?.supplyHours,
  ).toBeLessThan(donor.supplyHours);
});
