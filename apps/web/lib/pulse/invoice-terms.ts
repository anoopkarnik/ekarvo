import { modelInvoiceLine, type InvoiceInputs } from "./planning-model";

const cents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

type Line = InvoiceInputs & { posted?: number };
type Terms = {
  lines: readonly Line[];
  cost: number;
  target: number;
  discountPct: number;
  marginFloor: number;
  savings: number;
  gainsharePct: number;
};

export function compareInvoiceTerms({
  lines,
  cost,
  target,
  discountPct,
  marginFloor,
  savings,
  gainsharePct,
}: Terms) {
  const volume = lines.filter((line) => line.basis === "volume-fte");
  if (!volume.length) return null;
  const price = (line: Line) => modelInvoiceLine(line).entitlement;
  const fixed = lines
    .filter((line) => line.basis !== "volume-fte")
    .map((line) => line.posted ?? price(line));
  const base = volume.map(price);
  const proposed = volume.map((line) => price({ ...line, target }));
  if ([...fixed, ...base, ...proposed].some((value) => value === null))
    return null;
  const sum = (values: readonly (number | null)[]) =>
    values.reduce<number>((total, value) => total + (value ?? 0), 0);
  const baseRevenue = cents(sum(base) + sum(fixed));
  const targetRevenue = cents(sum(proposed) + sum(fixed));
  const baseFte = sum(volume.map((line) => modelInvoiceLine(line).quantity));
  const targetFte = sum(
    volume.map((line) => modelInvoiceLine({ ...line, target }).quantity),
  );
  const result = <T extends string>(
    method: T,
    proposalRevenue: number,
    proposalCost: number,
    clientBenefit: number,
  ) => {
    const contribution = cents(proposalRevenue - proposalCost);
    return {
      method,
      proposalRevenue,
      clientBenefit,
      contribution,
      marginPct:
        proposalRevenue > 0 ? (contribution * 100) / proposalRevenue : null,
      headroom: cents(contribution - (proposalRevenue * marginFloor) / 100),
    };
  };
  const discounted = cents(baseRevenue * (1 - discountPct / 100));
  const clientShare = cents(savings * (gainsharePct / 100));
  return {
    volumeUnits: volume.reduce((total, line) => total + (line.units ?? 0), 0),
    fixedRevenue: sum(fixed),
    baseRevenue,
    targetRevenue,
    baseFte,
    targetFte,
    methods: [
      result("rateDiscount", discounted, cost, cents(baseRevenue - discounted)),
      result(
        "productivityUplift",
        targetRevenue,
        cost,
        cents(baseRevenue - targetRevenue),
      ),
      result(
        "clientGainshare",
        baseRevenue,
        Math.max(0, cost - (savings - clientShare)),
        clientShare,
      ),
    ],
  };
}

export function invoiceSensitivity(terms: Terms) {
  const targets = [
    ...new Set([20, 30, 40, 50, 55, 60, 70, 80, 90, 100, terms.target]),
  ].sort((a, b) => a - b);
  return targets.flatMap((target) => {
    const study = compareInvoiceTerms({ ...terms, target });
    if (!study) return [];
    const revenue = cents(study.targetRevenue * (1 - terms.discountPct / 100));
    return [
      {
        target,
        revenue,
        entitlement: study.targetRevenue - study.fixedRevenue,
        margin: revenue > 0 ? ((revenue - terms.cost) * 100) / revenue : null,
      },
    ];
  });
}

export function comparePortfolioTerms({
  revenue,
  cost,
  clientRevenue,
  discountPct,
  marginFloor,
  downsideCost,
}: {
  revenue: number;
  cost: number;
  clientRevenue: number;
  discountPct: number;
  marginFloor: number;
  downsideCost: number;
}) {
  const concession = cents((clientRevenue * discountPct) / 100);
  const result = (periodRevenue: number, periodCost: number) => {
    const contribution = cents(periodRevenue - periodCost);
    return {
      revenue: periodRevenue,
      cost: periodCost,
      contribution,
      margin: periodRevenue > 0 ? (contribution / periodRevenue) * 100 : null,
      headroom: cents(contribution - (periodRevenue * marginFloor) / 100),
    };
  };
  const proposedRevenue = cents(revenue - concession);
  return {
    concession,
    baseline: result(revenue, cost),
    proposal: result(proposedRevenue, cost),
    downside: result(proposedRevenue, cents(cost + downsideCost)),
    // Truncated to the cent so the offer never exceeds the floor.
    maxConcession:
      Math.floor(
        Math.min(
          clientRevenue,
          Math.max(0, revenue - cost / (1 - marginFloor / 100)),
        ) *
          100 +
          1e-8,
      ) / 100,
  };
}
