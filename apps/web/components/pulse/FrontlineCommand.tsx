"use client";

import type React from "react";
import { useLocale } from "next-intl";
import { useState } from "react";
import { PageLink } from "./PageLink";
import { Field, Panel, Stat, StatGrid, Table, selectClass, usePulseText } from "./ui";
import {
  useFrontlineText,
  type FrontlineBoard,
  type SaveFrontline,
} from "./FrontlineActions";
import { planningWeek, useOperationsModel } from "./FrontlineQueues";
import { scheduleClock } from "@/lib/pulse/frontline/schedule";
import { useScheduleSegments } from "./FrontlineSchedule";
import { engagementGap, staffedMinutes } from "./FrontlineTeam";

type Props = {
  board: FrontlineBoard;
  operatingDate: string;
  save: SaveFrontline;
  organizationId: string;
  accountId: string;
};

const phases = ["Front-End RCM", "Mid-Cycle RCM", "Back-End RCM"] as const;

function useNumber() {
  const locale = useLocale();
  return (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
}

/** "Needs your attention" line at the top of the operations desk. */
export function OpsAttention({ board, operatingDate }: Props) {
  const t = useFrontlineText();
  const pulse = usePulseText();
  const gap = engagementGap(board, operatingDate);
  const leave = board.entries.filter((entry) => entry.kind === "LEAVE");
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
      <div>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-900">
          {t("command.attention")}
        </p>
        <h2 className="text-sm font-semibold text-slate-900">
          {gap && gap.gapUnits > 0
            ? t("command.coverage", { units: gap.gapUnits })
            : t("command.covered")}
        </h2>
        <p className="text-xs text-slate-700">
          {t("command.counts", {
            challenges: board.entries.filter(
              (entry) => entry.kind === "CHALLENGE" && entry.status === "OPEN",
            ).length,
            pending: leave.filter((entry) => entry.status === "PENDING").length,
            approved: leave.filter(
              (entry) =>
                entry.status === "APPROVED" &&
                entry.operatingDate === operatingDate,
            ).length,
          })}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <PageLink page="operating-model" params={{ view: "inflow" }}>
          {pulse("operatingModel.registerBatch")}
        </PageLink>
        <PageLink page="capacity-planning" primary>
          {t("command.review")}
        </PageLink>
      </div>
    </section>
  );
}

