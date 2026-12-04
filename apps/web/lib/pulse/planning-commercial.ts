import db from "@workspace/database/client";
import { pulsePrototype } from "@workspace/database/pulse-prototype";
import type { FundingQueue } from "./portfolio-funding";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import { accountAccess, audit, serial, type Tx } from "./access";
import { currentRunSource } from "./frontline/scope";
import { compareInvoiceTerms } from "./invoice-terms";
import { calculateMetrics, data, periodBounds } from "./metrics";
import { comparePricing, modelInvoiceLine } from "./planning-model";
import { referenceAccount } from "./planning-reference";
import type {
  commercialInput,
  savePricingStudyInput,
} from "./planning-schemas";
import {
  capacityScope,
  planningRun,
  visiblePlanningAccounts,
  type PlanningAccess,
} from "./planning-scope";

type FinancialPeriod = { from: string; through: string };
type Basis = { basis: string; basisRevenue: number; basisCost: number };
const weeklyModel = "Synthetic weekly commercial model";

function invoiceTargetBasis(target: number) {
  return `Synthetic modeled invoice close · contractual target ${target}`;
}

function requireCommercialAccess(access: PlanningAccess) {
  if (!access.financial)
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Commercial evidence is outside your scope.",
    });
}

async function financialSnapshot(
  client: Tx,
  access: PlanningAccess,
  date: FinancialPeriod,
) {
  requireCommercialAccess(access);
  const { from, through } = date;
  const { start, end } = periodBounds(from, through, access.bpo.timezone);
  const asOf = new Date();
  const reference = referenceAccount(access);
  const records = await client.pulseRecord.findMany({
    where: {
      ...access.where,
      AND: [
        currentRunSource(planningRun(access)),
        {
          OR: [
            {
              kind: { in: ["FINANCE", "TIME_ENTRY"] },
              occurredAt: { gte: start, lt: end },
            },
            { kind: "CONTRACT", occurredAt: { lt: end } },
            { kind: "WORK_ITEM", occurredAt: { lt: end } },
          ],
        },
      ],
    },
    select: {
      id: true,
      kind: true,
      occurredAt: true,
      payload: true,
      workerId: true,
      teamId: true,
    },
  });
  const metrics = calculateMetrics(records, [], { start, end, asOf });
  const current = records.filter(
    (row) =>
      +row.occurredAt >= +start && +row.occurredAt < Math.min(+end, +asOf),
  );
  const has = (kind: "REVENUE" | "OVERHEAD") =>
    current.some(
      (row) => row.kind === "FINANCE" && data(row).category === kind,
    );
  const rawRevenue = has("REVENUE") ? metrics.finance.revenue : null;
  const labor = current.some((row) => row.kind === "TIME_ENTRY")
    ? metrics.finance.labor
    : null;
  const overhead = has("OVERHEAD") ? metrics.finance.overhead : null;
  const cost = labor === null || overhead === null ? null : labor + overhead;
  const contribution =
    rawRevenue === null || cost === null ? null : rawRevenue - cost;
  const activeContract = records
    .filter((row) => row.kind === "CONTRACT")
    .map(data)
    .filter(
      (row) =>
        Date.parse(String(row.effectiveFrom)) <= +start &&
        Date.parse(String(row.effectiveTo)) >= +end,
    )
    .sort((a, b) =>
      String(b.effectiveFrom).localeCompare(String(a.effectiveFrom)),
    )[0];
  const rate =
    typeof activeContract?.ratePerUnit === "number"
      ? activeContract.ratePerUnit
      : null;
  const hasWorkEvidence =
    current.some((row) => row.kind === "WORK_ITEM") || metrics.completions > 0;
  const contractEntitlement =
    activeContract?.pricingModel === "PER_UNIT" &&
    rate !== null &&
    hasWorkEvidence
      ? metrics.completions * rate
      : null;
  const postedVariance =
    rawRevenue === null || contractEntitlement === null
      ? null
      : rawRevenue - contractEntitlement;
  const close = reference?.monthlyCloseLedger;
  const timeRows =
    close && reference
      ? pulsePrototype.scenes["reset-baseline"].time
          .filter(
            (row) =>
              row.account === reference.id &&
              row.date.slice(0, 7) === close.closedDate.slice(0, 7),
          )
          .map((row) => ({
            ...row,
            queue: "queue" in row ? row.queue : null,
            personName:
              pulsePrototype.meridian.operators.find(
                (person) => person.id === row.person,
              )?.name ??
              pulsePrototype.meridian.seniorOperators.find(
                (person) => person.id === row.person,
              )?.name ??
              row.person,
          }))
      : [];
  const lines = (close?.lines ?? []).map((line) => {
    const modeled = modelInvoiceLine(line);
    return {
      ...line,
      queueName:
        reference?.queues.find((queue) => queue.id === line.queue)?.name ??
        line.queue,
      modeled,
      variance:
        line.posted === undefined || modeled.entitlement === null
          ? null
          : line.posted - modeled.entitlement,
      fteVariance:
        line.basis !== "volume-fte" ||
        line.postedFte === undefined ||
        modeled.quantity === null
          ? null
          : line.postedFte - modeled.quantity,
    };
  });
  const invoiceRevenue =
    lines.length && lines.every((line) => line.posted !== undefined)
      ? lines.reduce((sum, line) => sum + (line.posted ?? 0), 0)
      : null;
  const invoiceCosts = close?.costs.length
    ? close.costs.reduce((sum, line) => sum + line.amount, 0)
    : null;
  const modeledEntitlement =
    lines.length && lines.every((line) => line.modeled.entitlement !== null)
      ? lines.reduce((sum, line) => sum + (line.modeled.entitlement ?? 0), 0)
      : null;

  type HistoricalDemo = {
    weekStart: string;
    weekEnd: string;
    recognizedRevenue: number;
    totalCost: number;
  };
  const historical = reference
    ? (
        (pulsePrototype.history as unknown as Record<string, HistoricalDemo[]>)[
          reference.id
        ] ?? []
      ).filter((row) => row.weekStart >= from && row.weekEnd <= through)
    : [];
  const modeledPeriod = historical.length
    ? {
        weeks: historical.length,
        revenue: historical.reduce(
          (sum, row) => sum + row.recognizedRevenue,
          0,
        ),
        cost: historical.reduce((sum, row) => sum + row.totalCost, 0),
      }
    : null;
  const recordedBasis: Basis | null =
    rawRevenue !== null && cost !== null && rawRevenue >= 0 && cost >= 0
      ? {
          basis: access.bpo.demoDataVersion
            ? "Synthetic recorded period"
            : "Recorded period",
          basisRevenue: rawRevenue,
          basisCost: cost,
        }
      : null;
  const modeledBasis: Basis | null =
    modeledEntitlement !== null && invoiceCosts !== null
      ? {
          basis: `Synthetic modeled invoice close · ${close?.closedDate}`,
          basisRevenue: modeledEntitlement,
          basisCost: invoiceCosts,
        }
      : modeledPeriod
        ? {
            basis: "Synthetic modeled history",
            basisRevenue: modeledPeriod.revenue,
            basisCost: modeledPeriod.cost,
          }
        : null;
  const weekly = reference
    ? pulsePrototype.weeklyCommercialBasis[
        reference.id as keyof typeof pulsePrototype.weeklyCommercialBasis
      ]
    : null;
  const weeklyBasis: Basis | null = weekly && {
    basis: weeklyModel,
    basisRevenue: weekly.revenue,
    basisCost: weekly.cost,
  };
  return {
    accountId: access.account.id,
    accountName: access.account.name,
    marginFloor: access.account.targetMargin,
    billingModel:
      reference?.billingModel ??
      String(activeContract?.pricingModel ?? "Unavailable"),
    recorded: {
      synthetic: !!access.bpo.demoDataVersion,
      revenue: rawRevenue,
      labor,
      overhead,
      cost,
      contribution,
      postedVariance,
      contractEntitlement,
      marginPct:
        contribution === null || rawRevenue === null || rawRevenue <= 0
          ? null
          : (contribution / rawRevenue) * 100,
      acceptedUnits: hasWorkEvidence ? metrics.completions : null,
    },
    modeledPeriod,
    comparisonBasis: recordedBasis ?? modeledBasis,
    weeklyBasis,
    // Prototype "reconciled weekly portfolio model": contract revenue against
    // baseline headcount labor plus overhead, support and investment.
    reconciled: reference
      ? (() => {
          const row = reference as unknown as {
            weeklyRevenue: number;
            baseHeadcount: number;
            laborRatePerHr: number;
            weeklyOverhead: number;
            weeklySupportCost: number;
            weeklyInvestment: number;
            queues?: FundingQueue[];
          };
          // Year-to-date modeled history: first Monday of the demo year up to
          // the close of the week before the demo's as-of date.
          const asOf = pulsePrototype.meta.asOfDate;
          const firstMonday = new Date(`${asOf.slice(0, 4)}-01-01T00:00:00Z`);
          firstMonday.setUTCDate(
            firstMonday.getUTCDate() + ((8 - firstMonday.getUTCDay()) % 7),
          );
          const ytdFrom = firstMonday.toISOString().slice(0, 10);
          const ytd = (
            (
              pulsePrototype.history as unknown as Record<
                string,
                HistoricalDemo[]
              >
            )[reference.id] ?? []
          ).filter((week) => week.weekStart >= ytdFrom && week.weekEnd < asOf);
          return {
            queues: (row.queues ?? []).map(
              ({ id, name, archetype, inflow, rate, standardRate }) => ({
                id,
                name,
                archetype,
                inflow,
                rate,
                standardRate,
              }),
            ),
            ytd: {
              revenue: ytd.reduce(
                (sum, week) => sum + week.recognizedRevenue,
                0,
              ),
              cost: ytd.reduce((sum, week) => sum + week.totalCost, 0),
            },
            revenue: row.weeklyRevenue,
            cost: Math.round(
              row.baseHeadcount * 40 * row.laborRatePerHr +
                row.weeklyOverhead +
                row.weeklySupportCost +
                row.weeklyInvestment,
            ),
          };
        })()
      : null,
    invoice: close
      ? {
          period: close.engagement.period,
          closedDate: close.closedDate,
          source: close.source,
          lines,
          costs: close.costs,
          invoiceRevenue,
          invoiceCosts,
          modeledEntitlement,
          marginFloor: close.engagement.marginFloor,
          standardMinutes: close.engagement.standardMinutes,
          timeRows,
        }
      : null,
  };
}

