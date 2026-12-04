import {
  pulsePrototype,
  prototypeAccountId,
  prototypeQueueId,
} from "@workspace/database/pulse-prototype";
import type { PlanningAccess } from "./planning-scope";
import {
  addPlanningDays,
  type InvoiceInputs,
  type LaunchDemand,
  type PlanningAmounts,
} from "./planning-model";

type ReferencePipeline = {
  queue?: string;
  label: string;
  units: number;
  startWeek?: number;
  weeks?: number[];
};
type ReferenceLedger = {
  source: string;
  closedDate: string;
  engagement: { period: string; standardMinutes: number; marginFloor: number };
  lines: (InvoiceInputs & {
    id: string;
    queue: string;
    posted?: number;
    postedFte?: number;
    recognitionBasis?: string;
  })[];
  costs: {
    id: string;
    name: string;
    category: string;
    amount: number;
    sourceRef: string;
  }[];
};
type ReferenceAccount = {
  id: string;
  name: string;
  prodFactor: number;
  billingModel: string;
  contractStartDate: string;
  contractEndDate: string;
  forwardProfile?: {
    signedPipelineEvents?: ReferencePipeline[];
    uncommittedEvents?: ReferencePipeline[];
    defaultDefectRate?: number;
  };
  historyProfile?: { baseDefectRate?: number };
  queues: {
    id: string;
    inflow: number;
    backlog?: number;
    rate: number;
    assignedHeadcount: number;
    name: string;
  }[];
  monthlyCloseLedger?: ReferenceLedger;
};

type ReferencePlan = {
  account: string;
  queue: string;
  week: string;
  version: number;
  status: string;
  intakeArrivals?: number;
  values: {
    arrivals: number;
    due: number;
    rework: number;
    rate: number;
    hours: number;
  };
};
type ReferenceIntake = {
  id: string;
  account: string;
  queue: string;
  sowId?: string;
  week: string;
  startDate: string;
  endDate?: string;
  arrivals: number;
  recurrence: string;
  source?: { stage?: string; weeklyUnits?: number };
};
type ForecastDelta = {
  weekStart: string;
  queueRows: (Partial<ReferenceForward["queueRows"][number]> & {
    queueId: string;
  })[];
};
type ReferenceScene = {
  plans?: ReferencePlan[];
  intake?: ReferenceIntake[];
  forecastDeltas?: Record<string, ForecastDelta[]>;
  forecastStaffing?: {
    date: string;
    person: string;
    account: string;
    queue: string;
    from: number;
    to: number;
    qualified: boolean;
    proficiency: number;
  }[];
};
type ReferenceForward = {
  weekStart: string;
  queueRows: {
    queueId: string;
    baseIncoming: number;
    openingInventory: number;
    closingInventory: number;
    reworkUnits: number;
    supplyHours: number;
    effectiveRate: number;
    requiredHours: number;
    totalDemandUnits: number;
    gapUnits: number;
    signedIntakeUnits: number;
    signedPipelineUnits: number;
  }[];
};

export type ModeledLaunch = LaunchDemand & {
  id: string;
  reference: string;
  name: string;
  status: "APPROVED" | "DRAFT";
  queueId: string;
  staffing: "EXISTING";
  staffingFte: number;
  revision: number;
  modeled: true;
};

export function referenceAccount(access: PlanningAccess) {
  if (!access.bpo.demoDataVersion || !access.account.demoTier) return;
  return (pulsePrototype.accounts as unknown as ReferenceAccount[]).find(
    (row) =>
      prototypeAccountId(access.organizationId, row.id) === access.account.id,
  );
}

export function modeledForward(access: PlanningAccess) {
  const reference = referenceAccount(access);
  if (!reference) return [];
  const baseline =
    (pulsePrototype.forward as unknown as Record<string, ReferenceForward[]>)[
      reference.id
    ] ?? [];
  const changes = new Map(
    (referenceScene(access)?.forecastDeltas?.[reference.id] ?? []).map(
      (week) => [
        week.weekStart,
        new Map(week.queueRows.map((row) => [row.queueId, row])),
      ],
    ),
  );
  return baseline.map((week) => {
    const delta = changes.get(week.weekStart);
    return delta
      ? {
          ...week,
          queueRows: week.queueRows.map((row) => ({
            ...row,
            ...delta.get(row.queueId),
          })),
        }
      : week;
  });
}

