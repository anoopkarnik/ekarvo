/**
 * Human–AI redesign study (prototype `modelTransform`): route a share of one task
 * step through an assisted pilot and compare review, handback and pilot cost.
 * Task profiles are illustrative fixtures, not observed results.
 */
type Profile = {
  prep: string;
  check: string;
  sign: string;
  exception: string;
  share: number;
  pod?: {
    volume: number;
    rate: number;
    revenue: number;
    unitCost: number;
    queue: string;
    team: string;
    label: string;
  };
};

export const redesignProfiles: Record<string, Profile> = {
  meridian: {
    prep: "Prepare a claim status packet",
    check: "Check payer reference fields",
    sign: "Authorize a claim response",
    exception: "Conflicting payer references",
    share: 60,
    pod: {
      volume: 4900,
      rate: 18,
      revenue: 94000,
      unitCost: 22,
      queue: "Claims follow-up",
      team: "Claims North",
      label: "Claims North 48-FTE pod slice",
    },
  },
  northstar: {
    prep: "Draft an invoice exception brief",
    check: "Match purchase order fields",
    sign: "Authorize payment release",
    exception: "Invoice and purchase order disagree",
    share: 72,
  },
  atlas: {
    prep: "Summarize a policy change",
    check: "Check policy identifiers",
    sign: "Approve a coverage change",
    exception: "Coverage terms conflict",
    share: 55,
  },
  sterling: {
    prep: "Prepare an eligibility brief",
    check: "Check plan reference fields",
    sign: "Attest to eligibility",
    exception: "Plan response lacks a coverage date",
    share: 66,
  },
  beacon: {
    prep: "Classify an intake packet",
    check: "Check intake completeness",
    sign: "Accept or deny a claim",
    exception: "Loss date is ambiguous",
    share: 58,
  },
  summit: {
    prep: "Draft a remittance match",
    check: "Validate remittance references",
    sign: "Release a ledger posting",
    exception: "Remittance matches multiple invoices",
    share: 70,
  },
};

export type RedesignInputs = {
  candidate: "prepare" | "validate" | "authorize";
  coverage: number;
  exception: number;
  reviewMinutes: number;
};
export const redesignDefaults: RedesignInputs = {
  candidate: "prepare",
  coverage: 35,
  exception: 12,
  reviewMinutes: 1,
};
type AccountBasis = {
  volume: number;
  rate: number;
  revenue: number;
  unitCost: number;
  queue: string;
  team: string;
};

export function redesignCandidates(profile: Profile) {
  return {
    prepare: {
      task: profile.prep,
      route: "AI draft → human review",
      share: profile.share,
      minutes: 6,
      runtime: 0.22,
      fixed: 80,
    },
    validate: {
      task: profile.check,
      route: "Rule check → human review",
      share: Math.min(90, profile.share + 15),
      minutes: 3.5,
      runtime: 0.06,
      fixed: 40,
    },
    authorize: {
      task: profile.sign,
      route: "Human only",
      share: 0,
      minutes: 0,
      runtime: 0,
      fixed: 0,
    },
  };
}

const round = (value: number) => Math.round(value * 100) / 100;

/** Returns the model plus a machine-readable reason key when the pilot is not eligible. */
export function modelRedesign(
  profile: Profile,
  account: AccountBasis,
  inputs: RedesignInputs,
) {
  const basis = profile.pod ? { ...profile.pod } : { ...account, label: "" };
  const candidates = redesignCandidates(profile);
  const candidate = candidates[inputs.candidate];
  const valid =
    inputs.coverage >= 1 &&
    inputs.coverage <= 100 &&
    inputs.exception >= 0 &&
    inputs.exception <= 100 &&
    inputs.reviewMinutes >= 0.5 &&
    inputs.reviewMinutes <= 5;
  const suitable = Math.floor((basis.volume * candidate.share) / 100);
  const attempted = Math.floor((suitable * inputs.coverage) / 100);
  const handback = Math.round((attempted * inputs.exception) / 100);
  const success = attempted - handback;
  const flow = {
    suitable,
    attempted,
    handback,
    success,
    retained: basis.volume - attempted,
  };
  const oversightHours = attempted ? 2 : 0;
  const baselineHours = (attempted * candidate.minutes) / 60;
  const reviewHours = (success * inputs.reviewMinutes) / 60;
  const fallbackHours = (handback * (candidate.minutes + 2)) / 60;
  const humanHoursAfter = reviewHours + fallbackHours + oversightHours;
  const releasedHours = baselineHours - humanHoursAfter;
  const pilotCost = attempted
    ? round(attempted * candidate.runtime + candidate.fixed)
    : 0;
  const before = round(baselineHours * basis.unitCost);
  const after = round(humanHoursAfter * basis.unitCost + pilotCost);
  const costs = {
    baselineHours,
    reviewHours,
    fallbackHours,
    oversightHours,
    humanHoursAfter,
    releasedHours,
    pilotCost,
    before,
    after,
    netValue: round(before - after),
  };
  const reason = !valid
    ? "invalid"
    : inputs.candidate === "authorize"
      ? "humanOnly"
      : !attempted
        ? "noAttempts"
        : releasedHours <= 0 || costs.netValue <= 0
          ? "noBenefit"
          : null;
  return {
    flow,
    costs,
    candidate,
    candidates,
    basis,
    reason,
    eligible: reason === null,
    capacityUnits: reason === null ? (releasedHours * basis.rate) / 4 : 0,
    label: `${candidate.task} · supervised pilot`,
  };
}
