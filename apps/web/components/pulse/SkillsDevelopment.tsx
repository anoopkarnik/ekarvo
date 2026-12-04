"use client";

import type React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useState } from "react";
import { useTRPC } from "@/trpc/client";
import { PageLink } from "./PageLink";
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
} from "./ui";
import { useFrontlineText } from "./FrontlineActions";

/** Credentials valid through Friday of the planning week count as current. */
const planningEnd = "2026-11-13";

type Scope = {
  organizationId: string;
  accountId: string;
  operatingDate: string;
  fallback?: React.ReactNode;
};

export function SkillsDevelopment({
  organizationId,
  accountId,
  operatingDate,
  fallback,
}: Scope) {
  const t = useFrontlineText(),
    trpc = useTRPC(),
    cache = useQueryClient(),
    locale = useLocale();
  const number = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  const data = useQuery(
    trpc.pulse.workspace.develop.queryOptions({ organizationId, accountId }),
  ).data;
  const change = useMutation(trpc.pulse.frontline.change.mutationOptions());
  const [candidate, setCandidate] = useState<string>();
  const [hours, setHours] = useState(4);
  const [search, setSearch] = useState("");
  const [skill, setSkill] = useState("all");
  const [error, setError] = useState("");
  if (data === null) return <>{fallback}</>;
  if (!data) return null;
  const types = data.performance.types;
  const qualified = (s: { proficiency: string; expires: string }) =>
    s.proficiency !== "Guided" && s.expires >= planningEnd;
  const coverage = types.map((type) => {
    const records = data.roster
      .flatMap((person) => person.skills)
      .filter((s) => s.name === type.skill);
    return {
      type,
      qualified: records.filter(qualified).length,
      guided: records.filter((s) => s.proficiency === "Guided").length,
      renewal: records.filter((s) => s.expires < planningEnd).length,
    };
  });
  const renewals = data.roster.filter((person) =>
    person.skills.some((s) => s.expires < planningEnd),
  ).length;
  const training = data.training;
  const chosen = candidate ?? training?.defaultCandidate ?? "";
  const model = training?.options[`${chosen}|${hours}`];
  const decide = async (decision: "APPROVED" | "REJECTED") => {
    if (!training || !model) return;
    setError("");
    try {
      await change.mutateAsync({
        organizationId,
        accountId,
        operatingDate,
        requestId: crypto.randomUUID(),
        action: "recordSimulation",
        decision,
        payload: JSON.stringify({
          program: "training",
          candidate: chosen,
          hours,
          label: training.label,
          summary: model.summary,
          capacityUnits: model.effects.capacityUnits,
          cost: model.effects.directCost,
        }),
      });
      await cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("unavailable"));
    }
  };
  const query = search.trim().toLowerCase();
  const matches = data.roster.filter(
    (person) =>
      (skill === "all" || person.skills.some((s) => s.name === skill)) &&
      [
        person.id,
        person.name,
        person.team,
        person.role,
        person.supervisor ?? "",
        person.shift,
        ...person.skills.map((s) => s.name),
      ].some((field) => field.toLowerCase().includes(query)),
  );
  const credential = (date: string) =>
    date < "2026-11-09"
      ? t("develop.expired")
      : date < planningEnd
        ? t("develop.expiresWeek")
        : t("develop.current");
  const peopleRows = (people: typeof matches) =>
    people.map((person) => [
      <span key="id">
        <b>{person.name}</b>
        <br />
        {person.id}
      </span>,
      <span key="team">
        {person.team}
        <br />
        {person.shift}
      </span>,
      <span key="role">
        {person.role}
        <br />
        {person.supervisor ?? t("develop.leadsTeam")}
      </span>,
      <span key="skills" className="whitespace-pre-line">
        {person.skills.map((s) => `${s.name} · ${s.proficiency}`).join("\n")}
      </span>,
      <span key="credential">
        {person.credentialExpiry}
        <br />
        {credential(person.credentialExpiry)}
      </span>,
      person.lastPracticed,
    ]);
  const rosterHeaders = [
    t("develop.personId"),
    t("develop.teamShift"),
    t("develop.roleReports"),
    t("develop.skills"),
    t("develop.credential"),
    t("develop.lastPracticed"),
  ];
  const archetypeRows = (rows: typeof data.archetypes) =>
    rows.map((arch) => {
      const members = data.operators.filter(
        (operator) => operator.archetype === arch.name,
      );
      return [
        <span key="name">
          <strong>{arch.name}</strong>
          <br />
          <small className="text-slate-500">{`${arch.id} · ${arch.description}`}</small>
        </span>,
        arch.phase,
        t("perform.rate", { rate: arch.standardRatePerHour }),
        <b key="qualified">
          {t("develop.referenceCredentials", {
            count: members.filter(
              (operator) =>
                ["Independent", "Mentor"].includes(operator.proficiency) &&
                operator.credentialExpires >= planningEnd,
            ).length,
          })}
        </b>,
        t("develop.guided", {
          count: members.filter((operator) => operator.proficiency === "Guided")
            .length,
        }),
        t("develop.notAssessed"),
      ];
    });
  const archetypeHeaders = [
    t("develop.archetype"),
    t("queues.phaseColumn"),
    t("develop.velocity"),
    t("develop.activeQualified"),
    t("develop.inTraining"),
    t("develop.tone"),
  ];
  const quality = data.audit
    ? ((data.audit.audited - data.audit.defects) * 100) / data.audit.audited
    : null;
  return (
    <>
      <StatGrid>
        <Stat
          label={t("develop.roster")}
          value={data.roster.length}
          note={t("develop.rosterNote", { team: data.context.team })}
        />
        <Stat
          label={t("develop.qualifiedEscalation")}
          value={coverage[2]?.qualified ?? 0}
          note={t("develop.qualifiedNote", {
            skill: training?.target.skill ?? "",
          })}
        />
        <Stat
          label={t("develop.review")}
          value={renewals}
          note={t("develop.reviewNote")}
        />
        <Stat
          label={t("develop.candidates")}
          value={training?.candidates.length ?? 0}
          note={t("develop.candidatesNote")}
        />
      </StatGrid>
      {data.archetypes.length > 0 && (
        <Panel
          eyebrow={t("develop.matrixEyebrow", {
            count: data.archetypes.length,
          })}
          title={t("develop.matrixTitle")}
          description={t("develop.matrixBody", {
            count: data.archetypes.length,
          })}
        >
          <Table
            headers={archetypeHeaders}
            rows={archetypeRows(data.archetypes.slice(0, 8))}
          />
          <details className="mt-3 text-xs">
            <summary className="cursor-pointer text-teal-800">
              {t("develop.remainingArchetypes", {
                count: data.archetypes.length - 8,
              })}
            </summary>
            <div className="mt-2">
              <Table
                headers={archetypeHeaders}
                rows={archetypeRows(data.archetypes.slice(8))}
              />
            </div>
          </details>
          <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
            {t("develop.readinessRule")}
          </p>
        </Panel>
      )}
      {data.readiness.length > 0 && (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <Panel
            eyebrow={t("develop.visualEyebrow", {
              count: data.readiness.length,
            })}
            title={t("develop.visualTitle")}
            description={t("develop.visualBody", {
              count: data.operators.length,
            })}
          >
            <ReadinessChart rows={data.readiness.slice(0, 12)} />
          </Panel>
          <Panel
            eyebrow={t("develop.watchEyebrow")}
            title={t("develop.watchTitle", { count: data.watchlist.length })}
            description={t("develop.watchBody")}
          >
            <div className="max-h-64 overflow-auto">
              <Table
                headers={[
                  t("develop.operatorPod"),
                  t("develop.archetypeColumn"),
                  t("develop.skill"),
                  t("develop.condition"),
                ]}
                rows={data.watchlist.slice(0, 15).map((operator) => [
                  <span key="name">
                    <strong>{operator.name}</strong>
                    {` (${operator.id})`}
                    <br />
                    <small className="text-slate-500">
                      {operator.supervisor}
                    </small>
                  </span>,
                  operator.archetype,
                  t("develop.skillValue", {
                    score: operator.effectiveSkillScore,
                    proficiency: operator.effectiveProficiency,
                  }),
                  t("develop.conditionValue", {
                    state: operator.credentialState,
                    date: operator.credentialExpires,
                  }),
                ])}
              />
            </div>
          </Panel>
        </div>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel
          eyebrow={t("develop.coverageEyebrow")}
          title={data.context.queue}
          description={t("develop.coverageBody")}
        >
          <Table
            headers={[
              t("develop.workSkill"),
              t("develop.qualified"),
              t("develop.guidedColumn"),
              t("develop.renewal"),
            ]}
            rows={coverage.map((row) => [
              <span key="type">
                <b>{row.type.label}</b>
                <br />
                {row.type.skill}
              </span>,
              row.qualified,
              row.guided,
              row.renewal,
            ])}
          />
          <p className="mt-3 text-xs text-slate-500">
            {t("develop.coverageNote")}
          </p>
          <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs">
            <strong>{t("develop.constraintTitle")}</strong>
            <p className="my-1">{t("develop.constraintBody")}</p>
            <PageLink page="team-performance">
              {t("develop.inspectTime")}
            </PageLink>
          </div>
        </Panel>
        {training && (
          <Panel
            eyebrow={t("develop.decisionEyebrow")}
            title={t("develop.simulationTitle")}
            description={t("develop.simulationBody", {
              skill: training.target.skill,
              queue: data.context.queue,
            })}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("develop.learner")}>
                <select
                  className={selectClass}
                  value={chosen}
                  onChange={(event) => setCandidate(event.target.value)}
                >
                  {training.candidates.map((person) => (
                    <option key={person.id} value={person.id}>
                      {`${person.name} · ${person.team.split(" · ").at(-1)} / ${person.shift}`}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t("develop.learningTime")}>
                <select
                  className={selectClass}
                  value={hours}
                  onChange={(event) => setHours(Number(event.target.value))}
                >
                  {[4, 8, 12].map((value) => (
                    <option key={value} value={value}>
                      {t("develop.hours", { hours: value })}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {model && (
              <dl className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
                {(
                  [
                    ["waiting", `${number(model.shiftWait, 1)} h`],
                    ["recovered", `${number(model.releasedHours, 1)} h`],
                    [
                      "netCapacity",
                      t("develop.unitsSigned", {
                        value: `${model.effects.capacityUnits > 0 ? "+" : ""}${number(model.effects.capacityUnits, 1)}`,
                      }),
                    ],
                    [
                      model.projectedGapReduction < 0
                        ? "additionalShortfall"
                        : "shortfallAvoided",
                      t("develop.unitsSigned", {
                        value: number(Math.abs(model.projectedGapReduction), 1),
                      }),
                    ],
                    ["cost", `$${number(model.effects.directCost)}`],
                  ] as const
                ).map(([key, value]) => (
                  <div key={key} className="flex justify-between px-3 py-2">
                    <dt>{t(`develop.${key}`)}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <details className="mt-3 text-xs text-slate-600">
              <summary className="cursor-pointer text-teal-800">
                {t("develop.assumptions")}
              </summary>
              <p className="mt-2">
                {t("develop.assumptionsBody", {
                  rate: number(data.context.unitsPerHour, 2),
                })}
              </p>
              <p className="mt-1">{t("develop.followUp")}</p>
            </details>
            {model && !model.eligible && <Notice error>{model.reason}</Notice>}
            {error && <Notice error>{error}</Notice>}
            {data.approved ? (
              <Notice>
                {t("develop.approvedNotice", { label: data.approved.label })}
              </Notice>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!model || change.isPending}
                  onClick={() => decide("REJECTED")}
                >
                  {t("develop.reject")}
                </Button>
                <Button
                  type="button"
                  disabled={!model?.eligible || change.isPending}
                  onClick={() => decide("APPROVED")}
                >
                  {t("develop.approve")}
                </Button>
              </div>
            )}
          </Panel>
        )}
      </div>
      <Panel
        eyebrow={t("develop.evidenceEyebrow")}
        title={t("develop.evidenceTitle")}
        description={t("develop.evidenceBody", {
          team: data.context.team,
          period: data.performance.period,
        })}
      >
        <Table
          headers={[
            t("personal.dimension"),
            t("develop.source"),
            t("personal.result"),
          ]}
          rows={[
            [
              t("personal.dimDomain"),
              t("develop.noDomain"),
              t("personal.insufficient"),
            ],
            [
              t("personal.dimQuality"),
              data.audit ? t("develop.auditSource", data.audit) : "—",
              quality === null
                ? t("personal.notSampled")
                : t("develop.passed", { rate: number(quality, 1) }),
            ],
            [
              t("develop.throughput"),
              t("develop.throughputSource", {
                earned: number(data.performance.total.standardHours, 1),
                productive: number(data.performance.total.productive, 1),
              }),
              t("develop.ofReference", {
                index: number(data.performance.total.index, 1),
              }),
            ],
            [
              t("develop.exposure"),
              t("develop.exposureSource", { period: data.performance.period }),
              t("develop.periodSpecific"),
            ],
            [
              t("develop.independence"),
              t("develop.noPerson"),
              t("personal.insufficient"),
            ],
          ]}
        />
        <p className="mt-3 text-xs text-slate-500">
          {t("develop.evidenceNote")}
        </p>
      </Panel>
      <Panel
        title={t("develop.rosterTitle")}
        description={t("develop.rosterCount", {
          shown: matches.length,
          total: data.roster.length,
        })}
      >
        <div className="mb-3 grid gap-3 sm:grid-cols-2">
          <Field label={t("develop.find")}>
            <Input
              type="search"
              value={search}
              placeholder={t("develop.findPlaceholder")}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
          <Field label={t("develop.skillHeld")}>
            <select
              className={selectClass}
              value={skill}
              onChange={(event) => setSkill(event.target.value)}
            >
              <option value="all">{t("develop.allSkills")}</option>
              {types.map((type) => (
                <option key={type.skill} value={type.skill}>
                  {type.skill}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Table headers={rosterHeaders} rows={peopleRows(matches.slice(0, 6))} />
        {matches.length > 6 && (
          <details className="mt-3 text-xs">
            <summary className="cursor-pointer text-teal-800">
              {t("develop.showMore", { count: matches.length - 6 })}
            </summary>
            <div className="mt-2">
              <Table
                headers={rosterHeaders}
                rows={peopleRows(matches.slice(6))}
              />
            </div>
          </details>
        )}
      </Panel>
    </>
  );
}

/** Qualified / guided / renewal-due operators for the first twelve archetypes. */
function ReadinessChart({
  rows,
}: {
  rows: {
    name: string;
    operatorCount: number;
    qualifiedCount: number;
    guidedCount: number;
  }[];
}) {
  const t = useFrontlineText();
  const width = 680,
    left = 225,
    right = 45,
    rowHeight = 18,
    top = 8;
  const height = top + rows.length * rowHeight + 8;
  const max = Math.max(4, ...rows.map((row) => row.operatorCount));
  const scale = (value: number) => (value / max) * (width - left - right);
  const colors = {
    qualified: "#1d6f61",
    guided: "#3a72c4",
    renewal: "#d97a4a",
  } as const;
  return (
    <>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={t("develop.visualAria")}
      >
        {rows.map((row, index) => {
          const y = top + index * rowHeight;
          const renewal = Math.max(
            0,
            row.operatorCount - row.qualifiedCount - row.guidedCount,
          );
          const q = scale(row.qualifiedCount),
            g = scale(row.guidedCount),
            r = scale(renewal);
          return (
            <g key={row.name}>
              <title>
                {t("develop.visualTip", {
                  name: row.name,
                  qualified: row.qualifiedCount,
                  guided: row.guidedCount,
                  renewal,
                })}
              </title>
              <text
                x={left - 8}
                y={y + 11}
                textAnchor="end"
                fontSize="10.5"
                fill="#182732"
              >
                {row.name.length > 34 ? `${row.name.slice(0, 34)}…` : row.name}
              </text>
              <rect
                x={left}
                y={y + 2}
                width={q}
                height={11}
                fill={colors.qualified}
              />
              <rect
                x={left + q + (g ? 1 : 0)}
                y={y + 2}
                width={g}
                height={11}
                fill={colors.guided}
              />
              <rect
                x={left + q + g + (r ? 2 : 0)}
                y={y + 2}
                width={r}
                height={11}
                fill={colors.renewal}
              />
              <text
                x={left + q + g + r + 8}
                y={y + 11}
                fontSize="10"
                fill="#4f606c"
              >
                {`${row.qualifiedCount}/${row.operatorCount}`}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-700">
        {(Object.keys(colors) as (keyof typeof colors)[]).map((key) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <i
              className="inline-block size-2.5 rounded-sm"
              style={{ background: colors[key] }}
            />
            {t(`develop.legend.${key}`)}
          </span>
        ))}
      </div>
    </>
  );
}
