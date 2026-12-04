"use client";

import { PageLink } from "./PageLink";
import { ContractMarginStudio } from "./PlanningContract";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import type { inferRouterOutputs } from "@trpc/server";
import { useRef, useState } from "react";
import {
  compareInvoiceTerms,
  comparePortfolioTerms,
  invoiceSensitivity,
} from "@/lib/pulse/invoice-terms";
import { comparePricing } from "@/lib/pulse/planning-model";
import {
  portfolioFundingBridge,
  type FundingAccount,
} from "@/lib/pulse/portfolio-funding";
import { useTRPC } from "@/trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";
import {
  Button,
  Field,
  Input,
  Metric,
  Notice,
  Panel,
  selectClass,
  Table,
} from "./ui";
import type { PlanningPageProps } from "./PlanningViews";

type Commercial =
  inferRouterOutputs<AppRouter>["pulse"]["planning"]["commercial"];
type Invoice = NonNullable<Commercial["selected"]["invoice"]>;

export default function PlanningCommercial({
  organizationId,
  accountId,
  page,
  portfolio = false,
  operatingDate,
  from,
  through,
}: PlanningPageProps) {
  const t = useTranslations("pulsePlanning"),
    locale = useLocale();
  const [view, setView] = useState<"pricing" | "reconciliation">("pricing");
  const [recipientId, setRecipientId] = useState(accountId);
  const trpc = useTRPC();
  const reporting = { organizationId, accountId, from, through };
  const query = useQuery(
    trpc.pulse.planning.commercial.queryOptions({
      ...reporting,
      portfolio: portfolio && page === "portfolio-economics",
    }),
  );
  const currency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
  });
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const money = (value: number | null | undefined) =>
    value === null || value === undefined
      ? t("unavailable")
      : currency.format(value);
  const pct = (value: number | null | undefined) =>
    value === null || value === undefined
      ? t("unavailable")
      : t("percentage", { value: number.format(value) });
  // The reconciled weekly model reads in whole dollars and one-decimal margins.
  const dollars = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  const pct1 = (value: number | null) =>
    value === null
      ? t("unavailable")
      : t("percentage", { value: value.toFixed(1) });
  if (query.isPending) return <Notice>{t("loading")}</Notice>;
  if (query.error) return <Notice error>{query.error.message}</Notice>;
  if (!query.data) return null;
  const { selected, accounts, studies } = query.data;
  const { recorded, invoice } = selected;
  const portfolioPage = page === "portfolio-economics";
  // An account with a monthly invoice close gets the prototype contract studio.
  if (!portfolioPage && invoice && invoice.invoiceCosts !== null)
    return (
      <ContractMarginStudio
        organizationId={organizationId}
        accountId={accountId}
        from={from}
        through={through}
        operatingDate={operatingDate}
        invoice={invoice}
        studies={studies.filter((study) => study.accountId === accountId)}
      />
    );
  const reconciledRows = accounts.flatMap((row) =>
    row.reconciled ? [row.reconciled] : [],
  );
  const reconciledTotals =
    portfolioPage &&
    reconciledRows.length === accounts.length &&
    accounts.length
      ? (() => {
          // The prototype labels the year-to-date modeled margin "Portfolio margin".
          const revenue = reconciledRows.reduce(
            (sum, row) => sum + row.ytd.revenue,
            0,
          );
          const cost = reconciledRows.reduce(
            (sum, row) => sum + row.ytd.cost,
            0,
          );
          return {
            margin: revenue > 0 ? ((revenue - cost) * 100) / revenue : null,
          };
        })()
      : null;
  const recipient =
    accounts.find((row) => row.accountId === recipientId) ?? accounts[0]!;
  const recipientBasis = recipient.weeklyBasis ?? recipient.comparisonBasis;
  const accountBases = accounts.map(
    (row) => row.weeklyBasis ?? row.comparisonBasis,
  );
  const totals =
    recipientBasis && accountBases.every((row) => row !== null)
      ? {
          revenue: accountBases.reduce(
            (sum, row) => sum + row!.basisRevenue,
            0,
          ),
          cost: accountBases.reduce((sum, row) => sum + row!.basisCost, 0),
          clientRevenue: recipientBasis.basisRevenue,
          clientCost: recipientBasis.basisCost,
          clientId: recipient.accountId,
          funding: accounts.map((row, index) => ({
            accountId: row.accountId,
            accountName: row.accountName,
            revenue: accountBases[index]!.basisRevenue,
            cost: accountBases[index]!.basisCost,
            queues: row.reconciled?.queues ?? [],
          })),
        }
      : undefined;
  const reconciliation = !portfolioPage || view === "reconciliation";
  return (
    <div className="space-y-5">
      {portfolioPage && (
        <div
          role="group"
          aria-label={t("commercialView")}
          className="flex flex-wrap gap-2"
        >
          <Button
            type="button"
            aria-pressed={view === "pricing"}
            variant={view === "pricing" ? "default" : "outline"}
            onClick={() => setView("pricing")}
          >
            {t("pricingComparisons")}
          </Button>
          <Button
            type="button"
            aria-pressed={view === "reconciliation"}
            variant={view === "reconciliation" ? "default" : "outline"}
            onClick={() => setView("reconciliation")}
          >
            {t("contractReconciliation")}
          </Button>
        </div>
      )}
      {reconciliation && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label={t("recordedRevenue")}
            value={recorded.revenue}
            suffix=" USD"
          />
          <Metric
            label={t("deliveryCost")}
            value={recorded.cost}
            suffix=" USD"
          />
          <Metric
            label={t("contribution")}
            value={recorded.contribution}
            suffix=" USD"
          />
          <Metric
            label={t("contributionMargin")}
            value={recorded.marginPct}
            suffix="%"
            dark
          />
        </div>
      )}
      {reconciliation && (
        <Panel
          title={
            portfolioPage ? t("portfolioBridge") : t("contractReconciliation")
          }
        >
          <p className="mb-3 text-xs text-slate-600">
            {recorded.synthetic ? t("syntheticFinance") : t("observedFinance")}
          </p>
          <Table
            headers={[
              t("account"),
              t("billingBasis"),
              t("recordedRevenue"),
              t("recordedLabor"),
              t("recordedOverhead"),
              t("contribution"),
              t("contributionMargin"),
              t("modeledEntitlement"),
              t("postedVariance"),
            ]}
            rows={accounts.map((row) => [
              row.accountName,
              row.billingModel,
              money(row.recorded.revenue),
              money(row.recorded.labor),
              money(row.recorded.overhead),
              money(row.recorded.contribution),
              pct(row.recorded.marginPct),
              money(row.recorded.contractEntitlement),
              money(row.recorded.postedVariance),
            ])}
          />
        </Panel>
      )}
      {!portfolioPage && accounts.some((row) => row.modeledPeriod) && (
        <Panel title={t("modeledHistory")}>
          <Table
            headers={[
              t("account"),
              t("wholeWeeks"),
              t("modeledRevenue"),
              t("deliveryCost"),
              t("contribution"),
            ]}
            rows={accounts.flatMap((row) =>
              row.modeledPeriod
                ? [
                    [
                      row.accountName,
                      row.modeledPeriod.weeks,
                      money(row.modeledPeriod.revenue),
                      money(row.modeledPeriod.cost),
                      money(row.modeledPeriod.revenue - row.modeledPeriod.cost),
                    ],
                  ]
                : [],
            )}
          />
        </Panel>
      )}
      {invoice && reconciliation && <InvoiceClose invoice={invoice} />}
      {portfolioPage && view === "pricing" && (
        <Panel
          title={t("portfolioDiscount")}
          description={t("portfolioDiscountBody")}
        >
          <Field label={t("discountRecipient")}>
            <select
              className={selectClass}
              value={recipient.accountId}
              onChange={(event) => setRecipientId(event.target.value)}
            >
              {accounts.map((row) => (
                <option key={row.accountId} value={row.accountId}>
                  {row.accountName}
                </option>
              ))}
            </select>
          </Field>
        </Panel>
      )}
      {portfolioPage && view === "pricing" && recipientBasis && (
        <PricingForm
          key={`${recipient.accountId}:${from}:${through}`}
          reporting={{ ...reporting, accountId: recipient.accountId }}
          basis={recipientBasis}
          marginFloor={25}
          totals={totals}
          weekly={!!recipient.weeklyBasis}
        />
      )}
      {!portfolioPage && selected.comparisonBasis && (
        <PricingForm
          key={`${accountId}:${from}:${through}:${selected.comparisonBasis.basis}`}
          reporting={reporting}
          basis={selected.comparisonBasis}
          marginFloor={invoice?.marginFloor ?? selected.marginFloor}
          invoice={invoice}
        />
      )}
      {((!portfolioPage && !selected.comparisonBasis) ||
        (portfolioPage && view === "pricing" && !recipientBasis)) && (
        <Notice>{t("noPricingBasis")}</Notice>
      )}
      {(!portfolioPage || view === "pricing") && (
        <Panel
          title={t(portfolioPage ? "savedComparisons" : "savedCommercial")}
        >
          <Table
            headers={[
              t("name"),
              t("account"),
              t("period"),
              t("source"),
              t("discount"),
              t("contribution"),
              t("contributionMargin"),
              t("gainshareContribution"),
            ]}
            rows={studies.map((row) => [
              row.label,
              accounts.find((account) => account.accountId === row.accountId)
                ?.accountName,
              t("periodRange", { from: row.from, through: row.through }),
              row.basis,
              pct(row.discountPct),
              money(row.comparison.contribution),
              pct(row.comparison.marginPct),
              money(row.comparison.gainshareContribution),
            ])}
          />
        </Panel>
      )}
      {portfolioPage && view === "pricing" && (
        <Panel
          title={t("contributionDetail")}
          description={
            reconciledTotals
              ? t("reconciledScope", {
                  count: accounts.length,
                  margin: pct1(reconciledTotals.margin),
                })
              : undefined
          }
        >
          {reconciledTotals ? (
            <Table
              headers={[
                t("account"),
                t("weeklyRevenue"),
                t("modeledDirectCost"),
                t("margin"),
                "",
              ]}
              rows={accounts.flatMap((row) =>
                row.reconciled
                  ? [
                      [
                        row.accountName,
                        dollars(row.reconciled.revenue),
                        dollars(row.reconciled.cost),
                        pct1(
                          ((row.reconciled.revenue - row.reconciled.cost) *
                            100) /
                            row.reconciled.revenue,
                        ),
                        <PageLink
                          key={row.accountId}
                          page="contract-margin"
                          params={{ account: row.accountId }}
                        >
                          {t("contractClose")}
                        </PageLink>,
                      ],
                    ]
                  : [],
              )}
            />
          ) : (
            <Table
              headers={[
                t("account"),
                t("modeledRevenue"),
                t("deliveryCost"),
                t("contribution"),
                t("contributionMargin"),
              ]}
              rows={accounts.map((row) => {
                const basis = row.weeklyBasis ?? row.comparisonBasis;
                const contribution = basis
                  ? basis.basisRevenue - basis.basisCost
                  : null;
                return [
                  row.accountName,
                  money(basis?.basisRevenue),
                  money(basis?.basisCost),
                  money(contribution),
                  pct(
                    basis && basis.basisRevenue > 0 && contribution !== null
                      ? (contribution / basis.basisRevenue) * 100
                      : null,
                  ),
                ];
              })}
            />
          )}
        </Panel>
      )}
    </div>
  );
}

