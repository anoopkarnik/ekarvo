"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { demoScenes } from "@/lib/pulse/workspace-features";
import { useTRPC } from "@/trpc/client";
import { PageLink } from "./PageLink";
import { Button, Field, Notice, Panel, Table } from "./ui";

type Scope = {
  organizationId: string;
  accountId: string;
  from: string;
  through: string;
};

// Prototype `exchange.js`: one header row and one account row.
const planFields = [
  {
    key: "account_id",
    sample: "Client ID",
    aliases: ["account", "client", "client_id", "account_key", "account_code"],
  },
  {
    key: "pto_percent",
    sample: "Planned Leave %",
    aliases: [
      "pto",
      "pto_pct",
      "pto_percentage",
      "planned_pto",
      "planned_pto_percent",
      "planned_leave",
      "planned_leave_percent",
      "leave_percent",
    ],
  },
  {
    key: "defect_rate",
    sample: "QA Defect Rate",
    aliases: [
      "qa_defect_rate",
      "defect_percent",
      "defect_pct",
      "defect_rate_pct",
      "defect_rate_percent",
      "quality_defect_rate",
      "modeled_defect_rate",
    ],
  },
] as const;
type PlanKey = (typeof planFields)[number]["key"];

const headerName = (value: string) =>
  value
    .trim()
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .replace(/%/g, " percent ")
    .replace(/[\s-]+/g, "_")
    .replace(/^_+|_+$/g, "");
const csvCells = (line: string) =>
  line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, ""));

function parsePlanCsv(text: string) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length !== 2) return { error: "rows" as const };
  const headers = csvCells(lines[0]!).map(headerName);
  const values = csvCells(lines[1]!);
  const row: Partial<Record<PlanKey, string>> = {};
  for (const field of planFields) {
    const index = headers.findIndex(
      (header) =>
        header === field.key ||
        (field.aliases as readonly string[]).includes(header),
    );
    if (index < 0) return { error: "missing" as const, field: field.key };
    row[field.key] = values[index] ?? "";
  }
  const percent = (value: string, max: number) => {
    const number = Number(value.replace("%", "").trim());
    return Number.isFinite(number) && number >= 0 && number <= max
      ? number
      : null;
  };
  const pto = percent(row.pto_percent ?? "", 30);
  const defect = percent(row.defect_rate ?? "", 25);
  if (pto === null || defect === null) return { error: "range" as const };
  return { accountId: row.account_id ?? "", pto, defect };
}

