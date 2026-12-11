import db from "@workspace/database/client";
import { pulsePrototype } from "@workspace/database/pulse-prototype";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../init";
import {
  accountAccess,
  audit,
  json,
  requireOperations,
  serial,
} from "@/lib/pulse/access";
import { id, periodSchema, scopeSchema } from "@/lib/pulse/schemas";
import { gatherWorkspaceEvidence } from "@/lib/pulse/workspace-evidence";
import { readFoundation } from "@/lib/pulse/foundation";
import {
  historyWindows,
  readLeadership,
  severities,
} from "@/lib/pulse/leadership";
import { readRecoveryBoard } from "@/lib/pulse/recovery-board";
import {
  readDecisionLog,
  readSettingsReference,
  readDevelop,
  readOperations,
  readRedesign,
  readLab,
  readPerformance,
  readQuality,
} from "@/lib/pulse/prototype-views";
import {
  automationInputs,
  automationPreview,
  demoScenes,
} from "@/lib/pulse/workspace-features";

export const pulseWorkspaceRouter = createTRPCRouter({
  operations: protectedProcedure
    .input(scopeSchema.extend({ week: z.iso.date() }))
    .query(({ ctx, input }) => readOperations(ctx.session.user.id, input)),
  lab: protectedProcedure
    .input(scopeSchema)
    .query(({ ctx, input }) => readLab(ctx.session.user.id, input)),
  leadership: protectedProcedure
    .input(
      scopeSchema.extend({
        portfolio: z.boolean().default(false),
        historyWindow: z.enum(historyWindows).default("YTD"),
        compareTo: z.enum(["plan", "prior"]).default("plan"),
        horizonWeeks: z
          .union([
            z.literal(4),
            z.literal(8),
            z.literal(16),
            z.literal(26),
            z.literal(52),
          ])
          .default(16),
        gran: z.enum(["week", "month"]).default("week"),
        severity: z.enum(severities).default("gapFte"),
      }),
    )
    .query(({ ctx, input }) => readLeadership(ctx.session.user.id, input)),
  settingsReference: protectedProcedure
    .input(scopeSchema)
    .query(({ ctx, input }) =>
      readSettingsReference(ctx.session.user.id, input),
    ),
  foundation: protectedProcedure
    .input(
      scopeSchema.extend({
        portfolio: z.boolean().default(false),
        period: z.string().max(32).optional(),
        person: z.string().max(80).optional(),
      }),
    )
    .query(({ ctx, input }) => readFoundation(ctx.session.user.id, input)),
  quality: protectedProcedure
    .input(scopeSchema)
    .query(({ ctx, input }) => readQuality(ctx.session.user.id, input)),
  decisionLog: protectedProcedure
    .input(scopeSchema)
    .query(({ ctx, input }) => readDecisionLog(ctx.session.user.id, input)),
  redesign: protectedProcedure
    .input(scopeSchema)
    .query(({ ctx, input }) => readRedesign(ctx.session.user.id, input)),
  develop: protectedProcedure
    .input(scopeSchema)
    .query(({ ctx, input }) => readDevelop(ctx.session.user.id, input)),
  performance: protectedProcedure
    .input(scopeSchema)
    .query(({ ctx, input }) => readPerformance(ctx.session.user.id, input)),
  recovery: protectedProcedure
    .input(
      scopeSchema.extend({
        operatingDate: z.iso.date(),
        recipientId: id.optional(),
        donorId: id.optional(),
      }),
    )
    .query(({ ctx, input }) => readRecoveryBoard(ctx.session.user.id, input)),
  decisionReference: protectedProcedure
    .input(scopeSchema.extend({ portfolio: z.boolean().optional() }))
    .query(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      const selected = await accountAccess(
        userId,
        input.organizationId,
        input.accountId,
      );
      if (
        !selected.financial ||
        selected.bpo.demoDataVersion !== pulsePrototype.meta.datasetVersion
      )
        return { templates: [], receipts: [], staffHistory: [] };
      const operations = await requireOperations(userId, input.organizationId);
      const accounts = await db.clientAccount.findMany({
        where: {
          organizationId: input.organizationId,
          id: {
            in: operations.grants
              .filter(
                ({ role }) =>
                  role === "COO_EXECUTIVE" || role === "OPS_MANAGER",
              )
              .map(({ accountId }) => accountId),
          },
        },
        select: { id: true, name: true, code: true },
      });
      const leadership = new Set(
        operations.grants
          .filter(({ role }) => role === "COO_EXECUTIVE")
          .map(({ accountId }) => accountId),
      );
      const canRead = (code: string) =>
        accounts.some((account) => account.code === code);
      const visible =
        input.portfolio && selected.grant.role === "COO_EXECUTIVE"
          ? accounts.filter(({ id }) => leadership.has(id))
          : accounts.filter(({ id }) => id === input.accountId);
      const sceneId = z.enum(demoScenes).safeParse(selected.bpo.demoScene);
      const demo =
        pulsePrototype.scenes[
          sceneId.success ? sceneId.data : "reset-baseline"
        ];
      const receipts = visible.flatMap((account) =>
        demo.decisions
          .filter(
            (decision) =>
              decision.account === account.code &&
              (!decision.donorAccount || canRead(decision.donorAccount)),
          )
          .map((decision) => ({
            id: decision.id,
            name: decision.selectedScenarioLabel,
            account: account.name,
            status: "APPROVED",
            baseline: decision.receipt.baselinePeakGap,
            projected: decision.receipt.expectedPeakGap,
            date: decision.recordedAt,
            from: decision.receipt.proposedFrom,
            through: decision.receipt.proposedThrough,
          })),
      );
      const templates = visible.flatMap((account) => {
        const fixture = pulsePrototype.accounts.find(
          ({ id }) => id === account.code,
        );
        return (fixture?.decisionTemplates ?? []).map((template) => ({
          id: template.id,
          accountId: account.id,
          account: account.name,
          queues: template.queues,
          issue: template.issue,
          severity: template.severity,
          owner: template.owner,
          dueDate: template.dueDate,
          levers: (template.recommended ?? []).flatMap((row) => {
            const donor =
              "donorAccount" in row && typeof row.donorAccount === "string"
                ? row.donorAccount
                : "";
            if (donor && !canRead(donor)) return [];
            const strategy =
              "strategy" in row && typeof row.strategy === "string"
                ? row.strategy
                : "";
            const risk =
              "risk" in row && typeof row.risk === "string" ? row.risk : "";
            return [{ name: row.label, strategy, risk }];
          }),
        }));
      });
      const staffHistory =
        selected.grant.role === "COO_EXECUTIVE"
          ? visible.flatMap((account) => {
              const known = Object.keys(pulsePrototype.history).find(
                (key) => key === account.code,
              ) as keyof typeof pulsePrototype.history | undefined;
              if (!known) return [];
              return [
                {
                  account: account.name,
                  rows: pulsePrototype.history[known].map(
                    ({ weekStart, headcount, workedFte, requiredFte }) => ({
                      date: weekStart,
                      headcount,
                      workedFte,
                      requiredFte,
                    }),
                  ),
                },
              ];
            })
          : [];
      return { templates, receipts, staffHistory };
    }),
  evidence: protectedProcedure
    .input(periodSchema)
    .query(({ ctx, input }) =>
      gatherWorkspaceEvidence(ctx.session.user.id, input),
    ),
  automation: protectedProcedure
    .input(scopeSchema)
    .query(async ({ ctx, input }) => {
      const access = await accountAccess(
        ctx.session.user.id,
        input.organizationId,
        input.accountId,
      );
      if (!access.financial) throw new TRPCError({ code: "FORBIDDEN" });
      const scope = {
        organizationId: input.organizationId,
        accountId: input.accountId,
      };
      const [queues, studies] = await Promise.all([
        db.pulseWorkType.findMany({
          where: scope,
          select: {
            id: true,
            name: true,
            externalId: true,
            standardMinutes: true,
            automationEligible: true,
          },
          orderBy: { name: "asc" },
        }),
        db.pulseAutomationStudy.findMany({
          where: { ...scope, demoRun: access.bpo.demoRun },
          select: {
            id: true,
            name: true,
            taskStep: true,
            status: true,
            version: true,
          },
          orderBy: { createdAt: "desc" },
          take: 100,
        }),
      ]);
      // Demo accounts carry the prototype's weekly queue inflow and rate.
      const reference =
        access.bpo.demoDataVersion === pulsePrototype.meta.datasetVersion
          ? pulsePrototype.accounts.find(
              (row) =>
                `${input.organizationId}:prototype:${row.id}` ===
                input.accountId,
            )
          : undefined;
      const referenceQueue = (externalId: string) => {
        if (reference?.id === pulsePrototype.meta.deepExecutionAccount) {
          const row = pulsePrototype.meridian.queues.find(
            ({ id }) => id === externalId,
          );
          return row
            ? { weeklyInflow: row.weeklyInflow, rate: row.standardRate }
            : null;
        }
        const row = (
          reference?.queues as { id: string; inflow: number; rate: number }[]
        )?.find(({ id }) => id === externalId);
        return row ? { weeklyInflow: row.inflow, rate: row.rate } : null;
      };
      return {
        queues: queues.map((queue) => ({
          ...queue,
          reference: referenceQueue(queue.externalId),
        })),
        studies,
        canApprove: access.grant.role === "COO_EXECUTIVE",
      };
    }),
  saveAutomation: protectedProcedure
    .input(
      scopeSchema.extend({
        name: z.string().trim().min(1).max(120),
        queueId: id,
        taskStep: z.string().trim().min(1).max(300),
        assumptions: automationInputs,
      }),
    )
    .mutation(({ ctx, input }) =>
      serial(async (tx) => {
        const actorId = ctx.session.user.id;
        const access = await accountAccess(
          actorId,
          input.organizationId,
          input.accountId,
          undefined,
          tx,
        );
        if (!access.financial) throw new TRPCError({ code: "FORBIDDEN" });
        const scope = {
          organizationId: input.organizationId,
          accountId: input.accountId,
        };
        const queue = await tx.pulseWorkType.findFirst({
          where: { ...scope, id: input.queueId },
          select: { id: true },
        });
        if (!queue) throw new TRPCError({ code: "NOT_FOUND" });
        const study = await tx.pulseAutomationStudy.create({
          data: {
            ...scope,
            demoRun: access.bpo.demoRun,
            authorId: actorId,
            name: input.name,
            queueId: queue.id,
            taskStep: input.taskStep,
            assumptions: json(input.assumptions),
            result: json(automationPreview(input.assumptions)),
          },
        });
        await audit(
          tx,
          scope.organizationId,
          actorId,
          "AUTOMATION_STUDY_CREATED",
          study.id,
          {},
          scope.accountId,
        );
        return { id: study.id };
      }),
    ),
  reviewAutomation: protectedProcedure
    .input(
      scopeSchema.extend({
        studyId: id,
        version: z.number().int().positive(),
        decision: z.enum(["APPROVED", "REJECTED"]),
      }),
    )
    .mutation(({ ctx, input }) =>
      serial(async (tx) => {
        const actorId = ctx.session.user.id;
        const access = await accountAccess(
          actorId,
          input.organizationId,
          input.accountId,
          undefined,
          tx,
        );
        if (access.grant.role !== "COO_EXECUTIVE")
          throw new TRPCError({ code: "FORBIDDEN" });
        const result = await tx.pulseAutomationStudy.updateMany({
          where: {
            id: input.studyId,
            organizationId: input.organizationId,
            accountId: input.accountId,
            demoRun: access.bpo.demoRun,
            version: input.version,
            status: "PROPOSED",
          },
          data: { status: input.decision, version: { increment: 1 } },
        });
        if (!result.count)
          throw new TRPCError({
            code: "CONFLICT",
            message: "The study is no longer awaiting review.",
          });
        await audit(
          tx,
          input.organizationId,
          actorId,
          `AUTOMATION_STUDY_${input.decision}`,
          input.studyId,
          {},
          input.accountId,
        );
        return { success: true };
      }),
    ),
  updateDemo: protectedProcedure
    .input(
      scopeSchema.extend({
        change: z.discriminatedUnion("type", [
          z.object({
            type: z.literal("preset"),
            value: z.enum(["client-demo-3", "enterprise-10"]),
          }),
          z.object({ type: z.literal("scene"), value: z.enum(demoScenes) }),
        ]),
      }),
    )
    .mutation(({ ctx, input }) =>
      serial(async (tx) => {
        const actorId = ctx.session.user.id;
        const access = await accountAccess(
          actorId,
          input.organizationId,
          input.accountId,
          undefined,
          tx,
        );
        if (
          access.grant.role !== "COO_EXECUTIVE" ||
          !access.bpo.seeded ||
          !access.bpo.demoDataVersion
        )
          throw new TRPCError({ code: "FORBIDDEN" });
        const change = input.change;
        await tx.bpoProfile.update({
          where: { organizationId: input.organizationId },
          data:
            change.type === "preset"
              ? { demoPreset: change.value }
              : {
                  demoScene: change.value,
                  demoRun: { increment: 1 },
                  demoPreset: "client-demo-3",
                },
        });
        await audit(
          tx,
          input.organizationId,
          actorId,
          change.type === "preset" ? "DEMO_PRESET" : "DEMO_SCENE",
          change.value,
        );
        return { success: true };
      }),
    ),
});
