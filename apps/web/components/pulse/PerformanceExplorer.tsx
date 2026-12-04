"use client";

import type React from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useState } from "react";
import type { PerformanceView } from "@/lib/pulse/prototype-views";
import { useTRPC } from "@/trpc/client";
import { PageLink } from "./PageLink";
import { Field, Input, Panel, Stat, StatGrid, Table, selectClass } from "./ui";
import { useFrontlineText, type FrontlineBoard } from "./FrontlineActions";

type Props = {
  board: FrontlineBoard;
  organizationId: string;
  accountId: string;
  connected?: React.ReactNode;
  /** Records-based views for accounts without a synthetic cohort study. */
  fallback?: React.ReactNode;
};

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Prototype skill rule: QA audits move an operator's effective skill score. */
function auditAdjustments(board: FrontlineBoard) {
  const byExternal = new Map(
    board.workers.map((worker) => [worker.id, worker.externalId]),
  );
  const adjustments = new Map<
    string,
    {
      delta: number;
      passes: number | null;
      flag: string | null;
      reason: string;
      severity: string;
    }
  >();
  const audits = board.entries
    .filter((entry) => entry.kind === "AUDIT" && entry.workerId)
    .sort((a, b) => (a.startsAt ?? "").localeCompare(b.startsAt ?? ""));
  for (const audit of audits) {
    const person = byExternal.get(audit.workerId!);
    if (!person) continue;
    const current = adjustments.get(person) ?? {
      delta: 0,
      passes: null,
      flag: null,
      reason: "",
      severity: "",
    };
    if (audit.status === "PASSED") {
      current.delta += 3;
      current.passes = (current.passes ?? 0) + 1;
      current.flag = null;
    } else {
      const severity = (audit.details.severity ?? "").toLowerCase();
      current.delta -=
        severity === "critical" ? 12 : severity === "major" ? 8 : 4;
      current.passes = 0;
      current.flag = severity || "major";
      current.reason = audit.details.defect ?? "";
      current.severity = severity;
    }
    adjustments.set(person, current);
  }
  return adjustments;
}

