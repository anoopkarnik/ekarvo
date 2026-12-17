import { describe, expect, it } from "vitest";
import { previewCoverage } from "./recovery-preview";

const board = {
  donor: { id: "denials", demand: 200, rate: 10 },
  recipient: { id: "appeals", demand: 80, rate: 10 },
  people: [
    { id: "dev", qualified: false },
    { id: "mira", qualified: true },
    { id: "asha", qualified: true },
  ],
  shifts: ["dev", "mira", "asha"].map((workerId) => ({
    workerId,
    entryId: workerId,
    queueId: "denials",
    from: 0,
    to: 480,
  })),
  leave: [{ workerId: "mira", from: 0, to: 480 }],
  activeWork: [],
  observed: [],
};

describe("coverage recovery preview", () => {
  it("matches the reference connected board's initial candidate and uncovered demand", () => {
    const result = previewCoverage(board, {
      from: 0,
      to: 120,
      minimumCoverage: 1,
    });
    expect(result?.candidates).toEqual([
      { workerId: "dev", eligibility: "unqualified" },
      { workerId: "mira", eligibility: "onLeave" },
      { workerId: "asha", eligibility: "eligible" },
    ]);
    expect(result?.uncovered).toEqual({
      donor: { before: 40, after: 60 },
      recipient: { before: 80, after: 60 },
    });
  });

  it("tests coverage across the entire proposed interval, counting each worker once", () => {
    const result = previewCoverage(
      {
        ...board,
        observed: [
          { workerId: "dev", from: 60, to: 90, productiveQueueId: null },
        ],
        shifts: [...board.shifts, { ...board.shifts[0]! }],
      },
      { from: 0, to: 120, minimumCoverage: 1 },
    );
    expect(result?.candidates.at(-1)?.eligibility).toBe("donorMinimum");
    expect(result?.uncovered.donor).toEqual({ before: 45, after: 45 });
  });

  it("keeps tracked work commitments and rejects empty or invalid intervals", () => {
    expect(
      previewCoverage(
        {
          ...board,
          activeWork: [{ workerId: "asha", from: 50, to: 90 }],
        },
        { from: 0, to: 120, minimumCoverage: 1 },
      )?.candidates.at(-1)?.eligibility,
    ).toBe("trackedWork");
    expect(
      previewCoverage(board, { from: 1, to: 1, minimumCoverage: 1 }),
    ).toBeNull();
  });
});

it("rejects a move when another queue already occupies the same worker and interval", () => {
  const result = previewCoverage(
    {
      ...board,
      shifts: [
        ...board.shifts,
        { workerId: "asha", queueId: "other", from: 60, to: 90 },
      ],
    },
    { from: 0, to: 120, minimumCoverage: 1 },
  );
  expect(result?.candidates.at(-1)?.eligibility).toBe("trackedWork");
  expect(result?.selected).toBeNull();
});

it("does not apply a seeded queue qualification to another queue and accepts queues without a skill requirement", async () => {
  const { qualifiedForRecovery } = await import("./recovery-preview");
  const base = {
    operatingDate: "2026-11-09",
    requiredSkill: "appeals",
    certifications: [],
    fixtureExpires: "2027-01-01",
  };
  expect(qualifiedForRecovery({ ...base, fixtureRecipient: true })).toBe(true);
  expect(qualifiedForRecovery({ ...base, fixtureRecipient: false })).toBe(
    false,
  );
  expect(
    qualifiedForRecovery({
      ...base,
      fixtureRecipient: false,
      requiredSkill: null,
    }),
  ).toBe(true);
  expect(
    qualifiedForRecovery({
      ...base,
      fixtureRecipient: false,
      certifications: [{ skill: "appeals", validUntil: "2027-01-01" }],
    }),
  ).toBe(true);
});

it("excludes protected time from the projected productive capacity", () => {
  const result = previewCoverage(
    { ...board, blocked: [{ workerId: "dev", from: 0, to: 120 }] },
    { from: 0, to: 120, minimumCoverage: 0 },
  );
  expect(result?.uncovered.donor.before).toBe(60);
});

