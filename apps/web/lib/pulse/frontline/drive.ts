import { createHash } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { json, serial } from "../access";
import { scopeSchema, id } from "../schemas";
import { assignment, changeEntry } from "./commands";
import { demoFrontlineEntries } from "./demo";
import {
  conflict,
  forbidden,
  frontlineBounds,
  frontlineScope,
  timestampOnBoard,
} from "./scope";
import { entryInScope, managesTeam } from "./state";

export const driveInput = scopeSchema.extend({
  operatingDate: z.iso.date(),
  workTypeId: id.optional(),
  limit: z.number().int().min(1).max(5),
  execute: z
    .object({
      requestId: z.uuid(),
      digest: z.string().length(64),
      mode: z.enum(["once", "watch"]),
    })
    .optional(),
});
const hash = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
type Slot = { workerId: string; start: number; end: number };
const priority = (details: unknown) => {
  const label = (details as { priority?: string })?.priority;
  return label === "CRITICAL" ? 0 : label === "HIGH" ? 1 : 2;
};

export function dispatch(actor: string, input: z.infer<typeof driveInput>) {
  return serial(async (tx) => {
    const { operatingDate, workTypeId, execute, limit } = input;
    const scope = await frontlineScope(actor, input, tx);
    const { account, run, access } = scope;
    const { grant, bpo } = access;
    if (!managesTeam(grant.role)) forbidden();
    const ctx = {
      ...scope,
      tx,
      actor,
      eventAt: timestampOnBoard(operatingDate, bpo.timezone),
    };
    const key = hash(["drive", account, run, actor, execute?.requestId]);
    const permissions = hash([grant.role, [...grant.teamIds].sort()]);
    const fingerprint = hash([input, permissions]);
    const previousRuns = execute
      ? []
      : await tx.pulseAuditEvent.findMany({
          where: {
            ...account,
            actorId: actor,
            action: "DRIVE_DISPATCH",
            AND: [
              { detail: { path: ["permissions"], equals: permissions } },
              { detail: { path: ["demoRun"], equals: run } },
              { detail: { path: ["operatingDate"], equals: operatingDate } },
            ],
          },
          select: { id: true, detail: true, createdAt: true },
          take: 10,
          orderBy: { createdAt: "desc" },
        });
    const receipts = previousRuns.map((row) => ({
      receipt: row.id,
      when: row.createdAt.toISOString(),
      assignments: z
        .array(
          z.object({
            entryId: z.string(),
            subject: z.string(),
            worker: z.string(),
            from: z.string(),
            through: z.string(),
          }),
        )
        .parse((row.detail as { assignments: unknown }).assignments),
    }));
    if (execute) {
      const previous = await tx.pulseAuditEvent.findUnique({
        where: { id: key },
      });
      if (previous) {
        if (
          (previous.detail as { fingerprint: string }).fingerprint !==
          fingerprint
        )
          conflict("This run ID is already in use.");
        return {
          receipt: key,
          receipts,
          duplicate: true,
          limit,
          assignments: [],
          held: [],
          digest: "",
          queues: [],
          pending: 0,
        };
      }
    }

    const { start, end } = frontlineBounds(
      operatingDate,
      operatingDate,
      bpo.timezone,
    );
    const now =
      bpo.seeded && bpo.demoDataVersion
        ? +start
        : Math.ceil(Date.now() / 300000) * 300000;
    const fixtures = demoFrontlineEntries({ ...account, ...bpo }).filter((e) =>
      entryInScope(e, grant),
    );
    const [live, workers, queues] = await Promise.all([
      tx.pulseFrontlineEntry.findMany({
        where: {
          ...access.where,
          demoRun: run,
          OR: [
            {
              kind: "WORK",
              status: "QUEUED",
              operatingDate: { lte: operatingDate },
            },
            { kind: "SHIFT", status: "PUBLISHED", operatingDate },
            {
              kind: { in: ["WORK", "LEAVE"] },
              startsAt: { lt: end },
              endsAt: { gt: start },
            },
            { id: { in: fixtures.map((e) => e.id) } },
          ],
        },
        select: {
          id: true,
          revision: true,
          kind: true,
          status: true,
          teamId: true,
          workerId: true,
          workTypeId: true,
          operatingDate: true,
          subject: true,
          details: true,
          startsAt: true,
          endsAt: true,
          dueAt: true,
        },
      }),
      tx.pulseWorker.findMany({
        where: { ...access.where, active: true },
        select: { id: true, name: true, teamId: true },
      }),
      tx.pulseWorkType.findMany({
        where: account,
        select: {
          id: true,
          name: true,
          standardMinutes: true,
          complexity: true,
        },
      }),
    ]);
    const materialized = new Set(live.map((e) => e.id));
    const rows = [
      ...live,
      ...fixtures.filter((e) => !materialized.has(e.id)),
    ].filter((e) => entryInScope(e, grant));
    const pending = rows.filter(
      (e) =>
        e.kind === "WORK" &&
        e.status === "QUEUED" &&
        e.operatingDate <= operatingDate &&
        !e.workerId,
    );
    const options = queues
      .filter((q) => pending.some((e) => e.workTypeId === q.id))
      .map(({ id, name }) => ({ id, name }));
    const jobs = pending
      .filter((e) => !workTypeId || e.workTypeId === workTypeId)
      .sort(
        (a, b) =>
          priority(a.details) - priority(b.details) ||
          (a.dueAt?.getTime() ?? Infinity) - (b.dueAt?.getTime() ?? Infinity) ||
          a.operatingDate.localeCompare(b.operatingDate) ||
          a.id.localeCompare(b.id),
      );
    const shifts = rows.filter(
      (e) =>
        e.kind === "SHIFT" &&
        e.status === "PUBLISHED" &&
        e.operatingDate === operatingDate &&
        e.workerId &&
        e.startsAt &&
        e.endsAt,
    );
    const busy: Slot[] = rows
      .flatMap((e) =>
        e.workerId &&
        e.startsAt &&
        e.endsAt &&
        ((e.kind === "LEAVE" && e.status === "APPROVED") ||
          (e.kind === "WORK" && ["ASSIGNED", "IN_PROGRESS"].includes(e.status)))
          ? [{ workerId: e.workerId, start: +e.startsAt, end: +e.endsAt }]
          : [],
      )
      .sort((a, b) => a.start - b.start);
    const clock = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: bpo.timezone,
    });
    const assignments: {
      entryId: string;
      revision: number;
      subject: string;
      workerId: string;
      worker: string;
      queue: string;
      from: string;
      through: string;
    }[] = [];
    const held: { id: string; subject: string; reason: string }[] = [];
    let checks = 0;
    for (const job of jobs.slice(0, 50)) {
      if (assignments.length >= limit || checks >= 60) break;
      const queue = queues.find((q) => q.id === job.workTypeId);
      const detail = job.details as Record<string, unknown>;
      const minutes = Math.ceil(
        Number(detail.remaining ?? detail.units ?? 1) *
          Number(queue?.standardMinutes) *
          Number(detail.complexity ?? queue?.complexity),
      );
      if (!queue || !Number.isSafeInteger(minutes) || minutes < 1) {
        held.push({
          id: job.id,
          subject: job.subject,
          reason: "Check the work volume and time standard.",
        });
        continue;
      }
      const duration = minutes * 60000;
      const candidates = shifts
        .flatMap((s) => {
          if (s.workTypeId !== queue.id || s.teamId !== job.teamId) return [];
          const worker = workers.find(
            (w) => w.id === s.workerId && w.teamId === job.teamId,
          );
          if (!worker) return [];
          const arrived = Date.parse(String(detail.arrivedAt ?? ""));
          let at =
            Math.ceil(
              Math.max(
                +s.startsAt!,
                now,
                +start,
                Number.isFinite(arrived) ? arrived : 0,
              ) / 60000,
            ) * 60000;
          let load = 0;
          for (const slot of busy) {
            if (slot.workerId !== worker.id) continue;
            load += slot.end - slot.start;
            if (at < slot.end && at + duration > slot.start) at = slot.end;
          }
          if (
            at + duration >
            Math.min(+s.endsAt!, +end, job.dueAt?.getTime() ?? Infinity)
          )
            return [];
          return [{ worker, at, load }];
        })
        .sort(
          (a, b) =>
            a.at - b.at ||
            a.load - b.load ||
            a.worker.id.localeCompare(b.worker.id),
        );
      let reason =
        job.dueAt && +job.dueAt <= now
          ? "Deadline passed. Escalate for review."
          : "No open published shift fits the team, queue, duration and deadline.";
      let planned = false;
      for (const { worker, at } of candidates) {
        if (++checks > 60) {
          reason = "Run limit reached. Review remaining work.";
          break;
        }
        const item = {
          entryId: job.id,
          revision: job.revision,
          workerId: worker.id,
          from: clock.format(at),
          through:
            at + duration === +end ? "24:00" : clock.format(at + duration),
        };
        try {
          const actual = await assignment(
            ctx,
            {
              ...account,
              ...item,
              operatingDate,
              action: "assign",
              requestId: key,
            },
            job,
          );
          if (+actual.startsAt !== at || +actual.endsAt !== at + duration) {
            reason = "Review the time zone transition.";
            continue;
          }
        } catch (error) {
          if (
            !(error instanceof TRPCError) ||
            !["BAD_REQUEST", "CONFLICT"].includes(error.code)
          )
            throw error;
          reason = error.message;
          continue;
        }
        assignments.push({
          ...item,
          worker: worker.name,
          subject: job.subject,
          queue: queue.name,
        });
        busy.push({ workerId: worker.id, start: at, end: at + duration });
        busy.sort((a, b) => a.start - b.start);
        planned = true;
        break;
      }
      if (!planned) held.push({ id: job.id, subject: job.subject, reason });
    }
    const digest = hash([
      account,
      run,
      actor,
      operatingDate,
      workTypeId,
      limit,
      assignments,
    ]);
    if (execute) {
      if (!assignments.length || digest !== execute.digest)
        conflict("The schedule changed. Refresh the plan before assigning.");
      for (const item of assignments) {
        await changeEntry(ctx, {
          ...account,
          ...item,
          action: "assign",
          requestId: execute.requestId,
          operatingDate,
        });
        await tx.pulseAuditEvent.create({
          data: {
            ...account,
            actorId: actor,
            action: "FRONTLINE_assign",
            entityId: item.entryId,
            detail: json({
              operatingDate,
              demoRun: run,
              driveReceipt: key,
              workerId: item.workerId,
            }),
          },
        });
      }
      await tx.pulseAuditEvent.create({
        data: {
          ...account,
          id: key,
          actorId: actor,
          action: "DRIVE_DISPATCH",
          entityId: key,
          detail: json({
            fingerprint,
            permissions,
            digest,
            demoRun: run,
            operatingDate,
            mode: execute.mode,
            assignments,
          }),
        },
      });
    }
    return {
      receipt: execute ? key : null,
      receipts,
      duplicate: false,
      limit,
      assignments,
      held,
      digest,
      queues: options,
      pending: jobs.length,
    };
  });
}