function referenceScene(access: PlanningAccess) {
  return (pulsePrototype.scenes as unknown as Record<string, ReferenceScene>)[
    access.bpo.demoScene ?? "reset-baseline"
  ];
}

export function referenceStaffing(access: PlanningAccess) {
  const reference = referenceAccount(access);
  return reference
    ? (referenceScene(access)?.forecastStaffing ?? []).filter(
        (row) => row.account === reference.id,
      )
    : [];
}

export function sceneCapacityPlans(access: PlanningAccess) {
  const reference = referenceAccount(access);
  if (!reference) return [];
  return (referenceScene(access)?.plans ?? [])
    .filter((row) => row.account === reference.id)
    .map(
      (row) =>
        ({
          id: `prototype:${row.queue}:${row.week}:${row.version}`,
          queueId: prototypeQueueId(
            access.organizationId,
            row.account,
            row.queue,
          ),
          week: row.week,
          version: row.version,
          status:
            row.status.toLowerCase() === "published"
              ? ("PUBLISHED" as const)
              : ("DRAFT" as const),
          arrivals: row.values.arrivals,
          openingBacklog: row.values.due,
          rework: row.values.rework,
          unitsPerHour: row.values.rate,
          grossHours: row.values.hours,
          leaveHours: 0,
          supportHours: 0,
          launchUnitsAtSave: row.intakeArrivals ?? 0,
          source: "Synthetic demo scene",
        }) satisfies PlanningAmounts & {
          id: string;
          queueId: string;
          week: string;
          version: number;
          status: string;
          launchUnitsAtSave: number;
          source: string;
        },
    );
}

export function modeledLaunches(access: PlanningAccess): ModeledLaunch[] {
  const reference = referenceAccount(access);
  if (!reference) return [];
  const origin = pulsePrototype.meta.asOfDate;
  const rowFor = (input: {
    id: string;
    queue: string;
    name: string;
    startDate: string;
    endDate?: string;
    status: "APPROVED" | "DRAFT";
    recurrence: LaunchDemand["recurrence"];
    units: number;
  }): ModeledLaunch => ({
    id: `prototype:${input.id}`,
    reference: input.id,
    name: input.name,
    queueId: prototypeQueueId(access.organizationId, reference.id, input.queue),
    startDate: input.startDate,
    endDate: input.endDate ?? null,
    status: input.status,
    recurrence: input.recurrence,
    units: input.units,
    staffing: "EXISTING",
    staffingFte: 0,
    revision: 1,
    modeled: true,
  });
  const fromProfile = (
    events: readonly ReferencePipeline[],
    status: "APPROVED" | "DRAFT",
  ) =>
    events.flatMap((event, index) => {
      const queue = event.queue ?? reference.queues[0]?.id;
      if (!queue) return [];
      const id = `profile-${status.toLowerCase()}-${index + 1}`;
      const common = { queue, name: event.label, status, units: event.units };
      if (event.weeks?.length)
        return event.weeks.map((week, weekIndex) =>
          rowFor({
            ...common,
            id: `${id}-${weekIndex + 1}`,
            recurrence: "ONE_OFF",
            startDate: addPlanningDays(origin, week * 7),
          }),
        );
      return [
        rowFor({
          ...common,
          id,
          recurrence: "WEEKLY",
          startDate: addPlanningDays(origin, (event.startWeek ?? 0) * 7),
        }),
      ];
    });
  const supplied = (referenceScene(access)?.intake ?? []).filter(
    (row) => row.account === reference.id,
  );
  const byOffer = new Map<string, ReferenceIntake>();
  for (const row of supplied) {
    const key = `${row.queue}:${row.sowId ?? row.id}`;
    if (!byOffer.has(key)) byOffer.set(key, row);
  }
  const intake = [...byOffer.values()].map((row) =>
    rowFor({
      id: row.sowId ?? row.id,
      name: row.sowId ?? "Signed intake",
      queue: row.queue,
      status: "APPROVED",
      startDate: row.startDate || row.week,
      endDate: row.endDate,
      recurrence:
        row.recurrence === "weekly" && row.source?.stage === "signed"
          ? "WEEKLY"
          : "ONE_OFF",
      units: row.source?.weeklyUnits ?? row.arrivals,
    }),
  );
  return [
    ...fromProfile(
      reference.forwardProfile?.signedPipelineEvents ?? [],
      "APPROVED",
    ),
    ...fromProfile(reference.forwardProfile?.uncommittedEvents ?? [], "DRAFT"),
    ...intake,
  ];
}
