import type { enterpriseInventory } from "./enterprise-inventory";

export type RosterFilters = { search: string; team: string; phase: string; shift: string };
type RosterRow = ReturnType<typeof enterpriseInventory>["roster"][number];

export function filterRoster(rows: readonly RosterRow[], filters: RosterFilters) {
  const search = filters.search.trim().toLowerCase();
  return rows.filter((row) =>
    (!filters.team || row.teamId === filters.team) &&
    (!filters.phase || row.phase === filters.phase) &&
    (!filters.shift || row.shift.startsWith(filters.shift)) &&
    (!search || [row.name, row.id, row.queueName, row.archetype, row.supervisor]
      .some((value) => value.toLowerCase().includes(search)))
  );
}
