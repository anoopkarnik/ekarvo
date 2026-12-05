export type CapabilityMaturity =
  | "IMPLEMENTED_VALIDATED"
  | "IMPLEMENTED_UNVALIDATED"
  | "CONTROLLED_PREVIEW"
  | "CONCEPTUAL"
  | "PLANNED";

export type ExperienceTier = 1 | 2 | 3 | 4;

export type CapabilityProduct = "PULSE" | "DRIVE" | "PLATFORM" | "STUDIO";

export type PulsePillar =
  | "PLAN"
  | "ORCHESTRATE"
  | "PERFORM"
  | "ASSURE"
  | "DEVELOP"
  | "ECONOMIZE"
  | "TRANSFORM";

export interface EkarvoCapability {
  readonly id: string;
  readonly title: string;
  readonly product: CapabilityProduct;
  readonly pillar?: PulsePillar;
  readonly maturity: CapabilityMaturity;
  readonly minTier: ExperienceTier;
  readonly exposedTiers: readonly ExperienceTier[];
  readonly ownerRoles: readonly string[];
  readonly summaryPublic: string | null;
  readonly summaryInternal: string;
  readonly uiRoutes: readonly string[];
  readonly apiProcedures: readonly string[];
  readonly dataSources: readonly string[];
  readonly securityControls: readonly string[];
}

export interface PublicCapabilityView {
  readonly id: string;
  readonly title: string;
  readonly product: CapabilityProduct;
  readonly pillar?: PulsePillar;
  readonly summary: string;
  readonly maturityBadge: "Available" | "Controlled Preview" | "Architecture Concept";
}

export const PULSE_SEVEN_PILLARS: readonly {
  readonly pillar: PulsePillar;
  readonly label: string;
  readonly headline: string;
  readonly outcomeSummary: string;
}[] = [
  {
    pillar: "PLAN",
    label: "Plan",
    headline: "Forecasting, capacity, pipeline & scenario planning",
    outcomeSummary:
      "Match expected arrival demand against verified net hours across weekly horizons and launch surges before SLA slippage begins.",
  },
  {
    pillar: "ORCHESTRATE",
    label: "Orchestrate",
    headline: "Staffing, skills, scheduling & work allocation",
    outcomeSummary:
      "Align rosters, approved leave deductions, skills, and shift coverage so priority queues hold commitment without overstaffing.",
  },
  {
    pillar: "PERFORM",
    label: "Perform",
    headline: "Productivity, utilization, SLA & backlog intelligence",
    outcomeSummary:
      "Track live queue pressure, agent utilization, and ageing inventory from executive scorecards down to individual shifts.",
  },
  {
    pillar: "ASSURE",
    label: "Assure",
    headline: "Quality, compliance, exceptions & outcome verification",
    outcomeSummary:
      "Separate financial attestation and outcome verification duties so no intervention closes without independent evidence.",
  },
  {
    pillar: "DEVELOP",
    label: "Develop",
    headline: "Skills, onboarding, coaching & workforce development",
    outcomeSummary:
      "Target coaching cohorts, attendance support, and readiness ramps directly from observed queue variance.",
  },
  {
    pillar: "ECONOMIZE",
    label: "Economize",
    headline: "Margin, cost-to-serve & contract economics",
    outcomeSummary:
      "Model discount tolerance, cost-to-serve, gainshare impact, and billing commitments inside protected commercial desks.",
  },
  {
    pillar: "TRANSFORM",
    label: "Transform",
    headline: "Continuous improvement & automation intelligence",
    outcomeSummary:
      "Turn verified recovery outcomes into compounding institutional baselines and structured automation candidates.",
  },
] as const;

