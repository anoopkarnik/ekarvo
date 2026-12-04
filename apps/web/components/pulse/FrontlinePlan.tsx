"use client";

import { useLocale } from "next-intl";
import { useState } from "react";
import {
  Field,
  Input,
  Notice,
  Panel,
  Stat,
  StatGrid,
  Table,
  selectClass,
} from "./ui";
import {
  FrontlineForm,
  NoteField,
  ValueBadge,
  entryDetail,
  useFrontlineText,
  type FrontlineBoard,
  type SaveFrontline,
} from "./FrontlineActions";
import { useScheduleSegments } from "./FrontlineSchedule";
import { engagementGap } from "./FrontlineTeam";
import { useFrontline } from "./useFrontline";

type Props = {
  board: FrontlineBoard;
  operatingDate: string;
  save: SaveFrontline;
};

function usePlanText() {
  const t = useFrontlineText(),
    locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  return { t, number: (value: number) => number.format(value) };
}

function planVersions(board: FrontlineBoard) {
  const published = board.entries
    .filter((entry) => entry.kind === "PLAN" && entry.status === "PUBLISHED")
    .map((entry) => ({
      version: Number(entry.details.version) || 1,
      volume: Number(entry.details.volume) || 0,
      author: entry.details.author || "",
    }));
  const baseline =
    board.plan && !published.some((plan) => plan.version === 1)
      ? [{ version: 1, volume: 250, author: "Operations lead" }]
      : [];
  return [...baseline, ...published].sort((a, b) => a.version - b.version);
}

function Challenges({ board }: { board: FrontlineBoard }) {
  const { t, number } = usePlanText();
  const challenges = board.entries.filter(
    (entry) => entry.kind === "CHALLENGE",
  );
  const volume = board.plan?.volume ?? 0;
  return challenges.length ? (
    <Table
      headers={[
        t("plan.challenge"),
        t("plan.revised"),
        t("plan.delta"),
        t("plan.evidence"),
        t("status"),
      ]}
      rows={challenges.map((entry) => [
        entry.id.split(":").at(-1)?.slice(-8),
        t("plan.perDay", { units: number(Number(entry.details.volume)) }),
        number(Number(entry.details.volume) - volume),
        entryDetail(entry, "note"),
        <ValueBadge key="status" value={entry.status} />,
      ])}
    />
  ) : (
    <p className="text-xs text-slate-600">{t("plan.noChallenges")}</p>
  );
}

/** Senior operator: challenge the published daily volume with evidence. */
export function ForecastChallenge(workspace: {
  organizationId: string;
  accountId: string;
  operatingDate: string;
  from: string;
  through: string;
}) {
  const { board, save } = useFrontline({
    ...workspace,
    page: "forecast-review",
  });
  const { t, number } = usePlanText();
  if (!board.data) return null;
  const plan = board.data.plan;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Panel
        title={t("plan.challengeTitle")}
        description={
          plan
            ? t("plan.challengeBody", {
                version: plan.version,
                volume: number(plan.volume),
              })
            : t("plan.noPlan")
        }
      >
        {plan && (
          <FrontlineForm
            action="submitChallenge"
            label={t("plan.submit")}
            save={save}
          >
            <Field label={t("plan.revisedVolume")}>
              <Input
                type="number"
                name="volume"
                min={1}
                max={100000}
                defaultValue={300}
                required
              />
            </Field>
            <NoteField label={t("plan.rationale")} />
          </FrontlineForm>
        )}
      </Panel>
      <Panel title={t("plan.submitted")}>
        <Challenges board={board.data} />
      </Panel>
    </div>
  );
}

