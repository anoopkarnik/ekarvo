"use client";

import { useLocale } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { FrontlinePage } from "@/lib/pulse/frontline/state";
import { useTRPC } from "@/trpc/client";
import { Button, Field, Input, Metric, Notice, Panel, Table } from "./ui";
import { LaunchRegisterSection } from "./PlanningLaunches";
import {
  IntakeReview,
  OperatorIntake,
  QueueIntakeClose,
} from "./FrontlineIntake";
import {
  ConnectedDaySummary,
  OperatorPacing,
  QueueWorkload,
  RecoveryReceipts,
} from "./FrontlineDay";
import {
  EntryActions,
  FrontlineForm,
  NoteField,
  SelectField,
  TimeFields,
  ValueBadge,
  entryDetail,
  useFrontlineText,
  type Entry,
  type FrontlineBoard,
  type SaveFrontline,
} from "./FrontlineActions";
import { selectClass } from "./ui";
import { useFrontline } from "./useFrontline";
import { ConnectedThroughput, WeeklyPlanning } from "./FrontlinePlan";
import { PerformanceExplorer } from "./PerformanceExplorer";
import { WorkQueuesBoard } from "./FrontlineQueues";
import { SkillsDevelopment } from "./SkillsDevelopment";
import { CapabilityForecast } from "./WorkspaceStudies";
import {
  OpsAttention,
  OpsCommandBanner,
  SharedDeliveryRecord,
  ShiftAvailability,
} from "./FrontlineCommand";
import {
  PersonalBatches,
  PersonalDevelopment,
  PersonalQuality,
  PersonalWork,
} from "./FrontlinePersonal";
import { QaLearning } from "./FrontlineLearning";
import { AuditWorkbench, DeliveryQuality, QaDeskSummary } from "./FrontlineQa";
import { ShiftTimeline } from "./FrontlineSchedule";
import { OnboardingTracker } from "./FrontlineOnboarding";
import {
  AllocationEditor,
  AllocationMatrix,
  AllocationSummary,
} from "./FrontlineAllocations";
import {
  CoverageDecision,
  QueueAssignments,
  TeamDayActions,
  TeamDayMetrics,
  TrackedIntake,
  WorkSummary,
} from "./FrontlineTeam";

type WorkspaceProps = {
  organizationId: string;
  accountId: string;
  page: string;
  operatingDate: string;
  from: string;
  through: string;
  portfolio?: boolean;
};
type BoardProps = {
  board: FrontlineBoard;
  operatingDate: string;
  save: SaveFrontline;
};

