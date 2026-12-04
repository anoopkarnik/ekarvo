"use client";

import type React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useState } from "react";
import {
  modelRedesign,
  redesignDefaults,
  redesignProfiles,
  type RedesignInputs,
} from "@/lib/pulse/redesign";
import { useTRPC } from "@/trpc/client";
import {
  Button,
  Field,
  Input,
  Notice,
  Panel,
  Stat,
  StatGrid,
  Table,
  selectClass,
  usePulseText,
} from "./ui";
import { useFrontlineText } from "./FrontlineActions";

type Scope = {
  organizationId: string;
  accountId: string;
  operatingDate: string;
  fallback?: React.ReactNode;
};

const naturalId = (value: string) => {
  const match = /^[a-z]+(\d+)$/i.exec(value);
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
};

export function WorkRedesignStudio({
  organizationId,
  accountId,
  operatingDate,
  fallback,
}: Scope) {
  const t = useFrontlineText(),
    pulse = usePulseText(),
    trpc = useTRPC(),
    cache = useQueryClient(),
    locale = useLocale();
  const scope = { organizationId, accountId };
  const data = useQuery(trpc.pulse.workspace.redesign.queryOptions(scope)).data;
  const automation = useQuery(
    trpc.pulse.workspace.automation.queryOptions(scope),
  ).data;
  const refresh = () =>
    cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
  const change = useMutation(
    trpc.pulse.frontline.change.mutationOptions({ onSuccess: refresh }),
  );
  const save = useMutation(
    trpc.pulse.workspace.saveAutomation.mutationOptions({ onSuccess: refresh }),
  );
  const review = useMutation(
    trpc.pulse.workspace.reviewAutomation.mutationOptions({
      onSuccess: refresh,
    }),
  );
  const [inputs, setInputs] = useState<RedesignInputs>(redesignDefaults);
  const [queueId, setQueueId] = useState<string>();
  const [rate, setRate] = useState<string>();
  const [reviewMinutes, setReview] = useState("1");
  const [cost, setCost] = useState("0.2");
  const number = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(
      value,
    );
  const usd = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  if (data === null) return <>{fallback}</>;
  if (!data) return null;
  const profile = redesignProfiles[data.key];
  if (!profile) return <>{fallback}</>;
  const model = modelRedesign(profile, data.basis, inputs);
  const { flow, costs, basis } = model;
  const podNote = basis.label ? ` (${basis.label})` : "";
  const decide = (decision: "APPROVED" | "REJECTED") =>
    change.mutate({
      ...scope,
      operatingDate,
      requestId: crypto.randomUUID(),
      action: "recordSimulation",
      decision,
      payload: JSON.stringify({
        program: "pilot",
        candidate: inputs.candidate,
        hours: Math.max(0, Math.round(costs.releasedHours * 100) / 100),
        label: model.label,
        summary: model.reason ?? "",
        capacityUnits: model.capacityUnits,
        cost: costs.pilotCost,
      }),
    });
  const queues = (automation?.queues ?? [])
    .filter((queue) => queue.reference)
    .sort(
      (a, b) =>
        naturalId(a.externalId) - naturalId(b.externalId) ||
        a.name.localeCompare(b.name),
    );
  const queue = queues.find((row) => row.id === queueId) ?? queues[0];
  const units = queue?.reference?.weeklyInflow ?? 0;
  const standard = queue?.reference?.rate ?? 0;
  const proposalRate = Number(rate ?? standard);
  const reviewValue = Number(reviewMinutes);
  const costValue = Number(cost);
  const valid =
    queue &&
    standard > 0 &&
    Number.isFinite(proposalRate) &&
    proposalRate > 0 &&
    proposalRate <= 10000 &&
    Number.isFinite(reviewValue) &&
    reviewValue >= 0 &&
    reviewValue <= 60 &&
    Number.isFinite(costValue) &&
    costValue >= 0 &&
    costValue <= 1000;
  const before = standard ? units / standard : 0;
  const after = valid ? units / proposalRate + (units * reviewValue) / 60 : 0;
  const reasons: Record<string, string> = {
    invalid: t("redesign.invalid"),
    humanOnly: t("redesign.humanOnly"),
    noAttempts: t("redesign.noAttempts"),
    noBenefit: t("redesign.noBenefit"),
  };
  const summary = model.reason
    ? reasons[model.reason]
    : t("redesign.summary", {
        queue: basis.queue,
        attempted: flow.attempted,
        handback: flow.handback,
        team: basis.team,
        hours: number(costs.releasedHours, 1),
        cost: usd(costs.pilotCost),
      });
  const row = (label: string, value: string) => (
    <div key={label} className="flex justify-between gap-4 px-3 py-2">
      <dt>{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
  return (
    <div className="space-y-5 pb-12">
      <header>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
          {t("redesign.eyebrow", { account: data.accountName })}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {t("redesign.title")}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t("redesign.subtitle", { pod: podNote })}
        </p>
      </header>
      <StatGrid>
        <Stat
          label={t("redesign.incoming")}
          value={number(basis.volume)}
          note={t("redesign.incomingNote", { queue: basis.queue })}
        />
        <Stat
          label={t("redesign.attempts")}
          value={number(flow.attempted)}
          note={t("redesign.attemptsNote", { count: number(flow.suitable) })}
        />
        <Stat
          label={t("redesign.exceptions")}
          value={number(flow.handback)}
          note={t("redesign.exceptionsNote")}
        />
        <Stat
          label={t("redesign.released")}
          value={`${number(costs.releasedHours, 1)} h`}
          note={t("redesign.releasedNote")}
        />
      </StatGrid>
      <Panel
        eyebrow={t("redesign.discoverEyebrow")}
        title={t("redesign.discoverTitle")}
        description={t("redesign.discoverBody", {
          account: data.accountName,
          queue: basis.queue,
          pod: podNote,
        })}
      >
        <Table
          headers={[
            t("redesign.step"),
            t("redesign.route"),
            t("redesign.share"),
            t("redesign.effort"),
          ]}
          rows={Object.values(model.candidates).map((candidate) => [
            candidate.task,
            candidate.route,
            `${candidate.share}%`,
            candidate.minutes
              ? t("redesign.minutes", { minutes: candidate.minutes })
              : t("redesign.reserved"),
          ])}
        />
      </Panel>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel
          eyebrow={t("redesign.designEyebrow")}
          title={t("redesign.designTitle")}
        >
          <div className="grid gap-3">
            <Field label={t("redesign.task")}>
              <select
                className={selectClass}
                value={inputs.candidate}
                onChange={(event) =>
                  setInputs({
                    ...inputs,
                    candidate: event.target
                      .value as RedesignInputs["candidate"],
                  })
                }
              >
                {Object.entries(model.candidates).map(([key, candidate]) => (
                  <option key={key} value={key}>
                    {candidate.task}
                  </option>
                ))}
              </select>
            </Field>
            {(
              [
                ["coverage", 1, 100, 1],
                ["exception", 0, 100, 1],
                ["reviewMinutes", 0.5, 5, 0.1],
              ] as const
            ).map(([key, min, max, step]) => (
              <Field key={key} label={t(`redesign.${key}`)}>
                <Input
                  type="number"
                  min={min}
                  max={max}
                  step={step}
                  value={inputs[key]}
                  onChange={(event) =>
                    setInputs({ ...inputs, [key]: Number(event.target.value) })
                  }
                />
              </Field>
            ))}
          </div>
          <dl className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
            {row(
              t("redesign.stay"),
              t("redesign.cases", { count: number(flow.retained) }),
            )}
            {row(
              t("redesign.assisted"),
              t("redesign.cases", { count: number(flow.success) }),
            )}
            {row(
              t("redesign.handback"),
              t("redesign.cases", { count: number(flow.handback) }),
            )}
          </dl>
          <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
            {t("redesign.exceptionRoute", {
              exception: profile.exception,
              team: basis.team,
            })}
          </p>
        </Panel>
        <Panel
          eyebrow={t("redesign.compareEyebrow")}
          title={t("redesign.compareTitle")}
          description={t("redesign.compareBody")}
        >
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
            {row(t("redesign.manual"), `${number(costs.baselineHours, 1)} h`)}
            {row(
              t("redesign.overheads"),
              [costs.reviewHours, costs.fallbackHours, costs.oversightHours]
                .map((value) => `${number(value, 1)} h`)
                .join(" / "),
            )}
            {row(t("redesign.spend"), usd(costs.pilotCost))}
            {row(
              t("redesign.economic"),
              `${usd(costs.before)} → ${usd(costs.after)}`,
            )}
            {row(t("redesign.value"), usd(costs.netValue))}
          </dl>
          <p className="mt-3 text-xs text-slate-600">
            {t("redesign.costNote", {
              rate: usd(basis.unitCost),
              runtime: model.candidate.runtime.toFixed(2),
              fixed: usd(model.candidate.fixed),
            })}
          </p>
          <div className="mt-3">
            <Notice error={!model.eligible}>{summary}</Notice>
          </div>
          {change.error && <Notice error>{change.error.message}</Notice>}
          {data.approvedPilot ? (
            <Notice>
              {t("redesign.approved", { label: data.approvedPilot })}
            </Notice>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={change.isPending}
                onClick={() => decide("REJECTED")}
              >
                {t("redesign.reject")}
              </Button>
              <Button
                type="button"
                disabled={!model.eligible || change.isPending}
                onClick={() => decide("APPROVED")}
              >
                {t("redesign.approve")}
              </Button>
            </div>
          )}
          <p className="mt-3 text-xs text-slate-500">
            {t("redesign.verification")}
          </p>
        </Panel>
      </div>
      {queue && (
        <Panel
          eyebrow={t("redesign.automationEyebrow")}
          title={t("redesign.automationTitle")}
          description={t("redesign.automationBody")}
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={t("queue")}>
              <select
                className={selectClass}
                value={queue.id}
                onChange={(event) => {
                  setQueueId(event.target.value);
                  setRate(undefined);
                }}
              >
                {queues.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("redesign.rate")}>
              <Input
                type="number"
                min={0.01}
                max={10000}
                step={0.1}
                value={rate ?? standard}
                onChange={(event) => setRate(event.target.value)}
              />
            </Field>
            <Field label={t("redesign.reviewPerUnit")}>
              <Input
                type="number"
                min={0}
                max={60}
                step={0.1}
                value={reviewMinutes}
                onChange={(event) => setReview(event.target.value)}
              />
            </Field>
            <Field label={t("redesign.runtime")}>
              <Input
                type="number"
                min={0}
                max={1000}
                step={0.01}
                value={cost}
                onChange={(event) => setCost(event.target.value)}
              />
            </Field>
          </div>
          {valid ? (
            <div className="mt-3">
              <Table
                headers={[
                  t("redesign.weekly"),
                  t("redesign.baseline"),
                  t("redesign.proposal"),
                ]}
                rows={[
                  [
                    t("redesign.processing"),
                    `${number(before, 2)} h`,
                    `${number(after, 2)} h`,
                  ],
                  [
                    t("redesign.fte"),
                    number(before / 40, 2),
                    number(after / 40, 2),
                  ],
                  [t("redesign.runtimeCost"), "$0", usd(units * costValue)],
                  [
                    t("redesign.hoursReleased"),
                    "—",
                    `${number(before - after, 2)} h`,
                  ],
                ]}
              />
            </div>
          ) : (
            <Notice error>{t("redesign.invalidProposal")}</Notice>
          )}
          <div className="mt-3">
            <Button
              type="button"
              disabled={!valid || save.isPending}
              onClick={() =>
                queue &&
                save.mutate({
                  ...scope,
                  name: t("redesign.proposalName", { queue: queue.name }),
                  queueId: queue.id,
                  taskStep: queue.name,
                  assumptions: {
                    weeklyUnits: Math.max(1, Math.round(units)),
                    baselineMinutes: 60 / standard,
                    coveragePct: 100,
                    handbackPct: 0,
                    reviewMinutes: reviewValue,
                    processingRate: proposalRate,
                    runtimeCost: costValue,
                    laborRate: basis.unitCost,
                  },
                })
              }
            >
              {pulse("saveAutomation")}
            </Button>
          </div>
          {(save.error || review.error) && (
            <Notice error>
              {save.error?.message ?? review.error?.message}
            </Notice>
          )}
          <p className="mt-3 text-xs text-slate-500">
            {t("redesign.automationNote")}
          </p>
          {automation && automation.studies.length > 0 && (
            <div className="mt-4">
              <h3 className="mb-2 text-sm font-semibold">
                {pulse("savedAutomation")}
              </h3>
              <Table
                headers={[
                  pulse("name"),
                  pulse("taskStep"),
                  pulse("status"),
                  pulse("actions"),
                ]}
                rows={automation.studies.map((study) => [
                  study.name,
                  study.taskStep,
                  pulse(study.status),
                  automation.canApprove && study.status === "PROPOSED" ? (
                    <div key={study.id} className="flex flex-wrap gap-2">
                      {(["APPROVED", "REJECTED"] as const).map((decision) => (
                        <Button
                          key={decision}
                          type="button"
                          variant="outline"
                          disabled={review.isPending}
                          onClick={() =>
                            review.mutate({
                              ...scope,
                              studyId: study.id,
                              version: study.version,
                              decision,
                            })
                          }
                        >
                          {pulse(
                            decision === "APPROVED" ? "approve" : "reject",
                          )}
                        </Button>
                      ))}
                    </div>
                  ) : null,
                ])}
              />
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
