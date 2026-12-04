/**
 * Queue-level contribution & concession funding bridge (prototype
 * `portfolioOption`, #16). Each account's weekly revenue and cost are spread
 * over its reference queues by workload (inflow ÷ rate), weighted by an
 * illustrative allocation driver; the last queue absorbs rounding so the
 * account always reconciles. The client concession is allocated by revenue share.
 */
export type FundingQueue = {
  id: string;
  name: string;
  archetype?: string;
  inflow: number;
  rate?: number;
  standardRate?: number;
};
export type FundingAccount = {
  accountId: string;
  accountName: string;
  revenue: number;
  cost: number;
  queues: FundingQueue[];
};
export type FundingDriver = "specialist" | "highVelocity" | "standard";
export type FundingRole = "underwater" | "absorbs" | "surplus";
export type FundingRow = {
  accountId: string;
  accountName: string;
  queueId: string;
  queueName: string;
  driver: FundingDriver;
  revenue: number;
  cost: number;
  baseContribution: number;
  concessionShare: number;
  proposedMarginPct: number;
  role: FundingRole;
};

const round = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

function driverFor(queue: FundingQueue): FundingDriver {
  const rate = queue.standardRate || queue.rate || 0;
  if (
    queue.id === "q5" ||
    queue.archetype?.includes("Clinical") ||
    queue.archetype?.includes("Oncology") ||
    queue.name.toLowerCase().includes("oncology") ||
    rate <= 5.5
  )
    return "specialist";
  if (queue.id === "q1" || queue.id === "q3" || rate >= 12)
    return "highVelocity";
  return "standard";
}

const multipliers: Record<FundingDriver, { cost: number; revenue: number }> = {
  specialist: { cost: 1.38, revenue: 0.92 },
  highVelocity: { cost: 0.82, revenue: 1.14 },
  standard: { cost: 1, revenue: 1 },
};

export function portfolioFundingBridge({
  accounts,
  clientId,
  concession,
  floor,
}: {
  accounts: FundingAccount[];
  clientId: string;
  concession: number;
  floor: number;
}) {
  const queues: FundingRow[] = [];
  let allocatedContribution = 0;
  for (const account of accounts) {
    const source = account.queues.length
      ? account.queues
      : [
          {
            id: `${account.accountId}-q1`,
            name: `${account.accountName} Core`,
            archetype: "Operations",
            inflow: 1,
            rate: 1,
          },
        ];
    const weights = source.map((queue) => {
      const base =
        queue.inflow / Math.max(0.1, queue.rate || queue.standardRate || 10);
      const driver = driverFor(queue);
      return {
        queue,
        driver,
        rawCost: base * multipliers[driver].cost,
        rawRevenue: base * multipliers[driver].revenue,
      };
    });
    const costTotal = weights.reduce((sum, row) => sum + row.rawCost, 0) || 1;
    const revenueTotal =
      weights.reduce((sum, row) => sum + row.rawRevenue, 0) || 1;
    const accountConcession = account.accountId === clientId ? concession : 0;
    let revenueSoFar = 0,
      costSoFar = 0,
      concessionSoFar = 0;
    weights.forEach(({ queue, driver, rawCost, rawRevenue }, index) => {
      const last = index === weights.length - 1;
      const revenueShare = rawRevenue / revenueTotal;
      const revenue = last
        ? round(account.revenue - revenueSoFar)
        : round(account.revenue * revenueShare);
      const cost = last
        ? round(account.cost - costSoFar)
        : round((account.cost * rawCost) / costTotal);
      revenueSoFar = round(revenueSoFar + revenue);
      costSoFar = round(costSoFar + cost);
      const baseContribution = round(revenue - cost);
      const concessionShare = last
        ? round(accountConcession - concessionSoFar)
        : round(accountConcession * revenueShare);
      concessionSoFar = round(concessionSoFar + concessionShare);
      const proposedRevenue = round(revenue - concessionShare);
      const proposedContribution = round(proposedRevenue - cost);
      const proposedMarginPct =
        proposedRevenue > 0
          ? round((proposedContribution / proposedRevenue) * 100)
          : 0;
      allocatedContribution = round(allocatedContribution + baseContribution);
      const underwater = proposedMarginPct < floor;
      queues.push({
        accountId: account.accountId,
        accountName: account.accountName,
        queueId: queue.id,
        queueName: queue.name,
        driver,
        revenue,
        cost,
        baseContribution,
        concessionShare,
        proposedMarginPct,
        role: (underwater
          ? "underwater"
          : concessionShare > 0
            ? "absorbs"
            : "surplus") as FundingRole,
      });
    });
  }
  const revenue = accounts.reduce((sum, row) => sum + row.revenue, 0);
  const cost = accounts.reduce((sum, row) => sum + row.cost, 0);
  const contribution = round(revenue - cost);
  return {
    queues,
    contribution,
    allocatedContribution,
    residual: round(contribution - allocatedContribution),
  };
}
