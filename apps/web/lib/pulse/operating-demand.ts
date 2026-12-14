import {
  parseOperatingInstant,
  type ResolvedDeadline,
} from "./operating-deadlines";

export type OperatingDemand = {
  id: string;
  queueId: string;
  arrivedAt: string;
  deadline: ResolvedDeadline;
  remainingUnits: number;
  priority: number;
  workUnit: string;
  minimumProficiency?: number;
  requiredSkill?: string;
  subtype?: string;
};

export type ApprovedIntake = Omit<OperatingDemand, "remainingUnits"> & {
  units: number;
};
export type DemandBatch = ApprovedIntake & {
  /** Current cumulative completed/cancelled counts include linked individual items. */
  completedUnits?: number;
  cancelledUnits?: number;
  /** An approved occurrence ID, including the occurrence date for a recurring launch. */
  intakeOccurrenceId?: string;
};
export type DemandItem = Pick<OperatingDemand, "id" | "queueId" | "arrivedAt"> &
  Partial<
    Pick<
      OperatingDemand,
      | "deadline"
      | "priority"
      | "workUnit"
      | "minimumProficiency"
      | "requiredSkill"
      | "subtype"
    >
  > & {
    batchId?: string;
    units?: number;
    status: "open" | "completed" | "rework" | "cancelled";
  };

type DemandSource = "batch" | "item" | "approved-intake";
type IssueCode =
  | "DUPLICATE_ID"
  | "INVALID_INPUT"
  | "INVALID_ITEM_LINK"
  | "ITEM_BEFORE_BATCH"
  | "INVALID_INTAKE_LINK"
  | "INVALID_PROGRESS"
  | "INTAKE_OVER_RECEIPT"
  | "UNRESOLVED_DEADLINE";

export type DemandIssue = {
  source: DemandSource;
  sourceId: string;
  code: IssueCode;
  message: string;
};
export type ReconciledDemand = OperatingDemand & {
  source: DemandSource;
  sourceId: string;
  stage: "approved" | "received" | "rework";
  batchId?: string;
  intakeOccurrenceId?: string;
};

const nonnegative = (value: number) => Number.isFinite(value) && value >= 0;
const usableUnits = (value: number) => nonnegative(value) && value > 0;
// Source work-unit quantities can be fractional. Ignore subtraction noise
// at the precision of the inputs when checking balance identities.
function subtractUnits(total: number, part: number) {
  const difference = total - part;
  if (!Number.isFinite(difference)) return difference;
  const tolerance =
    Number.EPSILON * Math.max(Math.abs(total), Math.abs(part)) * 8;
  return Math.abs(difference) <= tolerance ? 0 : difference;
}

const missingCommitment = {
  kind: "unresolved",
  reason: "No resolved commitment is available.",
} as const;

/**
 * Normalize one account's factual demand. The caller must provide account-scoped
 * source snapshots and one row per approved recurrence occurrence. Forecast
 * estimates can coexist in planning but do not become factual workload here.
 */