export function PerformanceExplorer({
  board,
  organizationId,
  accountId,
  connected,
  fallback,
}: Props) {
  const t = useFrontlineText(),
    trpc = useTRPC(),
    locale = useLocale();
  const number = (value: number, digits = 1) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  const [week, setWeek] = useState<"latest" | "prior">("latest");
  const [team, setTeam] = useState("all");
  const data = useQuery(
    trpc.pulse.workspace.performance.queryOptions({
      organizationId,
      accountId,
    }),
  ).data;
  if (data === null) return <>{fallback}</>;
  if (!data) return null;
  const { study } = data;
  const view = study.views[`${week}|${team}`] as PerformanceView;
  const other = study.views[
    `${week === "latest" ? "prior" : "latest"}|${team}`
  ] as PerformanceView;
  const total = view.total;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-sm text-slate-600">
          {t("perform.subtitle", { queue: study.context.queue })}
        </p>
        <p className="text-right text-xs text-slate-600">
          {t("perform.planningWeek")}
        </p>
      </div>
      <StatGrid>
        <Stat
          label={t("perform.attainment")}
          value={`${number(total.index)}%`}
          note={t("perform.attainmentNote")}
        />
        <Stat
          label={t("perform.gross")}
          value={`${number(total.grossUtilization)}%`}
          note={t("perform.grossNote", {
            productive: number(total.productive),
            paid: number(total.paid, 0),
          })}
        />
        <Stat
          label={t("perform.downtime")}
          value={`${number(total.downtime)} h`}
          note={t("perform.downtimeNote")}
        />
        <Stat
          label={t("perform.span")}
          value={`${number(total.reports / total.leads)}:1`}
          note={t("perform.spanNote", {
            reports: total.reports,
            leads: total.leads,
          })}
        />
      </StatGrid>
      {connected}
      {data.operators.length > 0 && (
        <OperatorInsights
          board={board}
          operators={data.operators}
          pods={data.pods}
        />
      )}
      <Panel
        eyebrow={t("perform.cohortEyebrow")}
        title={t("perform.cohortTitle")}
        description={t("perform.cohortBody", {
          period: view.period,
          queue: study.context.queue,
        })}
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <Field label={t("team")}>
            <select
              className={selectClass}
              value={team}
              onChange={(event) => setTeam(event.target.value)}
            >
              <option value="all">{t("perform.allTeams")}</option>
              {study.teams.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("perform.week")}>
            <select
              className={selectClass}
              value={week}
              onChange={(event) =>
                setWeek(event.target.value as "latest" | "prior")
              }
            >
              <option value="latest">{t("perform.latestWeek")}</option>
              <option value="prior">{t("perform.priorWeek")}</option>
            </select>
          </Field>
        </div>
        <Table
          headers={[
            t("team"),
            t("perform.items"),
            t("perform.itemsPerHour"),
            t("perform.weightedPerHour"),
            t("perform.attainmentColumn"),
            t(
              week === "latest"
                ? "perform.changePrior"
                : "perform.changeLatest",
            ),
            t("perform.complexMix"),
          ]}
          rows={view.cohorts.map((cohort) => {
            const previous = other.cohorts.find(
              (row) => row.team === cohort.team,
            );
            const delta = previous ? cohort.index - previous.index : 0;
            return [
              cohort.team,
              number(cohort.units, 0),
              number(cohort.rawRate, 2),
              number(cohort.weightedUnits / cohort.productive, 2),
              `${number(cohort.index)}%`,
              t("perform.points", {
                value: `${delta > 0 ? "+" : ""}${number(delta)}`,
              }),
              `${number((100 * (cohort.work[2] ?? 0)) / cohort.units)}%`,
            ];
          })}
        />
        <p className="mt-3 text-xs text-slate-500">{t("perform.cohortNote")}</p>
      </Panel>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <TimePanel view={view} number={number} />
        <Panel
          eyebrow={t("perform.benchmarkEyebrow")}
          title={t("perform.benchmarkTitle")}
          description={t("perform.benchmarkBody", {
            minutes: number(study.context.standardMinutes),
          })}
        >
          <Table
            headers={[
              t("perform.workType"),
              t("perform.completed"),
              t("perform.weight"),
              t("perform.stdMinutes"),
            ]}
            rows={view.types.map((type, index) => [
              type.label,
              number(total.work[index] ?? 0, 0),
              `${number(type.weight, 2)}×`,
              number(type.standardMinutes),
            ])}
          />
          <p className="mt-3 text-xs text-slate-600">
            {t("perform.benchmarkNote", {
              earned: number(total.standardHours),
              productive: number(total.productive),
              index: number(total.index),
            })}
          </p>
        </Panel>
      </div>
      <Panel
        eyebrow={t("perform.structureEyebrow")}
        title={t("perform.structureTitle")}
      >
        <Table
          headers={[
            t("team"),
            t("perform.leads"),
            t("perform.reports"),
            t("perform.spanLead"),
            t("perform.skillWait"),
          ]}
          rows={view.cohorts.map((cohort) => [
            cohort.team,
            number(cohort.leads, 0),
            number(cohort.reports, 0),
            `${number(cohort.reports / cohort.leads)}:1`,
            `${number(cohort.skillWait)} h`,
          ])}
        />
        <p className="mt-3 text-xs text-slate-600">
          {t("perform.reworkNote", {
            units: number(study.context.reworkUnits),
            hours: number(study.context.reworkHours),
          })}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <PageLink page="skills-readiness">
            {t("perform.reviewSkills")}
          </PageLink>
          <PageLink page="quality-coaching">
            {t("perform.inspectAudits")}
          </PageLink>
        </div>
      </Panel>
    </>
  );
}

const timeColors = {
  productive: "#1d6f61",
  leave: "#4a7bb5",
  support: "#608496",
  training: "#8072b8",
  downtime: "#c46337",
  idle: "#d4a24c",
} as const;

