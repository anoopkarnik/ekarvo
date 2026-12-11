type PlanReference = {
  queueId: string;
  version: number;
  modeled: boolean;
};

export function selectCapacityQueue<Q extends { id: string }>(
  queues: readonly Q[],
  requestedId: string | null,
  preferredId: string | null,
): Q | undefined {
  if (requestedId !== null)
    return queues.find((queue) => queue.id === requestedId);
  return queues.find((queue) => queue.id === preferredId) ?? queues[0];
}

export function capacityDocket<
  P extends PlanReference,
  Q extends { id: string },
>(queues: readonly Q[], plans: readonly P[]) {
  const current = new Map<string, P>();
  for (const plan of plans) {
    const prior = current.get(plan.queueId);
    if (
      !prior ||
      (prior.modeled && !plan.modeled) ||
      (prior.modeled === plan.modeled && prior.version < plan.version)
    ) {
      current.set(plan.queueId, plan);
    }
  }
  return queues.map((queue) => ({ queue, plan: current.get(queue.id) }));
}

export function capacityReference({
  modeled,
  launchUnits,
  scheduledHours,
  approvedHours,
  standardMinutes,
}: {
  modeled?: { inflow: number; rate: number };
  launchUnits: number;
  scheduledHours: number | null;
  approvedHours: number;
  standardMinutes: number;
}) {
  return {
    arrivals: modeled ? modeled.inflow + launchUnits : null,
    openingBacklog: modeled ? 0 : null,
    rework: modeled ? 0 : null,
    unitsPerHour:
      modeled?.rate ?? (standardMinutes > 0 ? 60 / standardMinutes : null),
    grossHours: scheduledHours,
    leaveHours: approvedHours,
    supportHours: 0,
  };
}
