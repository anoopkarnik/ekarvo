import { pulsePrototype } from "@workspace/database/pulse-prototype";
import { describe, expect, it } from "vitest";
import { comparePortfolioTerms } from "./invoice-terms";
import { portfolioFundingBridge, type FundingQueue } from "./portfolio-funding";

const weekly = pulsePrototype.weeklyCommercialBasis as Record<
  string,
  { revenue: number; cost: number }
>;
const accounts = ["meridian", "northstar", "sterling"].map((id) => {
  const reference = pulsePrototype.accounts.find(
    (row) => row.id === id,
  ) as unknown as {
    name: string;
    queues: FundingQueue[];
  };
  return {
    accountId: id,
    accountName: reference.name,
    revenue: weekly[id]!.revenue,
    cost: weekly[id]!.cost,
    queues: reference.queues,
  };
});

describe("portfolio funding bridge", () => {
  it("matches the prototype's queue allocation for a 5% Meridian concession", () => {
    const bridge = portfolioFundingBridge({
      accounts,
      clientId: "meridian",
      concession: 4700,
      floor: 25,
    });
    expect(bridge.queues).toHaveLength(49);
    expect(bridge.residual).toBe(0);
    expect(
      bridge.queues.filter((row) => row.role === "underwater"),
    ).toHaveLength(12);
    expect(bridge.queues[0]).toMatchObject({
      queueId: "q1",
      revenue: 7766.95,
      cost: 3960.7,
      baseContribution: 3806.25,
      concessionShare: 388.35,
      proposedMarginPct: 46.32,
      role: "absorbs",
      driver: "highVelocity",
    });
    expect(bridge.queues.at(-1)).toMatchObject({
      queueId: "st-ben",
      revenue: 41927.08,
      cost: 25380.4,
      proposedMarginPct: 39.47,
      role: "surplus",
      driver: "specialist",
    });
  });

  it("truncates the maximum concession to the cent like the prototype", () => {
    const model = comparePortfolioTerms({
      revenue: 264500,
      cost: 150820,
      clientRevenue: 94000,
      discountPct: 5,
      marginFloor: 25,
      downsideCost: 0,
    });
    expect(model.maxConcession).toBe(63406.66);
  });
});
