"use client";
import { LessonFilm } from "./LessonFilm";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

type Scope = {
  organizationId: string;
  accountId: string;
  operatingDate: string;
  from: string;
  through: string;
};
const button =
  "rounded-xl border border-white/30 px-3 py-2 text-left hover:bg-white/10";
export function Practice({ scope, go }: { scope: Scope; go: () => void }) {
  const trpc = useTRPC();
  const board = useQuery(
    trpc.pulse.frontline.board.queryOptions({
      ...scope,
      page: "my-development",
    }),
  );
  const lessons =
    board.data?.entries.filter(
      (e) =>
        e.kind === "LESSON" &&
        e.status === "PUBLISHED" &&
        e.details.jobAid &&
        e.details.rubric,
    ) ?? [];
  const [selected, setSelected] = useState("");
  const [phase, setPhase] = useState<
    "card" | "answer" | "quiz" | "retry" | "pass"
  >("card");
  const lesson = lessons.find((e) => e.id === selected) ?? lessons[0];
  if (!lesson)
    return (
      <p className="py-4 text-sm" role="status">
        {board.isPending
          ? "Loading practice…"
          : board.isError
            ? "Unable to load your lessons."
            : "No approved lessons need practice on this day."}
      </p>
    );
  const { defect, rubric, jobAid, question } = lesson.details;
  const choices = [
    jobAid!,
    "Mark the review complete and collect the evidence later.",
    "Use a similar item as proof that this one was checked.",
  ];
  const offset = lesson.id.charCodeAt(lesson.id.length - 1) % choices.length;
  const quiz = phase === "quiz" || phase === "retry";
  return (
    <div className="max-w-3xl space-y-4 py-4 text-sm">
      <label className="block">
        {"Approved practice · " + lessons.length}
        <select
          className="mt-2 block max-w-full rounded-lg bg-[#264b43] p-2"
          value={lesson.id}
          onChange={(e) => {
            setSelected(e.target.value);
            setPhase("card");
          }}
        >
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.subject} · {l.details.rubric}
            </option>
          ))}
        </select>
      </label>
      {question && defect && (
        <LessonFilm
          key={lesson.id}
          scope={scope}
          script={[
            "The review found this issue. " + defect + ".",
            jobAid!,
            question,
          ]}
        />
      )}
      <div className="space-y-3 rounded-xl bg-white/10 p-4" aria-live="polite">
        <p className="text-xs font-medium uppercase tracking-widest text-[#bcf6d3]">
          {quiz
            ? "Quick check"
            : phase === "pass"
              ? "Correct · apply it to your next item"
              : "Flashcard"}
        </p>
        <p className="text-lg">
          {quiz
            ? `You spot the same issue again — ${defect}. What do you do before releasing this item?`
            : question}
        </p>
        {phase === "card" && (
          <button className={button} onClick={() => setPhase("answer")}>
            {"Reveal the check"}
          </button>
        )}
        {phase === "answer" && (
          <>
            <p>{jobAid}</p>
            <button className={button} onClick={() => setPhase("quiz")}>
              {"Quiz me"}
            </button>
          </>
        )}
        {quiz && (
          <div className="grid gap-2">
            {[...choices.slice(offset), ...choices.slice(0, offset)].map(
              (choice) => (
                <button
                  key={choice}
                  className={button}
                  onClick={() => setPhase(choice === jobAid ? "pass" : "retry")}
                >
                  {choice}
                </button>
              ),
            )}
          </div>
        )}
        {phase === "retry" && (
          <p className="text-amber-200">{`Try again. The evidence must be specific to this item and meet ${rubric} before release.`}</p>
        )}
        {phase === "pass" && (
          <>
            <p>{jobAid}</p>
            <p>
              {
                "Practice is complete. Record the evidence in My development to finish the lesson."
              }
            </p>
            <button className={button} onClick={go}>
              {"Open my development"}
            </button>
          </>
        )}
        {phase !== "card" && (
          <button className="ml-3 underline" onClick={() => setPhase("card")}>
            {"Start over"}
          </button>
        )}
      </div>
    </div>
  );
}
