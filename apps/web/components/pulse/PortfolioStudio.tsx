"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useTRPC } from "@/trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";
import { Button, Notice, Panel, Table } from "./ui";

type Model = NonNullable<
  inferRouterOutputs<AppRouter>["pulse"]["workspace"]["leadership"]
>;
type Decision = Model["inbox"][number];

const economicsRows = [
  "revenue",
  "directLabor",
  "overtime",
  "support",
  "infrastructure",
  "rework",
  "trainingAndRamp",
  "investment",
  "intervention",
  "cost",
  "contribution",
] as const;

/** Decision inbox and multi-lever studio over the prototype's studied presets. */
export function ExecutiveStudio({
  organizationId,
  operatingDate,
  inbox,
  accounts,
  focusAccount,
}: {
  organizationId: string;
  accountId: string;
  operatingDate: string;
  inbox: Model["inbox"];
  accounts: Model["accounts"];
  focusAccount?: string;
}) {
  const t = useTranslations("pulse"),
    locale = useLocale(),
    trpc = useTRPC(),
    cache = useQueryClient();
  const [filter, setFilter] = useState<"all" | "open" | "approved">("all");
  const [selectedId, setSelectedId] = useState<string>();
  const [presetIndex, setPresetIndex] = useState<Record<string, number>>({});
  const change = useMutation(
    trpc.pulse.frontline.change.mutationOptions({
      onSuccess: () =>
        cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() }),
    }),
  );
  const num = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  const usd = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  const pct = (value: number | null | undefined, digits = 2) =>
    value === null || value === undefined ? "—" : `${num(value, digits)}%`;
  const items = inbox.filter(
    (row) => filter === "all" || row.status === filter,
  );
  const active: Decision | undefined =
    inbox.find((row) => row.id === selectedId) ??
    (focusAccount
      ? inbox.find((row) => row.account === focusAccount)
      : undefined) ??
    items[0] ??
    inbox[0];
  if (!active) return null;
  const savedIndex = active.studies.findIndex(
    (row) => row.key === active.selectedPreset,
  );
  const index = presetIndex[active.id] ?? (savedIndex >= 0 ? savedIndex : 0);
  const study = active.studies[index];
  const account = accounts.find((row) => row.id === active.account);
  const donor = study?.scenario.donorAccount
    ? accounts.find((row) => row.id === study.scenario.donorAccount)
    : undefined;
  const queueName = (key: string | null, owner = account) =>
    owner?.queues.find((queue) => queue.id === key)?.name ?? key ?? "—";
  const record = (decision: "APPROVED" | "SAVED" | "REJECTED") => {
    if (!study || !account) return;
    change.mutate({
      organizationId,
      accountId: account.dbId,
      operatingDate,
      requestId: crypto.randomUUID(),
      action: "recordSimulation",
      decision,
      payload: JSON.stringify({
        program: "executive",
        candidate: active.id,
        preset: study.key,
        hours: 0,
        label: study.scenario.label.slice(0, 160),
        summary: study.eligibilityReason.slice(0, 2000),
        capacityUnits: 0,
        cost: study.incremental16WkCost,
      }),
    });
  };
  const statusTone = (status: string) =>
    status === "approved"
      ? "bg-teal-100 text-teal-900"
      : status === "rejected"
        ? "bg-red-50 text-red-800"
        : "bg-slate-100 text-slate-700";
  return (
    <Panel
      eyebrow={t("cc.studio.eyebrow")}
      title={t("cc.studio.title")}
      description={t("cc.studio.body")}
      action={
        <div className="flex flex-wrap gap-1">
          {(["all", "open", "approved"] as const).map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={filter === value ? "default" : "outline"}
              onClick={() => setFilter(value)}
            >
              {t(`cc.studio.filters.${value}`, { count: inbox.length })}
            </Button>
          ))}
        </div>
      }
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-3">
          {items.length ? (
            items.map((row) => (
              <article
                key={row.id}
                className={`rounded-lg border p-3 text-xs ${row.id === active.id ? "border-teal-700 bg-teal-50/40" : "border-slate-200"}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 ${row.severity === "Critical" ? "bg-red-100 text-red-900" : row.severity === "High" ? "bg-amber-100 text-amber-900" : "bg-slate-100"}`}
                  >
                    {row.severity}
                  </span>
                  <b>{row.id}</b>
                  <span
                    className={`rounded px-2 py-0.5 uppercase ${statusTone(row.status)}`}
                  >
                    {t(`cc.studio.status.${row.status as "open"}`)}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-semibold">
                  {`${row.accountName} · ${row.queues}`}
                </h3>
                <p className="mt-1 text-slate-600">{t("cc.studio.review")}</p>
                <p className="mt-1">
                  {t("cc.studio.exposure", {
                    fte: num(
                      (row as Decision & { peakGapFte?: number }).peakGapFte ??
                        0,
                      1,
                    ),
                    usd: usd(
                      (row as Decision & { exposureUsd?: number })
                        .exposureUsd ?? 0,
                    ),
                  })}
                </p>
                <p className="text-slate-600">
                  {t("cc.studio.owner", { owner: row.owner, due: row.dueDate })}
                </p>
                <Button
                  type="button"
                  size="sm"
                  className="mt-2"
                  variant={row.id === active.id ? "default" : "outline"}
                  onClick={() => setSelectedId(row.id)}
                >
                  {row.id === active.id
                    ? t("cc.studio.selected")
                    : t("cc.studio.simulateDecide")}
                </Button>
              </article>
            ))
          ) : (
            <p className="text-xs text-slate-600">{t("cc.studio.none")}</p>
          )}
        </div>
        <div className="space-y-4">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
              {t("cc.studio.workbench", { account: active.accountName })}
            </p>
            <h3 className="text-lg font-semibold">
              {`${active.id}: ${active.accountName}`}
            </h3>
            <p className="text-xs text-slate-600">
              {`${active.queues} · ${active.owner} · ${active.dueDate}`}
            </p>
            <p className="mt-1 text-xs text-slate-700">{active.issue}</p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3">
            <h4 className="text-sm font-semibold">
              {t("cc.studio.candidates")}
            </h4>
            <p className="text-xs text-slate-500">
              {t("cc.studio.candidatesNote")}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {active.recommended.map((preset, presetAt) => (
                <Button
                  key={preset.key}
                  type="button"
                  size="sm"
                  variant={presetAt === index ? "default" : "outline"}
                  onClick={() => {
                    setPresetIndex({ ...presetIndex, [active.id]: presetAt });
                    change.reset();
                  }}
                >
                  {t("cc.studio.load", { label: preset.label })}
                </Button>
              ))}
            </div>
          </div>
          {study && (
            <>
              <dl className="grid gap-2 text-xs sm:grid-cols-3">
                {(
                  [
                    ["account", account?.name ?? active.account],
                    [
                      "donor",
                      donor
                        ? `${donor.name} · ${queueName(study.scenario.donorQueue, donor)}`
                        : t("cc.studio.noDonor"),
                    ],
                    ["recipient", queueName(study.scenario.targetQueue)],
                    ["redeploy", num(study.scenario.redeployFte)],
                    ["hire", num(study.scenario.hireFte)],
                    ["overtime", num(study.scenario.overtimeHoursPerPerson, 1)],
                    ["automation", `${num(study.scenario.automationGainPct)}%`],
                    [
                      "window",
                      `W+${study.scenario.startWeekIndex + 1} – W+${study.scenario.endWeekIndex + 1}`,
                    ],
                    ["weeklyCost", usd(study.scenario.weeklyCost)],
                  ] as const
                ).map(([key, value]) => (
                  <div key={key} className="rounded bg-slate-50 p-2">
                    <dt className="text-slate-500">
                      {t(`cc.studio.levers.${key}`)}
                    </dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-slate-500">
                {t("cc.studio.presetNote")}
              </p>
              <Notice error={!study.eligible}>
                <b>{t("cc.studio.policy")}</b> {study.eligibilityReason}
                <br />
                <small>
                  {study.donorPoolNames.length
                    ? t("cc.studio.costsWithDonors", {
                        donors: study.donorPoolNames.join(", "),
                        nonOt: usd(study.nonOvertimeWeeklyCost),
                        ot: usd(study.overtimeWeeklyCost),
                        total: usd(
                          study.nonOvertimeWeeklyCost +
                            study.overtimeWeeklyCost,
                        ),
                      })
                    : t("cc.studio.costs", {
                        nonOt: usd(study.nonOvertimeWeeklyCost),
                        ot: usd(study.overtimeWeeklyCost),
                        total: usd(
                          study.nonOvertimeWeeklyCost +
                            study.overtimeWeeklyCost,
                        ),
                      })}
                </small>
              </Notice>
              {study.donorImpact && (
                <Notice>
                  {t("cc.studio.donorRelief", {
                    account: study.donorImpact.accountName,
                    queue: study.donorImpact.queueName,
                    window: study.donorImpact.window,
                    returns: study.donorImpact.returnWeek,
                    before: num(study.donorImpact.supplyBeforeStart, 2),
                    during: num(study.donorImpact.supplyDuringStart, 2),
                    after: num(study.donorImpact.supplyAtReturn, 2),
                    gapBefore: num(study.donorImpact.peakGapBefore, 2),
                    gapAfter: num(study.donorImpact.peakGapAfter, 2),
                    marginBefore: pct(study.donorImpact.marginBeforePct),
                    marginAfter: pct(study.donorImpact.marginAfterPct),
                  })}
                </Notice>
              )}
              <Table
                headers={[
                  t("cc.studio.outcome"),
                  t("cc.studio.baseline"),
                  t("cc.studio.simulated"),
                  t("cc.studio.delta"),
                ]}
                rows={[
                  [
                    t("cc.studio.peakShortfall"),
                    t("cc.fteValue", { fte: num(study.baselinePeakGap, 2) }),
                    t("cc.fteValue", { fte: num(study.simulatedPeakGap, 2) }),
                    `−${t("cc.fteValue", {
                      fte: num(
                        study.baselinePeakGap - study.simulatedPeakGap,
                        2,
                      ),
                    })}`,
                  ],
                  [
                    t("cc.studio.fteWeeks"),
                    num(
                      study.fteWeeksRecovered + study.remainingGapFteWeeks,
                      1,
                    ),
                    num(study.remainingGapFteWeeks, 1),
                    t("cc.studio.recovered", {
                      value: num(study.fteWeeksRecovered, 1),
                    }),
                  ],
                  [
                    t("cc.studio.margin"),
                    pct(study.baseMarginPct),
                    pct(study.simMarginPct),
                    `${study.simMarginPct - study.baseMarginPct >= 0 ? "+" : ""}${num(study.simMarginPct - study.baseMarginPct, 2)} pts`,
                  ],
                  [
                    t("cc.studio.incremental"),
                    "$0",
                    usd(study.incremental16WkCost),
                    t("cc.studio.timeToBenefit", {
                      value: study.timeToBenefit,
                    }),
                  ],
                ]}
              />
              {study.bridge && (
                <div className="rounded-lg border border-slate-200 p-3">
                  <h4 className="text-sm font-semibold">
                    {t("cc.studio.bridgeTitle")}
                  </h4>
                  <p className="mb-2 text-xs text-slate-500">
                    {t("cc.studio.bridgeNote", {
                      queue: study.bridge.queueName,
                      week: study.bridge.weekStart,
                      basis: study.bridge.supplyBasis,
                    })}
                  </p>
                  <Table
                    headers={[
                      t("cc.studio.measure"),
                      t("cc.studio.noAction"),
                      t("cc.studio.scenario"),
                    ]}
                    rows={study.bridge.rows.map(([key, before, after]) => [
                      t(`cc.studio.bridgeRows.${key as "incoming"}`),
                      t(`cc.studio.bridgeUnits.${unitFor(key)}`, {
                        value: num(
                          before,
                          key === "rate"
                            ? 2
                            : key === "required" || key === "available"
                              ? 2
                              : 0,
                        ),
                      }),
                      t(`cc.studio.bridgeUnits.${unitFor(key)}`, {
                        value: num(
                          after,
                          key === "rate"
                            ? 2
                            : key === "required" || key === "available"
                              ? 2
                              : 0,
                        ),
                      }),
                    ])}
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    {`${study.bridge.formulaBefore}. ${t("cc.studio.scenario")}: ${study.bridge.formulaAfter}.`}
                  </p>
                </div>
              )}
              <details className="rounded-lg border border-slate-200 p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  {t("cc.studio.economicsTitle")}
                </summary>
                <p className="my-2 text-xs text-slate-500">
                  {t("cc.studio.economicsNote", {
                    basis: study.scenario.transferCostBasis,
                  })}
                </p>
                {[
                  ...study.economics.accounts,
                  {
                    account: "portfolio",
                    name: t("cc.studio.consolidated"),
                    ...study.economics.portfolio,
                  },
                ].map((row) => (
                  <div key={row.account} className="mt-3">
                    <h4 className="mb-1 text-xs font-semibold">{row.name}</h4>
                    <Table
                      headers={[
                        t("cc.studio.measure"),
                        t("cc.studio.noActionForecast"),
                        t("cc.studio.interventionScenario"),
                      ]}
                      rows={[
                        ...economicsRows.map((key) => [
                          t(`cc.studio.econ.${key}`),
                          usd(Number(row.baseline[key] ?? 0)),
                          usd(Number(row.scenario[key] ?? 0)),
                        ]),
                        [
                          t("cc.studio.econ.margin"),
                          pct(row.baseline.margin as number | null),
                          pct(row.scenario.margin as number | null),
                        ],
                        [
                          t("cc.studio.econ.change"),
                          "—",
                          usd(row.incrementalContribution),
                        ],
                      ]}
                    />
                  </div>
                ))}
                <Notice>{t("cc.studio.executedUnavailable")}</Notice>
              </details>
              {change.error && <Notice error>{change.error.message}</Notice>}
              {change.isSuccess && <Notice>{t("cc.studio.recorded")}</Notice>}
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled={
                    !study.eligible ||
                    active.status === "approved" ||
                    change.isPending
                  }
                  onClick={() => record("APPROVED")}
                >
                  {t("cc.studio.approve")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={change.isPending}
                  onClick={() => record("SAVED")}
                >
                  {t("cc.studio.defer")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={change.isPending}
                  onClick={() => record("REJECTED")}
                >
                  {t("cc.studio.reject")}
                </Button>
              </div>
              <p className="text-xs text-slate-500">{t("cc.studio.footer")}</p>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}

function unitFor(key: string) {
  return key === "rate"
    ? "rate"
    : key === "required" || key === "available"
      ? "hours"
      : "units";
}
