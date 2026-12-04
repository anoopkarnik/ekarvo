import { TRPCError } from "@trpc/server";
import { accountAccess, type Tx } from "../access";
import { periodBounds } from "../metrics";
import { type FrontlineBoardInput, type FrontlineChangeInput } from "./input";

export type ScopeInput = Pick<
  FrontlineBoardInput | FrontlineChangeInput,
  "organizationId" | "accountId"
>;
export function badRequest(message: string): never {
  throw new TRPCError({ code: "BAD_REQUEST", message });
}
export function conflict(message: string): never {
  throw new TRPCError({ code: "CONFLICT", message });
}
export function forbidden(): never {
  throw new TRPCError({
    code: "FORBIDDEN",
    message: "This frontline action is outside your scope.",
  });
}

export async function frontlineScope(
  userId: string,
  input: ScopeInput,
  tx?: Tx,
  readOnly = false,
  /** Leadership may record planning decisions (simulations) but not operate. */
  leadershipDecision = false,
) {
  const access = await accountAccess(
    userId,
    input.organizationId,
    input.accountId,
    undefined,
    tx,
    { allowOperator: true },
  );
  if (
    !["OPERATOR", "TEAM_LEAD", "OPS_MANAGER"].includes(access.grant.role) &&
    !((readOnly || leadershipDecision) && access.grant.role === "COO_EXECUTIVE")
  )
    forbidden();
  const operator = access.grant.role === "OPERATOR";
  if (operator && !access.grant.workerId) forbidden();
  const run = access.bpo.demoRun;
  const account = {
    organizationId: input.organizationId,
    accountId: input.accountId,
  };
  const recordScope = operator
    ? { workerId: access.grant.workerId! }
    : access.where;
  return { access, operator, run, account, recordScope };
}

export function frontlineBounds(
  from: string,
  through: string,
  timezone: string,
) {
  try {
    return periodBounds(from, through, timezone);
  } catch {
    badRequest("Select a valid reporting period.");
  }
}

export const frontlineSource = (run: number) => `pulse-frontline:${run}`;
export const currentRunSource = (run: number) => ({
  OR: [
    { source: { not: { startsWith: frontlineSourcePrefix } } },
    { source: frontlineSource(run) },
  ],
});
const frontlineSourcePrefix = "pulse-frontline:";

export function timestampOnBoard(
  date: string,
  timezone: string,
  now = new Date(),
) {
  const { start, end } = frontlineBounds(date, date, timezone);
  return now >= start && now < end ? now : new Date((+start + +end) / 2);
}
