import { forecastWeek } from "@/lib/pulse/planning-model";

export type AudienceTrack = "CEO" | "COO" | "CFO" | "CIO" | "BPO_LEADER";

export type DemoPersonaRole =
  | "OPS_DIRECTOR"
  | "FINANCE_CONTROLLER"
  | "OUTCOME_REVIEWER"
  | "SUPERVISOR";

export interface StudioScene {
  readonly id: string;
  readonly product: "PULSE" | "DRIVE" | "PLATFORM";
  readonly pillar: string;
  readonly headline: string;
  readonly narrative: string;
  readonly ownerPersona: DemoPersonaRole;
  readonly maturityLabel: "Validated Core" | "Controlled Preview" | "Conceptual Roadmap";
  readonly kpis: readonly { label: string; value: string; note: string }[];
  readonly checkpointLabel: string;
  readonly evidenceNote: string;
}

export interface AudiencePreset {
  readonly track: AudienceTrack;
  readonly label: string;
  readonly focusSummary: string;
  readonly recommendedPersonas: readonly DemoPersonaRole[];
  readonly scenes: readonly StudioScene[];
}

export const MERIDIAN_SYNTHETIC_SCENARIO = {
  tenantScope: "synthetic:meridian-healthcare" as const,
  accountName: "Meridian Healthcare Operations",
  environmentLabel: "ISOLATED SYNTHETIC SCENARIO · NO CUSTOMER DATA",
  weekLabel: "2026-12-07",
  baseline: {
    arrivals: 14_800,
    openingBacklog: 1_950,
    rework: 420,
    unitsPerHour: 11.2,
    grossHours: 1_640,
    deduplicatedLeaveHours: 196, // Overlap-safe net deduction (would over-subtract 64h naively)
    supportHours: 92,
    approvedLaunchUnits: 680,
  },
  economics: {
    basisRevenue: 412_000,
    basisCost: 268_000,
    slaCreditAtRisk: 38_500,
    protectedSavings: 54_200,
  },
} as const;

export function runSyntheticCapacityCheckpoint(reallocationHours: number) {
  const b = MERIDIAN_SYNTHETIC_SCENARIO.baseline;
  return forecastWeek({
    baselineArrivals: b.arrivals,
    baselineHours: b.grossHours - b.deduplicatedLeaveHours - b.supportHours,
    unitsPerHour: b.unitsPerHour,
    backlog: b.openingBacklog,
    baselineRework: b.rework,
    approvedUnits: b.approvedLaunchUnits,
    source: "DEMO_REFERENCE",
    plan: {
      arrivals: b.arrivals + b.approvedLaunchUnits,
      openingBacklog: b.openingBacklog,
      rework: b.rework,
      unitsPerHour: b.unitsPerHour,
      grossHours: b.grossHours + Math.max(0, reallocationHours),
      leaveHours: b.deduplicatedLeaveHours,
      supportHours: b.supportHours,
      launchUnitsAtSave: b.approvedLaunchUnits,
      status: "PUBLISHED",
    },
  });
}