function InvoiceClose({ invoice }: { invoice: Invoice }) {
  const t = useTranslations("pulsePlanning"),
    locale = useLocale();
  const currency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
  });
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
  const money = (value: number | null | undefined) =>
    value === null || value === undefined
      ? t("unavailable")
      : currency.format(value);
  const quantity = (value: number | null | undefined) =>
    value === null || value === undefined
      ? t("unavailable")
      : number.format(value);
  const minutes = (rows: Invoice["timeRows"]) =>
    rows.reduce((sum, row) => sum + row.end - row.start, 0);
  const coverageDates = [
    ...new Set(invoice.timeRows.map((row) => row.date)),
  ].sort();
  return (
    <Panel title={t("demoInvoice")}>
      <p className="mb-3 text-xs text-slate-600">
        {invoice.period}
        {" · "}
        {invoice.closedDate}
        {" · "}
        {invoice.source}
      </p>
      <Table
        headers={[
          t("queue"),
          t("billingBasis"),
          t("modeledEntitlement"),
          t("postedInvoice"),
          t("postedVariance"),
          t("earnedFte"),
          t("postedFte"),
          t("fteVariance"),
        ]}
        rows={invoice.lines.map((line) => [
          line.queueName,
          line.basis,
          money(line.modeled.entitlement),
          money(line.posted),
          money(line.variance),
          line.basis === "volume-fte"
            ? quantity(line.modeled.quantity)
            : t("unavailable"),
          quantity(line.postedFte),
          quantity(line.fteVariance),
        ])}
      />
      <h3 className="mb-3 mt-5 text-sm font-semibold">
        {t("fteReconciliation")}
      </h3>
      <p className="mb-3 text-xs text-slate-600">
        {coverageDates.length
          ? t("coverageSample", {
              days: coverageDates.length,
              periodDays: invoice.standardMinutes / 480,
              dates: coverageDates.join(", "),
            })
          : t("coverageUnavailable")}
      </p>
      <Table
        headers={[
          t("queue"),
          t("billingBasis"),
          t("postedFte"),
          t("observedTimeCoverage"),
          t("observedProductionCoverage"),
          t("modeledEntitlement"),
        ]}
        rows={invoice.lines.map((line) => {
          const time = invoice.timeRows.filter(
            (row) => row.queue === line.queue,
          );
          const production = time.filter(
            (row) => row.activity === "production",
          );
          return [
            line.queueName,
            line.basis,
            quantity(line.postedFte),
            time.length
              ? t("coverageMinutes", {
                  minutes: quantity(minutes(time)),
                  fte: quantity(minutes(time) / 480),
                })
              : t("unavailable"),
            time.length
              ? t("coverageMinutes", {
                  minutes: quantity(minutes(production)),
                  fte: quantity(minutes(production) / 480),
                })
              : t("unavailable"),
            line.basis === "volume-fte"
              ? t("coverageFte", { fte: quantity(line.modeled.quantity) })
              : money(line.modeled.entitlement),
          ];
        })}
      />
      <details className="mt-4 rounded-lg border border-slate-200 p-3">
        <summary className="cursor-pointer text-sm font-medium">
          {t("timeAndCostEvidence")}
        </summary>
        <div className="mt-3 space-y-3">
          <Table
            headers={[
              t("name"),
              t("queue"),
              t("period"),
              t("activity"),
              t("durationMinutes"),
            ]}
            rows={invoice.timeRows.map((row) => [
              row.personName,
              invoice.lines.find((line) => line.queue === row.queue)?.queueName,
              row.date,
              row.activity,
              quantity(row.end - row.start),
            ])}
          />
          <Table
            headers={[t("name"), t("deliveryCost"), t("source")]}
            rows={invoice.costs.map((row) => [
              row.name,
              money(row.amount),
              row.sourceRef,
            ])}
          />
        </div>
      </details>
    </Panel>
  );
}

