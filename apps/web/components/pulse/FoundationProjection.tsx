"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useTRPC } from "@/trpc/client";
import { Field, Notice, Panel, Table, selectClass, usePulseText } from "./ui";

type Scope = {
  organizationId: string;
  accountId: string;
  portfolio?: boolean;
};

export function useFoundation(
  scope: Scope,
  filters: { period?: string; person?: string } = {},
) {
  const trpc = useTRPC();
  return useQuery(
    trpc.pulse.workspace.foundation.queryOptions({
      organizationId: scope.organizationId,
      accountId: scope.accountId,
      portfolio: !!scope.portfolio,
      ...filters,
    }),
  );
}

/** Prototype "Data foundation": observed effort, source trail and posted scope. */
export function FoundationProjection(scope: Scope) {
  const t = useTranslations("pulse"),
    locale = useLocale();
  const [filters, setFilters] = useState<{ period?: string; person?: string }>(
    {},
  );
  const q = useFoundation(scope, filters);
  const n = (value: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
  if (q.error) return <Notice error>{q.error.message}</Notice>;
  if (!q.data) return null;
  const d = q.data;
  return (
    <>
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
        {t("foundation.eyebrow")}
      </p>
      <p className="text-sm text-[#52675f]">
        {t("foundation.subtitle", { version: d.version })}
      </p>
      <Panel title={t("foundation.effortTitle")}>
        <div className="max-w-xs">
          <Field label={t("foundation.period")}>
            <select
              className={selectClass}
              value={d.period}
              onChange={(event) =>
                setFilters({ ...filters, period: event.target.value })
              }
            >
              {d.periods.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <p className="my-3 text-xs text-[#52675f]">
          {t("foundation.identityNote")}
        </p>
        <Table
          headers={[
            t("foundation.account"),
            t("foundation.contributors"),
            t("foundation.workedFte"),
            t("foundation.productionFte"),
            t("foundation.workedHours"),
            t("foundation.leaveHours"),
          ]}
          rows={d.accounts.map((row) => [
            row.name,
            n(row.productionPeople),
            n(row.workedFte),
            n(row.productionFte),
            n(row.workedMinutes / 60),
            n(row.leaveMinutes / 60),
          ])}
        />
        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
          {t("foundation.totals", {
            people: n(d.summary.workedPeople),
            hours: n(d.summary.workedMinutes / 60),
            sources: n(d.summary.sources),
          })}
        </p>
      </Panel>
      <Panel title={t("foundation.evidenceTitle")}>
        <div className="max-w-md">
          <Field label={t("foundation.person")}>
            <select
              className={selectClass}
              value={d.person}
              onChange={(event) =>
                setFilters({ ...filters, person: event.target.value })
              }
            >
              <option value="all">{t("foundation.allPeople")}</option>
              {d.people.map((person) => (
                <option key={person.id} value={person.id}>
                  {`${person.name} · ${person.id}`}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="mt-3">
          <Table
            headers={[
              t("foundation.personCol"),
              t("foundation.activity"),
              t("foundation.minutes"),
              t("foundation.granularity"),
              t("foundation.sourceRef"),
            ]}
            rows={d.evidence.map((row) => [
              row.person,
              row.activity,
              n(row.minutes),
              row.granularity,
              row.id,
            ])}
          />
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {t("foundation.showing", {
            shown: d.evidence.length,
            total: d.matching,
          })}
        </p>
      </Panel>
      <Panel
        title={t("foundation.postedTitle")}
        description={t("foundation.postedBody")}
      >
        <Table
          headers={[
            t("foundation.engagementLine"),
            t("foundation.posted"),
            t("foundation.entitlement"),
            t("foundation.billingUnit"),
          ]}
          rows={d.invoices.map((row) => [
            `${row.engagement} / ${row.sourceId}`,
            `$${n(row.amount)}`,
            `$${n(row.entitlement)}`,
            row.quantityUnit,
          ])}
        />
        <dl className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
          <div className="flex justify-between gap-4 px-3 py-2">
            <dt>{t("foundation.totalPosted")}</dt>
            <dd className="font-semibold">
              {`$${n(d.invoices.reduce((sum, row) => sum + row.amount, 0))}`}
            </dd>
          </div>
          <div className="flex justify-between gap-4 px-3 py-2">
            <dt>{t("foundation.costPools")}</dt>
            <dd className="font-semibold">{`$${n(d.costs)}`}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-slate-500">
          {t("foundation.postedNote")}
        </p>
      </Panel>
      <Panel title={t("reconciliationGaps")}>
        <div className="space-y-2">
          {d.gaps.map((gap, index) => (
            <Notice key={index}>
              <strong>{gap.account}</strong>
              {` · ${gap.detail}`}
            </Notice>
          ))}
        </div>
      </Panel>
    </>
  );
}