export const EKARVO_CAPABILITIES: readonly EkarvoCapability[] = [
  {
    id: "pulse.plan.forecasting-and-capacity",
    title: "Multi-Horizon Capacity & Demand Forecasting",
    product: "PULSE",
    pillar: "PLAN",
    maturity: "IMPLEMENTED_VALIDATED",
    minTier: 1,
    exposedTiers: [1, 2, 3, 4],
    ownerRoles: ["OPS_DIRECTOR", "ACCOUNT_LEAD"],
    summaryPublic:
      "Predict queue arrival load, backlog pressure, and required FTE hours across weekly and launch horizons.",
    summaryInternal:
      "Canonical server forecastWeek / queryForecast engine combining baseline arrival rates, opening backlog, launch recurrences, and net shift hours.",
    uiRoutes: ["/pulse"],
    apiProcedures: [
      "pulse.planning.capacity",
      "pulse.planning.forecast",
      "pulse.planning.launches",
    ],
    dataSources: ["Operational metrics", "Planning versions", "Launches"],
    securityControls: ["Tenant scoping", "Session authentication", "Entitlement gating"],
  },
  {
    id: "pulse.orchestrate.staffing-and-leave",
    title: "Overlap-Safe Staffing, Shifts & Leave Allocation",
    product: "PULSE",
    pillar: "ORCHESTRATE",
    maturity: "IMPLEMENTED_VALIDATED",
    minTier: 1,
    exposedTiers: [1, 2, 3, 4],
    ownerRoles: ["SUPERVISOR", "OPS_DIRECTOR"],
    summaryPublic:
      "Coordinate shift rosters and leave capacity without double-counting overlapping time off or shifts.",
    summaryInternal:
      "Merged-interval net shift coverage and approved leave deduction engine (planning-leave.ts & planning-staffing.ts) validated against overlap regressions.",
    uiRoutes: ["/pulse"],
    apiProcedures: ["pulse.planning.staffing", "pulse.operations.reallocate"],
    dataSources: ["Shift schedules", "Approved leaves", "Roster memberships"],
    securityControls: ["Role grant validation", "Organization isolation"],
  },
  {
    id: "pulse.perform.queue-and-sla-intelligence",
    title: "Live Queue Health, Backlog & Utilization Monitoring",
    product: "PULSE",
    pillar: "PERFORM",
    maturity: "IMPLEMENTED_VALIDATED",
    minTier: 1,
    exposedTiers: [1, 2, 3, 4],
    ownerRoles: ["SUPERVISOR", "ACCOUNT_LEAD", "OPS_DIRECTOR"],
    summaryPublic:
      "Unify arrival pressure, SLA risk, queue ageing, and team utilization in real-time operating views.",
    summaryInternal:
      "Executive and frontline desk views backed by canonical operational snapshots and SLA drift alerts.",
    uiRoutes: ["/pulse"],
    apiProcedures: ["pulse.dashboard", "pulse.operations.today"],
    dataSources: ["Queue snapshots", "SLA events", "Utilization telemetry"],
    securityControls: ["Tenant isolation", "Read-only demo masking"],
  },
  {
    id: "pulse.assure.duty-separated-verification",
    title: "Separation-of-Duties Decision & Outcome Verification",
    product: "PULSE",
    pillar: "ASSURE",
    maturity: "IMPLEMENTED_VALIDATED",
    minTier: 1,
    exposedTiers: [1, 2, 3, 4],
    ownerRoles: ["FINANCE_CONTROLLER", "OUTCOME_REVIEWER", "OPS_DIRECTOR"],
    summaryPublic:
      "Enforce independent approval, financial attestation, and non-self-verified outcome confirmation.",
    summaryInternal:
      "Enforces PULSE_DUTIES grants (hasFinancialAttestation, canVerifyOutcome) and blocks approver self-verification on COMPLETED -> VERIFIED transitions.",
    uiRoutes: ["/pulse", "/workspace"],
    apiProcedures: ["pulse.decisions.transition", "pulse.decisions.list"],
    dataSources: ["Decision ledger", "Audit trail", "Financial impact attestations"],
    securityControls: [
      "Separation-of-duties server guard",
      "Immutable decision state log",
    ],
  },
  {
    id: "pulse.develop.coaching-and-readiness",
    title: "Targeted Coaching & Workforce Readiness",
    product: "PULSE",
    pillar: "DEVELOP",
    maturity: "IMPLEMENTED_VALIDATED",
    minTier: 1,
    exposedTiers: [1, 2, 3, 4],
    ownerRoles: ["SUPERVISOR"],
    summaryPublic:
      "Link quality variance and onboarding progression directly to coaching actions and shift readiness.",
    summaryInternal:
      "Coaching queues, attendance tracking, and ramp readiness indicators scoped by team and supervisor grant.",
    uiRoutes: ["/pulse"],
    apiProcedures: ["pulse.operations.coaching", "pulse.operations.attendance"],
    dataSources: ["Coaching records", "Attendance logs"],
    securityControls: ["Supervisor scope filter", "Privacy minimization"],
  },
  {
    id: "pulse.economize.commercial-and-margin-studio",
    title: "Commercial Contract Economics & Cost-to-Serve",
    product: "PULSE",
    pillar: "ECONOMIZE",
    maturity: "IMPLEMENTED_VALIDATED",
    minTier: 2,
    exposedTiers: [1, 2, 3, 4],
    ownerRoles: ["FINANCE_CONTROLLER", "EXEC", "OPS_DIRECTOR"],
    summaryPublic:
      "Connect operational capacity adjustments directly to margin floors, SLA credits, and unit economics.",
    summaryInternal:
      "Commercial margin sensitivity, gainshare comparison, invoice terms modeling, and portfolio funding bridges (formulas restricted from public Tier 1).",
    uiRoutes: ["/pulse"],
    apiProcedures: ["pulse.planning.commercial", "pulse.planning.contract"],
    dataSources: ["Contract rate cards", "Invoice lines", "Operational baseline"],
    securityControls: [
      "Finance controller duty gate",
      "Server-side capability exposure policy",
    ],
  },
  {
    id: "pulse.transform.intelligence-flywheel",
    title: "Compounding Baseline & Continuous Improvement",
    product: "PULSE",
    pillar: "TRANSFORM",
    maturity: "CONTROLLED_PREVIEW",
    minTier: 1,
    exposedTiers: [1, 2, 3, 4],
    ownerRoles: ["OPS_DIRECTOR", "ACCOUNT_LEAD"],
    summaryPublic:
      "Capture realized operational delta from verified interventions to recalibrate future plans.",
    summaryInternal:
      "Post-verification variance capture feeding next-cycle staffing and automation prioritization inside Experience Studio & Enterprise.",
    uiRoutes: ["/pulse", "/workspace", "/studio/present"],
    apiProcedures: ["pulse.intelligence.summary"],
    dataSources: ["Verified decisions", "Post-action queue telemetry"],
    securityControls: ["Validated outcome prerequisite", "Synthetic isolation in Studio"],
  },
  {
    id: "drive.governed-autonomous-execution",
    title: "Outcome Contracts & Bounded Execution Governance",
    product: "DRIVE",
    maturity: "CONTROLLED_PREVIEW",
    minTier: 1,
    exposedTiers: [1, 2, 3, 4],
    ownerRoles: ["OPS_DIRECTOR", "PLATFORM_ADMIN"],
    summaryPublic:
      "Define explicit outcome boundaries, permitted action scopes, human escalation points, and completion evidence.",
    summaryInternal:
      "Selective conceptual & synthetic walkthroughs of Drive Outcome Contracts integrated with Pulse human-in-the-loop Decision Inbox.",
    uiRoutes: ["/workspace", "/studio/present"],
    apiProcedures: ["studio.session.present"],
    dataSources: ["Outcome contract templates", "Exception checkpoints"],
    securityControls: [
      "Explicit conceptual/preview labeling",
      "No unapproved production mutation",
    ],
  },
  {
    id: "drive.external-erp-auto-remediation",
    title: "Unattended Multi-ERP Autonomous Write-Backs",
    product: "DRIVE",
    maturity: "CONCEPTUAL",
    minTier: 2,
    exposedTiers: [2, 3],
    ownerRoles: ["PLATFORM_ADMIN"],
    summaryPublic: null,
    summaryInternal:
      "Roadmap architecture concept for bounded cross-ERP automated write-backs; must never be represented as live production automation.",
    uiRoutes: ["/studio/present"],
    apiProcedures: [],
    dataSources: ["Roadmap architectural spec"],
    securityControls: ["Marked CONCEPTUAL in every tier", "Blocked from Tier 1 public claims"],
  },
  {
    id: "studio.short-lived-demo-access",
    title: "Experience Studio Scoped Demo Links & Presenter Mode",
    product: "STUDIO",
    maturity: "IMPLEMENTED_VALIDATED",
    minTier: 2,
    exposedTiers: [2],
    ownerRoles: ["PRESENTER", "ADMIN"],
    summaryPublic: null,
    summaryInternal:
      "HMAC-signed, time-bounded, revocable synthetic presenter sessions eliminating audience-facing logins while enforcing server authorization.",
    uiRoutes: ["/studio", "/studio/present"],
    apiProcedures: [
      "POST /api/studio/links",
      "POST /api/studio/links/[id]/revoke",
      "POST /api/studio/exchange",
      "GET /api/studio/session",
    ],
    dataSources: ["Meridian Healthcare synthetic dataset"],
    securityControls: [
      "HMAC-SHA256 signed cookies & invite tokens",
      "Immediate server revocation store",
      "Zero customer tenant access",
    ],
  },
] as const;

