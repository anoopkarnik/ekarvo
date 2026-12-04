import { expect, it } from "vitest";
import {
  launchOffer,
  launchScenario,
  type LaunchBasis,
} from "./launch-scenario";
import { compareInvoiceTerms, comparePortfolioTerms } from "./invoice-terms";
import { capacityDocket, capacityReference } from "./capacity-docket";

const meridian: LaunchBasis = {
  book: {
    ref: "MH",
    team: "Cedar",
    signed: "Appeals follow-up",
    pipeline: "Specialty claims intake",
    units: 300,
    potential: 450,
    price: 23,
    probability: 60,
    seats: 6,
  },
  hours: 40,
  rate: 18,
  shrink: 0.18,
  unitCost: 22,
  donorPool: 5,
  pto: 12,
  closures: [{ date: "2026-11-11", from: 0, to: 240 }],
};

it("keeps uncommitted backlog and unknown staffing out of the planner's default supply", () => {
  expect(
    capacityReference({
      scheduledHours: null,
      approvedHours: 0,
      launchUnits: 0,
      standardMinutes: 6,
      modeled: { inflow: 2400, rate: 10 },
    }),
  ).toMatchObject({
    arrivals: 2400,
    openingBacklog: 0,
    rework: 0,
    unitsPerHour: 10,
    grossHours: null,
  });
  expect(
    capacityReference({
      scheduledHours: 40,
      approvedHours: 8,
      launchUnits: 21,
      standardMinutes: 6,
      modeled: { inflow: 2400, rate: 10 },
    }),
  ).toMatchObject({ arrivals: 2421, grossHours: 40, leaveHours: 8 });
});

it("puts each scoped queue's current real version on the docket ahead of its fixture", () => {
  const queue = { id: "q1", name: "Denial follow-up" };
  const fixture = { id: "seed", queueId: "q1", version: 5, modeled: true };
  const fresh = { id: "fresh", queueId: "q1", version: 2, modeled: false };
  const old = { id: "history", queueId: "q1", version: 1, modeled: false };
  expect(
    capacityDocket(
      [queue],
      [old, fresh, fixture, { ...fresh, queueId: "outside" }],
    ),
  ).toEqual([{ queue, plan: fresh }]);
});

it("matches the reference launch cohorts, calendar losses and displacement", () => {
  const result = launchScenario(meridian, "2026-11-09", {
    stage: "signed",
    path: "hire",
    start: "2026-11-09",
  });
  expect(result).toMatchObject({
    demandUnits: 300,
    capacityUnits: 408,
    directCost: 4656,
    contribution: 2244,
    outcome: "eligible",
    cohorts: [
      { seats: 4, ready: "2026-11-09", training: 3 },
      { seats: 2, ready: "2026-11-12", training: 4 },
    ],
  });
  expect(result.hours.net).toBeCloseTo(90.70512, 5);
  const alternatives = (["crossTrain", "redeploy"] as const).map((path) =>
    launchScenario(meridian, "2026-11-09", {
      stage: "signed",
      path,
      start: "2026-11-09",
    }),
  );
  expect(alternatives.map((row) => row.capacityUnits)).toEqual([266, -40]);
  expect(alternatives.map((row) => row.outcome)).toEqual([
    "shortfall",
    "shortfall",
  ]);
});

it("applies a concession only to one client while showing the whole portfolio downside", () => {
  expect(
    comparePortfolioTerms({
      revenue: 300_000,
      cost: 200_000,
      clientRevenue: 110_000,
      discountPct: 5,
      marginFloor: 25,
      downsideCost: 8_000,
    }),
  ).toMatchObject({
    concession: 5500,
    baseline: { revenue: 300_000, cost: 200_000, contribution: 100_000 },
    proposal: { revenue: 294_500, cost: 200_000, contribution: 94_500 },
    downside: { revenue: 294_500, cost: 208_000, contribution: 86_500 },
  });
});

it("keeps weighted pipeline volume conditional and requires a feasible signed window", () => {
  expect(launchOffer(meridian.book, "pipeline")).toMatchObject({
    reference: "MH-OPP-07",
    probability: 60,
    earliest: 1,
    latest: 4,
  });
  const evaluate = (
    stage: "signed" | "pipeline",
    start: string,
    seats?: number,
  ) =>
    launchScenario(meridian, "2026-11-09", {
      stage,
      path: "hire",
      start,
      seats,
    });
  expect(evaluate("pipeline", "2026-11-10")).toMatchObject({
    demandUnits: 360,
    weightedUnits: 216,
    outcome: "unsigned",
  });
  expect(evaluate("signed", "2026-11-13").outcome).toBe("outsideWindow");
  expect(evaluate("signed", "2026-11-09", 1.5).outcome).toBe("invalidSeats");
  expect(evaluate("signed", "2026-12-07").outcome).toBe("outsideHorizon");
});

it("compares all three concession methods on the same volume and isolates flat fees from target changes", () => {
  const comparison = compareInvoiceTerms({
    lines: [
      { basis: "volume-fte", rate: 2000, units: 10_000, target: 50, days: 20 },
      { basis: "flat", rate: 10_000 },
    ],
    cost: 21_000,
    target: 62.5,
    discountPct: 10,
    marginFloor: 20,
    savings: 3000,
    gainsharePct: 40,
  });
  expect(comparison).toMatchObject({
    baseRevenue: 30_000,
    targetRevenue: 26_000,
    volumeUnits: 10_000,
    baseFte: 10,
    targetFte: 8,
    methods: [
      {
        method: "rateDiscount",
        proposalRevenue: 27_000,
        clientBenefit: 3000,
        contribution: 6000,
      },
      {
        method: "productivityUplift",
        proposalRevenue: 26_000,
        clientBenefit: 4000,
        contribution: 5000,
      },
      {
        method: "clientGainshare",
        proposalRevenue: 30_000,
        clientBenefit: 1200,
        contribution: 10_800,
      },
    ],
  });
});
