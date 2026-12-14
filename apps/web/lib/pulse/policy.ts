export const PULSE_ROLES = [
  "COO_EXECUTIVE",
  "OPS_MANAGER",
  "TEAM_LEAD",
  "OPERATOR",
] as const;
export type PulseRole = (typeof PULSE_ROLES)[number];

/**
 * Account-scoped specialized duties matching the reference governance split
 * (finance_controller vs outcome_reviewer) without multiplying sidebar roles.
 */
export const PULSE_DUTIES = [
  "FINANCE_CONTROLLER",
  "OUTCOME_REVIEWER",
] as const;
export type PulseDuty = (typeof PULSE_DUTIES)[number];

// SQL NULL is reserved for pre-migration grants. Invalid persisted data fails closed.
export function persistedDuties(value: unknown): PulseDuty[] | undefined {
  if (value == null) return undefined;
  if (!Array.isArray(value) || value.length > 1 || value.some((d) => !PULSE_DUTIES.includes(d)))
    return [];
  return value as PulseDuty[];
}

export type AccountGrant = {
  accountId: string;
  role: PulseRole;
  teamIds: string[];
  workerId?: string | null;
  duties?: PulseDuty[];
};
export function visiblePulseAccount(
  account: { archived: boolean; demoTier?: string | null },
  profile: { seeded?: boolean; demoPreset?: string | null },
) {
  return (
    !account.archived &&
    (!profile.seeded ||
      account.demoTier !== "benchmark" ||
      profile.demoPreset === "enterprise-10")
  );
}
export function authorizeAccount(
  grants: AccountGrant[],
  accountId: string,
  requestedTeams?: string[],
) {
  const grant = grants.find((g) => g.accountId === accountId);
  if (
    !grant ||
    (grant.role === "OPERATOR" &&
      (!grant.workerId || !!requestedTeams?.length)) ||
    (grant.role === "TEAM_LEAD" &&
      (!grant.teamIds.length ||
        requestedTeams?.some((t) => !grant.teamIds.includes(t))))
  )
    throw new Error("Account or team access denied");
  return {
    ...grant,
    teamIds:
      grant.role === "TEAM_LEAD"
        ? requestedTeams?.length
          ? requestedTeams
          : grant.teamIds
        : (requestedTeams ?? []),
  };
}
export const hasDuty = (duties: readonly PulseDuty[] | undefined, duty: PulseDuty) =>
  Boolean(duties?.includes(duty));

export const hasFinancials = (role: string, duties?: readonly PulseDuty[]) =>
  role === "COO_EXECUTIVE" ||
  role === "OPS_MANAGER" ||
  hasDuty(duties, "FINANCE_CONTROLLER");

export const hasFinancialAttestation = (
  role: string,
  duties?: readonly PulseDuty[],
) => {
  if (duties !== undefined) {
    return role === "COO_EXECUTIVE" && hasDuty(duties, "FINANCE_CONTROLLER");
  }
  return role === "COO_EXECUTIVE" || role === "OPS_MANAGER";
};

export const canVerifyOutcome = (
  role: string,
  duties: readonly PulseDuty[] | undefined,
  {
    isOwner,
    isApprover = false,
  }: { isOwner: boolean; isApprover?: boolean },
) => {
  if (isOwner || isApprover) return false;
  if (duties !== undefined) {
    return (
      role === "COO_EXECUTIVE" &&
      hasDuty(duties, "OUTCOME_REVIEWER") &&
      !hasDuty(duties, "FINANCE_CONTROLLER")
    );
  }
  return hasFinancials(role);
};
export const overtimeLimit = (role: string) =>
  role === "COO_EXECUTIVE"
    ? 220
    : role === "OPS_MANAGER"
      ? 140
      : role === "TEAM_LEAD"
        ? 40
        : 0;
export function redactFinancials<T extends Record<string, unknown>>(
  value: T,
  role: string,
) {
  if (hasFinancials(role)) return value;
  const safe = { ...value };
  delete safe.finance;
  delete safe.laborCost;
  return safe;
}
export function canTransition(
  from: string,
  to: string,
  role: string,
  isOwner: boolean,
) {
  if (role === "OPERATOR" || !PULSE_ROLES.includes(role as PulseRole))
    return false;
  if (from === "PROPOSED")
    return ["APPROVED", "REJECTED", "CANCELLED"].includes(to);
  if (from === "APPROVED")
    return to === "CANCELLED" || (to === "IN_PROGRESS" && isOwner);
  if (from === "IN_PROGRESS")
    return to === "CANCELLED" || (to === "COMPLETED" && isOwner);
  return from === "COMPLETED" && to === "VERIFIED" && hasFinancials(role);
}
