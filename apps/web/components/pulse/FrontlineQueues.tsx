"use client";

import type React from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useState } from "react";
import { useTRPC } from "@/trpc/client";
import { PageLink } from "./PageLink";
import { Field, Input, Panel, Stat, StatGrid, Table, selectClass } from "./ui";
import {
  FrontlineForm,
  useFrontlineText,
  type FrontlineBoard,
  type SaveFrontline,
} from "./FrontlineActions";
import { useScheduleSegments } from "./FrontlineSchedule";
import { staffedMinutes } from "./FrontlineTeam";
import { orderedQueues } from "./FrontlineQa";
import {
  commitmentStatus,
  parseCommitmentLines,
  type CommitmentRecord,
} from "@/lib/pulse/service-commitments";

type Props = {
  board: FrontlineBoard;
  operatingDate: string;
  save: SaveFrontline;
  organizationId: string;
  accountId: string;
};

export const planningWeek = (day: string) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
};

export function useOperationsModel(
  organizationId: string,
  accountId: string,
  week: string,
) {
  const trpc = useTRPC();
  return useQuery(
    trpc.pulse.workspace.operations.queryOptions({
      organizationId,
      accountId,
      week,
    }),
  ).data;
}

const phases = ["Front-End RCM", "Mid-Cycle RCM", "Back-End RCM"] as const;