/** Enterprise operations command banner (pods, phases, queues) for the week. */
export function OpsCommandBanner(
  props: Props & { inbox?: React.ReactNode; fallback?: React.ReactNode },
) {
  const { organizationId, accountId, operatingDate, inbox, fallback } = props;
  const t = useFrontlineText(),
    number = useNumber();
  const [week, setWeek] = useState(planningWeek(operatingDate));
  const [pod, setPod] = useState("all");
  const [phase, setPhase] = useState("all");
  const model = useOperationsModel(organizationId, accountId, week);
  if (model === null) return <>{fallback}</>;
  if (!model) return null;
  const scoped = model.queues.filter(
    (queue) => pod === "all" || queue.podIds.includes(pod),
  );
  const phaseQueues = scoped.filter(
    (queue) => phase === "all" || queue.phase === phase,
  );
  const archetypePhase = new Map(
    model.archetypes.map((row) => [row.name, row.phase]),
  );
  const phaseOps = model.roster.filter(
    (operator) =>
      (pod === "all" || operator.supervisorId === pod) &&
      (phase === "all" || archetypePhase.get(operator.archetype) === phase),
  ).length;
  const inflow = phaseQueues.reduce(
    (sum, queue) => sum + queue.weeklyInflow,
    0,
  );
  const reqHours = phaseQueues.reduce(
    (sum, queue) => sum + queue.requiredHours,
    0,
  );
  const refHours = phaseQueues.reduce(
    (sum, queue) => sum + queue.refNetHours,
    0,
  );
  const authored = phaseQueues.filter((queue) => queue.authoredHours !== null);
  const authoredHours = authored.reduce(
    (sum, queue) => sum + (queue.authoredHours ?? 0),
    0,
  );
  const alerts = phaseQueues.filter(
    (queue) => queue.riskLevel === "Action needed",
  ).length;
  const top = phaseQueues
    .slice()
    .sort((a, b) => b.refGapUnits - a.refGapUnits || b.backlog - a.backlog);
  const count = (name: string) =>
    scoped.filter((queue) => name === "all" || queue.phase === name).length;
  const queueRows = (rows: typeof top) =>
    rows.map((queue) => [
      <span key="queue">
        <strong>{queue.name}</strong>
        <br />
        <small className="text-slate-500">
          {`${queue.primaryPodName} · ${t("queues.ops", { count: queue.refHeadcount })}`}
        </small>
      </span>,
      <span key="phase">
        {queue.phase}
        <br />
        <small className="text-slate-500">{queue.archetype}</small>
      </span>,
      number(queue.dueUnits),
      t("command.reqRef", {
        req: number(queue.requiredHours, 1),
        ref: number(queue.refNetHours, 1),
      }),
      <span
        key="status"
        className={`rounded px-2 py-1 ${queue.riskLevel === "Action needed" ? "bg-amber-100 text-amber-950" : "bg-teal-100 text-teal-900"}`}
      >
        {t(`command.plan.${planKey(queue.planStatus)}`)}
      </span>,
      <PageLink
        key="plan"
        page="capacity-planning"
        params={{
          account: accountId,
          date: operatingDate,
          queue: queue.repoId,
          week,
        }}
      >
        {t("queues.plan")}
      </PageLink>,
    ]);
  const headers = [
    t("command.queuePod"),
    t("command.phaseArchetype"),
    t("command.arrivals"),
    t("queues.reqRef"),
    t("status"),
    "",
  ];
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid flex-1 gap-3 sm:grid-cols-3">
          <Field label={t("command.week")}>
            <select
              className={selectClass}
              value={week}
              onChange={(event) => setWeek(event.target.value)}
            >
              {["2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30"].map(
                (value) => (
                  <option key={value} value={value}>
                    {t("command.weekOf", { week: value })}
                  </option>
                ),
              )}
            </select>
          </Field>
          <Field label={t("command.pod")}>
            <select
              className={selectClass}
              value={pod}
              onChange={(event) => setPod(event.target.value)}
            >
              <option value="all">
                {t("command.allPods", { count: model.roster.length })}
              </option>
              {model.pods.map((row) => (
                <option key={row.id} value={row.id}>
                  {t("command.podOption", {
                    name: row.name,
                    count: row.queuesCount,
                  })}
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
              <option value="all">
                {t("command.allPhases", { count: model.archetypes.length })}
              </option>
              {phases.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <PageLink page="capacity-planning">
            {t("command.capacityLink", {
              authored: model.summary.authoredQueues ?? 0,
              total: model.queues.length,
            })}
          </PageLink>
          <PageLink page="team-performance">
            {t("command.performanceLink", { count: model.roster.length })}
          </PageLink>
          <PageLink page="skills-readiness">
            {t("command.skillsLink", { count: model.archetypes.length })}
          </PageLink>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold uppercase tracking-wide text-slate-500">
          {t("command.phaseLabel")}
        </span>
        {(["all", ...phases] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={phase === name}
            onClick={() => setPhase(name)}
            className={`rounded-md border px-3 py-1.5 ${phase === name ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white"}`}
          >
            {name === "all"
              ? t("command.allPhasesPill", { count: count("all") })
              : t("command.phasePill", { phase: name, count: count(name) })}
          </button>
        ))}
      </div>
      <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
        {t("command.noDirectives")}
      </p>
      <StatGrid>
        <Stat
          label={t("command.roster", {
            scope:
              phase === "all"
                ? pod === "all"
                  ? t("command.allPhasesScope")
                  : t("command.podRoster")
                : phase,
          })}
          value={t("command.opsValue", { count: phaseOps })}
          note={
            phase === "all" && pod === "all"
              ? t("command.rosterNote", {
                  leads: model.leads.map((lead) => lead.name).join(" & "),
                })
              : t("command.phaseQueues", { count: phaseQueues.length })
          }
        />
        <Stat
          label={t("command.demand")}
          value={`${number(reqHours / 40, 1)} FTE`}
          note={t("command.demandNote", {
            arrivals: number(inflow),
            queues: phaseQueues.length,
            hours: number(reqHours),
          })}
        />
        <Stat
          label={t("command.authored")}
          value={`${authored.length} / ${phaseQueues.length}`}
          note={t("command.authoredNote", {
            saved: number(authoredHours),
            reference: number(refHours),
          })}
        />
        <Stat
          label={t("command.triage")}
          value={t("command.alerts", { count: alerts })}
          note={t("command.alertsNote", {
            count: alerts,
            scope: phase === "all" ? t("command.portfolio") : phase,
          })}
        />
      </StatGrid>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {model.pods.map((row) => {
          const queues = model.queues.filter(
            (queue) =>
              queue.podIds.includes(row.id) &&
              (phase === "all" || queue.phase === phase),
          );
          const gap = queues.reduce((sum, queue) => sum + queue.refGapUnits, 0);
          const selected = pod === row.id;
          return (
            <button
              key={row.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setPod(selected ? "all" : row.id)}
              className={`rounded-xl border bg-white p-4 text-left text-xs ${selected ? "border-teal-700 ring-2 ring-teal-100" : "border-slate-200"}`}
            >
              <div className="flex justify-between gap-2">
                <div>
                  <strong className="block text-sm">{row.name}</strong>
                  <small className="text-slate-500">{row.team}</small>
                </div>
                <span
                  className={`h-fit rounded px-2 py-1 ${gap > 0 ? "bg-amber-100 text-amber-950" : "bg-teal-100 text-teal-900"}`}
                >
                  {phase === "all"
                    ? t("command.podQueues", {
                        queues: queues.length,
                        ops: row.operatorCount,
                      })
                    : t("command.podPhaseQueues", { queues: queues.length })}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2">
                {(
                  [
                    [
                      "avgSkill",
                      t("perform.points", { value: row.avgSkillScore }),
                    ],
                    ["attainment", `${row.avgAttainmentPct}%`],
                    [
                      "authoredPod",
                      `${row.authoredQueueCount}/${row.queuesCount}`,
                    ],
                    [
                      "refGap",
                      gap > 0 ? `${number(gap)} u` : t("command.coveredValue"),
                    ],
                  ] as const
                ).map(([key, value]) => (
                  <div key={key}>
                    <dt className="text-slate-500">{t(`command.${key}`)}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-3 flex justify-between gap-2 text-slate-600">
                <span>
                  {queues.length
                    ? t("command.podFoot", {
                        flags: row.qaFlaggedCount,
                        renewals: row.renewalDueCount,
                      })
                    : t("command.noQueuesIn", { phase })}
                </span>
                <span className="font-semibold text-teal-800">
                  {selected ? t("command.showAll") : t("command.focus")}
                </span>
              </div>
            </button>
          );
        })}
      </div>
      {inbox}
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel
          eyebrow={t("command.workloadEyebrow", { week: model.week })}
          title={t("command.workloadTitle")}
        >
          <PodWorkload pods={model.pods} number={number} />
        </Panel>
        <Panel
          eyebrow={t("command.topEyebrow", {
            count: top.length,
            scope: phase === "all" ? t("command.allPhasesScope") : phase,
          })}
          title={t("command.topTitle")}
          action={
            phase !== "all" || pod !== "all" ? (
              <button
                type="button"
                className="text-xs font-semibold text-teal-800"
                onClick={() => {
                  setPhase("all");
                  setPod("all");
                }}
              >
                {t("command.clear", {
                  count: top.length,
                  total: model.queues.length,
                })}
              </button>
            ) : undefined
          }
        >
          <div className="max-h-80 overflow-auto">
            <Table headers={headers} rows={queueRows(top.slice(0, 10))} />
          </div>
          {top.length > 10 && (
            <details className="mt-3 text-xs">
              <summary className="cursor-pointer text-teal-800">
                {t("command.remainingQueues", { count: top.length - 10 })}
              </summary>
              <div className="mt-2 max-h-80 overflow-auto">
                <Table headers={headers} rows={queueRows(top.slice(10))} />
              </div>
            </details>
          )}
        </Panel>
      </div>
    </>
  );
}

const planKey = (status: string) =>
  status === "Published"
    ? "published"
    : status === "Draft"
      ? "draft"
      : status === "Draft supply"
        ? "supply"
        : "unauthored";

/** Required hours against roster reference (and authored plans) per pod. */
function PodWorkload({
  pods,
  number,
}: {
  pods: {
    id: string;
    name: string;
    operatorCount: number;
    queuesCount: number;
    requiredHours: number;
    refNetHours: number;
    authoredHours: number;
  }[];
  number: (value: number, digits?: number) => string;
}) {
  const t = useFrontlineText();
  const width = 680,
    left = 140,
    right = 120,
    rowHeight = 44,
    top = 8;
  const height = top + pods.length * rowHeight + 8;
  const max = Math.max(
    100,
    ...pods.flatMap((pod) => [
      pod.requiredHours,
      pod.refNetHours,
      pod.authoredHours,
    ]),
  );
  const x = (value: number) => (value / max) * (width - left - right);
  return (
    <>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={t("command.workloadAria")}
      >
        {pods.map((pod, index) => {
          const y = top + index * rowHeight;
          const short = pod.requiredHours > pod.refNetHours;
          return (
            <g key={pod.id}>
              <title>
                {t("command.workloadTip", {
                  name: pod.name,
                  req: number(pod.requiredHours, 1),
                  ref: number(pod.refNetHours, 1),
                  authored: number(pod.authoredHours, 1),
                })}
              </title>
              <text
                x={left - 8}
                y={y + 14}
                textAnchor="end"
                fontSize="12"
                fontWeight="600"
                fill="#0f172a"
              >
                {pod.name}
              </text>
              <text
                x={left - 8}
                y={y + 28}
                textAnchor="end"
                fontSize="10"
                fill="#64748b"
              >
                {t("command.podMeta", {
                  ops: pod.operatorCount,
                  queues: pod.queuesCount,
                })}
              </text>
              <rect
                x={left}
                y={y + 4}
                width={Math.max(2, x(pod.requiredHours))}
                height={10}
                rx={2}
                fill="#0f2f3f"
              />
              <rect
                x={left}
                y={y + 16}
                width={Math.max(2, x(pod.refNetHours))}
                height={10}
                rx={2}
                fill={short ? "#c46337" : "#1d6f61"}
              />
              {pod.authoredHours > 0 && (
                <rect
                  x={left}
                  y={y + 16}
                  width={x(pod.authoredHours)}
                  height={10}
                  rx={2}
                  fill="#325bc5"
                  opacity={0.85}
                />
              )}
              <text
                x={
                  left + Math.max(x(pod.requiredHours), x(pod.refNetHours)) + 6
                }
                y={y + 20}
                fontSize="11"
                fontWeight="600"
                fill="#334155"
              >
                {t("command.reqRefShort", {
                  req: number(pod.requiredHours),
                  ref: number(pod.refNetHours),
                })}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-700">
        {(
          [
            ["#0f2f3f", "legendRequired"],
            ["#1d6f61", "legendHealthy"],
            ["#c46337", "legendShort"],
            ["#325bc5", "legendAuthored"],
          ] as const
        ).map(([color, key]) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <i
              className="inline-block size-2.5 rounded-sm"
              style={{ background: color }}
            />
            {t(`command.${key}`)}
          </span>
        ))}
      </div>
    </>
  );
}

/** Person-level availability on the connected shift. */
export function ShiftAvailability({ board, operatingDate }: Props) {
  const t = useFrontlineText();
  const rows = useScheduleSegments(board, operatingDate);
  const shiftClock = scheduleClock(board.timezone, operatingDate);
  if (!rows.length) return null;
  return (
    <Panel title={t("command.availabilityTitle")}>
      <Table
        headers={[
          t("schedule.person"),
          t("allocation.role"),
          t("command.availability"),
        ]}
        rows={rows.map(({ worker, segments }) => {
          const leave = segments.filter((segment) => segment.kind === "leave");
          return [
            worker.name,
            worker.lead === null
              ? "—"
              : t(worker.lead ? "roleSenior" : "roleOperator"),
            leave.length
              ? leave
                  .map((segment) =>
                    t("command.timeOff", {
                      from: shiftClock(segment.from),
                      to: shiftClock(segment.to),
                    }),
                  )
                  .join(" · ")
              : t("command.scheduled"),
          ];
        })}
      />
    </Panel>
  );
}

/** Shared delivery record across roles: plan, capacity, output and reviews. */
export function SharedDeliveryRecord({
  board,
  operatingDate,
}: Pick<Props, "board" | "operatingDate">) {
  const t = useFrontlineText(),
    number = useNumber();
  const gap = engagementGap(board, operatingDate);
  if (!gap) return null;
  const minutes = staffedMinutes(board, operatingDate);
  const units = (minutes / 60) * gap.plan.rate;
  const completed = board.entries
    .filter(
      (entry) =>
        entry.kind === "WORK" &&
        entry.operatingDate === operatingDate &&
        ["AWAITING_QA", "CLOSED"].includes(entry.status),
    )
    .reduce((sum, entry) => sum + (Number(entry.details.units) || 1), 0);
  const reviews = board.entries.filter(
    (entry) => entry.kind === "QA" && entry.operatingDate === operatingDate,
  ).length;
  return (
    <details className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
      <summary className="cursor-pointer text-sm font-semibold text-teal-800">
        {t("command.deliverySummary")}
      </summary>
      <h2 className="mt-3 text-sm font-semibold">
        {t("command.deliveryTitle")}
      </h2>
      <dl className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
        {(
          [
            [
              "publishedPlan",
              t("command.planValue", {
                version: gap.plan.version,
                volume: number(gap.plan.volume),
              }),
            ],
            [
              "dailyCapacity",
              t("command.capacityValue", {
                hours: number(minutes / 60),
                units: number(units),
              }),
            ],
            [
              "dayGap",
              t("queues.units", {
                units: number(Math.max(0, gap.plan.volume - units)),
              }),
            ],
            [
              "completedWork",
              t("command.completedValue", { units: number(completed) }),
            ],
            ["qualityReviews", t("command.reviewsValue", { count: reviews })],
          ] as const
        ).map(([key, value]) => (
          <div key={key} className="flex justify-between px-3 py-2">
            <dt>{t(`command.${key}`)}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-slate-500">{t("command.capacityNote")}</p>
      <p className="mt-1 text-slate-500">{t("command.sharedNote")}</p>
    </details>
  );
}
