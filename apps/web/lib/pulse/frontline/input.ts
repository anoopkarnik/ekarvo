import { z } from "zod";
import { id, periodSchema, scopeSchema } from "../schemas";
import { frontlinePages } from "./state";

const localDate = z.iso.date();
const localTime = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/);
const note = z.string().trim().min(1).max(4_000);

export const frontlineBoardInput = periodSchema.omit({ teamIds: true }).extend({
  page: z.enum(frontlinePages),
  operatingDate: localDate,
});

export const frontlineChangeInput = scopeSchema
  .extend({
    requestId: z.uuid(),
    operatingDate: localDate,
    action: z.enum([
      "createWork",
      "createShift",
      "requestLeave",
      "createHandover",
      "createCoaching",
      "createCandidate",
      "importCandidates",
      "saveIntakeDraft",
      "recordIntake",
      "approveIntake",
      "returnIntake",
      "closeQueue",
      "attestZero",
      "amendQueueClose",
      "assign",
      "start",
      "complete",
      "escalate",
      "requeue",
      "pass",
      "fail",
      "approve",
      "reject",
      "withdraw",
      "publish",
      "reallocate",
      "acknowledge",
      "recordSession",
      "resolveCoaching",
      "progress",
      "clear",
      "activate",
      "draftLessons",
      "recordAudit",
      "approveTransfer",
      "updateCandidate",
      "submitChallenge",
      "acceptChallenge",
      "rejectChallenge",
      "saveCommitment",
      "recordSimulation",
      "approveLesson",
      "completeLesson",
      "withdrawLesson",
    ]),
    entryId: id.optional(),
    revision: z.number().int().positive().optional(),
    teamId: id.optional(),
    workerId: id.optional(),
    workTypeId: id.optional(),
    sourceId: id.optional(),
    subject: id.optional(),
    note: note.optional(),
    from: localTime.optional(),
    through: localTime.optional(),
    priority: z.enum(["CRITICAL", "HIGH", "NORMAL"]).optional(),
    leaveType: z.enum(["PTO", "ABSENCE"]).optional(),
    defect: id.optional(),
    severity: z.enum(["MINOR", "MAJOR", "CRITICAL"]).optional(),
    rubric: id.max(80).optional(),
    cohort: id.optional(),
    prerequisitesVerified: z.boolean().optional(),
    csv: z.string().trim().min(1).max(80_000).optional(),
    units: z.number().int().min(0).max(50_000).optional(),
    declaredUnits: z.number().int().min(1).max(50_000).optional(),
    failedCases: z.number().int().min(0).max(50).optional(),
    outcome: z.enum(["PASS", "FAIL"]).optional(),
    minimumCoverage: z.number().int().min(0).max(3).optional(),
    dueDate: localDate.optional(),
    volume: z.number().int().min(1).max(100_000).optional(),
    payload: z.string().max(200_000).optional(),
    decision: z.enum(["APPROVED", "REJECTED", "SAVED"]).optional(),
    caseMode: z.enum(["BATCH", "CASE"]).optional(),
    identifiers: z.string().trim().max(300).optional(),
    stage: z
      .enum([
        "Background Verification",
        "Classroom Training",
        "Supervised Nesting",
        "Live Certified",
      ])
      .optional(),
  })
  .superRefine((value, context) => {
    if (value.action === "recordIntake" || value.action === "saveIntakeDraft") {
      if (!value.declaredUnits || value.units !== value.declaredUnits) {
        context.addIssue({
          code: "custom",
          path: ["units"],
          message: "The queue count must match the declared total.",
        });
      }
    }
    if (value.action === "recordAudit") {
      const cases = value.units ?? 0,
        failed = value.failedCases ?? 0;
      if (cases < 1 || cases > 50 || failed > cases)
        context.addIssue({
          code: "custom",
          path: ["failedCases"],
          message: "Enter 1–50 audited cases and no more defects than cases.",
        });
      if (!value.outcome || (value.outcome === "PASS") !== (failed === 0))
        context.addIssue({
          code: "custom",
          path: ["outcome"],
          message:
            "A passed audit has no defect cases; a correction needs at least one.",
        });
      if (value.outcome === "FAIL" && (!value.defect || !value.severity))
        context.addIssue({
          code: "custom",
          path: ["defect"],
          message: "Choose the defect reason and severity.",
        });
    }
    if (value.action === "amendQueueClose" && value.units === undefined)
      context.addIssue({
        code: "custom",
        path: ["units"],
        message: "Enter the amended unit total.",
      });
  });
export type FrontlineBoardInput = z.infer<typeof frontlineBoardInput>;
export type FrontlineChangeInput = z.infer<typeof frontlineChangeInput>;
