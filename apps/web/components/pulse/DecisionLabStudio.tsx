"use client";

import type React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useState } from "react";
import { evaluateLab, type LabScenario } from "@/lib/pulse/decision-lab";
import { useTRPC } from "@/trpc/client";
import { Button, Field, Input, Notice, Panel, Table, selectClass } from "./ui";
import { useFrontlineText } from "./FrontlineActions";

type Scope = {
  organizationId: string;
  accountId: string;
  operatingDate: string;
  fallback?: React.ReactNode;
};

const presets = {
  redeploy: { staff: 2, overtime: 0 },
  overtime: { staff: 0, overtime: 2 },
  combined: { staff: 2, overtime: 1 },
} as const;

export function DecisionLabStudio({
  organizationId,
  accountId,
  operatingDate,
  fallback,
}: Scope) {
  const t = useFrontlineText(),
    trpc = useTRPC(),
    cache = useQueryClient(),
    locale = useLocale();
  const scope = { organizationId, accountId };
  const data = useQuery(trpc.pulse.workspace.lab.queryOptions(scope)).data;
  const change = useMutation(
    trpc.pulse.frontline.change.mutationOptions({
      onSuccess: () =>
        cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() }),
    }),
  );
  const [scenario, setScenario] = useState<LabScenario>({
    donor: "eligible",
    staff: 2,
    overtime: 1,
  });
  const number = (value: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
  const money = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  const pct = (value: number) => `${value.toFixed(1)}%`;
  if (data === null) return <>{fallback}</>;
  if (!data) return null;
  const q = evaluateLab(data.params, data.base, data.approvals, scenario);
  const b = q.baseline,
    v = q.result;
  const reason = (key: typeof q.reason) =>
    key === "pool"
      ? t("lab.reasons.pool", { count: q.remaining })
      : key
        ? t(`lab.reasons.${key}`)
        : "";
  const record = (decision: "APPROVED" | "REJECTED" | "SAVED") =>
    change.mutate({
      ...scope,
      operatingDate,
      requestId: crypto.randomUUID(),
      action: "recordSimulation",
      decision,
      payload: JSON.stringify({
        program: "service",
        candidate: "service",
        hours: scenario.overtime,
        label: t("lab.label", {
          staff: scenario.staff,
          overtime: scenario.overtime,
        }),
        summary: t("lab.support", {
          capacity: number(v.capacity - b.capacity),
          cost: money(q.incrementalCost),
        }),
        capacityUnits: 0,
        cost: q.incrementalCost,
        staff: scenario.staff,
        overtime: scenario.overtime,
        donor: scenario.donor,
        gap: v.gap,
      }),
    });
  const row = (label: string, value: string) => (
    <div key={label} className="flex justify-between gap-4 px-3 py-2">
      <dt>{label}</dt>
      <dd className="text-right font-semibold">{value}</dd>
    </div>
  );
  const pod = data.key === "meridian" ? t("lab.pod") : "";
  return (
    <div className="space-y-5 pb-12">
      <header>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
          {t("lab.eyebrow")}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {t("lab.title")}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t("lab.subtitle")}</p>
      </header>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel
          eyebrow={t("lab.contextEyebrow")}
          title={`${data.params.name} · ${data.params.process}`}
          description={t("lab.contextBody", {
            queue: data.params.queue.toLowerCase(),
            pod,
          })}
        >
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
            {row(
              t("lab.workload"),
              t("qualityIntel.units", { units: number(b.demand) }),
            )}
            {row(
              t("lab.capacity"),
              t("qualityIntel.units", { units: number(b.capacity) }),
            )}
            {row(
              t("lab.gap"),
              t("qualityIntel.units", { units: number(b.gap) }),
            )}
            {row(
              t("lab.donorPool"),
              t("lab.people", { count: data.params.donorPool }),
            )}
          </dl>
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-950">
            {t("lab.proxy")}
          </p>
          <p className="mb-2 mt-5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
            {t("lab.workbench")}
          </p>
          <div className="grid gap-3">
            <Field label={t("lab.donor")}>
              <select
                className={selectClass}
                value={scenario.donor}
                onChange={(event) =>
                  setScenario({
                    ...scenario,
                    donor: event.target.value as LabScenario["donor"],
                  })
                }
              >
                <option value="eligible">{t("lab.eligibleDonor")}</option>
                <option value="restricted">{t("lab.restrictedDonor")}</option>
              </select>
            </Field>
            <p className="text-xs text-slate-500">{t("lab.policy")}</p>
            <Field label={t("lab.staff", { count: scenario.staff })}>
              <Input
                type="number"
                min={0}
                max={8}
                value={scenario.staff}
                onChange={(event) =>
                  setScenario({
                    ...scenario,
                    staff: Number(event.target.value),
                  })
                }
              />
            </Field>
            <Field label={t("lab.overtime", { hours: scenario.overtime })}>
              <Input
                type="number"
                min={0}
                max={5}
                value={scenario.overtime}
                onChange={(event) =>
                  setScenario({
                    ...scenario,
                    overtime: Number(event.target.value),
                  })
                }
              />
            </Field>
          </div>
          <div className="mt-3">
            <Notice error={!q.eligible}>
              {q.eligible ? t("lab.eligible") : reason(q.reason)}
            </Notice>
          </div>
          {change.error && <Notice error>{change.error.message}</Notice>}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={change.isPending}
              onClick={() => record("SAVED")}
            >
              {t("lab.save")}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={change.isPending}
              onClick={() => record("REJECTED")}
            >
              {t("lab.reject")}
            </Button>
            <Button
              type="button"
              disabled={!q.eligible || change.isPending}
              onClick={() => record("APPROVED")}
            >
              {t("lab.approve")}
            </Button>
          </div>
        </Panel>
        <div className="space-y-5">
          <Panel
            eyebrow={t("lab.impactEyebrow")}
            title={t("lab.impactTitle")}
            description={t("lab.impactBody")}
          >
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {(
                [
                  ["baselineGap", number(b.gap)],
                  ["scenarioGap", number(v.gap)],
                  ["added", `+${number(v.capacity - b.capacity)}`],
                  ["cost", money(q.incrementalCost)],
                ] as const
              ).map(([key, value]) => (
                <div key={key} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">{t(`lab.${key}`)}</p>
                  <p className="mt-1 text-xl font-semibold">{value}</p>
                </div>
              ))}
            </div>
            <dl className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
              {row(
                t("lab.exposure"),
                `${pct(b.exposure)} → ${pct(v.exposure)}`,
              )}
              {row(t("lab.margin"), `${pct(b.margin)} → ${pct(v.margin)}`)}
              {row(t("lab.quality"), t("lab.notModeled"))}
              {row(
                t("lab.donorImpact"),
                t("lab.donorValue", {
                  remaining: number(q.donor.remainingCapacity),
                  protected: number(q.donor.protectedDemand),
                }),
              )}
            </dl>
            <p className="mt-3 text-xs text-slate-600">
              {t("lab.donorEvidence", {
                people: q.donor.headcount,
                protected: number(q.donor.protectedDemand),
                remaining: number(q.donor.remainingCapacity),
              })}
            </p>
            <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs">
              <strong>
                {q.eligible ? t("lab.supportTitle") : t("lab.restrictionTitle")}
              </strong>
              <p className="mt-1">
                {q.eligible
                  ? t("lab.support", {
                      capacity: number(v.capacity - b.capacity),
                      cost: money(q.incrementalCost),
                    })
                  : reason(q.reason)}
              </p>
            </div>
          </Panel>
          <Panel
            title={t("lab.optionsTitle")}
            description={t("lab.optionsBody")}
          >
            <Table
              headers={[
                t("lab.option"),
                t("lab.projectedGap"),
                t("lab.addedCost"),
                t("lab.eligibility"),
                "",
              ]}
              rows={(Object.keys(presets) as (keyof typeof presets)[]).map(
                (key) => {
                  const option = evaluateLab(
                    data.params,
                    data.base,
                    data.approvals,
                    {
                      donor: "eligible",
                      ...presets[key],
                    },
                  );
                  return [
                    t(`lab.options.${key}`),
                    t("qualityIntel.units", {
                      units: number(option.result.gap),
                    }),
                    money(option.incrementalCost),
                    option.eligible
                      ? t("lab.eligibleShort")
                      : reason(option.reason),
                    <Button
                      key={key}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!option.eligible}
                      onClick={() =>
                        setScenario({ donor: "eligible", ...presets[key] })
                      }
                    >
                      {t("lab.useOption")}
                    </Button>,
                  ];
                },
              )}
            />
            <p className="mt-3 text-xs text-slate-500">
              {t("lab.optionsNote")}
            </p>
          </Panel>
          <Panel title={t("lab.savedTitle")}>
            {data.saved.length ? (
              <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
                {data.saved.map((saved, index) =>
                  row(
                    `${t("lab.savedRow", { staff: saved.staff, overtime: saved.overtime })} · ${index + 1}`,
                    t("lab.savedValue", {
                      gap: number(saved.gap),
                      cost: money(saved.cost),
                    }),
                  ),
                )}
              </dl>
            ) : (
              <p className="text-xs text-slate-600">{t("lab.savedEmpty")}</p>
            )}
          </Panel>
        </div>
      </div>
      <p className="text-xs text-slate-500">{t("lab.footer")}</p>
    </div>
  );
}
