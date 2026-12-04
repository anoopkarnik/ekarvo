import { describe, expect, it } from "vitest";
import { pulsePrototype } from "@workspace/database/pulse-prototype";
import { enterpriseInventory } from "./enterprise-inventory";
import { filterRoster } from "./enterprise-roster-filter";

describe("the demo enterprise inventory", () => {
  const meridian = pulsePrototype.meridian;
  const workers = meridian.operators.map(({ id, name, supervisorId }) => ({
    externalId: id, name, teamId: supervisorId, active: true,
  }));
  const teams = meridian.seniorOperators.map(({ id }) => ({ id, externalId: id }));
  const queues = meridian.queues.map(({ id, name, archetype }) => ({ externalId: id, name, archetype }));
  const filters = { search: "", team: "", phase: "", shift: "" };

  it("reproduces the reference roster, pods, leads, archetypes and queue totals", () => {
    const result = enterpriseInventory(workers, teams, queues);
    expect(result.roster).toHaveLength(100);
    expect(result.roster[0]).toMatchObject({ name: "Asha Rao", queueName: "Denial follow-up", demonstratedRate: 11.2 });
    expect(result.pods.map((pod) => pod.reports)).toEqual([25, 25, 25, 25]);
    expect(result.leads).toHaveLength(2);
    expect(result.archetypes).toHaveLength(25);
    expect(result.queues).toHaveLength(45);
    expect(result.queues.reduce((sum, queue) => sum + queue.weeklyInflow, 0)).toBe(31_730);
    expect(filterRoster(result.roster, { ...filters, search: "denial", team: "p3", shift: "Early" }))
      .toContainEqual(expect.objectContaining({ name: "Asha Rao" }));
  });

  it("joins only visible workers, teams and queues and withholds account-wide leads for restricted scope", () => {
    const result = enterpriseInventory(workers.slice(0, 1), teams.slice(0, 1), queues.slice(0, 1), false);
    expect(result.roster.map((row) => row.name)).toEqual(["Asha Rao"]);
    expect(result.pods).toHaveLength(1);
    expect(result.leads).toEqual([]);
    expect(result.queues).toHaveLength(1);
    expect(result.archetypes).toHaveLength(1);
  });
});