export function WorkQueuesBoard(props: Props & { fallback?: React.ReactNode }) {
  const { board, operatingDate, organizationId, accountId, fallback } = props;
  const t = useFrontlineText(),
    locale = useLocale();
  const number = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  const model = useOperationsModel(
    organizationId,
    accountId,
    planningWeek(operatingDate),
  );
  const [search, setSearch] = useState("");
  const [pod, setPod] = useState("all");
  const [phase, setPhase] = useState("all");
  const people = useScheduleSegments(board, operatingDate);
  if (model === null) return <>{fallback}</>;
  if (!model) return null;
  const work = board.entries.filter((entry) => entry.kind === "WORK");
  const open = work.filter((entry) =>
    ["QUEUED", "ASSIGNED", "IN_PROGRESS"].includes(entry.status),
  );
  const remaining = work.reduce(
    (sum, entry) => sum + (Number(entry.details.remaining) || 0),
    0,
  );
  const done = work.reduce(
    (sum, entry) =>
      sum +
      Math.max(
        0,
        (Number(entry.details.units) || 0) -
          (Number(entry.details.remaining) || 0),
      ),
    0,
  );
  const minutes = staffedMinutes(board, operatingDate);
  const rate = board.plan?.rate ?? 10;
  const phaseTotals = phases.map((name) => {
    const queues = model.queues.filter((queue) => queue.phase === name);
    const req = Math.round(
      queues.reduce((sum, queue) => sum + queue.requiredHours, 0),
    );
    const ref = Math.round(
      queues.reduce((sum, queue) => sum + queue.refNetHours, 0),
    );
    return {
      name,
      count: queues.length,
      inflow: queues.reduce((sum, queue) => sum + queue.weeklyInflow, 0),
      backlog: queues.reduce((sum, queue) => sum + queue.backlog, 0),
      req,
      ref,
      pct: Math.min(100, Math.round((ref * 100) / Math.max(1, req))),
    };
  });
  const query = search.trim().toLowerCase();
  const filtered = model.queues.filter(
    (queue) =>
      (pod === "all" || queue.podIds.includes(pod)) &&
      (phase === "all" || queue.phase === phase) &&
      (!query ||
        `${queue.name} ${queue.id} ${queue.archetype} ${queue.primaryPodName}`
          .toLowerCase()
          .includes(query)),
  );
  const tone = (risk: string) =>
    risk === "Action needed"
      ? "bg-amber-100 text-amber-950"
      : risk === "Monitor"
        ? "bg-slate-100 text-slate-700"
        : "bg-teal-100 text-teal-900";
  return (
    <>
      <StatGrid>
        <Stat
          label={t("queues.active")}
          value={t("queues.queuesValue", {
            count: model.summary.totalQueues ?? 0,
          })}
          note={t("queues.archetypes", {
            count: model.summary.totalArchetypes ?? 0,
          })}
        />
        <Stat
          label={t("queues.backlog")}
          value={t("queues.units", {
            units: number(model.summary.totalBacklog ?? 0),
          })}
          note={t("queues.arrivals", {
            units: number(model.summary.totalInflow ?? 0),
          })}
        />
        <Stat
          label={t("queues.batches")}
          value={t("queues.batchesValue", {
            open: open.length,
            escalated: work.filter((entry) => entry.status === "ESCALATED")
              .length,
          })}
          note={t("queues.batchesNote", {
            remaining: number(remaining),
            done: number(done),
          })}
        />
        <Stat
          label={t("queues.capacity")}
          value={t("queues.capacityValue", {
            hours: number(minutes / 60, 1),
            units: number((minutes / 60) * rate),
          })}
          note={t("queues.capacityNote")}
        />
      </StatGrid>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel eyebrow={t("queues.loadEyebrow")} title={t("queues.loadTitle")}>
          <div className="space-y-2">
            {phaseTotals.map((row) => (
              <button
                key={row.name}
                type="button"
                onClick={() => setPhase(phase === row.name ? "all" : row.name)}
                aria-pressed={phase === row.name}
                className={`w-full rounded-md border p-3 text-left text-xs ${phase === row.name ? "border-teal-700 bg-teal-50" : "border-slate-200"}`}
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <strong>
                    {t("queues.phaseRow", {
                      phase: row.name,
                      count: row.count,
                    })}
                  </strong>
                  <span>
                    {t("queues.phaseNumbers", {
                      inflow: number(row.inflow),
                      backlog: number(row.backlog),
                      req: row.req,
                      ref: row.ref,
                      pct: row.pct,
                    })}
                  </span>
                </div>
                <div className="mt-2 h-1.5 rounded bg-slate-100">
                  <span
                    className="block h-1.5 rounded"
                    style={{
                      width: `${row.pct}%`,
                      background: row.pct < 92 ? "#c46337" : "#1d6f61",
                    }}
                  />
                </div>
              </button>
            ))}
          </div>
        </Panel>
        <Panel
          eyebrow={t("queues.liveEyebrow", { date: operatingDate })}
          title={t("queues.liveTitle")}
          description={t("queues.liveBody")}
        >
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
            {people.map(({ worker, segments }) => {
              const sum = (kinds: string[]) =>
                segments
                  .filter((segment) => kinds.includes(segment.kind))
                  .reduce(
                    (total, segment) => total + segment.to - segment.from,
                    0,
                  );
              const parts = [
                sum(["leave"])
                  ? t("queues.leaveDisplaced", { minutes: sum(["leave"]) })
                  : "",
                sum(["qa"])
                  ? t("queues.qaAudit", { minutes: sum(["qa"]) })
                  : "",
              ].filter(Boolean);
              return (
                <div
                  key={worker.id}
                  className="flex justify-between gap-4 px-3 py-2"
                >
                  <dt>
                    {worker.lead === null
                      ? worker.name
                      : `${worker.name} (${t(worker.lead ? "roleSenior" : "roleOperator")})`}
                  </dt>
                  <dd className="font-semibold">
                    {[
                      t("queues.prodMinutes", {
                        minutes: sum(["planned", "observed"]),
                      }),
                      ...parts,
                    ].join(" · ")}
                  </dd>
                </div>
              );
            })}
          </dl>
          <div className="mt-3 flex flex-wrap gap-2">
            <PageLink page="whole-day-allocations" primary>
              {t("queues.matrixLink")}
            </PageLink>
            <PageLink page="work-coaching">{t("queues.workLink")}</PageLink>
          </div>
        </Panel>
      </div>
      <Panel
        eyebrow={t("queues.allEyebrow", { count: model.queues.length })}
        title={t("queues.allTitle")}
        action={
          <span className="rounded bg-slate-100 px-2 py-1 text-xs">
            {t("queues.ofQueues", {
              shown: filtered.length,
              total: model.queues.length,
            })}
          </span>
        }
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Field label={t("searchQueues")}>
            <Input
              type="search"
              value={search}
              placeholder={t("queues.searchPlaceholder")}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
          <Field label={t("perform.seniorPod")}>
            <select
              className={selectClass}
              value={pod}
              onChange={(event) => setPod(event.target.value)}
            >
              <option value="all">{t("queues.allPods")}</option>
              {model.pods.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("queues.phase")}>
            <select
              className={selectClass}
              value={phase}
              onChange={(event) => setPhase(event.target.value)}
            >
              <option value="all">{t("queues.allPhases")}</option>
              {phases.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="max-h-[28rem] overflow-auto">
          <Table
            headers={[
              t("queue"),
              t("queues.phaseArchetype"),
              t("queues.owner"),
              t("queues.inflow"),
              t("queues.backlogRatio"),
              t("queues.reqRef"),
              t("queues.liveBatches"),
              t("status"),
              "",
            ]}
            rows={filtered.map((queue) => [
              <span key="name">
                <strong>{queue.name}</strong>
                <br />
                <small className="text-slate-500">{`${queue.id} · ${queue.standardRate} u/h`}</small>
              </span>,
              <span key="phase">
                {queue.archetype}
                <br />
                <small className="text-slate-500">{queue.phase}</small>
              </span>,
              <span key="owner">
                {queue.primaryPodName}
                <br />
                <small className="text-slate-500">
                  {t("queues.ops", { count: queue.refHeadcount })}
                </small>
              </span>,
              number(queue.dueUnits),
              `${number(queue.backlog)} (${Math.round(queue.backlogRatio * 100)}%)`,
              `${number(queue.requiredHours, 1)}h / ${number(queue.refNetHours, 1)}h`,
              queue.openWorkCount
                ? t("queues.activeCount", { count: queue.openWorkCount })
                : "—",
              <span
                key="risk"
                className={`rounded px-2 py-1 ${tone(queue.riskLevel)}`}
              >
                {t(`queues.risk.${riskKey(queue.riskLevel)}`)}
              </span>,
              <PageLink
                key="plan"
                page="capacity-planning"
                params={{ queue: queue.repoId }}
              >
                {t("queues.plan")}
              </PageLink>,
            ])}
          />
        </div>
      </Panel>
      {model.gapHealth && (
        <Table
          headers={[
            t("queues.group"),
            t("queues.account"),
            t("queues.opening"),
            t("queues.gap"),
            t("queues.health"),
            "",
          ]}
          rows={[
            [
              t("queues.groupValue", {
                queue: model.gapHealth.primaryQueue ?? "—",
                count: model.gapHealth.queuesCount,
              }),
              model.gapHealth.name,
              number(model.gapHealth.backlog),
              t("queues.units", { units: number(model.gapHealth.gap) }),
              model.gapHealth.exposure > 5
                ? t("queues.atRisk")
                : t("queues.risk.monitor"),
              <PageLink key="investigate" page="capacity-planning">
                {t("queues.investigate")}
              </PageLink>,
            ],
          ]}
        />
      )}
      <ServiceTargets
        board={board}
        operatingDate={operatingDate}
        save={props.save}
      />
      <EnterpriseQueues model={model} number={number} />
      <QueueHandoff {...props} model={model} number={number} />
    </>
  );
}

const riskKey = (risk: string) =>
  risk === "Action needed"
    ? "action"
    : risk === "Monitor"
      ? "monitor"
      : "healthy";

type Model = NonNullable<ReturnType<typeof useOperationsModel>>;

function EnterpriseQueues({
  model,
  number,
}: {
  model: Model;
  number: (value: number, digits?: number) => string;
}) {
  const t = useFrontlineText();
  const totalInflow = model.queues.reduce(
    (sum, queue) => sum + queue.weeklyInflow,
    0,
  );
  const totalFte = model.queues.reduce(
    (sum, queue) => sum + queue.weeklyInflow / (queue.standardRate * 40),
    0,
  );
  const rows = (queues: Model["queues"]) =>
    queues.map((queue) => [
      <span key="name">
        <strong>{queue.name}</strong>
        <br />
        <small className="text-slate-500">{`${queue.id} · ${queue.archetype}`}</small>
      </span>,
      queue.phase,
      t("perform.rate", { rate: queue.standardRate }),
      t("queues.units", { units: number(queue.weeklyInflow) }),
      `${number(queue.weeklyInflow / (queue.standardRate * 40), 1)} FTE`,
      queue.targetSla ?? "—",
      queue.leadSupervisor ?? queue.primaryPodName,
    ]);
  const headers = [
    t("queues.idName"),
    t("queues.phaseColumn"),
    t("queues.rate"),
    t("queues.inflow"),
    t("queues.fte"),
    t("queues.sla"),
    t("queues.supervisor"),
  ];
  return (
    <Panel
      eyebrow={t("queues.enterpriseEyebrow", { count: model.queues.length })}
      title={t("queues.enterpriseTitle", {
        units: number(totalInflow),
        fte: number(totalFte, 1),
      })}
      description={t("queues.enterpriseBody")}
      action={
        <PageLink page="enterprise-dataset">{t("queues.explore")}</PageLink>
      }
    >
      <Table headers={headers} rows={rows(model.queues.slice(0, 10))} />
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-teal-800">
          {t("queues.remaining", { count: model.queues.length - 10 })}
        </summary>
        <div className="mt-2">
          <Table headers={headers} rows={rows(model.queues.slice(10))} />
        </div>
      </details>
    </Panel>
  );
}

function QueueHandoff({
  board,
  save,
  model,
  number,
}: Props & {
  model: Model;
  number: (value: number, digits?: number) => string;
}) {
  const t = useFrontlineText();
  const [priority, setPriority] = useState("all");
  const [batchId, setBatchId] = useState(model.batches[0]?.id ?? "");
  const batch =
    model.batches.find((row) => row.id === batchId) ?? model.batches[0];
  const handoffs = board.entries.filter((entry) => entry.kind === "HANDOVER");
  const recorded = (id: string) =>
    handoffs.some((entry) => entry.subject === id);
  const receivers = model.leadsRoster.filter(
    (lead) => lead.id !== batch?.owner,
  );
  const [receiver, setReceiver] = useState(receivers[0]?.id ?? "");
  const [shift, setShift] = useState("Late");
  if (!batch) return null;
  const total = model.batches.reduce((sum, row) => sum + row.units, 0);
  const chosen = receivers.find((lead) => lead.id === receiver) ?? receivers[0];
  return (
    <Panel
      title={t("queues.handoffTitle")}
      description={t("queues.handoffSubtitle", {
        account: model.gapHealth?.name ?? board.accountName,
      })}
    >
      <p className="mb-3 text-xs text-slate-600">
        {t("queues.handoffBody", { units: number(total) })}
      </p>
      <Field label={t("queues.dueWindow")}>
        <select
          className={selectClass}
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
        >
          <option value="all">{t("queues.allBatches")}</option>
          {["Due today", "Due next day", "Later this week"].map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </Field>
      <div className="mt-3">
        <Table
          headers={[
            t("queues.batchWork"),
            t("queues.unitsColumn"),
            t("due"),
            t("queues.age"),
            t("queues.openingOwner"),
            t("queues.planColumn"),
          ]}
          rows={model.batches
            .filter((row) => priority === "all" || row.priority === priority)
            .map((row) => [
              <span key="batch">
                <b>{row.id}</b>
                <br />
                {row.workType}
              </span>,
              number(row.units),
              row.due,
              t("queues.days", { days: row.ageDays }),
              row.ownerName,
              recorded(row.id)
                ? t("queues.handoffRecorded")
                : t("queues.currentTeam"),
            ])}
        />
      </div>
      <div className="mt-4 grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">{t("queues.prepare")}</h3>
          <Field label={t("queues.batch")}>
            <select
              className={selectClass}
              value={batch.id}
              onChange={(event) => setBatchId(event.target.value)}
            >
              {model.batches.map((row) => (
                <option key={row.id} value={row.id}>
                  {`${row.id} · ${row.workType}`}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("queues.receiver")}>
            <select
              className={selectClass}
              value={chosen?.id ?? ""}
              onChange={(event) => setReceiver(event.target.value)}
            >
              {receivers.map((lead) => (
                <option key={lead.id} value={lead.id}>
                  {`${lead.name} · ${lead.team}`}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("queues.shift")}>
            <select
              className={selectClass}
              value={shift}
              onChange={(event) => setShift(event.target.value)}
            >
              <option value="Core">{t("queues.core")}</option>
              <option value="Late">{t("queues.late")}</option>
            </select>
          </Field>
        </div>
        <div className="space-y-3 text-xs">
          <h3 className="text-sm font-semibold">{t("queues.context")}</h3>
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {(
              [
                ["requiredSkill", batch.requiredSkill],
                [
                  "openVolume",
                  t("queues.units", { units: number(batch.units) }),
                ],
                ["dueCommitment", batch.due],
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="flex justify-between px-3 py-2">
                <dt>{t(`queues.${key}`)}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-slate-600">{t("queues.contextNote")}</p>
          {recorded(batch.id) ? (
            <p className="rounded bg-teal-50 p-2 text-teal-900">
              {t("queues.alreadyPlanned")}
            </p>
          ) : (
            chosen &&
            board.teams[0] && (
              <FrontlineForm
                action="createHandover"
                label={t("queues.record")}
                save={save}
              >
                <input type="hidden" name="teamId" value={board.teams[0].id} />
                <input type="hidden" name="subject" value={batch.id} />
                <input
                  type="hidden"
                  name="note"
                  value={`${batch.id} → ${chosen.name} · ${shift} · ${batch.workType}`}
                />
              </FrontlineForm>
            )
          )}
          <p className="text-slate-500">
            {t("queues.source", { source: batch.source })}
          </p>
        </div>
      </div>
    </Panel>
  );
}

/** Service targets by queue: versioned on-time commitments and their status. */
export function ServiceTargets({
  board,
  operatingDate,
  save,
}: Pick<Props, "board" | "operatingDate" | "save">) {
  const t = useFrontlineText();
  const snapshots = board.entries
    .filter(
      (entry) => entry.kind === "SERVICE_TARGET" && entry.details.snapshot,
    )
    .map((entry) => ({
      entry,
      record: JSON.parse(entry.details.snapshot!) as CommitmentRecord,
    }));
  const latest = new Map<string, (typeof snapshots)[number]>();
  for (const row of snapshots) {
    const key = `${row.entry.workTypeId}|${row.record.date}`;
    const prior = latest.get(key);
    if (!prior || prior.record.version < row.record.version)
      latest.set(key, row);
  }
  const queueName = (id: string | null) =>
    board.queues.find((queue) => queue.id === id)?.name ??
    t("learning.queueUnavailable");
  const percent = (value: number | null) =>
    value === null ? t("queues.unavailable") : `${value.toFixed(2)}%`;
  const canEdit = board.role === "OPS_MANAGER";
  return (
    <Panel title={t("targets.title")}>
      {latest.size === 0 ? (
        <p className="text-xs text-slate-600">{t("targets.empty")}</p>
      ) : (
        <div className="space-y-3">
          {[...latest.values()]
            .sort((a, b) => b.record.date.localeCompare(a.record.date))
            .map(({ entry, record }) => {
              const view = commitmentStatus(record);
              const history = snapshots.filter(
                (row) =>
                  row.entry.workTypeId === entry.workTypeId &&
                  row.record.date === record.date,
              );
              return (
                <article
                  key={entry.id}
                  className="rounded-lg border border-slate-200 p-4 text-xs"
                >
                  <header className="flex flex-wrap justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold">
                        {queueName(entry.workTypeId)}
                      </h3>
                      <p className="text-slate-600">
                        {t("targets.meta", {
                          date: record.date,
                          owner: record.owner,
                        })}
                      </p>
                    </div>
                    <span className="h-fit rounded bg-slate-100 px-2 py-1">
                      {t(`targets.risk.${riskKeyOf(view.risk)}`)}
                    </span>
                  </header>
                  <p className="mt-2">
                    {t("targets.summary", {
                      target: record.threshold,
                      expected: percent(view.attainment),
                      recorded: percent(view.actualAttainment),
                    })}
                  </p>
                  <p>
                    {t("targets.cases", {
                      onTime: view.onTime,
                      eligible: view.eligible,
                      unknown: view.unknown,
                      excluded: view.excluded,
                    })}
                  </p>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-teal-800">
                      {t("targets.details")}
                    </summary>
                    <p className="my-2 text-slate-600">
                      {t("targets.source", {
                        reference: record.reference,
                        source: record.source,
                        asOf: record.asOf,
                        freshness: view.freshness,
                        refresh: record.refreshMinutes,
                      })}
                    </p>
                    <Table
                      headers={[
                        t("targets.case"),
                        t("targets.due"),
                        t("targets.pause"),
                        t("targets.finish"),
                        t("evidence"),
                        t("personal.result"),
                      ]}
                      rows={view.rows.map((row) => [
                        row.id,
                        row.due,
                        `${row.pauseMinutes ?? 0} min ${row.pauseRef ?? ""}`,
                        row.actual || row.projected || "—",
                        row.basis,
                        row.exclusion || row.outcome,
                      ])}
                    />
                    <ol className="mt-2 list-decimal pl-5 text-slate-600">
                      {history.map(({ record: revision }) => (
                        <li key={revision.version}>
                          {t("targets.revision", {
                            version: revision.version,
                            recordedAt: revision.recordedAt,
                            reference: revision.reference,
                            source: revision.source,
                            count: revision.items.length,
                          })}
                        </li>
                      ))}
                    </ol>
                  </details>
                </article>
              );
            })}
        </div>
      )}
      {canEdit && (
        <TargetForm board={board} operatingDate={operatingDate} save={save} />
      )}
    </Panel>
  );
}

const riskKeyOf = (risk: string) =>
  ({
    "Insufficient evidence": "insufficient",
    "Below target": "below",
    "Target met": "met",
    "Stale estimate": "stale",
    "At risk": "atRisk",
    "On track": "onTrack",
  })[risk] ?? "insufficient";

function TargetForm({
  board,
  operatingDate,
  save,
}: Pick<Props, "board" | "operatingDate" | "save">) {
  const t = useFrontlineText();
  const [state, setState] = useState({
    saving: false,
    error: "",
    saved: false,
  });
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    setState({ saving: true, error: "", saved: false });
    try {
      const items: Record<string, unknown>[] = parseCommitmentLines(
        read("items"),
      );
      const single = {
        id: read("caseReference"),
        due: read("caseDue"),
        projected: read("caseProjected") || undefined,
        actual: read("caseActual") || undefined,
      };
      if (single.id || single.due || single.projected || single.actual) {
        if (items.length) throw new Error(t("targets.eitherForm"));
        if (!single.id || !single.due) throw new Error(t("targets.needCase"));
        items.push(single);
      }
      const local = read("asOfLocal");
      await save({
        action: "saveCommitment",
        workTypeId: read("queue"),
        operatingDate,
        payload: JSON.stringify({
          date: read("date"),
          reference: read("reference"),
          owner: read("owner"),
          source: read("source"),
          asOf: local
            ? `${local.length === 16 ? `${local}:00` : local}+05:30`
            : "",
          threshold: Number(read("threshold")),
          refreshMinutes: Number(read("refresh")),
          exclusionRules: read("rules")
            .split(",")
            .map((code) => code.trim())
            .filter(Boolean),
          items,
        }),
      });
      form.reset();
      setState({ saving: false, error: "", saved: true });
    } catch (error) {
      setState({
        saving: false,
        saved: false,
        error: error instanceof Error ? error.message : t("unavailable"),
      });
    }
  }
  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer font-semibold text-teal-800">
        {t("targets.record")}
      </summary>
      <form className="mt-3 space-y-3" onSubmit={submit}>
        <p className="text-xs text-slate-600">{t("targets.intro")}</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t("targets.date")}>
            <Input
              type="date"
              name="date"
              defaultValue={operatingDate}
              required
            />
          </Field>
          <Field label={t("targets.queue")}>
            <select
              name="queue"
              required
              defaultValue=""
              className={selectClass}
            >
              <option value="">{t("targets.chooseQueue")}</option>
              {orderedQueues(board).map((queue) => (
                <option key={queue.id} value={queue.id}>
                  {queue.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("targets.reference")}>
            <Input name="reference" required maxLength={250} />
          </Field>
          <Field label={t("targets.owner")}>
            <Input name="owner" required maxLength={250} />
          </Field>
          <Field label={t("targets.threshold")}>
            <Input
              name="threshold"
              type="number"
              min={0.01}
              max={100}
              step="any"
              required
            />
          </Field>
          <Field label={t("targets.sourceRef")}>
            <Input name="source" required maxLength={250} />
          </Field>
          <Field label={t("targets.asOf")}>
            <Input name="asOfLocal" type="datetime-local" required />
          </Field>
          <Field label={t("targets.refresh")}>
            <Input name="refresh" type="number" min={1} required />
          </Field>
        </div>
        <fieldset className="rounded-lg border border-slate-200 p-3">
          <legend className="px-1 text-xs font-semibold">
            {t("targets.oneCase")}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={t("targets.caseReference")}>
              <Input name="caseReference" maxLength={250} />
            </Field>
            <Field label={t("targets.caseDue")}>
              <Input name="caseDue" type="time" />
            </Field>
            <Field label={t("targets.expected")}>
              <Input name="caseProjected" type="time" />
            </Field>
            <Field label={t("targets.recorded")}>
              <Input name="caseActual" type="time" />
            </Field>
          </div>
        </fieldset>
        <details>
          <summary className="cursor-pointer text-xs text-teal-800">
            {t("targets.paste")}
          </summary>
          <div className="mt-2 grid gap-3">
            <Field label={t("targets.rules")}>
              <Input name="rules" />
            </Field>
            <Field label={t("targets.items")}>
              <textarea name="items" rows={5} className={selectClass} />
            </Field>
            <p className="text-xs text-slate-500">{t("targets.format")}</p>
          </div>
        </details>
        <p className="text-xs text-slate-600">{t("targets.versionNote")}</p>
        {state.error && (
          <p role="alert" className="text-xs text-red-700">
            {state.error}
          </p>
        )}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={state.saving}
            className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {state.saving ? t("saving") : t("targets.save")}
          </button>
          {state.saved && (
            <span className="text-xs text-teal-800">{t("saved")}</span>
          )}
        </div>
      </form>
    </details>
  );
}