export const AUDIENCE_PRESETS: Record<AudienceTrack, AudiencePreset> = {
  CEO: {
    track: "CEO",
    label: "Chief Executive Officer",
    focusSummary: "Portfolio resilience, SLA protection, and accountable autonomy.",
    recommendedPersonas: ["OPS_DIRECTOR", "FINANCE_CONTROLLER", "OUTCOME_REVIEWER"],
    scenes: [
      {
        id: "ceo-portfolio",
        product: "PULSE",
        pillar: "Plan & Perform",
        headline: "Predict delivery exposure across priority accounts before SLAs slip.",
        narrative:
          "Meridian Prior Authorization faces a 680-unit seasonal surge colliding with holiday rosters.",
        ownerPersona: "OPS_DIRECTOR",
        maturityLabel: "Validated Core",
        kpis: [
          { label: "Projected Demand", value: "17,850 units", note: "Arrivals + backlog + launch" },
          { label: "Protected SLA Value", value: "$38,500", note: "Weekly penalty avoidance" },
          { label: "Net Coverage Gap", value: "-194 hrs", note: "Before reallocation" },
        ],
        checkpointLabel: "Simulate +200 hrs qualified cross-skill shift rebalance",
        evidenceNote: "All metrics derived strictly from synthetic Meridian dataset.",
      },
      {
        id: "ceo-autonomy",
        product: "DRIVE",
        pillar: "Governed Execution",
        headline: "Move from static status alerts to bounded Outcome Contracts.",
        narrative:
          "Routine exception routing runs inside preset authority caps while consequential overrides stop at an executive inbox.",
        ownerPersona: "OUTCOME_REVIEWER",
        maturityLabel: "Controlled Preview",
        kpis: [
          { label: "Contract Authority", value: "Bounded <= 200 hrs", note: "Zero unapproved overtime" },
          { label: "Verification Rule", value: "Independent Reviewer", note: "Self-approval blocked" },
          { label: "Evidence State", value: "Ledger Receipt Required", note: "Completed != Verified" },
        ],
        checkpointLabel: "Inspect Outcome Contract Exception Gate",
        evidenceNote: "Controlled preview illustrating bounded Drive orchestration over Pulse workflows.",
      },
    ],
  },
  COO: {
    track: "COO",
    label: "Chief Operating Officer",
    focusSummary: "Overlap-safe capacity fidelity, intraday staffing, and SLA assurance.",
    recommendedPersonas: ["OPS_DIRECTOR", "SUPERVISOR", "OUTCOME_REVIEWER"],
    scenes: [
      {
        id: "coo-leave-guard",
        product: "PULSE",
        pillar: "Orchestrate",
        headline: "Eliminate phantom staffing gaps from overlapping shift & leave subtractions.",
        narrative:
          "Union-interval planning deducts 196 true leave hours instead of 260 double-counted hours.",
        ownerPersona: "SUPERVISOR",
        maturityLabel: "Validated Core",
        kpis: [
          { label: "True Leave Deduction", value: "196 hrs", note: "Merged overlap intervals" },
          { label: "Phantom Deficit Prevented", value: "+64 hrs", note: "Saved unnecessary temp spend" },
          { label: "Coverage Ratio", value: "88% -> 100%", note: "After validated rebalance" },
        ],
        checkpointLabel: "Simulate +200 hrs qualified cross-skill shift rebalance",
        evidenceNote: "Canonical planning-leave interval merger prevents duplicate deduction.",
      },
      {
        id: "coo-duties",
        product: "PULSE",
        pillar: "Assure",
        headline: "Separate operational recovery approval from empirical outcome sign-off.",
        narrative:
          "Supervisors execute shift changes, Finance Controllers attest cost impact, and independent Outcome Reviewers confirm closure.",
        ownerPersona: "OUTCOME_REVIEWER",
        maturityLabel: "Validated Core",
        kpis: [
          { label: "Approver != Verifier", value: "Enforced", note: "Server transition guard" },
          { label: "Pending Inbox", value: "2 High-Impact", note: "SLA & Margin gated" },
          { label: "Audit Trail", value: "Immutable", note: "Timestamped receipts" },
        ],
        checkpointLabel: "Verify Separation-of-Duties Policy Check",
        evidenceNote: "Validated in policy.ts & workflows.ts duty separation guards.",
      },
    ],
  },
  CFO: {
    track: "CFO",
    label: "Chief Financial Officer",
    focusSummary: "Unit economics, margin floors, controller close, and gainshare truth.",
    recommendedPersonas: ["FINANCE_CONTROLLER", "OPS_DIRECTOR"],
    scenes: [
      {
        id: "cfo-margin",
        product: "PULSE",
        pillar: "Economize",
        headline: "Stress-test SLA credits, concessions, and cost-to-serve before invoice close.",
        narrative:
          "Commercial models compare stabilized staffing cost against $38.5k weekly SLA penalty exposure.",
        ownerPersona: "FINANCE_CONTROLLER",
        maturityLabel: "Validated Core",
        kpis: [
          { label: "Weekly Revenue Basis", value: "$412,000", note: "Synthetic Meridian cohort" },
          { label: "Protected Margin Impact", value: "+$54,200", note: "Avoided expediting + penalties" },
          { label: "Attestation Gate", value: "Finance Controller", note: "Required for close" },
        ],
        checkpointLabel: "Simulate Margin Recovery vs Penalty Exposure",
        evidenceNote: "Separated Finance Controller role grant required before financial close.",
      },
    ],
  },
  CIO: {
    track: "CIO",
    label: "Chief Information Officer",
    focusSummary: "Four-tier isolation, zero IP leakage, and API/tenant boundaries.",
    recommendedPersonas: ["OPS_DIRECTOR", "OUTCOME_REVIEWER"],
    scenes: [
      {
        id: "cio-architecture",
        product: "PLATFORM",
        pillar: "Platform & Security",
        headline: "Strict isolation across Public, Experience Studio, Sandbox, and Enterprise tiers.",
        narrative:
          "Presenter links carry signed short-lived HMAC claims scoped strictly to synthetic datasets with immediate revocation.",
        ownerPersona: "OPS_DIRECTOR",
        maturityLabel: "Validated Core",
        kpis: [
          { label: "Demo Scope", value: "synthetic:meridian", note: "Zero live tenant reachability" },
          { label: "Source Maps", value: "Disabled", note: "Proprietary logic kept server-side" },
          { label: "Revocation SLA", value: "Immediate", note: "Validated on every request" },
        ],
        checkpointLabel: "Inspect Tenant Isolation & IP Boundary Proof",
        evidenceNote: "HMAC-SHA256 demo verification + server capability filtering.",
      },
      {
        id: "cio-roadmap",
        product: "DRIVE",
        pillar: "Architecture Roadmap",
        headline: "Future unattended multi-ERP write-backs remain explicitly flagged as conceptual.",
        narrative:
          "Ekarvo separates verified live workflows from controlled previews and conceptual future connectors.",
        ownerPersona: "OUTCOME_REVIEWER",
        maturityLabel: "Conceptual Roadmap",
        kpis: [
          { label: "Live Integrations", value: "Scoped Adapters", note: "Validated CSV/ledger imports" },
          { label: "Unattended ERP Write", value: "CONCEPTUAL", note: "Never marketed as GA" },
          { label: "Approval Mode", value: "Human-in-the-Loop", note: "Default enterprise state" },
        ],
        checkpointLabel: "Review Maturity Governance Classification",
        evidenceNote: "Conceptual capability classification enforced by capabilities.ts.",
      },
    ],
  },
  BPO_LEADER: {
    track: "BPO_LEADER",
    label: "Service Delivery / BPO Leader",
    focusSummary: "Multi-queue delivery orchestration, coaching, and client SLAs.",
    recommendedPersonas: ["SUPERVISOR", "OPS_DIRECTOR", "FINANCE_CONTROLLER"],
    scenes: [
      {
        id: "bpo-delivery",
        product: "PULSE",
        pillar: "Perform & Develop",
        headline: "Connect queue volatility, coaching cohorts, and billing commitments in one cockpit.",
        narrative:
          "Spot high-rework queues early and pair supervisory coaching with protected staffing capacity.",
        ownerPersona: "SUPERVISOR",
        maturityLabel: "Validated Core",
        kpis: [
          { label: "Rework Load", value: "420 units", note: "Tracked per queue batch" },
          { label: "Effective Rate", value: "11.2 u/hr", note: "Net calibrated throughput" },
          { label: "Coaching Queue", value: "6 Associates", note: "Scoped by supervisor grant" },
        ],
        checkpointLabel: "Simulate +200 hrs qualified cross-skill shift rebalance",
        evidenceNote: "Synthetic multi-queue benchmark aligned with Meridian scenarios.",
      },
    ],
  },
};