export async function queryCommercial(
  userId: string,
  input: z.infer<typeof commercialInput>,
) {
  const selected = await accountAccess(
    userId,
    input.organizationId,
    input.accountId,
  );
  requireCommercialAccess(selected);
  const accounts = input.portfolio
    ? await visiblePlanningAccounts(userId, input)
    : [selected];
  const [details, studiesByAccount] = await Promise.all([
    Promise.all(accounts.map((scope) => financialSnapshot(db, scope, input))),
    Promise.all(
      accounts.map((scope) =>
        db.pulsePricingStudy.findMany({
          where: capacityScope(scope),
          orderBy: { createdAt: "desc" },
          take: 50,
        }),
      ),
    ),
  ]);
  return {
    selected: details.find((row) => row.accountId === input.accountId)!,
    accounts: details.map(
      ({
        accountId,
        accountName,
        billingModel,
        recorded,
        modeledPeriod,
        comparisonBasis,
        weeklyBasis,
        reconciled,
      }) => ({
        accountId,
        accountName,
        billingModel,
        recorded,
        modeledPeriod,
        comparisonBasis,
        weeklyBasis,
        reconciled,
      }),
    ),
    studies: studiesByAccount
      .flat()
      .sort((a, b) => +b.createdAt - +a.createdAt)
      .slice(0, 50)
      .map((study) => ({
        ...study,
        comparison: comparePricing(study),
      })),
  };
}