function TimePanel({
  view,
  number,
}: {
  view: PerformanceView;
  number: (value: number, digits?: number) => string;
}) {
  const t = useFrontlineText();
  const total = view.total;
  const segments = (Object.keys(timeColors) as (keyof typeof timeColors)[]).map(
    (key) => ({ key, hours: total[key] }),
  );
  return (
    <Panel eyebrow={t("perform.timeEyebrow")} title={t("perform.timeTitle")}>
      <div
        className="flex h-4 gap-0.5 overflow-hidden rounded"
        role="img"
        aria-label={t("perform.timeAria")}
      >
        {segments.map(({ key, hours }) =>
          hours > 0 ? (
            <span
              key={key}
              title={`${t(`perform.time.${key}`)}: ${number(hours)} h`}
              style={{
                width: `${(hours * 100) / total.paid}%`,
                background: timeColors[key],
              }}
            />
          ) : null,
        )}
      </div>
      <div className="my-3 flex flex-wrap gap-3 text-xs text-slate-700">
        {segments.map(({ key, hours }) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <i
              className="inline-block size-2.5 rounded-sm"
              style={{ background: timeColors[key] }}
            />
            {`${t(`perform.time.${key}`)} (${number(hours)}h)`}
          </span>
        ))}
      </div>
      <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
        {(
          [
            ["paid", total.paid],
            ["productiveWork", total.productive],
            ["leaveRow", total.leave],
            ["trainingRow", total.training],
            ["downtimeRow", total.downtime],
            ["supportRow", total.support],
            ["idleRow", total.idle],
          ] as const
        ).map(([key, hours]) => (
          <div key={key} className="flex justify-between px-3 py-2">
            <dt>{t(`perform.rows.${key}`)}</dt>
            <dd className="font-semibold">{`${number(hours)} h`}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-slate-500">
        {t("perform.timeNote", { wait: number(total.skillWait) })}
      </p>
      <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs">
        <strong>
          {t("perform.net", { value: number(total.netUtilization) })}
        </strong>
        <p className="mt-1">{t("perform.netNote")}</p>
      </div>
    </Panel>
  );
}

type Operator = {
  id: string;
  name: string;
  shift: string;
  supervisorId: string;
  supervisor: string;
  queueName: string;
  archetype: string;
  targetRate: number;
  demonstratedRate: number;
  skillScore: number;
  qaPassRate: string;
  consecutivePasses: number;
};

function OperatorInsights({
  board,
  operators,
  pods,
}: {
  board: FrontlineBoard;
  operators: Operator[];
  pods: { id: string; name: string; team: string }[];
}) {
  const t = useFrontlineText(),
    locale = useLocale();
  const [search, setSearch] = useState("");
  const [pod, setPod] = useState("all");
  const [filter, setFilter] = useState("all");
  const adjustments = auditAdjustments(board);
  const roster = operators.map((operator) => {
    const adjustment = adjustments.get(operator.id);
    const delta = adjustment?.delta ?? 0;
    return {
      ...operator,
      attainment: round1(
        (operator.demonstratedRate / operator.targetRate) * 100,
      ),
      effective: Math.max(50, Math.min(100, operator.skillScore + delta)),
      delta,
      flag: adjustment?.flag ?? null,
      reason: adjustment?.reason ?? "",
      passes: adjustment?.passes ?? operator.consecutivePasses,
      audited: Boolean(adjustment),
    };
  });
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const podRows = pods.map((row) => {
    const members = roster.filter(
      (operator) => operator.supervisorId === row.id,
    );
    const mean = (pick: (operator: (typeof roster)[number]) => number) =>
      members.length
        ? round1(
            members.reduce((sum, operator) => sum + pick(operator), 0) /
              members.length,
          )
        : 0;
    return {
      ...row,
      count: members.length,
      attainment: mean((operator) => operator.attainment),
      skill: mean((operator) => operator.effective),
      flagged: members.some((operator) => operator.flag),
    };
  });
  const adjusted = roster.filter((operator) => operator.audited);
  const query = search.trim().toLowerCase();
  const visible = roster.filter(
    (operator) =>
      (pod === "all" || operator.supervisorId === pod) &&
      (filter !== "adjusted" || operator.delta !== 0 || operator.flag) &&
      (filter !== "flagged" || operator.flag) &&
      (filter !== "below" || operator.attainment < 98) &&
      (!query ||
        `${operator.name} ${operator.id} ${operator.queueName} ${operator.archetype} ${operator.supervisor}`
          .toLowerCase()
          .includes(query)),
  );
  return (
    <>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel
          eyebrow={t("perform.podEyebrow", {
            pods: pods.length,
            operators: roster.length,
          })}
          title={t("perform.podTitle")}
          description={t("perform.podBody")}
        >
          <PodChart pods={podRows} />
          <details className="mt-3 text-xs">
            <summary className="cursor-pointer text-teal-800">
              {t("perform.podTable")}
            </summary>
            <div className="mt-2">
              <Table
                headers={[
                  t("perform.pod"),
                  t("perform.attainmentColumn"),
                  t("perform.skill"),
                  t("perform.operatorsColumn"),
                ]}
                rows={podRows.map((row) => [
                  row.name,
                  `${format.format(row.attainment)}%`,
                  format.format(row.skill),
                  row.count,
                ])}
              />
            </div>
          </details>
        </Panel>
        <Panel
          eyebrow={t("perform.ledgerEyebrow")}
          title={t("perform.ledgerTitle", { count: adjusted.length })}
          description={t("perform.ledgerBody")}
        >
          {adjusted.length ? (
            <Table
              headers={[
                t("perform.operator"),
                t("perform.baseEffective"),
                t("perform.outcome"),
                t("status"),
              ]}
              rows={adjusted.map((operator) => [
                `${operator.name} (${operator.id})`,
                `${operator.skillScore} → ${operator.effective} pts${operator.delta ? ` (${operator.delta > 0 ? "+" : ""}${operator.delta})` : ""}`,
                operator.reason || t("perform.streakBoost"),
                operator.flag
                  ? t("perform.needsCoaching")
                  : t("perform.onTrack"),
              ])}
            />
          ) : (
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
              {t("perform.noAdjustments")}
            </p>
          )}
        </Panel>
      </div>
      <Panel
        eyebrow={t("perform.rosterEyebrow", {
          total: roster.length,
          shown: visible.length,
        })}
        title={t("perform.rosterTitle")}
        description={t("perform.rosterBody")}
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Field label={t("perform.search")}>
            <Input
              type="search"
              value={search}
              placeholder={t("perform.searchPlaceholder")}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
          <Field label={t("perform.seniorPod")}>
            <select
              className={selectClass}
              value={pod}
              onChange={(event) => setPod(event.target.value)}
            >
              <option value="all">
                {t("perform.allPods", { count: roster.length })}
              </option>
              {podRows.map((row) => (
                <option key={row.id} value={row.id}>
                  {`${row.name} (${row.count})`}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("perform.filter")}>
            <select
              className={selectClass}
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">
                {t("perform.allOperators", { count: roster.length })}
              </option>
              <option value="adjusted">
                {t("perform.adjusted", {
                  count: roster.filter(
                    (operator) => operator.delta !== 0 || operator.flag,
                  ).length,
                })}
              </option>
              <option value="flagged">
                {t("perform.flagged", {
                  count: roster.filter((operator) => operator.flag).length,
                })}
              </option>
              <option value="below">{t("perform.below")}</option>
            </select>
          </Field>
        </div>
        <div className="max-h-96 overflow-auto">
          <Table
            headers={[
              t("perform.practitioner"),
              t("perform.supervisor"),
              t("perform.primaryQueue"),
              t("perform.targetVelocity"),
              t("perform.attainmentColumn"),
              t("perform.effectiveSkill"),
              t("perform.qaFlag"),
            ]}
            rows={visible.slice(0, 30).map((operator) => [
              <span key="name">
                <strong>{operator.name}</strong>{" "}
                <small className="text-slate-500">{operator.id}</small>
                <br />
                <small className="text-slate-500">{operator.shift}</small>
              </span>,
              operator.supervisor,
              <span key="queue">
                <strong>{operator.queueName}</strong>
                <br />
                <small className="text-slate-500">{operator.archetype}</small>
              </span>,
              t("perform.velocity", {
                target: operator.targetRate,
                actual: operator.demonstratedRate,
              }),
              <strong key="attainment">{`${format.format(operator.attainment)}%`}</strong>,
              t("perform.points", { value: `${operator.effective}` }),
              operator.flag
                ? t("perform.defect", { severity: operator.flag })
                : t("perform.passStreak", {
                    rate: operator.qaPassRate,
                    streak: operator.passes,
                  }),
            ])}
          />
        </div>
        {visible.length > 30 && (
          <p className="mt-3 text-xs text-slate-500">
            {t("perform.showing", { count: visible.length })}
          </p>
        )}
      </Panel>
    </>
  );
}

/** Pod bubbles: attainment (y) against effective skill (x), one series. */
function PodChart({
  pods,
}: {
  pods: {
    id: string;
    name: string;
    attainment: number;
    skill: number;
    flagged: boolean;
  }[];
}) {
  const t = useFrontlineText();
  const width = 560,
    height = 300,
    left = 56,
    plotRight = 380,
    top = 16,
    bottom = 44;
  const xs = [84, 90] as const,
    ys = [98, 110] as const;
  const clamp = (value: number, [low, high]: readonly [number, number]) =>
    Math.min(high, Math.max(low, value));
  const x = (value: number) =>
    left + ((clamp(value, xs) - xs[0]) / (xs[1] - xs[0])) * (plotRight - left);
  const y = (value: number) =>
    height -
    bottom -
    ((clamp(value, ys) - ys[0]) / (ys[1] - ys[0])) * (height - top - bottom);
  // Labels sit in a column to the right, ordered by height, joined by leader lines.
  const labelled = pods
    .slice()
    .sort((a, b) => b.attainment - a.attainment || b.skill - a.skill)
    .map((pod, index) => ({ pod, labelY: top + 24 + index * 34 }));
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full"
      role="img"
      aria-label={t("perform.podAria")}
    >
      {[98, 102, 106, 110].map((tick) => (
        <g key={`y${tick}`}>
          <line
            x1={left}
            x2={plotRight}
            y1={y(tick)}
            y2={y(tick)}
            stroke="#e2e8f0"
          />
          <text
            x={left - 8}
            y={y(tick) + 4}
            textAnchor="end"
            fontSize="11"
            fill="#64748b"
          >
            {`${tick}%`}
          </text>
        </g>
      ))}
      {[84, 86, 88, 90].map((tick) => (
        <text
          key={`x${tick}`}
          x={x(tick)}
          y={height - bottom + 16}
          textAnchor="middle"
          fontSize="11"
          fill="#64748b"
        >
          {tick}
        </text>
      ))}
      <line
        x1={left}
        x2={plotRight}
        y1={y(100)}
        y2={y(100)}
        stroke="#0f766e"
        strokeDasharray="5 4"
      />
      <text
        x={plotRight - 4}
        y={y(100) - 6}
        textAnchor="end"
        fontSize="11"
        fill="#334155"
      >
        {t("perform.targetLine")}
      </text>
      <line
        x1={x(85)}
        x2={x(85)}
        y1={top}
        y2={height - bottom}
        stroke="#94a3b8"
        strokeDasharray="5 4"
      />
      <text x={x(85) + 6} y={top + 10} fontSize="11" fill="#334155">
        {t("perform.benchmarkLine")}
      </text>
      {labelled.map(({ pod, labelY }) => (
        <g key={pod.id}>
          <title>{`${pod.name} · ${pod.attainment}% · ${pod.skill} pts`}</title>
          <polyline
            points={`${x(pod.skill)},${y(pod.attainment)} ${plotRight + 14},${labelY} ${plotRight + 22},${labelY}`}
            fill="none"
            stroke="#94a3b8"
            strokeWidth={1}
          />
          <circle
            cx={x(pod.skill)}
            cy={y(pod.attainment)}
            r={6}
            fill={pod.flagged ? "#d97706" : "#0d9488"}
            stroke="#ffffff"
            strokeWidth={2}
          />
          <text
            x={plotRight + 26}
            y={labelY - 2}
            fontSize="11"
            fontWeight="600"
            fill="#0f172a"
          >
            {pod.name}
          </text>
          <text x={plotRight + 26} y={labelY + 12} fontSize="11" fill="#475569">
            {`${pod.attainment}% · ${pod.skill}pt${pod.flagged ? ` · ${t("perform.penalty")}` : ""}`}
          </text>
        </g>
      ))}
      <text
        x={left + (plotRight - left) / 2}
        y={height - 6}
        textAnchor="middle"
        fontSize="11"
        fill="#475569"
      >
        {t("perform.skillAxis")}
      </text>
      <text
        transform={`translate(14 ${top + (height - top - bottom) / 2}) rotate(-90)`}
        textAnchor="middle"
        fontSize="11"
        fill="#475569"
      >
        {t("perform.attainmentShort")}
      </text>
    </svg>
  );
}