it("does not hide an imported shift merely because that worker has another published allocation", async () => {
  const { representedByPublishedShift } = await import("./recovery-preview");
  const observed = { workerId: "asha", queueId: "appeals", from: 240, to: 480 };
  const published = [
    { workerId: "asha", queueId: "denials", from: 0, to: 120 },
  ];
  expect(representedByPublishedShift(observed, published)).toBe(false);
  expect(representedByPublishedShift(observed, [...published, observed])).toBe(
    true,
  );
});

it("does not turn an absent queue workload into a zero-demand projection", async () => {
  const { recoveryDemand } = await import("./recovery-preview");
  expect(recoveryDemand(undefined)).toBeNull();
  expect(recoveryDemand(undefined)).toBeNull();
  expect(recoveryDemand(80)).toBe(80);
});

it("explains when protected time prevents moving the candidate", () => {
  const result = previewCoverage(
    { ...board, blocked: [{ workerId: "asha", from: 60, to: 90 }] },
    { from: 0, to: 120, minimumCoverage: 1 },
  );
  expect(result?.candidates.at(-1)?.eligibility).toBe("protectedTime");
});

it("requires the credential to cover the full proposed work window", async () => {
  const { qualifiedForRecovery } = await import("./recovery-preview");
  const input = {
    operatingDate: "2026-11-09",
    requiredSkill: "appeals",
    fixtureRecipient: false,
    windowStart: "2026-11-09T03:30:00Z",
    windowEnd: "2026-11-09T11:30:00Z",
  };
  expect(
    qualifiedForRecovery({
      ...input,
      certifications: [
        {
          skill: "appeals",
          effectiveAt: "2026-11-09T05:00:00Z",
          validUntil: "2027-01-01T00:00:00Z",
        },
      ],
    }),
  ).toBe(false);
  expect(
    qualifiedForRecovery({
      ...input,
      certifications: [
        {
          skill: "appeals",
          effectiveAt: "2026-11-08T05:00:00Z",
          validUntil: "2026-11-09T08:00:00Z",
        },
      ],
    }),
  ).toBe(false);
});

it("keeps projected impact unknown when the demand horizon is not established", () => {
  const result = previewCoverage(
    { ...board, donor: { ...board.donor, demand: null } },
    { from: 0, to: 120, minimumCoverage: 1 },
  );
  expect(result?.uncovered.donor).toEqual({ before: null, after: null });
});

it("accepts unrestricted queues and credentials covering only the transfer interval", () => {
  const result = previewCoverage(
    {
      ...board,
      people: [
        {
          id: "asha",
          qualified: true,
          qualificationWindows: [{ from: 30, to: 180 }],
        },
      ],
    },
    { from: 60, to: 120, minimumCoverage: 1 },
  );
  expect(result?.selected).toBe("asha");
  const outside = previewCoverage(
    {
      ...board,
      people: [
        {
          id: "asha",
          qualified: true,
          qualificationWindows: [{ from: 30, to: 100 }],
        },
      ],
    },
    { from: 60, to: 120, minimumCoverage: 1 },
  );
  expect(outside?.selected).toBeNull();
});

it("rounds availability inward and constraints outward at minute boundaries", async () => {
  const { recoveryMinuteWindow } = await import("./recovery-preview");
  expect(recoveryMinuteWindow(29_000, 7_185_000, 0, "available")).toEqual({
    from: 1,
    to: 119,
  });
  expect(recoveryMinuteWindow(29_000, 7_185_000, 0, "blocked")).toEqual({
    from: 0,
    to: 120,
  });
});

it("does not recommend an imported-only shift that cannot be committed", () => {
  const result = previewCoverage(
    {
      ...board,
      shifts: board.shifts.map(({ workerId, queueId, from, to }) => ({
        workerId,
        queueId,
        from,
        to,
      })),
    },
    { from: 0, to: 120, minimumCoverage: 1 },
  );
  expect(result?.selected).toBeNull();
  expect(result?.candidates.at(-1)?.eligibility).toBe("noSourceBlock");
});

it("rejects a transfer when a sub-minute other-queue allocation overlaps it", () => {
  const result = previewCoverage(
    {
      ...board,
      conflicts: [{ workerId: "asha", queueId: "other", from: 60, to: 61 }],
    },
    { from: 60, to: 120, minimumCoverage: 1 },
  );
  expect(result?.candidates.at(-1)?.eligibility).toBe("trackedWork");
});