export function FrontlineViews(workspace: WorkspaceProps) {
  const { organizationId, accountId, page, operatingDate } = workspace;
  const t = useFrontlineText();
  const { board, save } = useFrontline(workspace);
  if (board.isPending) return <Notice>{t("loading")}</Notice>;
  if (board.isError)
    return (
      <Notice error>
        {board.error.message || t("unavailable")}{" "}
        <Button type="button" variant="outline" onClick={() => board.refetch()}>
          {t("retry")}
        </Button>
      </Notice>
    );
  const props = { board: board.data, operatingDate, save };
  switch (page) {
    case "operations-desk": {
      const scoped = { ...props, organizationId, accountId };
      const inbox = (
        <WorkDocket {...props} exceptions title="day.liveExceptions" />
      );
      return (
        <>
          <OpsAttention {...scoped} />
          <OpsCommandBanner
            {...scoped}
            inbox={inbox}
            fallback={
              <>
                <ConnectedDaySummary {...props} />
                <ShiftTimeline {...props} />
                {inbox}
              </>
            }
          />
          <WeeklyPlanning {...props} />
          <ShiftAvailability {...scoped} />
          <Leave {...props} />
          <QueueIntakeClose {...props} />
          <SharedDeliveryRecord {...scoped} />
        </>
      );
    }
    case "team-day-board":
      return (
        <>
          <RecoveryReceipts
            board={props.board}
            operatingDate={operatingDate}
            accountId={accountId}
          />
          <TeamDayActions {...props} />
          <ShiftTimeline {...props} />
          <TeamDayMetrics {...props} />
          <WorkDocket {...props} exceptions title="day.liveExceptions" />
          <CoverageDecision
            {...props}
            organizationId={organizationId}
            accountId={accountId}
          />
          <IntakeReview {...props} />
        </>
      );
    case "whole-day-allocations":
      return (
        <>
          <AllocationSummary {...props} />
          <AllocationEditor {...props} />
          <ShiftTimeline {...props} />
          <AllocationMatrix {...props} />
          <details className="rounded-xl border border-slate-200 bg-white p-5">
            <summary className="cursor-pointer text-sm font-semibold text-teal-800">
              {t("allocation.records")}
            </summary>
            <div className="mt-4 space-y-5">
              <ShiftForm {...props} />
              <Schedule {...props} edit />
            </div>
          </details>
        </>
      );
    case "work-queues":
      return (
        <>
          <WorkQueuesBoard
            {...props}
            organizationId={organizationId}
            accountId={accountId}
            fallback={
              <>
                <QueueWorkload {...props} />
                <QueuePerformance {...props} />
                <WorkDocket {...props} create />
              </>
            }
          />
          <Handovers {...props} />
        </>
      );
    case "queue-assignments":
      return <QueueAssignments {...props} />;
    case "work-coaching":
      return (
        <>
          <WorkSummary {...props} />
          <TrackedIntake {...props} />
          <WorkDocket {...props} />
          <Coaching {...props} />
        </>
      );
    case "qa-desk":
      return (
        <>
          <QaDeskSummary {...props} />
          <WorkDocket {...props} quality title="day.independentQa" />
          <Quality
            {...props}
            title={t("qa.disposition")}
            empty={t("qa.noReviews")}
          />
          <AuditWorkbench {...props} />
          <QaLearning {...props} />
        </>
      );
    case "quality-coaching":
      return (
        <>
          <DeliveryQuality {...props} />
          <QaLearning {...props} />
        </>
      );
    case "team-performance":
      return (
        <PerformanceExplorer
          board={props.board}
          organizationId={organizationId}
          accountId={accountId}
          connected={<ConnectedThroughput {...props} />}
          fallback={
            <>
              <Performance {...props} />
              <QueuePerformance {...props} />
            </>
          }
        />
      );
    case "leave-availability":
    case "team-requests":
    case "my-requests":
      return <Leave {...props} />;
    case "onboarding-tracker":
      return (
        <>
          <OnboardingTracker {...props} />
          {props.board.role === "OPS_MANAGER" && (
            <LaunchRegisterSection
              organizationId={organizationId}
              accountId={accountId}
              operatingDate={operatingDate}
            />
          )}
        </>
      );
    case "skills-readiness":
      return (
        <SkillsDevelopment
          organizationId={organizationId}
          accountId={accountId}
          operatingDate={operatingDate}
          fallback={
            <>
              <Skills {...props} />
              <CapabilityForecast {...workspace} />
            </>
          }
        />
      );
    case "my-day":
      return (
        <>
          <RecoveryReceipts
            board={props.board}
            operatingDate={operatingDate}
            accountId={accountId}
          />
          <OperatorPacing {...props} />
          <ShiftTimeline {...props} />
          <PersonalBatches {...props}>
            <WorkDocket {...props} title="day.canonicalBatches" />
          </PersonalBatches>
          <OperatorIntake {...props} />
        </>
      );
    case "assigned-work":
      return (
        <>
          <PersonalWork {...props} />
          {board.data.entries.some((entry) => entry.kind === "WORK") && (
            <WorkDocket {...props} />
          )}
        </>
      );
    case "my-quality":
      return <PersonalQuality {...props} />;
    case "my-development":
      return (
        <>
          <PersonalDevelopment {...props} />
          <QaLearning {...props} />
        </>
      );
    default:
      return null;
  }
}

const workerLabel = (board: FrontlineBoard, id: string | null) =>
  board.workers.find((worker) => worker.id === id)?.name;
const queueLabel = (board: FrontlineBoard, id: string | null) =>
  board.queues.find((queue) => queue.id === id)?.name;
const teamLabel = (board: FrontlineBoard, id: string | null) =>
  board.teams.find((team) => team.id === id)?.name;

function useTime(board: FrontlineBoard) {
  const locale = useLocale();
  const clock = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: board.timezone,
  });
  return (start: Date | string | null, end: Date | string | null) =>
    start && end
      ? `${clock.format(new Date(start))}–${clock.format(new Date(end))}`
      : "—";
}

