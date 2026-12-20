"use client";
import { useEffect, useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTRPC, useTRPCClient } from "@/trpc/client";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@/trpc/routers/_app";
import { Activity, ArrowRight, RefreshCw, ShieldCheck } from "lucide-react";

type Plan = inferRouterOutputs<AppRouter>["pulse"]["frontline"]["drive"];
type Scope = {
  organizationId: string;
  accountId: string;
  operatingDate: string;
};
const primary =
  "rounded-full bg-[#bcf6d3] px-4 py-2 font-semibold text-[#103832] disabled:opacity-45";
const secondary =
  "rounded-full border border-white/35 px-4 py-2 hover:bg-white/10 disabled:opacity-45";

export function Drive({
  scope,
  timezone,
  go,
}: {
  scope: Scope;
  timezone: string;
  go: () => void;
}) {
  const api = useTRPCClient().pulse.frontline;
  const cache = useQueryClient();
  const trpc = useTRPC();
  const [plan, setPlan] = useState<Plan>();
  const [queue, setQueue] = useState("");
  const [queueName, setQueueName] = useState("");
  const [runs, setRuns] = useState<Plan["receipts"]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [until, setUntil] = useState(0);
  const [count, setCount] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelPending = () => {
    generation.current++;
  };
  const stop = () => {
    cancelPending();
    clearTimeout(timer.current);
    setUntil(0);
    setBusy(false);
    setConfirm(false);
    setStatus("Watch stopped. Any assignment already sent will finish.");
  };
  const refresh = async (
    mode: "preview" | "once" | "watch",
    selection = queue,
  ) => {
    const version = ++generation.current;
    const current = () => version === generation.current;
    const deadline = Date.now() + 600000;
    const watch = mode === "watch";
    let remaining = mode === "once" && plan ? plan.limit : 5;
    setConfirm(false);
    if (watch) {
      setUntil(deadline);
      setCount(0);
    }
    const tick = async () => {
      if (!current()) return;
      setBusy(true);
      try {
        const input = {
          ...scope,
          workTypeId: selection || undefined,
          limit: remaining,
        };
        const data = mode === "once" ? plan : await api.drive.mutate(input);
        if (!current() || !data) return;
        setPlan(data);
        setRuns(data.receipts);
        if (mode === "preview") {
          setStatus("Plan ready. No assignments made.");
          return;
        }
        if (data.assignments.length && (!watch || Date.now() < deadline)) {
          const receipt = await api.drive.mutate({
            ...input,
            execute: {
              mode,
              digest: data.digest,
              requestId: crypto.randomUUID(),
            },
          });
          void cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
          if (!current()) return;
          remaining -= receipt.assignments.length;
          if (receipt.receipt)
            setRuns((prev) =>
              [
                {
                  receipt: receipt.receipt!,
                  when: new Date().toISOString(),
                  assignments: receipt.assignments,
                },
                ...prev,
              ].slice(0, 10),
            );
          setCount(5 - remaining);
          setPlan(undefined);
          setStatus("Assignments saved to Pulse.");
          const next = await api.drive.mutate({
            ...input,
            limit: watch && remaining ? remaining : 5,
          });
          if (!current()) return;
          setPlan(next);
        }
        if (watch && remaining > 0 && Date.now() < deadline) {
          setStatus("Watching for eligible work every 30 seconds.");
          timer.current = setTimeout(
            () => {
              if (Date.now() < deadline) void tick();
              else {
                setUntil(0);
                setStatus("Watch complete.");
              }
            },
            Math.min(30000, deadline - Date.now()),
          );
        } else {
          setUntil(0);
          if (watch) setStatus("Watch complete.");
        }
      } catch (e) {
        if (current()) {
          setUntil(0);
          setPlan(undefined);
          setStatus(
            e instanceof Error
              ? e.message
              : "Could not check this queue. Refresh before trying again.",
          );
        }
      } finally {
        if (current()) setBusy(false);
      }
    };
    await tick();
  };
  useEffect(() => {
    void refresh("preview");
    return () => {
      cancelPending();
      clearTimeout(timer.current);
    };
    // Scope changes remount the panel and cancel its authorization.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [drafting, setDrafting] = useState(false);
  const [lesson, setLesson] = useState("");
  async function draft() {
    setDrafting(true);
    try {
      await api.change.mutate({
        ...scope,
        action: "draftLessons",
        requestId: crypto.randomUUID(),
      });
      void cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
      setLesson("Drafts saved for trainer review.");
    } catch (e) {
      setLesson(e instanceof Error ? e.message : "Could not prepare drafts.");
    } finally {
      setDrafting(false);
    }
  }
  return (
    <div className="grid gap-6 pt-4 text-sm lg:grid-cols-[1fr_18rem]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="mr-auto text-xl font-medium">{"Dispatch agent"}</h3>
          <select
            aria-label="Queue to automate"
            disabled={busy || !!until}
            className="max-w-full rounded-lg bg-[#234640] p-2 text-white"
            value={queue}
            onChange={(e) => {
              setQueue(e.target.value);
              setQueueName(e.target.selectedOptions[0]?.text ?? "");
              setPlan(undefined);
              void refresh("preview", e.target.value);
            }}
          >
            <option value="">{"All accessible queues"}</option>
            {queue && !plan?.queues.some((q) => q.id === queue) && (
              <option value={queue}>
                {queueName}
                {" · No pending work"}
              </option>
            )}
            {plan?.queues.map((q) => (
              <option key={q.id} value={q.id}>
                {q.name}
              </option>
            ))}
          </select>
          <button
            disabled={busy || !!until}
            aria-label="Refresh plan"
            className="rounded-full border border-white/25 p-2"
            onClick={() => void refresh("preview")}
          >
            <RefreshCw
              className={
                busy
                  ? "size-4 animate-spin motion-reduce:animate-none"
                  : "size-4"
              }
            />
          </button>
        </div>
        <p className="mt-2 text-[#bfd4cb]">
          {scope.operatingDate}
          {" · "}
          {timezone}
          {" ·"}{" "}
          {plan
            ? `${plan.pending} queued · ${plan.assignments.length} proposed`
            : "Checking shifts and deadlines…"}
        </p>
        <div className="my-4 max-h-64 overflow-auto">
          {plan?.assignments.map((a) => (
            <div
              key={a.entryId}
              className="flex flex-wrap items-center gap-2 border-t border-white/15 py-3"
            >
              <span className="min-w-0 flex-1 break-words">
                {a.subject}{" "}
                <span className="block text-xs text-[#b9d1c7]">{a.queue}</span>
              </span>
              <ArrowRight className="size-4 text-[#bcf6d3]" />
              <strong>{a.worker}</strong>
              <span className="ml-1 rounded-md bg-white/10 px-2 py-1 tabular-nums">
                {a.from}
                {" – "}
                {a.through}
              </span>
            </div>
          ))}
          {plan && !plan.assignments.length && (
            <p className="border-t border-white/15 py-3">
              {"No eligible assignments in this pass."}
            </p>
          )}
          {!!plan?.held.length && (
            <details>
              <summary className="cursor-pointer text-amber-200">
                {plan.held.length}
                {" held for review"}
              </summary>
              {plan.held.map((h) => (
                <p key={h.id} className="my-2 break-words">
                  {h.subject}
                  {" · "}
                  {h.reason}
                </p>
              ))}
            </details>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {until ? (
            <>
              <Activity className="size-4 text-[#bcf6d3]" />
              {count}
              {" of 5 assigned · until"} {new Date(until).toLocaleTimeString()}
              <button className={secondary} onClick={stop}>
                {"Stop watch"}
              </button>
            </>
          ) : confirm ? (
            <div className="space-y-3 rounded-xl border border-amber-200/50 p-4">
              <p>
                {"Allow Drive to assign up to five items automatically in"}{" "}
                {queue ? "this queue" : "all accessible queues"}
                {" for ten minutes. Closing this panel stops future checks."}
              </p>
              <button className={primary} onClick={() => void refresh("watch")}>
                {"Authorize watch"}
              </button>{" "}
              <button className={secondary} onClick={() => setConfirm(false)}>
                {"Cancel"}
              </button>
            </div>
          ) : (
            <>
              <button
                className={primary}
                disabled={busy || !plan?.assignments.length}
                onClick={() => void refresh("once")}
              >
                {"Assign proposed work"}
              </button>
              <button
                className={secondary}
                disabled={busy || !plan}
                onClick={() => setConfirm(true)}
              >
                {"Watch for 10 min"}
              </button>
            </>
          )}
        </div>
        <p role="status" className="mt-3 text-xs text-[#c0dbd0]">
          {status}
        </p>
        {runs.map((r) => (
          <details
            key={r.receipt}
            className="mt-4 break-words rounded-lg bg-white/10 p-3"
          >
            <summary className="cursor-pointer">
              {new Date(r.when).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: timezone,
              })}{" "}
              {"· Receipt "}
              {r.receipt.slice(0, 10)}
              {" · "}
              {r.assignments.length} {"assigned"}
            </summary>
            {r.assignments.map((a) => (
              <p key={a.entryId}>
                {a.subject}
                {" → "}
                {a.worker}
                {" · "}
                {a.from}
                {" – "}
                {a.through}
              </p>
            ))}
            <code className="break-all text-xs">{r.receipt}</code>
          </details>
        ))}
      </div>
      <aside className="space-y-3 rounded-xl bg-black/15 p-4">
        <div className="flex items-center gap-2 font-medium">
          <ShieldCheck className="size-4 text-[#bcf6d3]" />
          {" Assignment rules"}
        </div>
        <p className="text-[#bfd4cb]">
          {
            "Priority first, then earliest deadline. Only open time on matching published shifts. Check skills, leave and existing work again before committing."
          }
        </p>
        <hr className="border-white/15" />
        <h3 className="font-medium">{"Coaching agent"}</h3>
        <p className="text-[#bfd4cb]">
          {
            "Group failed reviews by person and procedure. Prepare a lesson, a job aid and a practice question for trainer approval."
          }
        </p>
        <button
          className={secondary}
          disabled={drafting}
          onClick={() => void draft()}
        >
          {drafting ? "Preparing…" : "Draft lessons"}
        </button>
        <p role="status">{lesson}</p>
        <button className="text-[#bcf6d3] underline" onClick={go}>
          {"Open coaching"}
        </button>
      </aside>
    </div>
  );
}
