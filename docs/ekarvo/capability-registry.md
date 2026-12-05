# Ekarvo Capability Registry & Truthfulness Matrix

**Authoritative Source:** `apps/web/lib/ekarvo/capabilities.ts` (enforced by `apps/web/lib/ekarvo/capabilities.test.ts`).

No capability marked `CONCEPTUAL` or `PLANNED` may be marketed as production GA. Public Tier 1 routes call `getPublicCapabilities()`, which strictly strips internal API procedures, database sources, security internals, and unexposed modules.

---

## 1. Registered Capabilities by Product, Pillar & Maturity

| Capability ID | Product | Pulse Pillar | Maturity Classification | Min Tier | Exposed Tiers | Owner Roles | Primary Controls |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `pulse.plan.forecasting-and-capacity` | PULSE | `PLAN` | `IMPLEMENTED_VALIDATED` | Tier 1 | 1, 2, 3, 4 | Ops Director, Account Lead | Tenant scoping, session auth, entitlement gating |
| `pulse.orchestrate.staffing-and-leave` | PULSE | `ORCHESTRATE` | `IMPLEMENTED_VALIDATED` | Tier 1 | 1, 2, 3, 4 | Supervisor, Ops Director | Overlap interval merger (`planning-leave.ts`), org isolation |
| `pulse.perform.queue-and-sla-intelligence` | PULSE | `PERFORM` | `IMPLEMENTED_VALIDATED` | Tier 1 | 1, 2, 3, 4 | Supervisor, Account Lead, Ops Director | Tenant isolation, synthetic masking in Studio |
| `pulse.assure.duty-separated-verification` | PULSE | `ASSURE` | `IMPLEMENTED_VALIDATED` | Tier 1 | 1, 2, 3, 4 | Finance Controller, Outcome Reviewer, Ops Director | `canVerifyOutcome` self-verification guard, immutable ledger |
| `pulse.develop.coaching-and-readiness` | PULSE | `DEVELOP` | `IMPLEMENTED_VALIDATED` | Tier 1 | 1, 2, 3, 4 | Supervisor | Team grant scope filter, data minimization |
| `pulse.economize.commercial-and-margin-studio` | PULSE | `ECONOMIZE` | `IMPLEMENTED_VALIDATED` | Tier 2 | 1 (summary), 2, 3, 4 | Finance Controller, Executive, Ops Director | Controller attestation gate, Tier-1 formula restriction |
| `pulse.transform.intelligence-flywheel` | PULSE | `TRANSFORM` | `CONTROLLED_PREVIEW` | Tier 1 | 1, 2, 3, 4 | Ops Director, Account Lead | Validated outcome prerequisite, Studio isolation |
| `drive.governed-autonomous-execution` | DRIVE | — | `CONTROLLED_PREVIEW` | Tier 1 | 1, 2, 3, 4 | Ops Director, Platform Admin | Explicit preview labeling, human approval gates |
| `drive.external-erp-auto-remediation` | DRIVE | — | `CONCEPTUAL` | Tier 2 | 2, 3 | Platform Admin | Always flagged `CONCEPTUAL`; excluded from Tier 1 |
| `studio.short-lived-demo-access` | STUDIO | — | `IMPLEMENTED_VALIDATED` | Tier 2 | 2 | Presenter, Admin | HMAC-SHA256 token verification, immediate revocation store, zero tenant access |

---

## 2. Exposure Enforcement Guarantees

- `getPublicCapabilities()` filters to `minTier <= 1 && exposedTiers.includes(1) && summaryPublic !== null`, projecting only `{ id, title, product, pillar, summary, maturityBadge }`.
- `getCapabilitiesForTier(tier, { excludeConceptual: true })` excludes all `CONCEPTUAL` and `PLANNED` capabilities when rendering production capability inventories.