export function reconcileOperatingDemand(input: {
  batches?: readonly DemandBatch[];
  items?: readonly DemandItem[];
  approvedIntake?: readonly ApprovedIntake[];
}): { demand: ReconciledDemand[]; issues: DemandIssue[] } {
  const demand: ReconciledDemand[] = [];
  const issues: DemandIssue[] = [];
  const issue = (
    source: DemandSource,
    sourceId: string,
    code: IssueCode,
    message: string,
  ) => issues.push({ source, sourceId, code, message });

  const unique = <T extends { id: string }>(
    source: DemandSource,
    entries: readonly T[],
  ) => {
    const indexed = new Map<string, T>();
    const duplicates = new Set<string>();
    for (const entry of entries) {
      if (duplicates.has(entry.id)) continue;
      if (indexed.has(entry.id)) {
        indexed.delete(entry.id);
        duplicates.add(entry.id);
        issue(
          source,
          entry.id,
          "DUPLICATE_ID",
          "The source ID appears more than once.",
        );
      } else {
        indexed.set(entry.id, entry);
      }
    }
    return indexed;
  };

  const factsValid = (row: ApprovedIntake, source: DemandSource) => {
    if (
      !row.id ||
      !row.queueId ||
      !row.workUnit ||
      !usableUnits(row.units) ||
      !Number.isFinite(row.priority) ||
      parseOperatingInstant(row.arrivedAt) === undefined
    ) {
      issue(
        source,
        row.id,
        "INVALID_INPUT",
        "The source requires a valid queue, work unit, volume, priority, and arrival.",
      );
      return false;
    }
    return true;
  };

  const add = (
    row: Omit<OperatingDemand, "id" | "remainingUnits"> & { id: string },
    remainingUnits: number,
    source: DemandSource,
    stage: ReconciledDemand["stage"],
    links: Pick<ReconciledDemand, "batchId" | "intakeOccurrenceId"> = {},
  ) => {
    if (remainingUnits <= 0) return;
    const arrivedAt = parseOperatingInstant(row.arrivedAt);
    if (arrivedAt === undefined) {
      issue(
        source,
        row.id,
        "INVALID_INPUT",
        "The source has no valid arrival instant.",
      );
      return;
    }
    let deadline = row.deadline;
    if (deadline.kind === "known") {
      const dueAt = parseOperatingInstant(deadline.dueAt);
      deadline =
        dueAt === undefined
          ? { kind: "unresolved", reason: "The stored deadline is invalid." }
          : { kind: "known", dueAt: new Date(dueAt).toISOString() };
    }
    if (deadline.kind === "unresolved")
      issue(source, row.id, "UNRESOLVED_DEADLINE", deadline.reason);
    demand.push({
      id: `${source}:${row.id}`,
      sourceId: row.id,
      source,
      stage,
      queueId: row.queueId,
      arrivedAt: new Date(arrivedAt).toISOString(),
      deadline,
      priority: row.priority,
      workUnit: row.workUnit,
      requiredSkill: row.requiredSkill,
      minimumProficiency: row.minimumProficiency,
      subtype: row.subtype,
      remainingUnits,
      ...links,
    });
  };

  const batches = unique("batch", input.batches ?? []);
  for (const [id, batch] of batches)
    if (!factsValid(batch, "batch")) batches.delete(id);
  const approved = unique("approved-intake", input.approvedIntake ?? []);
  for (const [id, intake] of approved)
    if (!factsValid(intake, "approved-intake")) approved.delete(id);

  const items = unique("item", input.items ?? []);
  const byBatch = new Map<string, Array<DemandItem & { units: number }>>();
  function addItem(item: DemandItem & { units: number }, batch?: DemandBatch) {
    if (item.status === "completed" || item.status === "cancelled") return;
    const workUnit = item.workUnit ?? batch?.workUnit;
    const priority = item.priority ?? batch?.priority;
    if (!workUnit || priority === undefined || !Number.isFinite(priority)) {
      issue(
        "item",
        item.id,
        "INVALID_INPUT",
        "The item has no usable work unit or priority.",
      );
      return;
    }
    add(
      {
        id: item.id,
        queueId: item.queueId,
        arrivedAt: item.arrivedAt,
        deadline: item.deadline ?? batch?.deadline ?? missingCommitment,
        workUnit,
        priority,
        requiredSkill: item.requiredSkill ?? batch?.requiredSkill,
        minimumProficiency:
          item.minimumProficiency ?? batch?.minimumProficiency,
        subtype: item.subtype ?? batch?.subtype,
      },
      item.units,
      "item",
      item.status === "rework" ? "rework" : "received",
      item.batchId ? { batchId: item.batchId } : {},
    );
  }

  for (const item of items.values()) {
    const units = item.units ?? 1;
    if (
      !item.id ||
      !item.queueId ||
      !usableUnits(units) ||
      parseOperatingInstant(item.arrivedAt) === undefined ||
      (item.priority !== undefined && !Number.isFinite(item.priority)) ||
      (item.workUnit !== undefined && !item.workUnit.trim())
    ) {
      issue(
        "item",
        item.id,
        "INVALID_INPUT",
        "The item requires a valid queue, volume, priority, and arrival.",
      );
      continue;
    }
    if (!item.batchId) {
      addItem({ ...item, units });
      continue;
    }
    const batch = batches.get(item.batchId);
    if (
      !batch ||
      batch.queueId !== item.queueId ||
      (item.workUnit && item.workUnit !== batch.workUnit)
    ) {
      issue(
        "item",
        item.id,
        "INVALID_ITEM_LINK",
        "The item must reference a batch in the same queue and work unit.",
      );
      continue;
    }
    const linked = byBatch.get(batch.id) ?? [];
    const precedesBatch =
      Date.parse(item.arrivedAt) < Date.parse(batch.arrivedAt);
    if (precedesBatch)
      issue(
        "item",
        item.id,
        "ITEM_BEFORE_BATCH",
        "Item availability was moved to its later batch receipt.",
      );
    linked.push({
      ...item,
      units,
      arrivedAt: precedesBatch ? batch.arrivedAt : item.arrivedAt,
    });
    byBatch.set(batch.id, linked);
  }

  const received = new Map<string, number>();
  for (const batch of batches.values()) {
    const intakeId = batch.intakeOccurrenceId;
    if (intakeId) {
      const intake = approved.get(intakeId);
      if (
        intake &&
        intake.queueId === batch.queueId &&
        intake.workUnit === batch.workUnit
      ) {
        // Gross receipts retire approved volume even after corresponding work has cleared.
        received.set(intakeId, (received.get(intakeId) ?? 0) + batch.units);
      } else {
        issue(
          "batch",
          batch.id,
          "INVALID_INTAKE_LINK",
          "The batch must reference an approved occurrence in the same queue and work unit.",
        );
      }
    }
    const linked = byBatch.get(batch.id) ?? [];
    let itemized = 0;
    let completed = 0;
    let cancelled = 0;
    for (const item of linked) {
      itemized += item.units;
      if (item.status === "completed") completed += item.units;
      if (item.status === "cancelled") cancelled += item.units;
    }
    const reportedCompleted = batch.completedUnits ?? completed;
    const reportedCancelled = batch.cancelledUnits ?? cancelled;
    const remainingCompleted = subtractUnits(reportedCompleted, completed);
    const remainingCancelled = subtractUnits(reportedCancelled, cancelled);
    const progressValid =
      nonnegative(remainingCompleted) && nonnegative(remainingCancelled);
    const remaining = subtractUnits(
      batch.units,
      itemized + remainingCompleted + remainingCancelled,
    );
    if (!progressValid || remaining < 0) {
      issue(
        "batch",
        batch.id,
        "INVALID_PROGRESS",
        "Batch volume and progress disagree with its linked items.",
      );
      continue;
    }
    add(
      batch,
      remaining,
      "batch",
      "received",
      intakeId ? { intakeOccurrenceId: intakeId } : {},
    );
    for (const item of linked) addItem(item, batch);
  }

  for (const intake of approved.values()) {
    const receivedUnits = received.get(intake.id) ?? 0;
    const remaining = subtractUnits(intake.units, receivedUnits);
    if (remaining < 0)
      issue(
        "approved-intake",
        intake.id,
        "INTAKE_OVER_RECEIPT",
        "Actual receipts exceed approved volume.",
      );
    add(intake, remaining, "approved-intake", "approved", {
      intakeOccurrenceId: intake.id,
    });
  }
  return { demand, issues };
}
