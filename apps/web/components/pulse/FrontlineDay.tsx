"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  Button,
  Field,
  Input,
  Metric,
  Notice,
  Panel,
  Table,
  selectClass,
} from "./ui";
import { type FrontlineBoard, useFrontlineText } from "./FrontlineActions";
import { PageLink } from "./PageLink";

type BoardData = { board: FrontlineBoard };

/** Saved transfer details come from the approved snapshot, not today's forecast. */
export function RecoveryReceipts({
  board,
  operatingDate,
  accountId,
}: BoardData & { operatingDate: string; accountId: string }) {
  const t = useFrontlineText();
  const locale = useLocale();
  const params = useSearchParams();
  const rows = board.entries.flatMap((entry) => {
    if (
      entry.kind !== "SHIFT" ||
      entry.status !== "REPLACED" ||
      entry.operatingDate !== operatingDate ||
      !entry.details.snapshot
    )
      return [];
    try {
      const receipt = JSON.parse(entry.details.snapshot) as {
        recipientId?: string;
        donorName?: string;
        recipientName?: string;
        workerName?: string;
        from?: string;
        through?: string;
        approvedAt?: string;
        expected?: {
          donor: { before: number | null; after: number | null };
          recipient: { before: number | null; after: number | null };
        };
      };
      return receipt.expected && receipt.donorName && receipt.recipientName
        ? [{ entry, receipt }]
        : [];
    } catch {
      return [];
    }
  });
  if (!rows.length) return null;
  return (
    <Panel
      title={t("recoveryReceipt.title")}
      description={t("recoveryReceipt.description")}
    >
      <div className="space-y-3">
        {rows.map(({ entry, receipt }) => (
          <details
            key={entry.id}
            open={params.get("receipt") === entry.id || undefined}
            className="rounded-lg border border-slate-200 p-4"
          >
            <summary className="cursor-pointer font-semibold">
              {receipt.workerName} · {receipt.donorName} →{" "}
              {receipt.recipientName} · {receipt.from}
              {"–"}
              {receipt.through}
            </summary>
            <p className="mt-2 text-sm">
              {t("recoveryReceipt.reference", {
                id: entry.id,
                date: entry.operatingDate,
              })}
            </p>
            {receipt.approvedAt &&
              Number.isFinite(Date.parse(receipt.approvedAt)) && (
                <p className="mt-1 text-sm">
                  {t("recoveryReceipt.approvedAt", {
                    time: new Intl.DateTimeFormat(locale, {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: board.timezone,
                    }).format(new Date(receipt.approvedAt)),
                  })}
                </p>
              )}
            {board.role !== "OPERATOR" && (
              <p className="mt-1 text-sm">
                {t("recoveryReceipt.expected", {
                  donor: receipt.donorName!,
                  donorBefore:
                    receipt.expected!.donor.before ??
                    t("recoveryReceipt.unknown"),
                  donorAfter:
                    receipt.expected!.donor.after ??
                    t("recoveryReceipt.unknown"),
                  recipient: receipt.recipientName!,
                  recipientBefore:
                    receipt.expected!.recipient.before ??
                    t("recoveryReceipt.unknown"),
                  recipientAfter:
                    receipt.expected!.recipient.after ??
                    t("recoveryReceipt.unknown"),
                })}
              </p>
            )}
            {board.role === "OPS_MANAGER" && receipt.recipientId && (
              <div className="mt-3">
                <PageLink
                  page="capacity-planning"
                  params={{
                    account: accountId,
                    date: operatingDate,
                    queue: receipt.recipientId,
                    receipt: entry.id,
                  }}
                >
                  {t("recoveryReceipt.open")}
                </PageLink>
              </div>
            )}
          </details>
        ))}
      </div>
    </Panel>
  );
}

function useFrontlineLink() {
  const params = useSearchParams();
  return (page: string) => {
    const query = new URLSearchParams({ page });
    for (const key of ["account", "date", "from", "through"]) {
      const value = params.get(key);
      if (value) query.set(key, value);
    }
    return `/pulse?${query}`;
  };
}

