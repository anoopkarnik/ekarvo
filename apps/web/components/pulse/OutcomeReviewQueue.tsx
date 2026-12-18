"use client";
/* eslint-disable react/jsx-no-literals -- Reviewer copy awaits translation catalog entries. */

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { Button, Field, Input, Notice, Panel, Table, selectClass } from "./ui";

type Scope = { organizationId: string; accountId: string; userId: string; initialId?: string };
const statuses = [
  "COMPLETED",
  "RETURNED",
  "INSUFFICIENT_EVIDENCE",
  "VERIFIED",
  "IN_PROGRESS",
];
const label = (value: string) => value.toLowerCase().replaceAll("_", " ");
const value = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v)
    ? new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(v)
    : "—";

export function OutcomeReviewQueue({
  organizationId,
  accountId,
  userId,
  initialId,
}: Scope) {
  const trpc = useTRPC();
  const cache = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState(initialId ?? "");
  const [rationale, setRationale] = useState("");
  const [correctiveAction, setCorrectiveAction] = useState("");
  const scenarios = useQuery(
    trpc.pulse.scenarios.queryOptions({ organizationId, accountId }),
  );
  const details = useQuery({
    ...trpc.pulse.outcomeReviewDetails.queryOptions({
      organizationId,
      id: selected,
    }),
    enabled: !!selected && !!scenarios.data?.some(scenario =>
      scenario.interventions.some(action => action.id === selected && statuses.includes(action.status))),

  });
  const refresh = async () => {
    setRationale("");
    setCorrectiveAction("");
    await cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
  };
  const review = useMutation(
    trpc.pulse.reviewOutcome.mutationOptions({ onSuccess: refresh }),
  );
  const resubmit = useMutation(
    trpc.pulse.resubmitOutcome.mutationOptions({ onSuccess: refresh }),
  );
  if (scenarios.error) return <Notice error>{scenarios.error.message}</Notice>;
  if (!scenarios.data) return <Notice>Loading observations…</Notice>;
  const observations = scenarios.data
    .flatMap((scenario) =>
      scenario.interventions.map((action) => ({ scenario, action })),
    )
    .filter(({ action }) => statuses.includes(action.status))
    .filter(
      ({ scenario, action }) =>
        (status === "all" || action.status === status) &&
        `${scenario.name} ${scenario.id} ${action.id} ${action.ownerId} ${scenario.workflow}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort(
      (a, b) =>
        new Date(a.action.end).getTime() - new Date(b.action.end).getTime(),
    );
  const current = observations.find(({ action }) => action.id === selected);
  const result = current?.scenario.result as
    | Record<string, unknown>
    | undefined;
  const finance =
    result?.finance && typeof result.finance === "object"
      ? (result.finance as Record<string, unknown>)
      : undefined;
  const assumptions = Array.isArray(result?.assumptions)
    ? result.assumptions.filter(
        (item): item is string => typeof item === "string",
      )
    : [];
  const normalizedBaseline =
    result?.comparableBaseline != null &&
    typeof result.comparableBaseline === "object";
  const baseline = (result?.comparableBaseline ??
    current?.scenario.baseline) as Record<string, unknown> | undefined;
  const observed = details.data?.observation as
    | Record<string, unknown>
    | null
    | undefined;
  const history = details.data?.history as
    | { action: string; actorId: string; createdAt: Date; detail: unknown }[]
    | undefined;
  const pending = review.isPending || resubmit.isPending;
  const submitReview = (
    decision: "VERIFY" | "RETURN" | "INSUFFICIENT_EVIDENCE",
  ) => {
    if (!current || !details.data) return;
    review.mutate({
      organizationId,
      id: current.action.id,
      version: details.data.version,
      evidenceRevision: details.data.evidenceRevision,
      evidenceFingerprint: details.data.evidenceFingerprint,
      decision,
      rationale,
      correctiveAction,
    });
  };
  return (
    <Panel
      title="Outcome review"
      description="Inspect the saved baseline and available evidence before recording a review decision."
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Search observations">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, intervention or owner"
          />
        </Field>
        <Field label="Review status">
          <select
            className={selectClass}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All observations</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-2" aria-label="Observation queue">
          {!observations.length && (
            <Notice>No observations match these filters.</Notice>
          )}
          {observations.map(({ scenario, action }) => (
            <button
              key={action.id}
              type="button"
              aria-pressed={selected === action.id}
              onClick={() => {
                setSelected(action.id);
                setRationale("");
                setCorrectiveAction("");
              }}
              className={`w-full rounded-lg border p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${selected === action.id ? "border-teal-700 bg-teal-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}
            >
              <span className="block text-sm font-semibold text-slate-900">
                {scenario.name}
              </span>
              <span className="mt-1 block text-xs text-slate-600">
                {label(action.status)} · {label(scenario.workflow)} ·{" "}
                {String(action.start).slice(0, 10)} –{" "}
                {String(action.end).slice(0, 10)}
              </span>
              <span className="mt-1 block break-all font-mono text-xs text-slate-500">
                {action.id}
              </span>
            </button>
          ))}
        </div>
        <div
          aria-live="polite"
          className="min-w-0 border-t border-slate-200 pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0"
        >
          {!current ? (
            <p className="text-sm text-slate-600">
              {selected ? "This observation is unavailable in the current account or filters." : "Select an observation to review its evidence."}
            </p>
          ) : details.error ? (
            <Notice error>{details.error.message}</Notice>
          ) : !details.data ? (
            <Notice>Loading evidence…</Notice>
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold">
                  {current.scenario.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Owner: {current.action.ownerId} · Decision:{" "}
                  {current.scenario.id}
                </p>
              </div>
              {!details.data.baselineValid && (
                <Notice error>
                  The saved baseline cannot be confirmed as pre-intervention. A
                  new baseline cannot be reconstructed from current data.
                </Notice>
              )}
              {!details.data.observationClosed && (
                <Notice>The observation window is still open.</Notice>
              )}
              {details.data.observationClosed &&
                !details.data.evidenceReady && (
                  <Notice>
                    Available records are insufficient for verification.
                  </Notice>
                )}
              <Table
                headers={[
                  "Metric",
                  normalizedBaseline ? "Baseline (normalized)" : "Saved baseline",
                  "Expected",
                  "Observed",
                ]}
                rows={[
                  ["Backlog", "backlog", "projectedBacklog"],
                  ["Capacity hours", "capacityHours", "capacityHours"],
                ].map(([name, actual, projected]) => [
                  name,
                  details.data.baselineValid ? value(baseline?.[actual!]) : "—",
                  value(result?.[projected!]),
                  details.data.evidenceReady ? value(observed?.[actual!]) : "—",
                ])}
              />
              {normalizedBaseline && (
                <p className="text-xs text-slate-600">
                  Baseline hours are scaled to the observation duration using
                  an even-activity assumption. Backlog remains the saved
                  point-in-time measurement.
                </p>
              )}
              <p className="text-xs text-slate-600">
                Demand hours are unavailable for comparison because the saved
                evidence does not confirm that work standards were complete.
              </p>
              <p className="text-xs text-slate-600">
                Expected values are scenario estimates. Observations are period
                measurements and do not establish causation or realized savings.
              </p>
              <section
                aria-label="Financial impact"
                className="space-y-2 border-t border-slate-200 pt-4 text-xs text-slate-700"
              >
                <h4 className="text-sm font-semibold">Financial impact</h4>
                {finance && (
                  <>
                    <p>
                      Projected net impact (model estimate):{" "}
                      <strong>
                        {typeof finance.netImpact === "number" &&
                        Number.isFinite(finance.netImpact)
                          ? `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(finance.netImpact)} (currency not confirmed)`
                          : "Unavailable"}
                      </strong>
                    </p>
                    <p>
                      This estimate has not been reconciled to a financial
                      close. The model may treat missing source amounts as zero;
                      source completeness and currency basis are not
                      independently confirmed.
                    </p>
                  </>
                )}
                <p>
                  Attributed observed benefit: unavailable — attribution has not
                  been established.
                </p>
                <p>
                  Assured benefit: unavailable — financial recognition is not
                  supported.
                </p>
                <p>
                  Realized benefit: unavailable — no recognized posting is
                  available.
                </p>
                {assumptions.length > 0 && finance && (
                  <details>
                    <summary className="cursor-pointer font-medium">
                      Scenario assumptions
                    </summary>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {assumptions.map((assumption, index) => (
                        <li key={index}>{assumption}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </section>
              <h4 className="text-sm font-semibold">Review history</h4>
              {history?.length ? (
                <ol className="space-y-2">
                  {history.map((event, index) => (
                    <li
                      key={`${event.action}-${index}`}
                      className="border-l-2 border-slate-200 pl-3 text-xs text-slate-700"
                    >
                      <p className="font-medium">
                        {label(event.action)} · {event.actorId} ·{" "}
                        {new Date(event.createdAt).toLocaleString()}
                      </p>
                      <p className="break-words">
                        {typeof (event.detail as Record<string, unknown> | null)
                          ?.rationale === "string"
                          ? String(
                              (event.detail as Record<string, unknown>)
                                .rationale,
                            )
                          : ""}
                      </p>
                      <p className="break-words">
                        {typeof (event.detail as Record<string, unknown> | null)
                          ?.correctiveAction === "string"
                          ? String(
                              (event.detail as Record<string, unknown>)
                                .correctiveAction,
                            )
                          : ""}
                      </p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-xs text-slate-600">
                  No review decisions recorded.
                </p>
              )}
              {current.action.status === "COMPLETED" &&
                details.data.canReview && (
                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <Field label="Review rationale">
                      <textarea
                        className={selectClass}
                        rows={3}
                        value={rationale}
                        onChange={(e) => setRationale(e.target.value)}
                      />
                    </Field>
                    <Field label="Corrective action (required when returning)">
                      <textarea
                        className={selectClass}
                        rows={2}
                        value={correctiveAction}
                        onChange={(e) => setCorrectiveAction(e.target.value)}
                      />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        disabled={
                          pending ||
                          !details.data.observationClosed ||
                          !rationale.trim() ||
                          !details.data.baselineValid ||
                          !details.data.evidenceReady
                        }
                        onClick={() => submitReview("VERIFY")}
                      >
                        Verify outcome
                      </Button>
                      <Button
                        variant="outline"
                        disabled={
                          pending ||
                          !details.data.observationClosed ||
                          !rationale.trim() ||
                          !correctiveAction.trim()
                        }
                        onClick={() => submitReview("RETURN")}
                      >
                        Return
                      </Button>
                      <Button
                        variant="outline"
                        disabled={
                          pending ||
                          !details.data.observationClosed ||
                          !rationale.trim()
                        }
                        onClick={() => submitReview("INSUFFICIENT_EVIDENCE")}
                      >
                        Insufficient evidence
                      </Button>
                    </div>
                  </div>
                )}
              {current.action.ownerId === userId &&
                ["RETURNED", "INSUFFICIENT_EVIDENCE"].includes(
                  current.action.status,
                ) && (
                  <Button
                    disabled={pending}
                    onClick={() =>
                      resubmit.mutate({
                        organizationId,
                        id: current.action.id,
                        version: details.data!.version,
                      })
                    }
                  >
                    Resubmit for review
                  </Button>
                )}
              {(review.error || resubmit.error) && (
                <div className="space-y-2">
                  <Notice error>
                    {review.error?.message || resubmit.error?.message}
                  </Notice>
                  <Button
                    variant="outline"
                    onClick={() => {
                      review.reset();
                      resubmit.reset();
                      void cache.invalidateQueries({
                        queryKey: trpc.pulse.pathKey(),
                      });
                    }}
                  >
                    Refresh evidence
                  </Button>
                </div>
              )}
              {review.isSuccess || resubmit.isSuccess ? (
                <p role="status" className="text-sm text-teal-800">
                  Review updated.
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}