export async function savePricingStudy(
  userId: string,
  input: z.infer<typeof savePricingStudyInput>,
) {
  return serial(async (tx) => {
    const access = await accountAccess(
      userId,
      input.organizationId,
      input.accountId,
      undefined,
      tx,
    );
    requireCommercialAccess(access);
    const {
      organizationId,
      accountId,
      requestId,
      productivityTarget,
      priceBasis,
      ...details
    } = input;
    const key = { ...capacityScope(access), requestId };
    const existing = await tx.pulsePricingStudy.findUnique({
      where: { organizationId_accountId_runId_requestId: key },
    });
    if (existing) {
      if (
        details.label === existing.label &&
        details.from === existing.from &&
        details.through === existing.through &&
        details.discountPct === existing.discountPct &&
        details.marginFloor === existing.marginFloor &&
        details.downsideCost === existing.downsideCost &&
        details.savings === existing.savings &&
        details.gainsharePct === existing.gainsharePct &&
        (productivityTarget !== undefined
          ? existing.basis === invoiceTargetBasis(productivityTarget)
          : priceBasis
            ? existing.basis === weeklyModel
            : existing.basis !== weeklyModel &&
              !existing.basis.includes("contractual target"))
      )
        return { id: existing.id };
      throw new TRPCError({
        code: "CONFLICT",
        message: "This comparison changed before the earlier request finished.",
      });
    }
    const snapshot = await financialSnapshot(tx, access, details);
    let basis =
      priceBasis === "WEEKLY_MODEL"
        ? snapshot.weeklyBasis
        : snapshot.comparisonBasis;
    if (productivityTarget !== undefined) {
      const invoice = snapshot.invoice;
      basis = null;
      if (invoice && invoice.invoiceCosts !== null) {
        const comparison = compareInvoiceTerms({
          lines: invoice.lines,
          cost: invoice.invoiceCosts,
          target: productivityTarget,
          discountPct: details.discountPct,
          marginFloor: details.marginFloor,
          savings: details.savings,
          gainsharePct: details.gainsharePct,
        });
        if (comparison)
          basis = {
            basis: invoiceTargetBasis(productivityTarget),
            basisRevenue: comparison.targetRevenue,
            basisCost: invoice.invoiceCosts,
          };
      }
    }
    if (!basis)
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Load revenue and cost evidence before saving a comparison.",
      });
    const study = await tx.pulsePricingStudy.create({
      data: {
        ...key,
        ...details,
        ...basis,
        createdBy: userId,
      },
    });
    await audit(
      tx,
      organizationId,
      userId,
      "PRICING_COMPARISON_SAVED",
      study.id,
      {
        ...details,
        ...basis,
        productivityTarget: productivityTarget ?? null,
      },
      accountId,
    );
    return { id: study.id };
  });
}
