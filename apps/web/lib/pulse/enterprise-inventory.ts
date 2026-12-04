import { pulsePrototype } from "@workspace/database/pulse-prototype";

type Worker = { externalId: string | null; teamId: string | null; name: string; active: boolean };
type Team = { id: string; externalId: string | null };
type Queue = { externalId: string | null; name: string; archetype: string | null };

export function enterpriseInventory(workers: Worker[], teams: Team[], queues: Queue[], allTeams = true) {
  const fixture = pulsePrototype.meridian;
  const activeWorkers = new Map(workers.filter((row) => row.active).map((row) => [row.externalId, row]));
  const visibleTeams = new Map(teams.map((row) => [row.externalId, row]));
  const visibleQueues = new Map(queues.map((row) => [row.externalId, row]));
  const phases = new Map(fixture.archetypes.map((row) => [row.name, row.phase]));
  const roster = fixture.operators.flatMap((row) => {
    const worker = activeWorkers.get(row.id);
    const queue = visibleQueues.get(row.queueId);
    if (!worker || !queue) return [];
    return [{
      ...row,
      teamId: worker.teamId,
      name: worker.name,
      queueName: queue.name,
      phase: phases.get(row.archetype) ?? "",
      attainment: row.targetRate > 0 ? row.demonstratedRate / row.targetRate * 100 : null,
    }];
  });
  return {
    roster,
    leads: allTeams ? fixture.operationsLeads : [],
    pods: fixture.seniorOperators.flatMap((person) => {
      const team = visibleTeams.get(person.id);
      if (!team) return [];
      const reports = roster.filter((row) => row.teamId === team.id);
      const attainments = reports.flatMap((row) => row.attainment == null ? [] : [row.attainment]);
      return [{
        ...person,
        teamId: team.id,
        reports: reports.length,
        attainment: attainments.length ? attainments.reduce((a, b) => a + b, 0) / attainments.length : null,
      }];
    }),
    archetypes: fixture.archetypes
      .filter((row) => queues.some((queue) => queue.archetype === row.name))
      .map((row) => ({
        ...row,
        qualified: roster.filter((person) => person.archetype === row.name && ["Independent", "Mentor"].includes(person.proficiency)).length,
        guided: roster.filter((person) => person.archetype === row.name && person.proficiency === "Guided").length,
      })),
    queues: fixture.queues.flatMap((row) => {
      const queue = visibleQueues.get(row.id);
      if (!queue) return [];
      const lead = "leadSupervisorId" in row && typeof row.leadSupervisorId === "string"
        ? fixture.seniorOperators.find((person) => person.id === row.leadSupervisorId)
        : fixture.seniorOperators.find((person) => fixture.operators.some((worker) =>
            worker.queueId === row.id && worker.supervisorId === person.id
          ));
      return [{
        ...row,
        name: queue.name,
        phase: "phase" in row && typeof row.phase === "string"
          ? row.phase : phases.get(row.archetype) ?? "",
        targetSla: "targetSla" in row && typeof row.targetSla === "string" ? row.targetSla : null,
        lead: lead && visibleTeams.has(lead.id) ? lead.name : null,
        requiredFte: row.standardRate > 0 ? row.weeklyInflow / (row.standardRate * 40) : null,
      }];
    }),
  };
}