export function OperatorPacing({ board }: BoardData) {
  const t = useFrontlineText();
  const link = useFrontlineLink();
  const d = board.personalDay;
  if (!d) return null;
  const percent = d.pacingPercent;
  const total = d.acceptedUnits + d.pendingUnits;
  const circumference = 2 * Math.PI * 55;
  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-teal-200 bg-teal-50 p-5">
        <h2 className="text-base font-semibold text-teal-950">
          {d.activeWork
            ? t("day.openBatches", { count: d.activeWork })
            : t("day.shiftOnTrack")}
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={link("assigned-work")}>{t("day.assignedWork")}</Link>
          </Button>
          <Button asChild variant="outline">
            <a href="#intake-receipts">{t("day.receivedWork")}</a>
          </Button>
          <Button asChild variant="outline">
            <Link href={link("my-requests")}>{t("requestLeave")}</Link>
          </Button>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label={t("day.uniqueOutput")} value={total} />
        <Metric label={t("day.activeItems")} value={d.activeWork} />
        <Metric
          label={t("day.velocity")}
          value={d.velocity}
          suffix={t("day.unitsPerHour")}
        />
        <Metric label={t("day.pendingRequests")} value={d.pendingRequests} />
      </div>
      <Panel title={t("day.shiftPacing")}>
        {percent === null ? (
          <Notice>{t("day.noPacing")}</Notice>
        ) : (
          <div className="flex flex-wrap items-center gap-6">
            <div className="relative size-40 shrink-0">
              <svg
                viewBox="0 0 128 128"
                className="size-full"
                role="img"
                aria-label={t("day.gauge", {
                  percent,
                  target: d.targetUnits ?? 0,
                })}
              >
                <circle
                  cx="64"
                  cy="64"
                  r="55"
                  fill="none"
                  stroke="var(--color-slate-100)"
                  strokeWidth="10"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="55"
                  fill="none"
                  stroke="var(--color-teal-700)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  transform="rotate(-90 64 64)"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - percent / 100)}
                />
              </svg>
              <div
                className="absolute inset-0 grid content-center justify-items-center gap-1"
                aria-hidden="true"
              >
                <strong className="font-mono text-3xl text-slate-950">
                  {total}
                </strong>
                <span className="text-xs text-slate-600">
                  {t("day.gauge", { percent, target: d.targetUnits ?? 0 })}
                </span>
              </div>
            </div>
            <dl className="grid min-w-fit flex-1 grid-cols-2 gap-4 text-sm sm:grid-cols-3">
              {(
                [
                  ["day.accepted", d.acceptedUnits],
                  ["day.awaitingQa", d.pendingUnits],
                  ["day.reworkUnits", d.reworkUnits],
                  [
                    "day.productionTime",
                    t("day.minutes", { count: d.productionMinutes }),
                  ],
                  [
                    "day.targetRate",
                    t("day.rate", { count: d.plannedRate ?? 0 }),
                  ],
                  [
                    "day.plannedProduction",
                    t("day.minutes", { count: d.plannedMinutes }),
                  ],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-slate-600">{t(label)}</dt>
                  <dd className="mt-1 font-semibold text-slate-950">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </Panel>
    </>
  );
}

export function ConnectedDaySummary({ board }: BoardData) {
  const t = useFrontlineText();
  const link = useFrontlineLink();
  const queues = (board.dayQueues ?? []).filter(
    ({ plannedMinutes, demand, reference }) =>
      plannedMinutes > 0 ||
      (demand !== null && (!reference || plannedMinutes > 0)),
  );
  const availability = board.dayAvailability ?? [];
  if (!queues.length || !availability.length) return null;
  return (
    <>
      <Panel
        title={t("day.podSupply")}
        action={
          <Button asChild variant="outline">
            <Link href={link("capacity-planning")}>
              {t("day.weeklyPlanning")}
            </Link>
          </Button>
        }
      >
        <Table
          headers={[
            t("team"),
            t("day.availablePeople"),
            t("day.plannedProduction"),
            t("day.shiftCapacity"),
          ]}
          rows={board.teams.flatMap(({ id, name }) => {
            const rows = availability.filter((worker) => worker.teamId === id);
            return rows.length
              ? [
                  [
                    name,
                    rows.filter(({ plannedMinutes }) => plannedMinutes > 0)
                      .length,
                    rows.reduce((sum, row) => sum + row.plannedMinutes, 0),
                    rows.some(({ targetUnits }) => targetUnits !== null)
                      ? rows.reduce(
                          (sum, row) => sum + (row.targetUnits ?? 0),
                          0,
                        )
                      : null,
                  ],
                ]
              : [];
          })}
        />
      </Panel>
      <Panel
        title={t("day.dispatchQueues")}
        action={
          <Button asChild variant="outline">
            <Link href={link("work-queues")}>{t("day.openQueues")}</Link>
          </Button>
        }
      >
        <Table
          headers={[
            t("queue"),
            t("day.dailyDemand"),
            t("day.shiftCapacity"),
            t("day.uncoveredUnits"),
          ]}
          rows={queues.map((row) => [
            board.queues.find(({ id }) => id === row.id)?.name,
            row.demand,
            row.capacity,
            row.demand !== null && row.capacity !== null
              ? Math.max(0, row.demand - row.capacity)
              : null,
          ])}
        />
      </Panel>
    </>
  );
}

export function QueueWorkload({ board }: BoardData) {
  const t = useFrontlineText();
  const locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const [search, setSearch] = useState("");
  const [phase, setPhase] = useState("");
  const [team, setTeam] = useState("");
  const availability = board.dayAvailability ?? [];
  const queues = (board.dayQueues ?? []).flatMap((row) => {
    const queue = board.queues.find(({ id }) => id === row.id);
    return queue ? [{ ...row, ...queue }] : [];
  });
  const phases = [
    ...new Set(
      queues.flatMap(({ reference }) =>
        reference?.phase ? [reference.phase] : [],
      ),
    ),
  ];
  const phaseTotals = phases.map((name) => {
    const subset = queues.filter(({ reference }) => reference?.phase === name);
    return {
      name,
      count: subset.length,
      inflow: subset.reduce(
        (sum, queue) => sum + (queue.reference?.weeklyInflow ?? 0),
        0,
      ),
      backlog: subset.reduce(
        (sum, queue) => sum + (queue.reference?.backlog ?? 0),
        0,
      ),
    };
  });
  const maximumInflow = Math.max(1, ...phaseTotals.map(({ inflow }) => inflow));
  const searchTerm = search.trim().toLocaleLowerCase(locale);
  const visible = queues.filter(
    (queue) =>
      (!phase || queue.reference?.phase === phase) &&
      (!team || queue.teamIds.includes(team)) &&
      `${queue.name} ${queue.reference?.archetype ?? ""}`
        .toLocaleLowerCase(locale)
        .includes(searchTerm),
  );
  return (
    <>
      {phaseTotals.length > 0 && (
        <Panel title={t("day.phaseLoad")}>
          <div className="space-y-4">
            {phaseTotals.map(({ name, count, inflow, backlog }) => (
              <div
                key={name}
                className="grid items-center gap-2 sm:grid-cols-[minmax(8rem,1fr)_2fr]"
              >
                <button
                  type="button"
                  aria-pressed={phase === name}
                  onClick={() =>
                    setPhase((previous) => (previous === name ? "" : name))
                  }
                  className="rounded-md px-3 py-2 text-left text-sm font-semibold text-teal-800 hover:bg-teal-50 aria-pressed:bg-teal-100"
                >
                  {name}
                </button>
                <div>
                  <div className="mb-1 flex flex-wrap gap-x-3 text-xs text-slate-600">
                    <span>
                      {t("day.phaseCounts", { count, inflow, backlog })}
                    </span>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-slate-100"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-teal-700"
                      style={{ width: `${(100 * inflow) / maximumInflow}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
      <Panel title={t("day.liveAvailability")}>
        <Table
          headers={[
            t("worker"),
            t("team"),
            t("day.plannedProduction"),
            t("day.productionTime"),
            t("day.shiftCapacity"),
          ]}
          rows={availability.map((row) => [
            row.name,
            board.teams.find(({ id }) => id === row.teamId)?.name,
            row.plannedMinutes,
            row.productionMinutes,
            row.targetUnits,
          ])}
        />
      </Panel>
      <Panel title={t("day.queueArrivalStaffing")}>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Field label={t("searchQueues")}>
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Field>
          <Field label={t("day.phase")}>
            <select
              value={phase}
              onChange={(event) => setPhase(event.target.value)}
              className={selectClass}
            >
              <option value="">{t("day.allPhases")}</option>
              {phases.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </Field>
          <Field label={t("team")}>
            <select
              value={team}
              onChange={(event) => setTeam(event.target.value)}
              className={selectClass}
            >
              <option value="">{t("day.allTeams")}</option>
              {board.teams.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Table
          headers={[
            t("queue"),
            t("day.weeklyInflow"),
            t("day.backlogRatio"),
            t("day.dailyDemand"),
            t("day.availablePeople"),
            t("day.shiftCapacity"),
          ]}
          rows={visible.map(
            ({ name, reference, demand, availableWorkers, capacity }) => [
              name,
              reference ? number.format(reference.weeklyInflow) : null,
              reference?.weeklyInflow
                ? number.format(reference.backlog / reference.weeklyInflow)
                : null,
              demand,
              availableWorkers,
              capacity,
            ],
          )}
        />
      </Panel>
    </>
  );
}
