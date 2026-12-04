"use client";

import type React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useState } from "react";
import type { QualitySample } from "@/lib/pulse/prototype-views";
import { useTRPC } from "@/trpc/client";
import { PageLink } from "./PageLink";
import {
  Button,
  Field,
  Notice,
  Panel,
  Stat,
  StatGrid,
  Table,
  selectClass,
} from "./ui";
import { useFrontlineText } from "./FrontlineActions";

/** Primary finding labels per account (prototype quality fixtures). */
const findings: Record<string, [string, string][]> = {
  meridian: [
    ["denial", "Denial reason mismatch"],
    ["filing", "Filing window unchecked"],
    ["note", "Incomplete follow-up note"],
  ],
  sterling: [
    ["coverage", "Coverage date mismatch"],
    ["benefit", "Benefit verification missing"],
    ["reference", "Payer reference missing"],
  ],
  northstar: [
    ["match", "Purchase order mismatch"],
    ["duplicate", "Duplicate invoice check missed"],
    ["coding", "Expense coding discrepancy"],
  ],
  summit: [
    ["allocation", "Receipt applied to wrong invoice"],
    ["unapplied", "Unapplied cash not routed"],
    ["memo", "Remittance note incomplete"],
  ],
  atlas: [
    ["effective", "Endorsement effective date mismatch"],
    ["limit", "Coverage limit mismatch"],
    ["notice", "Confirmation note incomplete"],
  ],
  beacon: [
    ["loss", "Loss date mismatch"],
    ["route", "Claim routed to wrong queue"],
    ["contact", "Contact preference missing"],
  ],
};
const actions = ["coaching", "sop", "audits"] as const;
const owners = ["qualityLead", "operationsManager", "trainingLead"] as const;

type Scope = {
  organizationId: string;
  accountId: string;
  operatingDate: string;
  fallback?: React.ReactNode;
};

