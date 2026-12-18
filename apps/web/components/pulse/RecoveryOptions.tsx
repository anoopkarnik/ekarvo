"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { previewCoverage } from "@/lib/pulse/recovery-preview";
import { useTRPC } from "@/trpc/client";
import { Button, Field, Input, Notice, Panel, Table, usePulseText } from "./ui";

export function RecoveryOptions({
  organizationId,
  accountId,
  operatingDate,
}: {
  organizationId: string;
  accountId: string;
  operatingDate: string;
}) {
  const trpc = useTRPC();
  const pulse = usePulseText();
  const t = useTranslations("pulse.recovery");
  const locale = useLocale();
  const [start, setStart] = useState("0");
  const [end, setEnd] = useState("120");
  const [minimum, setMinimum] = useState("1");
  const board = useQuery(
    trpc.pulse.workspace.recovery.queryOptions({
      organizationId,
      accountId,
      operatingDate,
    }),
  );
  const data = board.data;
  const result =
    data && start !== "" && end !== "" && minimum !== ""
      ? previewCoverage(data, {
          from: Number(start),
          to: Number(end),
          minimumCoverage: Number(minimum),
        })
      : null;
  const format = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  });
  const names = new Map(data?.people.map((person) => [person.id, person]));
  const allocationUrl = new URLSearchParams({
    page: "whole-day-allocations",
    account: accountId,
    date: operatingDate,
  });
  return (
    <div className="space-y-5 pb-12">
      <header>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
          {pulse("pageHeaders.recovery-options.eyebrow")}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {pulse("pageHeaders.recovery-options.title")}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {pulse("pageHeaders.recovery-options.subtitle")}
        </p>
      </header>
      <Panel title={t("interval")}>
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <Field label={t("start")}>
            <Input
              type="number"
              min={0}
              max={(data?.windowMinutes ?? 480) - 1}
              value={start}
              onChange={(event) => setStart(event.target.value)}
            />
          </Field>
          <Field label={t("end")}>
            <Input
              type="number"
              min={1}
              max={data?.windowMinutes ?? 480}
              value={end}
              onChange={(event) => setEnd(event.target.value)}
            />
          </Field>
          <Field label={t("minimum")}>
            <Input
              type="number"
              min={0}
              max={10}
              value={minimum}
              onChange={(event) => setMinimum(event.target.value)}
            />
          </Field>
        </div>
        {board.isPending && <Notice>{pulse("loading")}</Notice>}
        {board.isError && <Notice error>{pulse("error")}</Notice>}
        {data === null && <Notice>{t("unavailable")}</Notice>}
        {data && !result && <Notice error>{t("invalidInterval")}</Notice>}
        {data && result && (
          <div className="space-y-4">
            <Table
              headers={[
                t("person"),
                t("eligibility"),
                t("velocity"),
                t("qaEvidence"),
              ]}
              rows={result.candidates.map(({ workerId, eligibility }) => {
                const person = names.get(workerId)!;
                return [
                  person.name,
                  t(eligibility),
                  person.velocity == null
                    ? t("insufficient")
                    : t("rate", {
                        units: format.format(person.velocity),
                        minutes: person.production,
                      }),
                  t("reviews", { count: person.reviews }) +
                    (person.pass == null
                      ? ""
                      : t("passRate", { rate: format.format(person.pass) })),
                ];
              })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {(["donor", "recipient"] as const).map((side) => (
                <div
                  className="rounded-lg bg-slate-100 p-4 text-slate-900"
                  key={side}
                >
                  <p className="text-xs font-semibold text-slate-600">
                    {t(side, { queue: data[side].name })}
                  </p>
                  <p className="mt-1 text-xl font-semibold">
                    {result.uncovered[side].before === null
                      ? t("insufficient")
                      : t("projection", {
                          before:
                            result.uncovered[side].before === null
                              ? t("insufficient")
                              : format.format(result.uncovered[side].before),
                          after:
                            result.uncovered[side].after === null
                              ? t("insufficient")
                              : format.format(result.uncovered[side].after),
                        })}
                  </p>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              <p>
                {t("impactBreakdown", {
                  before:
                    result.impact.recipientRiskBefore === null
                      ? t("insufficient")
                      : format.format(result.impact.recipientRiskBefore),
                  recovered: result.impact.recipientRecoveredUnitsKnown
                    ? format.format(result.impact.recipientRecoveredUnits)
                    : t("insufficient"),
                  residual:
                    result.impact.residualRecipientQueueRisk === null
                      ? t("insufficient")
                      : format.format(result.impact.residualRecipientQueueRisk),
                  consumed: format.format(result.impact.donorConsumedUnits),
                  headroom:
                    result.impact.donorHeadroomAfter === null
                      ? t("insufficient")
                      : format.format(result.impact.donorHeadroomAfter),
                  donorExposure:
                    result.impact.donorNewSlaExposure === null
                      ? t("insufficient")
                      : format.format(result.impact.donorNewSlaExposure),
                })}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {t("projectedOnlyNote")}
              </p>
            </div>
            {(result.uncovered.recipient.before ?? 0) > 0 &&
              result.uncovered.recipient.after === 0 &&
              result.impact.laterCohortShortfall > 0 && (
                <Notice error>
                  {t("residualCohortWarning", {
                    units: format.format(result.impact.laterCohortShortfall),
                  })}
                </Notice>
              )}
            <Notice>
              {result.selected
                ? t("candidate", { person: names.get(result.selected)!.name })
                : t("noCandidate")}
            </Notice>
          </div>
        )}
        <p className="my-4 text-xs text-slate-600">
          {t(data?.synthetic ? "synthetic" : "scope")}
        </p>
        <Button asChild variant="outline">
          <Link href={`/pulse?${allocationUrl}`}>{t("allocations")}</Link>
        </Button>
      </Panel>
    </div>
  );
}
