"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import {
  compareInvoiceTerms,
  invoiceSensitivity,
} from "@/lib/pulse/invoice-terms";
import {
  reconcileSharedLedger,
  sharedLeadershipLedger,
} from "@/lib/pulse/shared-leadership";
import { useTRPC } from "@/trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";
import { SharedDeliveryRecord } from "./FrontlineCommand";
import { useFrontline } from "./useFrontline";
import {
  Button,
  Field,
  Input,
  Notice,
  Panel,
  Stat,
  StatGrid,
  Table,
} from "./ui";

type Commercial =
  inferRouterOutputs<AppRouter>["pulse"]["planning"]["commercial"];
type Invoice = NonNullable<Commercial["selected"]["invoice"]>;
type Study = Commercial["studies"][number];

type Props = {
  organizationId: string;
  accountId: string;
  from: string;
  through: string;
  operatingDate: string;
  invoice: Invoice;
  studies: Study[];
};

const clock = (minutes: number) =>
  `${String(9 + Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Prototype "Contract & margin": monthly close evidence and modeled proposals. */
export function ContractMarginStudio({
  organizationId,
  accountId,
  from,
  through,
  operatingDate,
  invoice,
  studies,
}: Props) {
  const t = useTranslations("pulsePlanning"),
    locale = useLocale();
  const trpc = useTRPC(),
    cache = useQueryClient();
  const { board } = useFrontline({
    organizationId,
    accountId,
    page: "contract-margin",
    operatingDate,
    from,
    through,
  });
  const requestKey = useRef("");
  const save = useMutation(
    trpc.pulse.planning.savePricingStudy.mutationOptions({
      onSuccess: async () => {
        requestKey.current = "";
        await cache.invalidateQueries({
          queryKey: trpc.pulse.planning.pathKey(),
        });
      },
    }),
  );
  const volumeLine = invoice.lines.find((line) => line.basis === "volume-fte");
  const [values, setValues] = useState({
    discount: "5",
    savings: "10000",
    share: "40",
    internal: "65",
    target: String(volumeLine?.target ?? 50),
  });
  const set = (key: keyof typeof values) => (value: string) => {
    setValues({ ...values, [key]: value });
    requestKey.current = "";
  };
  const fmt = (value: number, digits = 2) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(
      value,
    );
  const cash = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  const pct = (value: number | null) =>
    value === null ? t("contract.undefined") : `${fmt(value)}%`;

  const revenue = invoice.invoiceRevenue ?? 0;
  const cost = invoice.invoiceCosts ?? 0;
  const floor = invoice.marginFloor;
  const operatingDays = invoice.standardMinutes / 480;
  const timeDates = [...new Set(invoice.timeRows.map((row) => row.date))];
  const coverage = timeDates.length
    ? t("contract.coverageText", {
        logged: timeDates.length,
        days: operatingDays,
        dates: timeDates.join(", "),
        missing: operatingDays - timeDates.length,
      })
    : t("contract.coverageUnavailable");
  const productionPeople = new Set(
    invoice.timeRows
      .filter((row) => row.activity === "production")
      .map((row) => row.person),
  ).size;

  const discount = Number(values.discount),
    savings = Number(values.savings),
    share = Number(values.share),
    internal = Number(values.internal),
    target = Number(values.target);
  const validDiscount =
    values.discount !== "" && discount >= 0 && discount <= 100;
  const validTarget = values.target !== "" && target > 0 && target <= 500;
  const validInternal =
    values.internal !== "" && internal > 0 && internal <= 500;
  const validGainshare =
    values.savings !== "" &&
    savings >= 0 &&
    values.share !== "" &&
    share >= 0 &&
    share <= 100;
  const terms = {
    lines: invoice.lines,
    cost,
    target: validTarget ? target : (volumeLine?.target ?? 50),
    discountPct: validDiscount ? discount : 5,
    marginFloor: floor,
    savings: validGainshare ? savings : 10000,
    gainsharePct: validGainshare ? share : 40,
  };
  const model = compareInvoiceTerms(terms);
  const baseEntitlement = volumeLine?.modeled.entitlement ?? 0;
  const flatFee = model?.fixedRevenue ?? 0;
  const proposedEntitlement = model ? model.targetRevenue - flatFee : null;
  // discountScenario: revenue after the discount against fixed delivery cost.
  const modeledRevenue = model?.targetRevenue ?? revenue;
  const proposal = (() => {
    const percent = terms.discountPct;
    const proposed =
      Math.round(modeledRevenue * (1 - percent / 100) * 100) / 100;
    const contribution = Math.round((proposed - cost) * 100) / 100;
    const margin = proposed ? (contribution / proposed) * 100 : null;
    return {
      revenue: proposed,
      contribution,
      margin,
      breach: margin === null || margin < floor,
      maxConcession:
        Math.floor(
          Math.max(0, modeledRevenue - cost / (1 - floor / 100)) * 100 + 1e-8,
        ) / 100,
    };
  })();
  const delivered =
    volumeLine?.units && volumeLine.days
      ? volumeLine.units / (8 * volumeLine.days)
      : null;
  const samples = invoiceSensitivity(terms);
  const net = 1 - terms.discountPct / 100;
  const denominator = net ? cost / ((1 - floor / 100) * net) - flatFee : null;
  const threshold =
    net === 0
      ? t("contract.thresholdNone")
      : denominator !== null && denominator <= 0
        ? t("contract.thresholdUnbounded")
        : volumeLine?.units && volumeLine.days && denominator
          ? t("contract.thresholdFinite", {
              target: fmt(
                ((volumeLine.units / volumeLine.days) * volumeLine.rate) /
                  denominator,
              ),
            })
          : t("contract.thresholdNone");
  const selectedSample = samples.find((row) => row.target === terms.target);
  const ledger = reconcileSharedLedger(sharedLeadershipLedger, operatingDate);
  const timeFor = (queue: string, activity?: string) =>
    invoice.timeRows
      .filter(
        (row) =>
          row.queue === queue && (!activity || row.activity === activity),
      )
      .reduce((sum, row) => sum + row.end - row.start, 0);
  const canSave = validDiscount && validTarget && validInternal && !!model;

  return (
    <div className="space-y-5">
      <StatGrid>
        <Stat
          label={t("contract.invoiceAmounts")}
          value={cash(revenue)}
          note={t("contract.invoiceNote", {
            period: invoice.period,
            lines: invoice.lines.length,
          })}
        />
        <Stat
          label={t("contract.costEntries")}
          value={cash(cost)}
          note={t("contract.costNote", { count: invoice.costs.length })}
        />
        <Stat
          label={t("contract.lessCost")}
          value={cash(revenue - cost)}
          note={t("contract.lessCostNote", {
            margin: revenue ? fmt(((revenue - cost) / revenue) * 100) : "—",
          })}
        />
        <Stat
          label={t("contract.timeCoverage")}
          value={
            timeDates.length
              ? t("contract.coverageValue", {
                  people: productionPeople,
                  logged: timeDates.length,
                  days: operatingDays,
                })
              : t("contract.unavailable")
          }
          note={coverage}
        />
      </StatGrid>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel
          eyebrow={t("contract.bridgeEyebrow", {
            period: invoice.period,
            scope: invoice.lines
              .map((line) => line.queue.toUpperCase())
              .join(" + "),
          })}
          title={t("contractReconciliation")}
        >
          <Table
            headers={[
              t("contract.queueLine"),
              t("contract.modeledForecast"),
              t("contract.postedInvoiced"),
              t("contract.variance"),
            ]}
            rows={invoice.lines.map((line) => [
              line.queueName,
              cash(line.modeled.entitlement ?? 0),
              cash(line.posted ?? 0),
              cash((line.modeled.entitlement ?? 0) - (line.posted ?? 0)),
            ])}
          />
          <p className="mt-3 text-xs text-slate-600">
            {t("contract.bridgeNote", {
              lines: invoice.lines.length,
              total: cash(revenue),
              earned: fmt(volumeLine?.modeled.quantity ?? 0),
              posted: fmt(volumeLine?.postedFte ?? 0),
              coverage,
            })}
          </p>
          <h3 className="mb-2 mt-5 text-sm font-semibold">
            {t("contract.fteTitle")}
          </h3>
          <Table
            headers={[
              t("contract.contractLine"),
              t("billingBasis"),
              t("contract.billedFte"),
              t("contract.timeCoverageCol"),
              t("contract.prodCoverageCol"),
              t("modeledEntitlement"),
            ]}
            rows={invoice.lines.map((line) => {
              const worked = timeFor(line.queue);
              const production = timeFor(line.queue, "production");
              return [
                line.queueName,
                line.basis === "volume-fte"
                  ? t("contract.volumeToFte")
                  : line.basis,
                line.postedFte !== undefined
                  ? t("contract.postedFte", { fte: fmt(line.postedFte) })
                  : t("contract.fixedFee"),
                worked
                  ? t("contract.daySampleFte", {
                      fte: (worked / 480).toFixed(2),
                      logged: timeDates.length,
                      days: operatingDays,
                    })
                  : t("contract.unavailable"),
                worked
                  ? t("contract.daySampleProd", {
                      fte: (production / 480).toFixed(2),
                      minutes: production,
                    })
                  : t("contract.unavailable"),
                line.basis === "volume-fte"
                  ? t("contract.earnedFte", {
                      fte: fmt(line.modeled.quantity ?? 0),
                    })
                  : t("contract.flatEntitlement"),
              ];
            })}
          />
          <details className="mt-4 rounded-lg border border-slate-200 p-3">
            <summary className="cursor-pointer text-sm font-medium">
              {t("contract.inspect", {
                rows: invoice.timeRows.length,
                cost: cash(cost),
              })}
            </summary>
            <div className="mt-3 space-y-3">
              <Table
                headers={[
                  t("contract.person"),
                  t("queue"),
                  t("activity"),
                  t("contract.interval"),
                  t("contract.minutes"),
                ]}
                rows={invoice.timeRows.map((row) => [
                  row.personName,
                  row.queue ?? "—",
                  row.activity,
                  `${clock(row.start)}–${clock(row.end)}`,
                  t("contract.minutesValue", { minutes: row.end - row.start }),
                ])}
              />
              <Table
                headers={[
                  t("contract.costEntry"),
                  t("contract.sourceRef"),
                  t("contract.allocationPolicy"),
                  t("contract.ledgerAmount"),
                ]}
                rows={[
                  ...invoice.costs.map((row) => {
                    const entry = row as typeof row & {
                      date?: string;
                      allocationPolicy?: string;
                      category?: string;
                    };
                    return [
                      entry.name,
                      `${entry.sourceRef} · ${entry.date ?? invoice.closedDate}`,
                      entry.allocationPolicy ?? entry.category ?? "—",
                      cash(entry.amount),
                    ];
                  }),
                  [
                    <b key="total">{t("contract.totalCosts")}</b>,
                    <b key="rows">
                      {t("contract.datedRows", { count: invoice.costs.length })}
                    </b>,
                    <b key="policy">{t("contract.notAssessed")}</b>,
                    <b key="amount">{cash(cost)}</b>,
                  ],
                ]}
              />
            </div>
          </details>
        </Panel>
        <Panel
          eyebrow={t("contract.proposalEyebrow")}
          title={t("offerConcession")}
        >
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!canSave) return;
              if (!requestKey.current) requestKey.current = crypto.randomUUID();
              save.mutate({
                organizationId,
                accountId,
                from,
                through,
                requestId: requestKey.current,
                label: t("contract.proposalLabel", {
                  target: terms.target,
                  discount: terms.discountPct,
                }),
                discountPct: terms.discountPct,
                marginFloor: floor,
                downsideCost: 0,
                savings: terms.savings,
                gainsharePct: terms.gainsharePct,
                productivityTarget: terms.target,
              });
            }}
          >
            <Field label={t("contract.discountField")}>
              <Input
                type="number"
                min={0}
                max={100}
                step="any"
                value={values.discount}
                onChange={(event) => set("discount")(event.target.value)}
              />
            </Field>
            <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
              {(
                [
                  ["beforeDiscount", cash(modeledRevenue)],
                  ["proposalRevenue", cash(proposal.revenue)],
                  ["modeledContribution", cash(proposal.contribution)],
                  ["proposalMargin", pct(proposal.margin)],
                ] as const
              ).map(([key, value]) => (
                <div key={key} className="flex justify-between gap-4 px-3 py-2">
                  <dt>{t(`contract.${key}`)}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 px-3 py-2">
                <dt>{t("contract.maxConcession", { floor })}</dt>
                <dd className="font-semibold">
                  {cash(proposal.maxConcession)}
                </dd>
              </div>
            </dl>
            <Notice error={proposal.breach}>
              {t(
                proposal.breach
                  ? "contract.belowFloor"
                  : "contract.withinFloor",
              )}
            </Notice>
            {save.error && <Notice error>{save.error.message}</Notice>}
            {save.isSuccess && <Notice>{t("comparisonSaved")}</Notice>}
            <Button type="submit" disabled={!canSave || save.isPending}>
              {t("saveModeledProposal")}
            </Button>
            <div className="rounded-lg border border-teal-200 bg-teal-50 p-3">
              <strong className="text-xs">
                {t("contract.gainshareInputs")}
              </strong>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <Field label={t("contract.savingsField")}>
                  <Input
                    type="number"
                    min={0}
                    max={1000000}
                    step="any"
                    value={values.savings}
                    onChange={(event) => set("savings")(event.target.value)}
                  />
                </Field>
                <Field label={t("contract.shareField")}>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="any"
                    value={values.share}
                    onChange={(event) => set("share")(event.target.value)}
                  />
                </Field>
              </div>
            </div>
          </form>
        </Panel>
      </div>
      {model && (
        <Panel
          eyebrow={t("contract.methodsEyebrow", {
            units: fmt(model.volumeUnits),
          })}
          title={t("compareProductivityMethods")}
          description={t("contract.methodsBody", {
            flat: cash(flatFee),
            cost: cash(cost),
            floor,
          })}
        >
          <Table
            headers={[
              t("contract.method"),
              t("clientBenefit"),
              t("contract.proposalRevenue"),
              t("contribution"),
              t("contract.marginPct"),
              t("contract.floorHeadroom"),
              t("contract.costEvidence"),
              t("contract.terms"),
            ]}
            rows={model.methods.map((row) => {
              const release =
                row.method === "productivityUplift"
                  ? Math.max(0, model.baseFte - model.targetFte)
                  : 0;
              return [
                <b key={row.method}>
                  {t(`contract.methods.${row.method}`, {
                    discount: terms.discountPct,
                    current: volumeLine?.target ?? terms.target,
                    target: terms.target,
                    share: terms.gainsharePct,
                    savings: cash(terms.savings),
                  })}
                </b>,
                cash(row.clientBenefit),
                cash(row.proposalRevenue),
                cash(row.contribution),
                pct(row.marginPct),
                cash(row.headroom),
                release
                  ? t("contract.releaseEvidence", { fte: fmt(release) })
                  : t("contract.savingsUnavailable"),
                <small key={`${row.method}-terms`} className="text-slate-500">
                  {t(`contract.methodTerms.${row.method}`, {
                    flat: flatFee,
                    retained: fmt(
                      terms.savings * (1 - terms.gainsharePct / 100),
                    ),
                  })}
                </small>,
              ];
            })}
          />
        </Panel>
      )}
      <Panel title={t("contract.sensitivityTitle")}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("internalTarget")}>
            <Input
              type="number"
              min={1}
              max={500}
              step="any"
              value={values.internal}
              onChange={(event) => set("internal")(event.target.value)}
            />
          </Field>
          <Field label={t("contract.promisedTarget")}>
            <Input
              type="number"
              min={1}
              max={500}
              step="any"
              value={values.target}
              onChange={(event) => set("target")(event.target.value)}
            />
          </Field>
        </div>
        <dl className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
          {(
            [
              [
                "delivered",
                delivered === null
                  ? t("contract.unavailable")
                  : t("contract.deliveredValue", { units: fmt(delivered) }),
              ],
              [
                "attainment",
                validInternal && validTarget && delivered !== null
                  ? `${fmt((delivered / internal) * 100)}% / ${fmt((delivered / target) * 100)}%`
                  : t("contract.enterTargets"),
              ],
              ["currentEntitlement", cash(baseEntitlement)],
              [
                "proposedEntitlement",
                validTarget && proposedEntitlement !== null
                  ? cash(proposedEntitlement)
                  : t("contract.enterTarget"),
              ],
              ["flatLine", cash(flatFee)],
            ] as const
          ).map(([key, value]) => (
            <div key={key} className="flex justify-between gap-4 px-3 py-2">
              <dt>{t(`contract.${key}`)}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-slate-500">
          {t("contract.sensitivityNote")}
        </p>
      </Panel>
      <Panel title={t("savedCommercial")}>
        {studies.length ? (
          <Table
            headers={[
              t("contract.proposal"),
              t("contract.contractTarget"),
              t("discount"),
              t("modeledRevenue"),
              t("margin"),
            ]}
            rows={studies.map((study) => {
              const saved = /contractual target ([\d.]+)/.exec(study.basis);
              return [
                study.label,
                saved ? fmt(Number(saved[1])) : "—",
                `${fmt(study.discountPct)}%`,
                cash(study.comparison.discountedRevenue),
                pct(study.comparison.marginPct),
              ];
            })}
          />
        ) : (
          <p className="text-xs text-slate-600">{t("contract.noProposal")}</p>
        )}
      </Panel>
      {validTarget && validDiscount && samples.length > 0 && (
        <Panel
          eyebrow={t("contract.curveEyebrow")}
          title={t("marginSensitivity")}
        >
          <MarginCurve
            samples={samples}
            floor={floor}
            selected={terms.target}
          />
          <dl className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
            <div className="flex justify-between gap-4 px-3 py-2">
              <dt>{t("contract.thresholdLabel")}</dt>
              <dd className="font-semibold">{threshold}</dd>
            </div>
            <div className="flex justify-between gap-4 px-3 py-2">
              <dt>{t("contract.selectedRevenue")}</dt>
              <dd className="font-semibold">
                {selectedSample ? cash(selectedSample.revenue) : "—"}
              </dd>
            </div>
          </dl>
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-medium">
              {t("numericSensitivity")}
            </summary>
            <Table
              headers={[
                t("contract.clientTarget"),
                t("contract.volumeEntitlement"),
                t("contract.proposedTotal"),
                t("margin"),
                t("contract.plan"),
              ]}
              rows={samples.map((row) => [
                fmt(row.target),
                cash(row.entitlement),
                cash(row.revenue),
                pct(row.margin),
                row.margin === null || row.margin < floor
                  ? t("contract.belowFloorShort")
                  : t("contract.withinFloorShort"),
              ])}
            />
          </details>
          <p className="mt-3 text-xs text-slate-500">
            {t("contract.curveNote")}
          </p>
        </Panel>
      )}
      <Panel
        eyebrow={t("contract.sharedEyebrow")}
        title={t("contract.sharedTitle")}
        description={t("contract.sharedBody")}
      >
        {ledger.engagements.length ? (
          <>
            <Table
              headers={[
                t("contract.engagement"),
                t("contract.workedTime"),
                t("contract.workedFte"),
                t("contract.allocatedCost"),
              ]}
              rows={ledger.engagements.map((row) => [
                row.name,
                t("contract.hours", { hours: fmt(row.minutes / 60) }),
                fmt(row.fte),
                row.cost === null ? t("contract.missingRate") : cash(row.cost),
              ])}
            />
            <dl className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
              <div className="flex justify-between gap-4 px-3 py-2">
                <dt>{t("contract.distinctPeople")}</dt>
                <dd className="font-semibold">{ledger.people}</dd>
              </div>
              <div className="flex justify-between gap-4 px-3 py-2">
                <dt>{t("contract.totalWorked")}</dt>
                <dd className="font-semibold">
                  {t("contract.totalWorkedValue", {
                    hours: fmt(ledger.workedMinutes / 60),
                    cost:
                      ledger.cost === null
                        ? t("contract.missingRate")
                        : cash(ledger.cost),
                  })}
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="text-xs text-slate-600">{t("contract.noSharedTime")}</p>
        )}
      </Panel>
      {board.data && (
        <SharedDeliveryRecord
          board={board.data}
          operatingDate={operatingDate}
        />
      )}
    </div>
  );
}

function MarginCurve({
  samples,
  floor,
  selected,
}: {
  samples: ReturnType<typeof invoiceSensitivity>;
  floor: number;
  selected: number;
}) {
  const t = useTranslations("pulsePlanning");
  const points = samples.filter(
    (sample): sample is typeof sample & { margin: number } =>
      sample.margin !== null,
  );
  if (!points.length) return <Notice>{t("noMarginAtZeroRevenue")}</Notice>;
  const low = Math.min(floor, ...points.map((point) => point.margin)) - 5;
  const high = Math.max(floor, ...points.map((point) => point.margin)) + 5;
  const first = samples[0]!.target;
  const last = samples.at(-1)!.target;
  const x = (value: number) => 50 + ((value - first) / (last - first)) * 590;
  const y = (value: number) => 220 - ((value - low) / (high - low)) * 185;
  const active = points.find((point) => point.target === selected);
  const percent = (value: number) => `${Math.round(value * 100) / 100}%`;
  return (
    <svg
      viewBox="0 0 700 280"
      role="img"
      aria-label={t("contract.curveLabel")}
      className="h-auto w-full"
    >
      <line x1="50" y1="230" x2="650" y2="230" stroke="#94a3b8" />
      <line x1="50" y1="30" x2="50" y2="230" stroke="#94a3b8" />
      <line
        x1="50"
        y1={y(floor)}
        x2="650"
        y2={y(floor)}
        stroke="#be123c"
        strokeDasharray="6 4"
      />
      <text x="55" y={y(floor) - 8} fontSize="12" fill="#9f1239">
        {t("contract.planFloor", { floor })}
      </text>
      <polyline
        points={points
          .map((point) => `${x(point.target)},${y(point.margin)}`)
          .join(" ")}
        fill="none"
        stroke="#0f766e"
        strokeWidth="2"
      />
      {active && (
        <circle
          cx={x(active.target)}
          cy={y(active.margin)}
          r="6"
          fill="#134e4a"
          stroke="#fff"
          strokeWidth="2"
        >
          <title>
            {t("contract.selectedPoint", {
              target: active.target,
              margin: percent(active.margin),
            })}
          </title>
        </circle>
      )}
      <text x="45" y="250" fontSize="12">
        {first}
      </text>
      <text x="625" y="250" fontSize="12">
        {last}
      </text>
      <text x="165" y="275" fontSize="12">
        {t("contract.promisedTarget")}
      </text>
      <text x="5" y="35" fontSize="11">
        {percent(high)}
      </text>
      <text x="5" y="225" fontSize="11">
        {percent(low)}
      </text>
    </svg>
  );
}