export function QualityIntelligence({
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
  const data = useQuery(trpc.pulse.workspace.quality.queryOptions(scope)).data;
  const change = useMutation(
    trpc.pulse.frontline.change.mutationOptions({
      onSuccess: () =>
        cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() }),
    }),
  );
  const [cohort, setCohort] = useState("all");
  const [category, setCategory] = useState("all");
  const [action, setAction] = useState<(typeof actions)[number]>("coaching");
  const [owner, setOwner] = useState<(typeof owners)[number]>("qualityLead");
  const number = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(
      value,
    );
  const pct = (value: number) => `${value.toFixed(1)}%`;
  const usd = (value: number) => `$${number(Math.abs(value))}`;
  if (data === null) return <>{fallback}</>;
  if (!data) return null;
  const labels = new Map(findings[data.key] ?? []);
  const inCohort = (rows: QualitySample[]) =>
    rows.filter((row) => cohort === "all" || row.cohort === cohort);
  const matches = (row: QualitySample) =>
    row.category !== null && (category === "all" || row.category === category);
  const compare = (rows: QualitySample[]) => {
    const defects = rows.filter(matches).length;
    return `${defects} / ${rows.length} · ${rows.length ? pct((defects * 100) / rows.length) : "—"}`;
  };
  const latest = data.samples.current,
    previous = data.samples.prior;
  const now = inCohort(latest),
    before = inCohort(previous);
  const matching = now.filter(matches);
  const scopeLabel =
    cohort === "all"
      ? t("qualityIntel.allComplexity")
      : t(`qualityIntel.cohort.${cohort}`);
  const rows: [string, QualitySample[], QualitySample[]][] = [
    [scopeLabel, before, now],
    ...(cohort === "all"
      ? (["standard", "complex"] as const).map(
          (key) =>
            [
              t(`qualityIntel.cohortWork.${key}`),
              before.filter((row) => row.cohort === key),
              now.filter((row) => row.cohort === key),
            ] as [string, QualitySample[], QualitySample[]],
        )
      : []),
    ...(["v2", "v3"] as const).map(
      (version) =>
        [
          `SOP ${version}`,
          before.filter((row) => row.sopVersion === version),
          now.filter((row) => row.sopVersion === version),
        ] as [string, QualitySample[], QualitySample[]],
    ),
  ];
  const employees = new Set(latest.map((row) => row.employeeId)).size;
  const option = data.options[action]!;
  const decide = (decision: "APPROVED" | "REJECTED") =>
    change.mutate({
      ...scope,
      operatingDate,
      requestId: crypto.randomUUID(),
      action: "recordSimulation",
      decision,
      payload: JSON.stringify({
        program: "quality",
        candidate: action,
        hours: 0,
        label: option.option.label,
        summary: t(`qualityIntel.owners.${owner}`),
        capacityUnits: 0,
        cost: option.option.cost,
      }),
    });
  const line = (label: string, value: string) => (
    <div key={label} className="flex justify-between gap-4 px-3 py-2">
      <dt>{label}</dt>
      <dd className="text-right font-semibold">{value}</dd>
    </div>
  );
  return (
    <div className="space-y-5 pb-12">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
            {t("qualityIntel.eyebrow", { account: data.accountName })}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t("qualityIntel.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t("qualityIntel.subtitle")}
          </p>
        </div>
      </header>
      <StatGrid>
        <Stat
          label={t("qualityIntel.observed")}
          value={pct((data.defects * 100) / data.audited)}
          note={t("qualityIntel.observedNote", {
            defects: data.defects,
            audited: data.audited,
          })}
        />
        <Stat
          label={t("qualityIntel.audits")}
          value={number(data.audited)}
          note={t("qualityIntel.auditsNote")}
        />
        <Stat
          label={t("qualityIntel.projected")}
          value={pct(data.current.projectedDefectRate)}
          note={t("qualityIntel.projectedNote", { rate: pct(data.defectRate) })}
        />
        <Stat
          label={t("qualityIntel.rework")}
          value={number(data.current.reworkUnits)}
          note={t("qualityIntel.reworkNote")}
        />
      </StatGrid>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel
          eyebrow={t("qualityIntel.samplingEyebrow")}
          title={t("qualityIntel.samplingTitle")}
        >
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
            {line(
              t("qualityIntel.transactionCoverage"),
              t("qualityIntel.coverageValue", {
                sampled: number(latest.length),
                eligible: number(data.eligible.current),
                rate: pct((latest.length * 100) / data.eligible.current),
              }),
            )}
            {line(
              t("qualityIntel.rosterCoverage"),
              t("qualityIntel.rosterValue", {
                covered: employees,
                headcount: data.headcount,
                rate: pct((employees * 100) / data.headcount),
              }),
            )}
            {line(
              t("qualityIntel.inflationGuard"),
              t("qualityIntel.inflationValue"),
            )}
            {line(
              t("qualityIntel.disputeLoop"),
              t("qualityIntel.disputeValue"),
            )}
          </dl>
          <p className="mt-3 text-xs text-slate-600">
            {t("qualityIntel.samplingBody")}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {t("qualityIntel.samplingNote")}
          </p>
        </Panel>
        <Panel
          eyebrow={t("qualityIntel.reworkEyebrow")}
          title={t("qualityIntel.reworkTitle")}
        >
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
            {line(
              t("qualityIntel.reworkDemand"),
              t("qualityIntel.units", {
                units: number(data.current.reworkUnits),
              }),
            )}
            {line(
              t("qualityIntel.reworkCost"),
              `$${number(data.current.reworkCost)} / $${number(data.current.qualityCost)}`,
            )}
            {line(
              t("qualityIntel.gap"),
              t("qualityIntel.units", { units: number(data.current.gap) }),
            )}
            {line(
              t("qualityIntel.attributable"),
              t("qualityIntel.units", {
                units: number(data.current.gap - data.withoutReworkGap),
              }),
            )}
          </dl>
          <p className="mt-3 text-xs text-slate-500">
            {t("qualityIntel.reworkFootnote")}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <PageLink page="forecast">
              {t("qualityIntel.reviewForecast")}
            </PageLink>
            <PageLink page="portfolio-economics">
              {t("qualityIntel.viewEconomics")}
            </PageLink>
          </div>
        </Panel>
      </div>
      <Panel
        eyebrow={t("qualityIntel.investigationEyebrow")}
        title={t("qualityIntel.investigationTitle")}
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <Field label={t("qualityIntel.complexity")}>
            <select
              className={selectClass}
              value={cohort}
              onChange={(event) => setCohort(event.target.value)}
            >
              <option value="all">{t("qualityIntel.allComplexity")}</option>
              <option value="standard">
                {t("qualityIntel.cohort.standard")}
              </option>
              <option value="complex">
                {t("qualityIntel.cohort.complex")}
              </option>
            </select>
          </Field>
          <Field label={t("qualityIntel.primaryDefect")}>
            <select
              className={selectClass}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="all">{t("qualityIntel.allCategories")}</option>
              {[...labels].map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <h3 className="mb-2 text-sm font-semibold">
          {`${category === "all" ? t("qualityIntel.anyDefect") : labels.get(category)} · ${scopeLabel}`}
        </h3>
        <Table
          headers={[
            t("qualityIntel.sample"),
            t("qualityIntel.previous"),
            t("qualityIntel.latest"),
          ]}
          rows={rows.map(([label, prior, current]) => [
            label,
            compare(prior),
            compare(current),
          ])}
        />
        <p className="mt-3 text-xs text-slate-600">
          {t("qualityIntel.cellNote")}
        </p>
        <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-950">
          {t("qualityIntel.association")}
        </p>
        <p className="mt-3 text-xs">
          <strong>{t("qualityIntel.severityLine")}</strong>{" "}
          {(["High", "Moderate", "Low"] as const)
            .map(
              (level) =>
                `${t(`qualityIntel.severity.${level}`)}: ${matching.filter((row) => row.severity === level).length}`,
            )
            .join(" · ")}
        </p>
        <details className="mt-3 text-xs">
          <summary className="cursor-pointer text-teal-800">
            {t("qualityIntel.inspect", { count: matching.length })}
          </summary>
          <div className="mt-2">
            {matching.length ? (
              <Table
                headers={[
                  t("qualityIntel.auditTransaction"),
                  t("qualityIntel.cohortSop"),
                  t("qualityIntel.findingSeverity"),
                  t("qualityIntel.checklist"),
                ]}
                rows={matching.map((row) => [
                  `${row.sourceId} · ${row.transactionId}`,
                  `${row.workType} · ${t(`qualityIntel.cohort.${row.cohort}`)} · SOP ${row.sopVersion}`,
                  `${labels.get(row.category ?? "") ?? row.category} · ${row.severity}`,
                  row.evidence,
                ])}
              />
            ) : (
              <p className="text-slate-600">{t("qualityIntel.noMatches")}</p>
            )}
          </div>
        </details>
        <p className="mt-3 text-xs text-slate-500">
          {t("qualityIntel.filterNote")}
        </p>
      </Panel>
      <Panel
        eyebrow={t("qualityIntel.recoveryEyebrow")}
        title={t("qualityIntel.recoveryTitle")}
        description={t("qualityIntel.recoveryBody")}
      >
        <div className="grid items-start gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <Field label={t("qualityIntel.intervention")}>
              <select
                className={selectClass}
                value={action}
                onChange={(event) =>
                  setAction(event.target.value as (typeof actions)[number])
                }
              >
                {actions.map((key) => (
                  <option key={key} value={key}>
                    {t(`qualityIntel.actions.${key}`)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("qualityIntel.owner")}>
              <select
                className={selectClass}
                value={owner}
                onChange={(event) =>
                  setOwner(event.target.value as (typeof owners)[number])
                }
              >
                {owners.map((key) => (
                  <option key={key} value={key}>
                    {t(`qualityIntel.owners.${key}`)}
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={change.isPending}
                onClick={() => decide("REJECTED")}
              >
                {t("qualityIntel.reject")}
              </Button>
              <Button
                type="button"
                disabled={!option.eligible || change.isPending}
                onClick={() => decide("APPROVED")}
              >
                {t("qualityIntel.approve")}
              </Button>
            </div>
            {change.error && <Notice error>{change.error.message}</Notice>}
          </div>
          <div>
            {!option.eligible && <Notice>{t("qualityIntel.duplicate")}</Notice>}
            <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
              {line(
                t("qualityIntel.change"),
                t("qualityIntel.points", { value: option.option.reduction }),
              )}
              {line(
                t("qualityIntel.modeledRate"),
                `${pct(data.current.projectedDefectRate)} → ${pct(option.result.projectedDefectRate)}`,
              )}
              {line(
                t("qualityIntel.modeledRework"),
                t("qualityIntel.units", {
                  units: `${number(data.current.reworkUnits)} → ${number(option.result.reworkUnits)}`,
                }),
              )}
              {line(t("qualityIntel.cost"), usd(option.option.cost))}
              {line(
                t("qualityIntel.netCost"),
                `${option.incrementalCost < 0 ? "−" : ""}${usd(option.incrementalCost)}`,
              )}
              {line(t("qualityIntel.auditStatus"), t("qualityIntel.verified"))}
            </dl>
          </div>
        </div>
      </Panel>
    </div>
  );
}