const portfolioLabels = {
  discountPct: "weeklyDiscountPct",
  marginFloor: "floorPct",
  downsideCost: "downsideCostUsd",
  savings: "savings",
  gainsharePct: "gainsharePct",
} as const;
const fields = [
  "discountPct",
  "marginFloor",
  "downsideCost",
  "savings",
  "gainsharePct",
] as const;
type ValueName = (typeof fields)[number];
function PricingForm({
  reporting,
  basis,
  marginFloor,
  invoice,
  totals,
  weekly = false,
}: {
  reporting: {
    organizationId: string;
    accountId: string;
    from: string;
    through: string;
  };
  basis: NonNullable<Commercial["selected"]["comparisonBasis"]>;
  marginFloor: number;
  invoice?: Invoice | null;
  totals?: {
    revenue: number;
    cost: number;
    clientRevenue: number;
    clientCost: number;
    clientId: string;
    funding: FundingAccount[];
  };
  weekly?: boolean;
}) {
  const t = useTranslations("pulsePlanning"),
    locale = useLocale();
  const trpc = useTRPC(),
    client = useQueryClient();
  const requestKey = useRef("");
  const save = useMutation(
    trpc.pulse.planning.savePricingStudy.mutationOptions({
      onSuccess: async () => {
        requestKey.current = "";
        await client.invalidateQueries({
          queryKey: trpc.pulse.planning.pathKey(),
        });
      },
    }),
  );
  const [values, setValues] = useState<Record<ValueName, string>>({
    discountPct: "5",
    marginFloor: String(Math.min(99.99, marginFloor)),
    downsideCost: "0",
    savings: invoice ? "10000" : "0",
    gainsharePct: "40",
  });
  const volumeLine = invoice?.lines.find((line) => line.basis === "volume-fte");
  const [target, setTarget] = useState(String(volumeLine?.target ?? ""));
  const [internal, setInternal] = useState("65");
  const productivityTarget = Number(target);
  const targetValid =
    Number.isFinite(productivityTarget) &&
    productivityTarget >= 1 &&
    productivityTarget <= 500;
  const invoiceContext =
    invoice && invoice.invoiceCosts !== null && volumeLine
      ? { lines: invoice.lines, cost: invoice.invoiceCosts }
      : null;
  const entered = Object.fromEntries(
    fields.map((field) => [field, Number(values[field])]),
  ) as Record<ValueName, number>;
  const valid =
    fields.every((field) => values[field] !== "" && entered[field] >= 0) &&
    entered.discountPct <= 100 &&
    entered.marginFloor < 100 &&
    entered.gainsharePct <= 100 &&
    (!invoiceContext || targetValid);
  const terms =
    invoiceContext && valid
      ? {
          ...entered,
          ...invoiceContext,
          target: productivityTarget,
        }
      : null;
  const invoiceModel = terms && compareInvoiceTerms(terms);
  const effectiveBasis =
    invoiceModel && invoiceContext
      ? {
          ...basis,
          basisRevenue: invoiceModel.targetRevenue,
          basisCost: invoiceContext.cost,
        }
      : basis;
  const result = valid
    ? comparePricing({ ...effectiveBasis, ...entered })
    : null;
  const portfolioModel =
    totals && valid ? comparePortfolioTerms({ ...totals, ...entered }) : null;
  const funding =
    totals && portfolioModel
      ? portfolioFundingBridge({
          accounts: totals.funding,
          clientId: totals.clientId,
          concession: portfolioModel.concession,
          floor: entered.marginFloor,
        })
      : null;
  const clientMargin =
    totals && portfolioModel
      ? (() => {
          const revenue = totals.clientRevenue - portfolioModel.concession;
          return revenue > 0
            ? ((revenue - totals.clientCost) * 100) / revenue
            : null;
        })()
      : null;
  // Prototype study formatting: whole dollars unless cents are present.
  const usd = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format;
  const marginText = (value: number | null) =>
    value === null
      ? t("unavailable")
      : t("percentage", {
          value: new Intl.NumberFormat(locale, {
            maximumFractionDigits: 2,
          }).format(value),
        });
  const samples = terms ? invoiceSensitivity(terms) : [];
  const currency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
  });
  const money = (value: number) => currency.format(value);
  return (
    <Panel
      title={t(
        invoiceContext
          ? "offerConcession"
          : totals
            ? "financialImpact"
            : "pricingComparisons",
      )}
    >
      {!totals && (
        <p className="mb-3 text-sm text-slate-700">
          {t("comparisonBasis", {
            basis: basis.basis,
            revenue: money(effectiveBasis.basisRevenue),
            cost: money(effectiveBasis.basisCost),
          })}
        </p>
      )}
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!valid) return;
          if (!requestKey.current) requestKey.current = crypto.randomUUID();
          save.mutate({
            ...reporting,
            ...entered,
            ...(invoiceModel ? { productivityTarget } : {}),
            ...(weekly ? { priceBasis: "WEEKLY_MODEL" as const } : {}),
            requestId: requestKey.current,
            label: String(new FormData(event.currentTarget).get("label")),
          });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Field label={t("comparisonName")}>
            <Input
              name="label"
              maxLength={160}
              required
              onChange={() => {
                requestKey.current = "";
              }}
            />
          </Field>
          {fields
            .filter(
              (field) =>
                !totals || (field !== "savings" && field !== "gainsharePct"),
            )
            .map((name) => (
              <Field
                key={name}
                label={t(totals ? portfolioLabels[name] : name)}
              >
                <Input
                  type="number"
                  min="0"
                  max={
                    name === "marginFloor"
                      ? "99.99"
                      : name.endsWith("Pct")
                        ? "100"
                        : "10000000"
                  }
                  step="any"
                  required
                  value={values[name]}
                  onChange={(event) => {
                    setValues({ ...values, [name]: event.target.value });
                    requestKey.current = "";
                  }}
                />
              </Field>
            ))}
        </div>
        {invoiceContext && volumeLine && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">
              {t("contractTargetSensitivity")}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("internalTarget")}>
                <Input
                  type="number"
                  min={1}
                  max={500}
                  step="any"
                  value={internal}
                  onChange={(event) => setInternal(event.target.value)}
                />
              </Field>
              <Field label={t("productivityTarget")}>
                <Input
                  type="number"
                  min={1}
                  max={500}
                  step="any"
                  value={target}
                  onChange={(event) => {
                    setTarget(event.target.value);
                    requestKey.current = "";
                  }}
                />
              </Field>
            </div>
            {invoiceModel && (
              <p className="text-sm text-slate-700">
                {t("targetBasisNote", {
                  old: money(invoiceModel.baseRevenue),
                  revised: money(invoiceModel.targetRevenue),
                  fixed: money(invoiceModel.fixedRevenue),
                })}
              </p>
            )}
            {invoiceModel &&
              volumeLine.units !== undefined &&
              !!volumeLine.days &&
              Number(internal) > 0 && (
                <p className="text-xs text-slate-600">
                  {t("attainmentComparison", {
                    delivered: (
                      volumeLine.units /
                      (8 * volumeLine.days)
                    ).toFixed(2),
                    internal: (
                      (volumeLine.units /
                        (8 * volumeLine.days) /
                        Number(internal)) *
                      100
                    ).toFixed(2),
                    contractual: (
                      (volumeLine.units /
                        (8 * volumeLine.days) /
                        productivityTarget) *
                      100
                    ).toFixed(2),
                  })}
                </p>
              )}
          </section>
        )}
        {portfolioModel && (
          <>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">
                {t("proposalContribution", {
                  scope:
                    totals && totals.funding.length > 1
                      ? "portfolio"
                      : "account",
                })}
              </p>
              <p className="mt-1 text-2xl font-semibold">
                {marginText(portfolioModel.proposal.margin)}
              </p>
              <p className="text-xs text-slate-600">
                {t(
                  portfolioModel.proposal.headroom >= 0 &&
                    portfolioModel.proposal.margin !== null
                    ? "floorAbove"
                    : "floorBelow",
                  {
                    amount: usd(Math.abs(portfolioModel.proposal.headroom)),
                    floor: entered.marginFloor,
                    concession: usd(portfolioModel.concession),
                  },
                )}
              </p>
            </div>
            <Table
              headers={[
                t("weeklyModel"),
                t("baseline"),
                t("proposal"),
                t("downside"),
              ]}
              rows={(
                [
                  ["revenue", (row) => usd(row.revenue)],
                  ["directCost", (row) => usd(row.cost)],
                  ["contribution", (row) => usd(row.contribution)],
                  ["margin", (row) => marginText(row.margin)],
                ] as const satisfies readonly (readonly [
                  string,
                  (
                    row: NonNullable<typeof portfolioModel>["baseline"],
                  ) => string,
                ])[]
              ).map(([label, value]) => [
                t(label),
                value(portfolioModel.baseline),
                value(portfolioModel.proposal),
                value(portfolioModel.downside),
              ])}
            />
            <p className="text-xs text-slate-600">
              {t("clientMarginAfter", {
                margin: marginText(clientMargin),
                limit: usd(portfolioModel.maxConcession),
              })}
            </p>
            {funding && (
              <details className="rounded-lg border border-slate-200 p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  {t("fundingBridge", {
                    count: funding.queues.length,
                    residual: usd(funding.residual),
                  })}
                </summary>
                <div className="mt-3 space-y-2">
                  <Table
                    headers={[
                      t("fundingQueue"),
                      t("revenue"),
                      t("cost"),
                      t("baseContribution"),
                      t("concessionAllocated"),
                      t("proposedMargin"),
                      t("fundingStatus"),
                    ]}
                    rows={funding.queues.slice(0, 12).map((row) => [
                      <span key={row.queueId}>
                        {row.accountName}
                        <small className="block text-slate-500">
                          {t("fundingQueueName", {
                            queue: row.queueName,
                            driver: t(`fundingDrivers.${row.driver}`),
                          })}
                        </small>
                      </span>,
                      usd(row.revenue),
                      usd(row.cost),
                      usd(row.baseContribution),
                      usd(row.concessionShare),
                      marginText(row.proposedMarginPct),
                      <span
                        key={`${row.queueId}-role`}
                        className={`rounded px-2 py-0.5 text-xs ${
                          row.role === "underwater"
                            ? "bg-red-50 text-red-800"
                            : row.role === "absorbs"
                              ? "bg-amber-50 text-amber-900"
                              : "bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {t(`fundingRoles.${row.role}`)}
                      </span>,
                    ])}
                  />
                  <p className="text-xs text-slate-500">
                    {t("fundingFooter", {
                      allocated: usd(funding.allocatedContribution),
                      residual: usd(funding.residual),
                      total: usd(funding.contribution),
                    })}
                  </p>
                </div>
              </details>
            )}
          </>
        )}
        {invoiceModel && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">
              {t("compareProductivityMethods")}
            </h3>
            <p className="text-sm text-slate-600">
              {t("equivalentVolume", {
                units: invoiceModel.volumeUnits,
                amount: money(invoiceModel.fixedRevenue),
              })}
            </p>
            <Table
              headers={[
                t("comparison"),
                t("clientBenefit"),
                t("modeledRevenue"),
                t("contribution"),
                t("contributionMargin"),
                t("floorHeadroom"),
                t("capacityRelease"),
              ]}
              rows={invoiceModel.methods.map((row) => [
                t(row.method),
                money(row.clientBenefit),
                money(row.proposalRevenue),
                money(row.contribution),
                row.marginPct === null
                  ? t("unavailable")
                  : t("percentage", { value: row.marginPct.toFixed(2) }),
                money(row.headroom),
                row.method === "productivityUplift"
                  ? Math.max(
                      0,
                      invoiceModel.baseFte - invoiceModel.targetFte,
                    ).toFixed(2)
                  : t("unavailable"),
              ])}
            />
          </section>
        )}
        {result && !invoiceModel && !portfolioModel && (
          <Table
            headers={[
              t("comparison"),
              t("modeledRevenue"),
              t("deliveryCost"),
              t("contribution"),
            ]}
            rows={[
              [
                t("baseline"),
                money(basis.basisRevenue),
                money(basis.basisCost),
                money(result.baseContribution),
              ],
              [
                t("discount"),
                money(result.discountedRevenue),
                money(result.scenarioCost),
                money(result.contribution),
              ],
              [
                t("gainshare"),
                money(result.gainshareRevenue),
                money(result.scenarioCost),
                money(result.gainshareContribution),
              ],
            ]}
          />
        )}
        {(portfolioModel
          ? portfolioModel.proposal.headroom < 0
          : result?.meetsFloor === false) && (
          <Notice>{t("marginBelowFloor")}</Notice>
        )}
        {save.error && <Notice error>{save.error.message}</Notice>}
        {save.isSuccess && <Notice>{t("comparisonSaved")}</Notice>}
        <Button type="submit" disabled={save.isPending || !valid}>
          {t(invoiceContext ? "saveModeledProposal" : "saveComparison")}
        </Button>
      </form>
      {samples.length > 0 && (
        <MarginSensitivity
          samples={samples}
          floor={entered.marginFloor}
          selected={productivityTarget}
        />
      )}
    </Panel>
  );
}

function MarginSensitivity({
  samples,
  floor,
  selected,
}: {
  samples: ReturnType<typeof invoiceSensitivity>;
  floor: number;
  selected: number;
}) {
  const t = useTranslations("pulsePlanning");
  const locale = useLocale();
  const currency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
  });
  const points = samples.filter(
    (sample): sample is typeof sample & { margin: number } =>
      sample.margin !== null,
  );
  const low = Math.min(floor, ...points.map((point) => point.margin)) - 5;
  const high = Math.max(floor, ...points.map((point) => point.margin)) + 5;
  const first = samples[0]!.target;
  const last = samples.at(-1)!.target;
  const x = (value: number) => 52 + ((value - first) / (last - first)) * 548;
  const y = (value: number) => 220 - ((value - low) / (high - low)) * 184;
  const active = points.find((point) => point.target === selected);
  const percent = (value: number) =>
    t("percentage", { value: value.toFixed(2) });
  return (
    <section className="mt-5 space-y-3 border-t border-slate-200 pt-4">
      <h3 className="text-sm font-semibold">{t("marginSensitivity")}</h3>
      {points.length > 0 ? (
        <svg
          className="w-full max-w-3xl"
          viewBox="0 0 640 268"
          role="img"
          aria-label={t("marginSensitivityChart")}
        >
          <path d="M52 25V222H600" fill="none" stroke="#94a3b8" />
          <line
            x1="52"
            x2="600"
            y1={y(floor)}
            y2={y(floor)}
            stroke="#be123c"
            strokeDasharray="6 4"
          />
          <text x="54" y={y(floor) - 7} fontSize="11" fill="#9f1239">
            {t("chartMarginFloor", { floor: percent(floor) })}
          </text>
          <polyline
            fill="none"
            stroke="#0f766e"
            strokeWidth="3"
            points={points
              .map((point) => `${x(point.target)},${y(point.margin)}`)
              .join(" ")}
          />
          {active && (
            <circle
              cx={x(active.target)}
              cy={y(active.margin)}
              r="4"
              fill="#134e4a"
            >
              <title>{percent(active.margin)}</title>
            </circle>
          )}
          <text x="52" y="238" fontSize="11">
            {first}
          </text>
          <text x="600" y="238" textAnchor="end" fontSize="11">
            {last}
          </text>
          <text x="326" y="258" textAnchor="middle" fontSize="11">
            {t("productivityTarget")}
          </text>
        </svg>
      ) : (
        <Notice>{t("noMarginAtZeroRevenue")}</Notice>
      )}
      <details>
        <summary className="cursor-pointer text-sm font-medium">
          {t("numericSensitivity")}
        </summary>
        <Table
          headers={[
            t("productivityTarget"),
            t("modeledEntitlement"),
            t("modeledRevenue"),
            t("contributionMargin"),
          ]}
          rows={samples.map((row) => [
            row.target,
            currency.format(row.entitlement),
            currency.format(row.revenue),
            row.margin === null ? t("unavailable") : percent(row.margin),
          ])}
        />
      </details>
    </section>
  );
}