/** Prototype configuration studio: reference profile, scenes and exchange. */
export function WorkspaceSettingsReference(scope: Scope) {
  const t = useTranslations("pulse"),
    locale = useLocale(),
    trpc = useTRPC();
  const q = useQuery(
    trpc.pulse.workspace.settingsReference.queryOptions({
      organizationId: scope.organizationId,
      accountId: scope.accountId,
    }),
  );
  const [proposal, setProposal] = useState<ReturnType<
    typeof parsePlanCsv
  > | null>(null);
  if (!q.data) return null;
  const { account, dataset, scenes } = q.data;
  const n = (value: number, digits = 2) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(
      value,
    );
  const exportUrl = (format: string) =>
    `/api/pulse/export?${new URLSearchParams({ ...scope, format })}`;
  const parsed = proposal && !("error" in proposal) ? proposal : null;
  const mismatch = parsed && account && parsed.accountId !== account.key;
  const example = account
    ? `Client ID,Planned Leave %,QA Defect Rate\r\n${account.key},${account.pto},${n(account.defectRate, 3)}\r\n`
    : "";
  return (
    <div className="space-y-5">
      {account && (
        <Panel
          eyebrow={t("settingsRef.eyebrow")}
          title={account.name}
          action={
            <PageLink page="forecast">{t("settingsRef.editInputs")}</PageLink>
          }
        >
          <dl className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-5">
            {(
              [
                ["practice", `${account.key} / ${account.practice}`],
                ["serviceTarget", `${account.slaTarget}%`],
                [
                  "standard",
                  t("settingsRef.standardValue", {
                    rate: account.standardRate.toFixed(2),
                  }),
                ],
                [
                  "team",
                  t("settingsRef.teamValue", {
                    people: account.headcount,
                    queues: account.queues,
                  }),
                ],
                [
                  "inflow",
                  t("settingsRef.inflowValue", {
                    units: n(account.weeklyVolume, 0),
                  }),
                ],
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="rounded-lg bg-slate-50 p-3">
                <dt className="text-xs text-slate-500">
                  {t(`settingsRef.${key}`)}
                </dt>
                <dd className="mt-1 font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      )}
      <Panel
        title={t("settingsRef.scenesTitle")}
        description={t("settingsRef.scenesBody")}
      >
        <dl className="space-y-2 text-xs text-slate-700">
          {scenes.map((scene) => (
            <div key={scene.id}>
              <dt className="inline font-semibold">
                {t(`scene.${scene.id as (typeof demoScenes)[number]}`)}
              </dt>
              <dd className="inline">{`: ${scene.summary}`}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-slate-500">
          {t("settingsRef.activeDataset", {
            preset: dataset.preset ?? "—",
            id: dataset.id,
            version: dataset.version,
            asOf: dataset.asOf,
          })}
        </p>
      </Panel>
      {account && (
        <Panel
          eyebrow={t("settingsRef.importEyebrow")}
          title={t("settingsRef.importTitle")}
          description={t("settingsRef.importBody", {
            account: account.name,
            key: account.key,
          })}
        >
          <div className="flex flex-wrap items-end gap-3">
            <Button asChild variant="outline">
              <a
                href={`data:text/csv;charset=utf-8,${encodeURIComponent(example)}`}
                download={`pulse-planning-${account.key}.csv`}
              >
                {t("settingsRef.exampleCsv")}
              </a>
            </Button>
            <PageLink page="forecast">{t("settingsRef.openPlanning")}</PageLink>
          </div>
          <div className="mt-3 max-w-md">
            <Field label={t("settingsRef.chooseCsv")}>
              <input
                type="file"
                accept=".csv,text/csv"
                className="text-sm"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  setProposal(file ? parsePlanCsv(await file.text()) : null);
                }}
              />
            </Field>
            <p className="mt-1 text-xs text-slate-500">
              {t("settingsRef.csvRules")}
            </p>
          </div>
          {proposal && "error" in proposal && proposal.error && (
            <div className="mt-3">
              <Notice error>
                {t(`settingsRef.csvErrors.${proposal.error}`)}
              </Notice>
            </div>
          )}
          {mismatch && (
            <div className="mt-3">
              <Notice error>{t("settingsRef.csvErrors.account")}</Notice>
            </div>
          )}
          {!proposal && (
            <div className="mt-3">
              <Notice>{t("settingsRef.chooseNotice")}</Notice>
            </div>
          )}
          <div className="mt-3">
            <Table
              headers={[
                t("settingsRef.exampleColumn"),
                t("settingsRef.pulseField"),
                t("settingsRef.current"),
                t("settingsRef.proposed"),
              ]}
              rows={planFields.map((field) => {
                const current =
                  field.key === "account_id"
                    ? account.key
                    : field.key === "pto_percent"
                      ? `${n(account.pto, 12)}%`
                      : `${n(account.defectRate, 12)}%`;
                const next = !parsed
                  ? "—"
                  : field.key === "account_id"
                    ? parsed.accountId
                    : field.key === "pto_percent"
                      ? `${n(parsed.pto, 12)}%`
                      : `${n(parsed.defect, 12)}%`;
                return [
                  field.sample,
                  <span key={field.key}>
                    <code>{field.key}</code>
                    <small className="block text-slate-500">
                      {t(`settingsRef.rules.${field.key}`)}
                    </small>
                  </span>,
                  current,
                  next,
                ];
              })}
            />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {t("settingsRef.importNote")}
          </p>
        </Panel>
      )}
      <Panel
        title={t("settingsRef.exploreTitle")}
        description={t("settingsRef.exploreBody")}
      >
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href={exportUrl("roster")}>{t("settingsRef.exportRoster")}</a>
          </Button>
          <Button asChild variant="outline">
            <a href={exportUrl("qa")}>{t("settingsRef.exportQa")}</a>
          </Button>
          <Button asChild variant="outline">
            <a href={exportUrl("dataset")}>{t("settingsRef.exportJson")}</a>
          </Button>
        </div>
      </Panel>
    </div>
  );
}
