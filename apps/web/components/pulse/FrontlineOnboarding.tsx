"use client";

import { useLocale } from "next-intl";
import {
  Button,
  Field,
  Input,
  Panel,
  Stat,
  StatGrid,
  Table,
  selectClass,
} from "./ui";
import {
  EntryActions,
  FrontlineForm,
  entryDetail,
  useFrontlineText,
  type Entry,
  type FrontlineBoard,
  type SaveFrontline,
} from "./FrontlineActions";
import { orderedQueues } from "./FrontlineQa";
import { PageLink } from "./PageLink";

type Props = {
  board: FrontlineBoard;
  operatingDate: string;
  save: SaveFrontline;
};

export const stages = [
  "Background Verification",
  "Classroom Training",
  "Supervised Nesting",
  "Live Certified",
] as const;
type Stage = (typeof stages)[number];

const supplyByStage: Record<Stage, number> = {
  "Background Verification": 0,
  "Classroom Training": 0,
  "Supervised Nesting": 0.5,
  "Live Certified": 1,
};
const tones: Record<Stage, string> = {
  "Background Verification": "bg-slate-100 text-slate-700",
  "Classroom Training": "bg-amber-100 text-amber-950",
  "Supervised Nesting": "bg-cyan-100 text-cyan-950",
  "Live Certified": "bg-teal-100 text-teal-900",
};

export function candidateStage(entry: Entry): Stage {
  const recorded = entryDetail(entry, "originalStage");
  if ((stages as readonly string[]).includes(recorded))
    return recorded as Stage;
  if (entry.status === "SCREENING") return "Background Verification";
  if (entry.status === "TRAINING") return "Classroom Training";
  return "Live Certified";
}

const csvTemplate =
  "CandidateName,Cohort,TargetQueue,TargetStartDate,Stage,Blocker\r\n";

const addDays = (day: string, days: number) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/** Ready, allocated and unallocated FTE by start week, as in the prototype. */
export function onboardingSupply(candidates: Entry[], operatingDate: string) {
  const first = addDays(
    operatingDate,
    -((new Date(`${operatingDate}T00:00:00Z`).getUTCDay() + 6) % 7),
  );
  return Array.from({ length: 4 }, (_, index) => {
    const week = addDays(first, index * 7);
    const started = candidates.filter((entry) => entry.operatingDate <= week);
    const ready = started.reduce(
      (sum, entry) => sum + supplyByStage[candidateStage(entry)],
      0,
    );
    const allocated = started
      .filter((entry) => entry.status === "READY")
      .reduce((sum, entry) => sum + supplyByStage[candidateStage(entry)], 0);
    return { week, ready, allocated, unallocated: ready - allocated };
  });
}

export function OnboardingSupply({
  board,
  operatingDate,
}: Pick<Props, "board" | "operatingDate">) {
  const t = useFrontlineText(),
    locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const rows = onboardingSupply(
    board.entries.filter((entry) => entry.kind === "CANDIDATE"),
    operatingDate,
  );
  return (
    <Panel
      eyebrow={t("onboarding.readinessEyebrow")}
      title={t("onboarding.supplyTitle")}
    >
      <Table
        headers={[
          t("onboarding.weekStarting"),
          t("onboarding.readyFte"),
          t("onboarding.allocatedFte"),
          t("onboarding.unallocatedFte"),
        ]}
        rows={rows.map((row) => [
          row.week,
          number.format(row.ready),
          number.format(row.allocated),
          number.format(row.unallocated),
        ])}
      />
      <p className="mt-3 text-xs text-slate-500">
        {t("onboarding.supplyNote")}
      </p>
      <div className="mt-3">
        <PageLink page="onboarding-tracker">{t("onboarding.review")}</PageLink>
      </div>
    </Panel>
  );
}