function toPublicMaturityBadge(
  maturity: CapabilityMaturity,
): PublicCapabilityView["maturityBadge"] {
  if (maturity === "IMPLEMENTED_VALIDATED") return "Available";
  if (maturity === "CONTROLLED_PREVIEW") return "Controlled Preview";
  return "Architecture Concept";
}

/**
 * Returns only public-safe summary metadata for Tier 1 marketing surfaces.
 * Never returns internal API procedures, formulas, data tables, or unexposed roadmap items.
 */
export function getPublicCapabilities(
  product?: CapabilityProduct,
): PublicCapabilityView[] {
  return EKARVO_CAPABILITIES.filter(
    (cap) =>
      cap.minTier <= 1 &&
      cap.exposedTiers.includes(1) &&
      cap.summaryPublic !== null &&
      (!product || cap.product === product),
  ).map((cap) => ({
    id: cap.id,
    title: cap.title,
    product: cap.product,
    pillar: cap.pillar,
    summary: cap.summaryPublic!,
    maturityBadge: toPublicMaturityBadge(cap.maturity),
  }));
}

/**
 * Returns full capability registry entries authorized for the requested tier.
 */
export function getCapabilitiesForTier(
  tier: ExperienceTier,
  options?: { product?: CapabilityProduct; excludeConceptual?: boolean },
): EkarvoCapability[] {
  return EKARVO_CAPABILITIES.filter((cap) => {
    if (!cap.exposedTiers.includes(tier) || cap.minTier > tier) return false;
    if (options?.product && cap.product !== options.product) return false;
    if (
      options?.excludeConceptual &&
      (cap.maturity === "CONCEPTUAL" || cap.maturity === "PLANNED")
    ) {
      return false;
    }
    return true;
  });
}