/** Operations lead: weekly plan versions, challenge review and consequences. */
export function WeeklyPlanning({ board, operatingDate, save }: Props) {
  const { t, number } = usePlanText();
  const gap = engagementGap(board, operatingDate);
  const open = board.entries.filter(
    (entry) => entry.kind === "CHALLENGE" && entry.status === "OPEN",
  );
  const [selectedId, setSelected] = useState<string>();
  const selected = open.find((entry) => entry.id === selectedId) ?? open.at(-1);
  if (!gap) return null;
  return (
    <>
      <StatGrid>
        <Stat
          label={t("plan.demand")}
          value={number(gap.plan.volume)}
          note={t("plan.unitsPerDay")}
        />
        <Stat
          label={t("plan.required")}
          value={`${number(gap.requiredHours)} h`}
          note={t("plan.rateNote", { rate: gap.plan.rate })}
        />
        <Stat
          label={t("plan.staffed")}
          value={`${number(gap.supplyHours)} h`}
          note={t("plan.staffedNote")}
        />
        <Stat
          label={t("plan.uncovered")}
          value={number(gap.gapUnits)}
          note={t("plan.unitsPerDay")}
        />
      </StatGrid>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel
          title={t("plan.weeklyTitle")}
          description={t("plan.weeklyBody", {
            version: gap.plan.version,
            volume: number(gap.plan.volume),
          })}
        >
          <dl className="mb-4 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
            {planVersions(board).map((plan) => (
              <div
                key={plan.version}
                className="flex justify-between px-3 py-2"
              >
                <dt>
                  {t("plan.version", {
                    version: plan.version,
                    author: plan.author,
                  })}
                </dt>
                <dd className="font-semibold">
                  {t("plan.perDay", { units: number(plan.volume) })}
                </dd>
              </div>
            ))}
          </dl>
          <h3 className="mb-2 text-sm font-semibold">
            {t("plan.openChallenges", { count: open.length })}
          </h3>
          {selected ? (
            <FrontlineForm
              key={selected.id}
              action="acceptChallenge"
              entry={selected}
              label={t("plan.accept")}
              secondary={{ action: "rejectChallenge", label: t("plan.reject") }}
              save={save}
            >
              <Field label={t("plan.challengeToReview")}>
                <select
                  value={selected.id}
                  onChange={(event) => setSelected(event.target.value)}
                  className={selectClass}
                >
                  {open.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {t("plan.challengeOption", {
                        volume: number(Number(entry.details.volume)),
                        delta: number(
                          Number(entry.details.volume) - gap.plan.volume,
                        ),
                        reason: entryDetail(entry, "note"),
                      })}
                    </option>
                  ))}
                </select>
              </Field>
              <Notice>
                {t("plan.selected", {
                  from: number(gap.plan.volume),
                  to: number(Number(selected.details.volume)),
                })}
              </Notice>
              <Field label={t("plan.rejectReason")}>
                <Input
                  name="note"
                  defaultValue={t("plan.defaultReject")}
                  maxLength={400}
                />
              </Field>
            </FrontlineForm>
          ) : (
            <p className="text-xs text-slate-600">{t("plan.noOpen")}</p>
          )}
        </Panel>
        <Panel title={t("plan.consequences")}>
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
            {(
              [
                ["requiredHours", gap.requiredHours],
                ["availableHours", gap.supplyHours],
                ["uncoveredHours", gap.gapHours],
                ["uncoveredUnits", gap.gapUnits],
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="flex justify-between px-3 py-2">
                <dt>{t(`plan.${key}`)}</dt>
                <dd className="font-semibold">{number(value)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-slate-500">
            {t("plan.consequencesNote")}
          </p>
        </Panel>
      </div>
      <RoleReferences board={board} operatingDate={operatingDate} save={save} />
    </>
  );
}

function RoleReferences({ board, operatingDate }: Props) {
  const { t, number } = usePlanText();
  const rows = useScheduleSegments(board, operatingDate);
  const rate = board.plan?.rate ?? 10;
  const minutes = (
    segments: (typeof rows)[number]["segments"],
    kinds: string[],
  ) =>
    segments
      .filter((segment) => kinds.includes(segment.kind))
      .reduce((sum, segment) => sum + segment.to - segment.from, 0);
  const production = rows.reduce(
    (sum, row) => sum + minutes(row.segments, ["planned", "observed"]),
    0,
  );
  return (
    <Panel
      eyebrow={t("plan.expectationsEyebrow")}
      title={t("plan.referencesTitle")}
      description={t("plan.referencesBody")}
    >
      <Table
        headers={[
          t("schedule.member"),
          t("plan.roleReference"),
          t("plan.explicitFte"),
          t("plan.absence"),
          t("plan.qaBreaks"),
          t("plan.modeledOutput"),
        ]}
        rows={rows.map(({ worker, segments }) => {
          const planned = minutes(segments, ["planned", "observed"]);
          return [
            worker.name,
            t(worker.lead ? "plan.seniorReference" : "plan.operatorReference"),
            number(planned / 480),
            t("qa.minutes", { minutes: minutes(segments, ["leave"]) }),
            t("qa.minutes", { minutes: minutes(segments, ["qa"]) }),
            t("plan.output", {
              units: number((planned / 60) * rate),
              rate: number(rate),
            }),
          ];
        })}
      />
      <div className="mt-3 flex justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs">
        <span>{t("plan.dailyMinutes")}</span>
        <b>{number(production)}</b>
      </div>
    </Panel>
  );
}

/** Connected shift: allocated production FTE and recorded rates per person. */
export function ConnectedThroughput({ board, operatingDate }: Props) {
  const { t, number } = usePlanText();
  const rows = useScheduleSegments(board, operatingDate);
  if (!rows.length) return null;
  const rate = board.plan?.rate ?? 10;
  const minutes = (
    segments: (typeof rows)[number]["segments"],
    kinds: string[],
  ) =>
    segments
      .filter((segment) => kinds.includes(segment.kind))
      .reduce((sum, segment) => sum + segment.to - segment.from, 0);
  return (
    <Panel
      eyebrow={t("perform.connectedEyebrow")}
      title={t("perform.connectedTitle")}
      description={t("perform.connectedBody")}
    >
      <Table
        headers={[
          t("schedule.person"),
          t("allocation.role"),
          t("perform.allocatedFte"),
          t("perform.modeledRate"),
          t("perform.recordedRate"),
          t("perform.recordedQa"),
          t("personal.evidenceColumn"),
        ]}
        rows={rows.map(({ worker, segments }) => {
          const outputs = board.entries.filter(
            (entry) =>
              entry.kind === "WORK" &&
              entry.workerId === worker.id &&
              entry.operatingDate === operatingDate &&
              ["AWAITING_QA", "CLOSED"].includes(entry.status),
          );
          const recorded = minutes(segments, ["observed"]);
          const units = outputs.reduce(
            (sum, entry) => sum + (Number(entry.details.units) || 1),
            0,
          );
          return [
            worker.name,
            worker.lead === null
              ? "—"
              : t(worker.lead ? "roleSenior" : "roleOperator"),
            number(minutes(segments, ["planned", "observed"]) / 480),
            t("perform.rate", { rate: number(rate) }),
            recorded && units
              ? t("perform.rate", { rate: number((units * 60) / recorded) })
              : t("personal.notMeasured"),
            t("qa.minutes", { minutes: minutes(segments, ["qa"]) }),
            t("perform.evidenceRow", {
              records: outputs.length,
              minutes: recorded,
            }),
          ];
        })}
      />
      <p className="mt-3 text-xs text-slate-500">
        {t("perform.connectedNote")}
      </p>
    </Panel>
  );
}