export function OnboardingTracker({ board, operatingDate, save }: Props) {
  const t = useFrontlineText(),
    locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const candidates = board.entries.filter(
    (entry) => entry.kind === "CANDIDATE",
  );
  const count = (...wanted: Stage[]) =>
    candidates.filter((entry) => wanted.includes(candidateStage(entry))).length;
  const queues = orderedQueues(board).filter((queue) => queue.teamIds[0]);
  const queueName = (entry: Entry) =>
    entryDetail(entry, "sourceQueue") ||
    board.queues.find((queue) => queue.id === entry.workTypeId)?.name ||
    "—";
  return (
    <>
      <StatGrid>
        <Stat
          label={t("onboarding.active")}
          value={t("onboarding.practitioners", { count: candidates.length })}
          note={t("onboarding.account", { account: board.accountName })}
        />
        <Stat
          label={t("onboarding.live")}
          value={t("onboarding.operators", { count: count("Live Certified") })}
          note={t("onboarding.liveNote")}
        />
        <Stat
          label={t("onboarding.nesting")}
          value={t("onboarding.learners", {
            count: count("Supervised Nesting", "Classroom Training"),
          })}
          note={t("onboarding.nestingNote")}
        />
        <Stat
          label={t("onboarding.pending")}
          value={t("onboarding.candidates", {
            count: count("Background Verification"),
          })}
          note={t("onboarding.pendingNote")}
        />
      </StatGrid>
      <Panel
        eyebrow={t("onboarding.pipelineEyebrow")}
        title={t("onboarding.pipelineTitle")}
        description={t("onboarding.pipelineBody", {
          account: board.accountName,
        })}
      >
        <Table
          headers={[
            t("onboarding.practitioner"),
            t("onboarding.cohortQueue"),
            t("onboarding.targetStart"),
            t("onboarding.stage"),
            t("onboarding.supply"),
            t("onboarding.clearance"),
            t("onboarding.actions"),
          ]}
          rows={candidates.map((entry) => {
            const stage = candidateStage(entry);
            const blocker = entryDetail(entry, "note") || t("onboarding.none");
            const assessed = entryDetail(entry, "assessedAt");
            return [
              <span key="name">
                <strong>{entry.subject}</strong>
                <br />
                <small className="text-slate-500">
                  {entry.id.split(":").at(-1)}
                </small>
              </span>,
              <span key="cohort">
                {entryDetail(entry, "cohort")}
                <br />
                <small className="text-slate-500">{queueName(entry)}</small>
              </span>,
              entry.operatingDate,
              <span key="stage">
                <span className={`rounded px-2 py-1 ${tones[stage]}`}>
                  {t(`onboarding.stages.${stageKey(stage)}`)}
                </span>
                {assessed && (
                  <small className="mt-1 block text-slate-500">
                    {t("onboarding.assessed", {
                      date: assessed,
                      by: entryDetail(entry, "assessedBy") || "—",
                    })}
                  </small>
                )}
              </span>,
              t("onboarding.fte", {
                value: number.format(supplyByStage[stage]),
              }),
              stage === "Live Certified"
                ? entry.status === "READY"
                  ? t("onboarding.allocated")
                  : t("onboarding.readyToAllocate", { blocker })
                : blocker,
              <div key="actions" className="min-w-56 space-y-2">
                {entry.status !== "READY" && (
                  <FrontlineForm
                    action="updateCandidate"
                    entry={entry}
                    label={t("onboarding.save", {
                      id: entry.id.split(":").at(-1) ?? "",
                    })}
                    save={save}
                  >
                    <Field label={t("onboarding.stage")}>
                      <select
                        name="stage"
                        defaultValue={stage}
                        className={selectClass}
                      >
                        {stages.map((value) => (
                          <option key={value} value={value}>
                            {t(`onboarding.stages.${stageKey(value)}`)}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label={t("onboarding.blocker")}>
                      <Input
                        name="note"
                        maxLength={400}
                        defaultValue={entryDetail(entry, "note")}
                      />
                    </Field>
                    <label className="flex items-center gap-2 text-xs">
                      <input type="checkbox" name="prerequisitesVerified" />
                      {t("onboarding.verified")}
                    </label>
                  </FrontlineForm>
                )}
                {entry.status === "CLEARED" && board.role === "TEAM_LEAD" && (
                  <PageLink page="team-day-board">
                    {t("onboarding.allocate")}
                  </PageLink>
                )}
                {(entry.status === "CLEARED" || entry.status === "READY") && (
                  <EntryActions
                    entry={entry}
                    board={board}
                    save={save}
                    operatingDate={operatingDate}
                  />
                )}
              </div>,
            ];
          })}
        />
        <p className="mt-3 text-xs text-slate-500">{t("onboarding.gating")}</p>
      </Panel>
      <OnboardingSupply board={board} operatingDate={operatingDate} />
      <Panel
        eyebrow={t("onboarding.importEyebrow")}
        title={t("onboarding.importTitle", { account: board.accountName })}
        description={t("onboarding.importBody", { account: board.accountName })}
      >
        <FrontlineForm
          action="createCandidate"
          label={t("onboarding.add")}
          save={save}
        >
          <AddCandidateFields queues={queues} operatingDate={operatingDate} />
        </FrontlineForm>
        <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
          <FrontlineForm
            action="importCandidates"
            label={t("onboarding.upload")}
            save={save}
          >
            <Field label={t("csv")}>
              <Input type="file" name="csv" required accept=".csv,text/csv" />
            </Field>
          </FrontlineForm>
          <Button asChild variant="outline">
            <a
              href={`data:text/csv;charset=utf-8,${encodeURIComponent(csvTemplate)}`}
              download="pulse-candidate-template.csv"
            >
              {t("onboarding.template")}
            </a>
          </Button>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {t("onboarding.csvFormat")}
        </p>
      </Panel>
    </>
  );
}

const stageKey = (stage: Stage) =>
  ({
    "Background Verification": "background",
    "Classroom Training": "classroom",
    "Supervised Nesting": "nesting",
    "Live Certified": "live",
  })[stage];

function AddCandidateFields({
  queues,
  operatingDate,
}: {
  queues: ReturnType<typeof orderedQueues>;
  operatingDate: string;
}) {
  const t = useFrontlineText();
  const teamFor = new Map(queues.map((queue) => [queue.id, queue.teamIds[0]!]));
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Field label={t("onboarding.name")}>
        <Input name="subject" maxLength={160} required />
      </Field>
      <Field label={t("onboarding.cohortWave")}>
        <Input name="cohort" maxLength={160} />
      </Field>
      <Field label={t("onboarding.targetQueue")}>
        <select
          name="workTypeId"
          required
          className={selectClass}
          onChange={(event) => {
            const team = event.currentTarget.form?.elements.namedItem("teamId");
            if (team instanceof HTMLInputElement)
              team.value = teamFor.get(event.currentTarget.value) ?? "";
          }}
        >
          {queues.map((queue) => (
            <option key={queue.id} value={queue.id}>
              {queue.name}
            </option>
          ))}
        </select>
      </Field>
      <input type="hidden" name="teamId" defaultValue={queues[0]?.teamIds[0]} />
      <Field label={t("targetStart")}>
        <Input
          type="date"
          name="operatingDate"
          defaultValue={operatingDate}
          required
        />
      </Field>
      <Field label={t("onboarding.initialStage")}>
        <select
          name="stage"
          defaultValue="Background Verification"
          className={selectClass}
        >
          {stages.slice(0, 3).map((value) => (
            <option key={value} value={value}>
              {t(`onboarding.stages.${stageKey(value)}`)}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t("onboarding.prerequisites")}>
        <Input name="note" maxLength={400} />
      </Field>
    </div>
  );
}
