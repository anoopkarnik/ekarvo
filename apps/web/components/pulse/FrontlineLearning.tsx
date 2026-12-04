"use client";

import { Button, Field, Input, Panel } from "./ui";
import {
  FrontlineForm,
  NoteField,
  ValueBadge,
  entryDetail,
  useFrontlineText,
  type Entry,
  type FrontlineBoard,
  type SaveFrontline,
} from "./FrontlineActions";

type Props = {
  board: FrontlineBoard;
  operatingDate: string;
  save: SaveFrontline;
};

const lessonFields = ["lesson", "jobAid", "question"] as const;

function LessonContent({ lesson }: { lesson: Entry }) {
  const t = useFrontlineText();
  return (
    <div className="space-y-2 text-xs">
      {lessonFields.map((key) => (
        <div key={key}>
          <h4 className="font-semibold text-slate-900">
            {t(`learning.${key}`)}
          </h4>
          <p className="text-slate-700">{entryDetail(lesson, key)}</p>
        </div>
      ))}
    </div>
  );
}

/** Audit-based training: lessons drafted from failed independent reviews. */
export function QaLearning({ board, operatingDate, save }: Props) {
  const t = useFrontlineText();
  const lessons = board.entries.filter((entry) => entry.kind === "LESSON");
  if (board.role === "OPERATOR") {
    const mine = lessons.filter((lesson) =>
      ["PUBLISHED", "COMPLETED"].includes(lesson.status),
    );
    return (
      <Panel title={t("learning.assigned")}>
        {mine.length ? (
          <div className="space-y-4">
            {mine.map((lesson) => (
              <article
                key={lesson.id}
                className="rounded-lg border border-slate-200 p-4"
              >
                <h3 className="mb-2 text-sm font-semibold">
                  {entryDetail(lesson, "rubric")}
                </h3>
                <LessonContent lesson={lesson} />
                {lesson.status === "COMPLETED" ? (
                  <p className="mt-3 text-xs text-teal-800">
                    {t("learning.completedOn", {
                      date: lesson.operatingDate,
                    })}
                  </p>
                ) : (
                  <div className="mt-3">
                    <FrontlineForm
                      action="completeLesson"
                      entry={lesson}
                      label={t("learning.recordCompletion")}
                      save={save}
                    >
                      <NoteField label={t("learning.evidence")} />
                    </FrontlineForm>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-600">{t("learning.noneAssigned")}</p>
        )}
      </Panel>
    );
  }
  const drafted = new Set(
    lessons.flatMap((lesson) => entryDetail(lesson, "sources").split(",")),
  );
  const available = board.entries.filter(
    (entry) =>
      (entry.kind === "QA" || entry.kind === "AUDIT") &&
      entry.status === "FAILED" &&
      entry.workerId &&
      entry.operatingDate <= operatingDate &&
      entryDetail(entry, "rubric") &&
      entryDetail(entry, "defect") &&
      !drafted.has(entry.id),
  ).length;
  const queueName = (id: string | null) =>
    board.queues.find((queue) => queue.id === id)?.name ??
    t("learning.queueUnavailable");
  const workerName = (id: string | null) =>
    board.workers.find((worker) => worker.id === id)?.name ?? "—";
  const findings = (lesson: Entry) =>
    entryDetail(lesson, "sources")
      .split(",")
      .flatMap((id) => board.entries.filter((entry) => entry.id === id));
  return (
    <Panel
      title={t("learning.title")}
      description={t("learning.available", {
        count: available,
        day: operatingDate,
      })}
    >
      {available ? (
        <FrontlineForm
          action="draftLessons"
          label={t("learning.draft")}
          save={save}
        />
      ) : (
        <Button type="button" disabled>
          {t("learning.draft")}
        </Button>
      )}
      <div className="mt-4 space-y-4">
        {lessons
          .slice()
          .reverse()
          .map((lesson) => (
            <article
              key={lesson.id}
              className="rounded-lg border border-slate-200 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">{lesson.subject}</h3>
                  <p className="text-xs text-slate-600">
                    {queueName(lesson.workTypeId)} ·{" "}
                    {entryDetail(lesson, "rubric")} ·{" "}
                    {workerName(lesson.workerId)}
                  </p>
                </div>
                <ValueBadge value={lesson.status} />
              </div>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                <section>
                  <h4 className="mb-1 text-xs font-semibold">
                    {t("learning.findings")}
                  </h4>
                  <ul className="list-disc pl-4 text-xs text-slate-700">
                    {findings(lesson).map((finding) => (
                      <li key={finding.id}>
                        {finding.subject} · {finding.operatingDate} ·{" "}
                        {workerName(finding.workerId)}
                      </li>
                    ))}
                  </ul>
                </section>
                <LessonContent lesson={lesson} />
              </div>
              {lesson.status === "DRAFT" && (
                <div className="mt-4 rounded-lg bg-slate-50 p-3">
                  <p className="mb-2 text-xs font-semibold">
                    {t("learning.approval")}
                  </p>
                  <FrontlineForm
                    action="approveLesson"
                    entry={lesson}
                    label={t("learning.approve")}
                    save={save}
                  >
                    <Field label={t("learning.confirmSop")}>
                      <Input name="rubric" maxLength={80} autoComplete="off" />
                    </Field>
                  </FrontlineForm>
                  <p className="mt-2 text-xs text-slate-600">
                    {t("learning.otherTrainer")}
                  </p>
                </div>
              )}
              {["DRAFT", "PUBLISHED"].includes(lesson.status) && (
                <details className="mt-3 text-xs">
                  <summary className="cursor-pointer text-teal-800">
                    {t("learning.withdrawSummary")}
                  </summary>
                  <div className="mt-2">
                    <FrontlineForm
                      action="withdrawLesson"
                      entry={lesson}
                      label={t("learning.withdraw")}
                      save={save}
                    >
                      <NoteField label={t("learning.withdrawReason")} />
                    </FrontlineForm>
                  </div>
                </details>
              )}
              {lesson.status === "WITHDRAWN" && (
                <p className="mt-3 text-xs text-slate-600">
                  {t("learning.withdrawn", {
                    reason: entryDetail(lesson, "withdrawal"),
                  })}
                </p>
              )}
            </article>
          ))}
      </div>
    </Panel>
  );
}