function OptionFields({
  board,
  worker = false,
}: {
  board: FrontlineBoard;
  worker?: boolean;
}) {
  const t = useFrontlineText();
  const [team, setTeam] = useState("");
  return (
    <>
      <Field label={t("team")}>
        <select
          name="teamId"
          required
          value={team}
          onChange={(event) => setTeam(event.currentTarget.value)}
          className="min-h-10 rounded-md border border-slate-300 bg-white px-3 py-2"
        >
          <option value="">{t("choose")}</option>
          {board.teams.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </Field>
      {worker && (
        <SelectField
          key={`worker:${team}`}
          name="workerId"
          label={t("worker")}
          options={board.workers
            .filter(({ teamId }) => !team || teamId === team)
            .map(({ id, name }) => [id, name])}
        />
      )}
      <SelectField
        key={`queue:${team}`}
        label={t("queue")}
        name="workTypeId"
        options={board.queues
          .filter(({ teamIds }) => !team || teamIds.includes(team))
          .map(({ id, name }) => [id, name])}
      />
    </>
  );
}

function Schedule({
  board,
  operatingDate,
  save,
  edit = false,
}: BoardProps & { edit?: boolean }) {
  const t = useFrontlineText(),
    time = useTime(board);
  const shifts = board.entries.filter(
    (entry) =>
      entry.kind === "SHIFT" &&
      entry.operatingDate === operatingDate &&
      (entry.status === "PUBLISHED" || (edit && entry.status === "DRAFT")),
  );
  const liveSchedule = shifts.filter((entry) => entry.status === "PUBLISHED");
  const seenWorkers = new Set(liveSchedule.map((entry) => entry.workerId));
  const imported = board.evidence.filter(
    (record) => record.kind === "SHIFT" && !seenWorkers.has(record.workerId),
  );
  const rows = [
    ...shifts.map((entry) => [
      workerLabel(board, entry.workerId),
      queueLabel(board, entry.workTypeId),
      time(entry.startsAt, entry.endsAt),
      <ValueBadge key="status" value={entry.status} />,
      edit ? (
        <EntryActions
          key="actions"
          entry={entry}
          board={board}
          save={save}
          operatingDate={operatingDate}
        />
      ) : null,
    ]),
    ...imported.map((row) => [
      workerLabel(board, row.workerId),
      queueLabel(board, row.workTypeId),
      time(row.start, row.end),
      <ValueBadge key="status" value="PUBLISHED" />,
      null,
    ]),
  ];
  const trackBlocks = [
    ...liveSchedule.map((entry) => ({
      workerId: entry.workerId,
      start: entry.startsAt,
      end: entry.endsAt,
      label: queueLabel(board, entry.workTypeId) || entry.subject,
      tone: "bg-teal-200 text-teal-950",
    })),
    ...imported.map((row) => ({
      workerId: row.workerId,
      start: row.start,
      end: row.end,
      label: queueLabel(board, row.workTypeId) || t("scheduled"),
      tone: "bg-teal-200 text-teal-950",
    })),
    ...board.evidence
      .filter((row) => row.kind === "TIME_ENTRY" && row.start && row.end)
      .map((row) => ({
        workerId: row.workerId,
        start: row.start,
        end: row.end,
        label: t(
          row.activity === "PRODUCTIVE"
            ? "day.recordedWork"
            : "day.nonProduction",
        ),
        tone:
          row.activity === "PRODUCTIVE"
            ? "bg-cyan-200 text-cyan-950"
            : "bg-violet-200 text-violet-950",
      })),
    ...board.entries
      .filter(
        (entry) =>
          entry.kind === "LEAVE" &&
          entry.status === "APPROVED" &&
          entry.operatingDate === operatingDate,
      )
      .map((entry) => ({
        workerId: entry.workerId,
        start: entry.startsAt,
        end: entry.endsAt,
        label: t("leave"),
        tone: "bg-amber-100 text-amber-950",
      })),
  ];
  const timelineWorkers = board.workers.filter(({ id }) =>
    trackBlocks.some(
      (block) => block.workerId === id && block.start && block.end,
    ),
  );
  const formatter = new Intl.DateTimeFormat("en-CA", {
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
    timeZone: board.timezone,
  });
  const shiftMinute = (value: string) => {
    const clock = formatter.formatToParts(new Date(value));
    return (
      60 * Number(clock.find(({ type }) => type === "hour")?.value ?? 0) +
      Number(clock.find(({ type }) => type === "minute")?.value ?? 0)
    );
  };
  const displayed = trackBlocks.filter((row) => row.start && row.end);
  const regular = displayed.every(
    (row) =>
      shiftMinute(row.start!) >= 540 &&
      shiftMinute(row.end!) <= 1020 &&
      shiftMinute(row.end!) > shiftMinute(row.start!),
  );
  const startMinute = regular ? 540 : 0;
  const endMinute = regular ? 1020 : 1440;
  const duration = endMinute - startMinute;
  const axis = regular
    ? ["09:00", "11:00", "13:00", "15:00", "17:00"]
    : ["00:00", "06:00", "12:00", "18:00", "24:00"];
  const title = edit
    ? "day.allocationMatrix"
    : board.role === "OPERATOR"
      ? "day.atAGlance"
      : "day.teamAllocation";
  return (
    <Panel title={t(rows.length || edit ? title : "day.noSchedule")}>
      {timelineWorkers.length > 0 && (
        <div className="mb-5 overflow-x-auto" aria-hidden="true">
          <div className="min-w-[34rem] space-y-2">
            <div className="ml-36 flex justify-between gap-2 border-b border-slate-200 pb-1 text-xs tabular-nums text-slate-500">
              {axis.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
            {timelineWorkers.map((worker) => (
              <div
                key={worker.id}
                className="grid grid-cols-[8rem_1fr] items-center gap-4"
              >
                <span
                  className="truncate text-xs font-medium"
                  title={worker.name}
                >
                  {worker.name}
                </span>
                <div className="relative h-7 rounded-md bg-slate-100">
                  {trackBlocks
                    .filter(
                      (block) =>
                        block.workerId === worker.id &&
                        block.start &&
                        block.end,
                    )
                    .map((block, index) => {
                      const left = shiftMinute(block.start!);
                      const measuredEnd = shiftMinute(block.end!);
                      const right = measuredEnd > left ? measuredEnd : 1440;
                      return (
                        <span
                          key={index}
                          title={`${block.label} · ${time(block.start, block.end)}`}
                          style={{
                            left: `${((left - startMinute) * 100) / duration}%`,
                            width: `${((right - left) * 100) / duration}%`,
                          }}
                          className={`absolute inset-y-0.5 truncate rounded px-1 text-xs leading-6 ${block.tone}`}
                        >
                          {block.label}
                        </span>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {rows.length ? (
        <Table
          headers={[t("worker"), t("queue"), t("interval"), t("status"), ""]}
          rows={rows}
        />
      ) : (
        <Notice>{t("scheduleEmpty")}</Notice>
      )}
    </Panel>
  );
}

function ShiftForm({ board, save }: BoardProps) {
  const t = useFrontlineText();
  return (
    <Panel title={t("createShift")}>
      <FrontlineForm action="createShift" label={t("createShift")} save={save}>
        <div className="grid gap-3 sm:grid-cols-3">
          <OptionFields board={board} worker />
        </div>
        <TimeFields />
        <NoteField label={t("notes")} required={false} />
      </FrontlineForm>
    </Panel>
  );
}

const priorityRank: Record<string, number> = {
  CRITICAL: 0,
  HIGH: 1,
  NORMAL: 2,
};

function WorkDocket({
  board,
  operatingDate,
  save,
  create = false,
  quality = false,
  exceptions = false,
  title,
}: BoardProps & {
  create?: boolean;
  quality?: boolean;
  exceptions?: boolean;
  title?: string;
}) {
  const t = useFrontlineText();
  const [queue, setQueue] = useState("");
  const [owner, setOwner] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const items = board.entries
    .filter(
      (entry) =>
        entry.kind === "WORK" &&
        (quality
          ? entry.status === "AWAITING_QA"
          : exceptions
            ? ["ESCALATED", "REWORK"].includes(entry.status)
            : true),
    )
    .filter(
      (entry) =>
        (!queue || entry.workTypeId === queue) &&
        (!owner || (entry.workerId ?? "unassigned") === owner) &&
        (!status || entry.status === status) &&
        (!priority ||
          (entryDetail(entry, "priority") || "NORMAL") === priority),
    );
  const sorted = [...items].sort(
    (a, b) =>
      (priorityRank[entryDetail(a, "priority")] ?? 2) -
        (priorityRank[entryDetail(b, "priority")] ?? 2) ||
      Date.parse(a.dueAt ?? "") - Date.parse(b.dueAt ?? ""),
  );
  const rows = sorted.map((entry) => [
    <div key="ref" className="min-w-36">
      <strong>{entry.subject}</strong>
      {entryDetail(entry, "blocker") && (
        <p className="mt-1 text-amber-900">{entryDetail(entry, "blocker")}</p>
      )}
      {entryDetail(entry, quality ? "output" : "note") && (
        <p className="mt-1 max-w-64">
          {entryDetail(entry, quality ? "output" : "note")}
        </p>
      )}
    </div>,
    queueLabel(board, entry.workTypeId),
    workerLabel(board, entry.workerId),
    entryDetail(entry, "units")
      ? t("day.workUnits", {
          remaining: Number(entryDetail(entry, "remaining")),
          total: Number(entryDetail(entry, "units")),
        })
      : null,
    entry.operatingDate,
    <ValueBadge key="status" value={entry.status} />,
    <EntryActions
      key="actions"
      entry={entry}
      board={board}
      save={save}
      operatingDate={operatingDate}
    />,
  ]);
  return (
    <>
      <Panel
        title={t(
          title ?? (quality ? "quality" : exceptions ? "exceptions" : "work"),
        )}
      >
        {!quality && !exceptions && (
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={t("queue")}>
              <select
                className={selectClass}
                value={queue}
                onChange={(event) => setQueue(event.currentTarget.value)}
              >
                <option value="">{t("day.allQueues")}</option>
                {board.queues.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
            {board.role !== "OPERATOR" && (
              <Field label={t("worker")}>
                <select
                  className={selectClass}
                  value={owner}
                  onChange={(event) => setOwner(event.currentTarget.value)}
                >
                  <option value="">{t("day.allWorkers")}</option>
                  <option value="unassigned">{t("day.unassigned")}</option>
                  {board.workers.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label={t("status")}>
              <select
                className={selectClass}
                value={status}
                onChange={(event) => setStatus(event.currentTarget.value)}
              >
                <option value="">{t("day.allStatuses")}</option>
                {[
                  "QUEUED",
                  "ASSIGNED",
                  "IN_PROGRESS",
                  "AWAITING_QA",
                  "REWORK",
                  "ESCALATED",
                  "CLOSED",
                ].map((value) => (
                  <option key={value} value={value}>
                    {t(`values.${value}`)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("priority")}>
              <select
                className={selectClass}
                value={priority}
                onChange={(event) => setPriority(event.currentTarget.value)}
              >
                <option value="">{t("day.allPriorities")}</option>
                {Object.keys(priorityRank).map((value) => (
                  <option key={value} value={value}>
                    {t(`values.${value}`)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        <Table
          headers={[
            t("reference"),
            t("queue"),
            t("worker"),
            t("day.remaining"),
            t("date"),
            t("status"),
            "",
          ]}
          rows={rows}
        />
      </Panel>
      {create && (
        <Panel title={t("createWork")}>
          <FrontlineForm
            action="createWork"
            label={t("createWork")}
            save={save}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <OptionFields board={board} />
              <Field label={t("reference")}>
                <Input name="subject" required maxLength={160} />
              </Field>
              <SelectField
                name="priority"
                label={t("priority")}
                options={["NORMAL", "HIGH", "CRITICAL"].map((v) => [
                  v,
                  t(`values.${v}`),
                ])}
              />
            </div>
            <NoteField label={t("notes")} required={false} />
          </FrontlineForm>
        </Panel>
      )}
    </>
  );
}

function QueuePerformance({ board }: BoardProps) {
  const t = useFrontlineText();
  const [search, setSearch] = useState("");
  return (
    <Panel
      title={t("queuePerformance")}
      action={
        <Field label={t("searchQueues")}>
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
        </Field>
      }
    >
      <Table
        headers={[
          t("queue"),
          t("arrivals"),
          t("completions"),
          t("backlog"),
          t("sla"),
        ]}
        rows={board.queuePerformance
          .filter(({ name }) =>
            name
              .toLocaleLowerCase()
              .includes(search.toLocaleLowerCase().trim()),
          )
          .map((row) => [
            row.name,
            row.arrivals,
            row.completed,
            row.backlog,
            row.sla === null ? null : `${row.sla}%`,
          ])}
      />
    </Panel>
  );
}

function Performance({
  board,
  quality = false,
}: BoardProps & { quality?: boolean }) {
  const t = useFrontlineText();
  const m = board.metrics;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {quality ? (
          <>
            <Metric label={t("qaPass")} value={m.qaPass} suffix="%" />
            <Metric label={t("qaSamples")} value={m.audited} />
          </>
        ) : (
          <>
            <Metric label={t("completions")} value={m.workCompleted} />
            <Metric label={t("sla")} value={m.sla} suffix="%" />
            <Metric label={t("utilization")} value={m.utilization} suffix="%" />
            <Metric label={t("qaPass")} value={m.qaPass} suffix="%" />
          </>
        )}
      </div>
      {!quality &&
        m.qaPass === null &&
        m.sla === null &&
        m.utilization === null && <Notice>{t("noTeamEvidence")}</Notice>}
    </>
  );
}

function Quality({
  board,
  title,
  empty,
}: BoardProps & { title?: string; empty?: string }) {
  const t = useFrontlineText();
  const audits = board.entries.filter(({ kind }) => kind === "QA");
  const imported = board.evidence.filter(
    (row) =>
      row.kind === "QA" &&
      !audits.some((entry) => entry.id === row.key || entry.id === row.id),
  );
  if (empty && !audits.length && !imported.length)
    return (
      <Panel title={title ?? t("quality")}>
        <p className="text-xs text-slate-600">{empty}</p>
      </Panel>
    );
  return (
    <Panel title={title ?? t("quality")}>
      <Table
        headers={[
          t("worker"),
          t("date"),
          t("status"),
          t("defect"),
          t("severity"),
          t("rubric"),
        ]}
        rows={[
          ...audits.map((entry) => [
            workerLabel(board, entry.workerId),
            entry.operatingDate,
            <ValueBadge key="state" value={entry.status} />,
            entryDetail(entry, "defect"),
            entryDetail(entry, "severity"),
            entryDetail(entry, "rubric"),
          ]),
          ...imported.map((row) => [
            workerLabel(board, row.workerId),
            row.date.slice(0, 10),
            <ValueBadge key="state" value={row.passed ? "PASSED" : "FAILED"} />,
            row.label,
            null,
            null,
          ]),
        ]}
      />
    </Panel>
  );
}

function Coaching({ board, operatingDate, save }: BoardProps) {
  const t = useFrontlineText();
  const goals = board.entries.filter((entry) => entry.kind === "COACHING");
  const findings = board.entries.filter(
    (entry) =>
      entry.kind === "QA" &&
      entry.status === "FAILED" &&
      !goals.some((goal) => goal.sourceId === entry.id),
  );
  const imported = board.evidence.filter(
    (row) =>
      row.kind === "COACHING" && !goals.some((entry) => entry.id === row.key),
  );
  return (
    <>
      <Panel title={t("coaching")}>
        <Table
          headers={[t("worker"), t("objective"), t("status"), ""]}
          rows={[
            ...goals.map((entry) => [
              workerLabel(board, entry.workerId),
              entryDetail(entry, "note"),
              <ValueBadge key="state" value={entry.status} />,
              <EntryActions
                key="actions"
                entry={entry}
                board={board}
                save={save}
                operatingDate={operatingDate}
              />,
            ]),
            ...imported.map((row) => [
              workerLabel(board, row.workerId),
              row.label,
              row.status ? <ValueBadge key="state" value={row.status} /> : null,
              null,
            ]),
          ]}
        />
      </Panel>
      {board.role !== "OPERATOR" && findings.length > 0 && (
        <Panel title={t("createCoaching")}>
          <FrontlineForm
            action="createCoaching"
            label={t("createCoaching")}
            save={save}
          >
            <SelectField
              name="sourceId"
              label={t("findings")}
              options={findings.map((entry) => [
                entry.id,
                `${entry.subject} · ${entryDetail(entry, "defect")}`,
              ])}
            />
            <NoteField label={t("objective")} />
          </FrontlineForm>
        </Panel>
      )}
    </>
  );
}

function Handovers({ board, operatingDate, save }: BoardProps) {
  const t = useFrontlineText();
  const entries = board.entries.filter((row) => row.kind === "HANDOVER");
  return (
    <Panel title={t("handover")}>
      <Table
        headers={[t("team"), t("date"), t("notes"), t("status"), ""]}
        rows={entries.map((entry) => [
          teamLabel(board, entry.teamId),
          entry.operatingDate,
          entryDetail(entry, "note"),
          <ValueBadge key="status" value={entry.status} />,
          <EntryActions
            key="actions"
            entry={entry}
            board={board}
            save={save}
            operatingDate={operatingDate}
          />,
        ])}
      />
      <div className="mt-4">
        <FrontlineForm
          action="createHandover"
          label={t("createHandover")}
          save={save}
        >
          <SelectField
            label={t("team")}
            name="teamId"
            options={board.teams.map(({ id, name }) => [id, name])}
          />
          <NoteField label={t("notes")} />
        </FrontlineForm>
      </div>
    </Panel>
  );
}

const minutesBetween = (start: string | null, end: string | null) =>
  start && end ? Math.max(0, (+new Date(end) - +new Date(start)) / 60000) : 0;
const addDays = (day: string, days: number) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const mondayOf = (day: string) =>
  addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
const hours = (minutes: number) => Number((minutes / 60).toFixed(2)).toString();

/** Workers on the day's published schedule, falling back to the whole roster. */
function shiftPeople(board: FrontlineBoard, operatingDate: string) {
  const scheduled = [
    ...new Set(
      board.entries
        .filter(
          (entry) =>
            entry.kind === "SHIFT" && entry.operatingDate === operatingDate,
        )
        .map((entry) => entry.workerId),
    ),
  ];
  const people = scheduled.flatMap((id) =>
    board.workers.filter((worker) => worker.id === id),
  );
  return people.length ? people : board.workers;
}

function Leave({ board, operatingDate, save }: BoardProps) {
  const t = useFrontlineText(),
    time = useTime(board);
  // Schedule absences come from the published board, not from a request.
  const requests = board.entries.filter(
    (entry) => entry.kind === "LEAVE" && entry.details.origin !== "schedule",
  );
  const people = shiftPeople(board, operatingDate);
  const personLabel = (worker: FrontlineBoard["workers"][number]) =>
    worker.lead === null
      ? worker.name
      : `${worker.name} (${t(worker.lead ? "roleSenior" : "roleOperator")})`;
  const manager = board.role === "OPS_MANAGER";
  const operator = board.role === "OPERATOR";
  const displaced = (entry: Entry) => {
    const leave = { start: entry.startsAt, end: entry.endsAt };
    const shifts = board.entries.filter(
      (row) =>
        row.kind === "SHIFT" &&
        row.workerId === entry.workerId &&
        row.operatingDate === entry.operatingDate,
    );
    if (!shifts.length) return minutesBetween(leave.start, leave.end);
    return shifts.reduce((sum, shift) => {
      if (!leave.start || !leave.end || !shift.startsAt || !shift.endsAt)
        return sum;
      const start = Math.max(+new Date(leave.start), +new Date(shift.startsAt));
      const end = Math.min(+new Date(leave.end), +new Date(shift.endsAt));
      return sum + Math.max(0, (end - start) / 60000);
    }, 0);
  };
  const firstWeek = mondayOf(operatingDate);
  const weeks = Array.from({ length: 4 }, (_, index) => {
    const start = addDays(firstWeek, index * 7),
      end = addDays(start, 7);
    const rows = requests.filter(
      (entry) =>
        entry.status === "APPROVED" &&
        entry.operatingDate >= start &&
        entry.operatingDate < end,
    );
    const minutes = rows.reduce(
      (sum, entry) => sum + minutesBetween(entry.startsAt, entry.endsAt),
      0,
    );
    return {
      start,
      minutes,
      people: new Set(rows.map((entry) => entry.workerId)).size,
      current: start <= operatingDate && end > operatingDate,
    };
  });
  return (
    <>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel
          eyebrow={t("leaveEyebrow")}
          title={t("leaveRequestTitle")}
          description={
            operator && board.workers[0]
              ? t("leaveSubmittingFor", { name: board.workers[0].name })
              : undefined
          }
        >
          <FrontlineForm
            action="requestLeave"
            label={t("requestLeave")}
            save={save}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {!operator && (
                <SelectField
                  label={t("leaveRequestFor")}
                  name="workerId"
                  placeholder={false}
                  defaultValue={people[0]?.id}
                  options={people.map((worker) => [
                    worker.id,
                    personLabel(worker),
                  ])}
                />
              )}
              <Field label={t("leaveDate")}>
                <Input
                  type="date"
                  name="operatingDate"
                  min={operatingDate}
                  defaultValue={operatingDate}
                  required
                />
              </Field>
              <SelectField
                name="leaveType"
                label={t("leaveType")}
                placeholder={false}
                defaultValue="PTO"
                options={[
                  ["PTO", t("leavePto")],
                  ["ABSENCE", t("leaveAbsence")],
                ]}
              />
            </div>
            <TimeFields required={false} from="13:00" through="15:00" />
            <NoteField
              label={t("reason")}
              defaultValue={t("leaveDefaultReason")}
            />
          </FrontlineForm>
          <p className="mt-3 text-xs text-slate-600">{t("leavePendingNote")}</p>
        </Panel>
        <Panel
          eyebrow={t("leaveLedgerEyebrow")}
          title={t("leaveLedgerTitle")}
          action={
            <span className="rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
              {t("leaveRecords", { count: requests.length })}
            </span>
          }
        >
          {requests.length ? (
            <Table
              headers={[
                t("leaveRequestPerson"),
                t("leaveDateInterval"),
                t("status"),
                t("leaveImpact"),
                t("leaveActions"),
              ]}
              rows={requests.map((entry) => [
                workerLabel(board, entry.workerId),
                `${entry.operatingDate} · ${time(entry.startsAt, entry.endsAt)}`,
                <ValueBadge key="status" value={entry.status} />,
                entry.status === "APPROVED"
                  ? t("leaveDisplaced", {
                      minutes: displaced(entry),
                      when:
                        entry.operatingDate > operatingDate
                          ? t("leaveFutureWeek")
                          : entry.operatingDate,
                    })
                  : entry.status === "PENDING"
                    ? t("leaveAwaiting")
                    : t("leaveNoChange"),
                <EntryActions
                  key="actions"
                  entry={entry}
                  board={board}
                  save={save}
                  operatingDate={operatingDate}
                />,
              ])}
            />
          ) : (
            <div className="py-4">
              <p className="text-sm font-semibold text-slate-900">
                {t("leaveEmptyTitle")}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {t("leaveEmptyBody")}
              </p>
            </div>
          )}
          {manager && (
            <div className="mt-4 rounded-lg border border-teal-200 bg-teal-50 p-4 text-xs text-teal-950">
              <p className="font-semibold">{t("leaveImpactTitle")}</p>
              <p className="mt-1">{t("leaveImpactBody")}</p>
            </div>
          )}
        </Panel>
      </div>
      <Panel
        title={t("leaveCalendarTitle")}
        description={t("leaveCalendarBody")}
      >
        <Table
          headers={[
            t("leaveWeekStarting"),
            t("leaveApprovedHours"),
            t("leavePeople"),
            t("leaveCoverage"),
          ]}
          rows={weeks.map((week) => [
            <strong key="week">{week.start}</strong>,
            t("leaveHours", { hours: hours(week.minutes) }),
            week.people,
            week.current ? (
              t("leaveConnected")
            ) : week.minutes > 0 ? (
              <span
                key="future"
                className="rounded bg-teal-100 px-2 py-1 text-teal-900"
              >
                {t("leaveFuture", { hours: hours(week.minutes) })}
              </span>
            ) : (
              t("leaveNone")
            ),
          ])}
        />
      </Panel>
    </>
  );
}

function Skills({ board, operatingDate }: BoardProps) {
  const t = useFrontlineText();
  const [search, setSearch] = useState("");
  return (
    <Panel
      title={t("certifications")}
      action={
        <Field label={t("worker")}>
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
        </Field>
      }
    >
      <Table
        headers={[
          t("worker"),
          t("team"),
          t("skill"),
          t("validUntil"),
          t("status"),
        ]}
        rows={board.workers
          .filter((worker) =>
            worker.name
              .toLocaleLowerCase()
              .includes(search.toLocaleLowerCase().trim()),
          )
          .flatMap((worker) => {
            const credentials = board.certifications.filter(
              (entry) => entry.workerId === worker.id,
            );
            const team = teamLabel(board, worker.teamId);
            return credentials.length
              ? credentials.map(({ skill, validUntil }) => {
                  const expires = validUntil.slice(0, 10);
                  return [
                    worker.name,
                    team,
                    skill,
                    expires,
                    t(expires >= operatingDate ? "current" : "expired"),
                  ];
                })
              : [[worker.name, team, null, null, null]];
          })}
      />
    </Panel>
  );
}
