import { pulsePrototype } from "@workspace/database/pulse-prototype";
import { TRPCError } from "@trpc/server";
import { visiblePlanningAccounts } from "./planning-scope";
import { demoKey } from "./prototype-views";

type FoundationTime = {
  id: string;
  person: string;
  account: string;
  period: string;
  activity: string;
  minutes: number;
  granularity: string;
};
type Foundation = {
  version: number;
  people: { id: string; name: string }[];
  time: FoundationTime[];
  invoices: {
    account: string;
    engagement: string;
    sourceId: string;
    amount: number;
    entitlement: number;
    quantityUnit: string;
  }[];
  costs: { account: string; amount: number }[];
  gaps: { account: string; detail: string }[];
};

// Six decimals like the prototype; the view rounds to two for display.
const round = (value: number) => Math.round(value * 1e6) / 1e6;
/** Weekly totals use a 2,400-minute week; dated rows a 480-minute day. */
const standardMinutes = (period: string) => (period.includes("/") ? 2400 : 480);
export const defaultFoundationPeriod = "2026-11-02/2026-11-06";

/** Prototype `foundationSummary` for one set of time rows. */
export function foundationSummary(rows: FoundationTime[]) {
  const worked = rows.filter(
    (row) => row.activity !== "leave" && row.activity !== "break",
  );
  const production = worked.filter((row) => row.activity === "production");
  const fte = (list: FoundationTime[]) =>
    round(
      list.reduce(
        (sum, row) => sum + row.minutes / standardMinutes(row.period),
        0,
      ),
    );
  return {
    productionPeople: new Set(production.map((row) => row.person)).size,
    workedPeople: new Set(worked.map((row) => row.person)).size,
    workedMinutes: worked.reduce((sum, row) => sum + row.minutes, 0),
    leaveMinutes: rows
      .filter((row) => row.activity === "leave")
      .reduce((sum, row) => sum + row.minutes, 0),
    workedFte: fte(worked),
    productionFte: fte(production),
    sources: rows.length,
  };
}

/** Shared data foundation projection for the demo accounts in scope. */
export function foundationView(
  model: Foundation,
  accounts: { key: string; name: string }[],
  input: { period?: string; person?: string },
) {
  const keys = new Set(accounts.map((row) => row.key));
  const periods = [...new Set(model.time.map((row) => row.period))].sort();
  const period = periods.includes(input.period ?? "")
    ? input.period!
    : defaultFoundationPeriod;
  const inScope = model.time.filter((row) => keys.has(row.account));
  const personIds = new Set(inScope.map((row) => row.person));
  const people = model.people.filter((row) => personIds.has(row.id));
  const person = people.some((row) => row.id === input.person)
    ? input.person!
    : "all";
  const inPeriod = inScope.filter((row) => row.period === period);
  const matching = inPeriod.filter(
    (row) => person === "all" || row.person === person,
  );
  const names = new Map(model.people.map((row) => [row.id, row.name]));
  return {
    version: model.version,
    periods,
    period,
    people,
    person,
    accounts: accounts.map((account) => ({
      name: account.name,
      ...foundationSummary(
        inPeriod.filter((row) => row.account === account.key),
      ),
    })),
    summary: foundationSummary(inPeriod),
    evidence: matching.slice(0, 60).map((row) => ({
      id: row.id,
      person: names.get(row.person) ?? row.person,
      activity: row.activity,
      minutes: row.minutes,
      granularity: row.granularity,
    })),
    matching: matching.length,
    invoices: model.invoices.filter((row) => keys.has(row.account)),
    costs: model.costs
      .filter((row) => keys.has(row.account))
      .reduce((sum, row) => sum + row.amount, 0),
    gaps: model.gaps
      .filter((row) => keys.has(row.account))
      .map((row) => ({
        account:
          accounts.find((account) => account.key === row.account)?.name ??
          row.account,
        detail: row.detail,
      })),
  };
}

export async function readFoundation(
  actor: string,
  input: {
    organizationId: string;
    accountId: string;
    portfolio: boolean;
    period?: string;
    person?: string;
  },
) {
  const scopes = await visiblePlanningAccounts(actor, input);
  const role = scopes[0]!.grant.role;
  if (role !== "COO_EXECUTIVE" && role !== "OPS_MANAGER")
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "The data foundation requires Leadership or Operations access.",
    });
  const accounts = scopes.flatMap((access) => {
    const key = demoKey(
      input.organizationId,
      access.account.id,
      access.bpo.demoDataVersion,
    );
    return key ? [{ key, name: access.account.name }] : [];
  });
  if (!accounts.length) return null;
  return foundationView(
    pulsePrototype.referenceFoundation as unknown as Foundation,
    accounts,
    input,
  );
}
