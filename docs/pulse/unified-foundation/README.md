# EKARVO PULSE — Unified Operational Foundation Engineering Handoff

- **Integration branch:** `feat/pulse-unified-operational-foundation`
- **Base integrated commit:** `origin/hemanth/pulse-dev` (`0be4414` — already includes `5ca9fb4`, PR #7 / PUL-63 `c9076d0`, and `scripts/doctor.mjs`)
- **Worktree verified:** `/Users/arahaelion/EKARVO/ekarvo/.worktrees/pulse-unified-foundation`
- **Handoff date:** 2026-12-14

---

## 1. Executive Release-Readiness Verdict

**Verdict: `CONDITIONAL`** *(Ready to integrate into `hemanth/pulse-dev` pending CI/staging PostgreSQL migration & founder governance sign-off listed in Section 10; not unconditional enterprise production go-live until those environment and test-alignment items are closed.)*

### Evidence Basis
- **TypeScript (`tsc --noEmit`), i18n (`pnpm i18n:check`), Pulse ESLint (`--max-warnings 0`), and production build (`next build`):** Passed cleanly on the latest code commit (`7a6ad08`).
- **Vitest unit/component suite:** **121 files passed (913 tests passed)**, 6 opt-in live-DB integration files skipped in default offline mode.
- **Dispatched live PostgreSQL integration suites (executed directly against migrated disposable cloned DBs):**
  - `lib/pulse/recovery-board.integration.test.ts` (`pul63_unified_test`): **1/1 passed**
  - `lib/pulse/operating-model.integration.test.ts` (`pulse_operating_unified_test`): **1/1 passed**
  - `lib/pulse/unified-foundation.integration.test.ts` (`pulse_unified_test`, Golden Vertical Slice + Section 10 edge cases + cross-persona + SoD + empty account + stale preview): **1/1 passed**
- **Real Chromium Playwright verification (against real React/Next.js + Better Auth + PostgreSQL where noted):**
  - `e2e/pulse.spec.ts` (6 roles): **6/6 passed**
  - `e2e/pulse-review.spec.ts` (PUL-66 Outcome Reviewer): **2/2 passed**
  - `e2e/pulse-financial-close.spec.ts` (PUL-66 Financial Close): **2/2 passed**
  - `e2e/pulse-financial-comparison.spec.ts` (PUL-66 Financial Comparison): **2/2 passed**
  - `e2e/pul63.spec.ts` (live PostgreSQL, Jordan → Dev → Asha + stale preview `409`): **1/1 passed**
  - `e2e/pulse-operating-model.spec.ts` (live PostgreSQL, COO + Jordan, 5 steps including prospective rollout & session persistence): **1/1 passed**
  - `e2e/sign-in.spec.ts`: **3/3 passed**
  - `e2e/marketing-interactions.spec.ts`: **19/19 passed**
  - `e2e/marketing-journey.spec.ts`: **4/6 passed** (all PUL-58 3D/no-JS/reduced-motion tests passed; 2 pre-existing marketing `dev` hydration / macOS `Tab` skip-link checks failed)
  - `e2e/pulse-live.spec.ts` (live PostgreSQL): **7/11 passed** (all 4 role-tab parity tests rendered with zero `pageerror`s, failing only on stale expected heading/panel strings vs. updated Pulse view titles).

---

## 2. Reconciled Ticket & Branch Status

| Ticket / Stream | Historical Ref | Classification | Status on `feat/pulse-unified-operational-foundation` | Notes |
| --- | --- | --- | --- | --- |
| **PUL-51** | — | **Not Present in Remote Refs** | N/A | No `pul-51` branch or commit exists in fetched Git refs; no workspace traceability artifact in repo. |
| **PUL-57** | `ee34d47` | **Integrated** | Merged cleanly (`61db082`) | Aligned `DecisionHistory` page heading (`Decision history`) with sidebar navigation; verified in `pulse-review.spec.ts` & `DecisionHistory.test.tsx`. |
| **PUL-58** | `677a3d4` | **Integrated** | Merged cleanly (`c47e466`) | Isolated WebGL detection + resilient 2D fallback in 3D marketing stage; verified via `SpatialScene.test.tsx` (19/19), `sceneEngine.test.ts` (6/6), `cinematicLanding.test.tsx` (17/17), and `marketing-journey.spec.ts` WebGL/fallback cases. |
| **PUL-61** | `1cce565` | **Integrated** | Merged (`99c0912`) | Brought exhaustive 77-surface × 10-persona inventory (770 rows, 176 applicable), 267-row technical trace, and gap register under `docs/pulse/`. |
| **PUL-63** | `c9076d0` / `0be4414` | **Already Integrated + Extended** | Present in base `0be4414`, extended for PUL-68 (`fabb59f`) | Preserved Jordan → Dev → Asha transfer, dated receipts, idempotency, and stale-preview rejection; verified in live `pul63.spec.ts` (1/1) & `recovery-board.integration.test.ts` (1/1). |
| **PUL-66** | `6d71cbc` | **Integrated + Hardened** | Merged (`5af9e9c`) + upgraded (`7aad6da`, `82104a9`) | Replaced nullable `duties Json?` fallback with normalized `PulseAccountDutyGrant` (`FINANCE_CONTROLLER`, `OUTCOME_REVIEWER`), fail-closed authority, transaction-level SoD, and fixed `DecisionHistory.test.tsx` TRPC mocks. |
| **Operating Model Config** | `ec2e11f`, `f82ebe3` | **Integrated + Extended** | Merged (`feec11a`) + extended (`7aad6da`) | Added `enterprise` scope, `{ kind: "inherit" }` resets, `business` clock on service calendars, `recurring` daily/weekly cutoffs, and `service_calendar` / `productivity` / `commercial` attribute policies. |
| **PUL-68** | *(no standalone ref)* | **Implemented in Integration Branch** | Implemented (`fabb59f`, `82104a9`) | Removed `- 540` / `09:00–17:00` / `480`-minute fixed-grid assumptions across `recovery-board.ts`, `recovery-preview.ts`, `frontline/state.ts`, `frontline/commands.ts`, `FrontlineTeam.tsx`, and `RecoveryOptions.tsx`. |
| **Local `PlanningCapacity` fix** | Working tree on `hemanth/pulse-dev` | **Integrated** | Carried cleanly (`26269c0`) | Passed `launchUnits` into `estimateInputs` and displayed `forecastPlanningBasis` / `intakeBelowApproved` notices without disturbing `/Users/arahaelion/EKARVO/ekarvo` dirty state. |

---

## 3. Architecture Decisions & Canonical Contracts

1. **Single Canonical Configuration Hierarchy (`operating-policy.ts`, `operating-policy-store.ts`, `operating-model.ts`):**
   - Unified `PulseOperatingPolicyVersion` (`pulse-operating-policy.prisma`) across **4 scopes**: `queue`, `archetype`, `account`, `enterprise`, keyed by `[organizationId, scope, scopeKey, policyKind, effectiveAt]`.
   - Supported **`policyKind` values (`POLICY_KINDS`)**: `deadline`, `service_calendar`, `productivity`, `commercial`.
   - **No parallel config stores:** All configuration reads/writes flow through `resolveScopedAttribute`, `resolveDefaultPolicy`, and `readOperatingModel` / `previewOperatingModel` / `publishOperatingPolicy` (`trpc/routers/pulseOperatingModel.ts`).
2. **Normalized Account-Scoped Effective-Dated Duty Governance (`pulse.prisma`, `policy.ts`, `access.ts`):**
   - Added `enum PulseDuty` (`FINANCE_CONTROLLER`, `OUTCOME_REVIEWER`) and `model PulseAccountDutyGrant` linked to `PulseAccountGrant` with `effectiveFrom`, `effectiveUntil`, `grantedBy`, `revokedBy`, `revokedAt`, `reason`.
   - **`resolveGrantDuties(grant, at)`:** Reads active non-revoked `dutyGrants` where `effectiveFrom <= at` and (`effectiveUntil === null || effectiveUntil > at`). Supports transitional read of explicit string arrays during controlled tests while **failing closed (`[]`) on `NULL` legacy grants** (never inferring `FINANCE_CONTROLLER` or `OUTCOME_REVIEWER` from `COO_EXECUTIVE` or `OPS_MANAGER`).
3. **Unified Dynamic Recovery & Operating-Model Decision Engine (`recovery-board.ts`, `recovery-preview.ts`, `frontline/state.ts`, `frontline/commands.ts`):**
   - `readRecoveryBoard` anchors windows dynamically (`anchorStart`, `windowMinutes` up to 14 days instead of fixed `480`), resolves queue deadlines via `resolveQueueOperatingContext`, reconciles live `WORK` batch demand cohorts (`reconcileOperatingDemand`), intersects shift blocks with worker certifications + `proficiency >= minimumProficiency`, and feeds `previewCoverage` with cutoff-bounded (`deadlineMinute`) donor & recipient minutes and queue/worker productivity rates.
   - `approveTransfer` computes exact transfer bounds relative to `board.anchorStart` (supporting multi-day and overnight shifts) inside a serializable (`serial`) Prisma transaction after verifying the SHA-256 `recoverySnapshot` (hashing active policies, demand batches, shifts, leave, active work, QA/coaching blocks, and certifications).
4. **Canonical Client/Server Boundary Caveat:**
   - `packages/auth/src/better-auth/auth-client.ts` reads `process.env.NEXT_PUBLIC_URL` at bundle/build time. Production (`next start`) builds inline `NEXT_PUBLIC_URL`, so running against alternative ports requires building with matching `NEXT_PUBLIC_URL` (or using `next dev` with the target port env var set).

---

## 4. Material Defects Corrected

1. **`proficiency` Omitted in Live Certification Projections (`apps/web/lib/pulse/operating-preview.ts`, `apps/web/lib/pulse/frontline/queries.ts` — `82104a9`):**
   - *Symptom:* Seeded or persisted `CERTIFICATION` `PulseRecord` rows with `{ proficiency: 2 }` failed `minimumProficiency: 3` or didn't preserve proficiency because projections dropped `proficiency`.
   - *Fix:* Included `proficiency` extraction on `CERTIFICATION` projections in both modules and covered it in `unified-foundation.integration.test.ts`.
2. **Fixed `09:00–17:00` / `- 540` / `480`-Minute Recovery Assumptions (`recovery-board.ts`, `recovery-preview.ts`, `frontline/state.ts`, `frontline/commands.ts`, `FrontlineTeam.tsx`, `RecoveryOptions.tsx` — `fabb59f`):**
   - *Symptom:* Overnight/multi-day shifts threw or truncated, `approveTransfer` subtracted a hardcoded `540` (`09:00`) minute offset, and donor capacity counted post-deadline capacity toward SLA recovery.
   - *Fix:* Parameterized `windowMinutes` & `anchorStart`, added `allowOvernight = true` explicitly where overnight shifts are scheduled (preserving `shiftWindow` negative validation when `allowOvernight = false`), enforced `deadlineMinute` cutoffs in `previewCoverage`, and enabled `OPS_MANAGER` cross-team moves with `minimumCoverage` up to `10`.
3. **Implicit Leadership Financial/Outcome Fallback (`apps/web/lib/pulse/policy.ts`, `outcome-review.ts`, `financial-attestation.ts`, `financial-claims.ts`, `pulseProcedures.ts`, `PulseAdmin.tsx` — `7aad6da`, `82104a9`, `7a6ad08`):**
   - *Fix:* Removed implicit `COO_EXECUTIVE` fallback for `FINANCE_CONTROLLER` and `OUTCOME_REVIEWER`; enforced transaction-level proposer/approver/executor/reviewer separation of duties; kept `OPS_MANAGER` read-only commercial visibility (`hasFinancials`) distinct from close attestation (`hasFinancialAttestation`); fixed `DutyGrantRecord` `Date | string` tRPC serialization and `PulseAdmin.tsx` `TS2589` recursive type error.
4. **Browser `document.title` Parity (`apps/web/components/pulse/PulseWorkspace.tsx` — `82104a9`):**
   - *Fix:* Unconditional `useEffect` synchronizing `document.title` to `${title} · ${t("brand")}` across Pulse views.
5. **Test Mock Sync After PUL-66 Merge (`apps/web/components/pulse/DecisionHistory.test.tsx` — `26269c0`):**
   - *Fix:* Updated test mocks for `pulse.bootstrap`, `organization.current`, and `OutcomeReviewQueue`.

---

## 5. Calculation Catalogue

| Metric / Service | File & Function | Formula & Units | Denominator / Window | Rounding & Missing-Input Handling |
| --- | --- | --- | --- | --- |
| **Ratio Percentage** | `metrics.ts` `ratio(n, d)` | `Math.round((n / d) * 10000) / 100` (%) | `d > 0` | Returns `null` when `d <= 0`; two decimal places. |
| **Earned Hours** | `metrics.ts` `calculateMetrics` | `sum(completed: (standardMinutes * (item.complexity || wt.complexity)) / 60)` (hrs) | Completed items in `[start, min(end, asOf))` | Items without matching `WorkStandard` contribute `0`; never fabricates standards. |
| **Demand Hours** | `metrics.ts` `calculateMetrics` | `sum(arrivals: (standardMinutes * (item.complexity || wt.complexity)) / 60)` (hrs) | Arrived items in `[start, min(end, asOf))` | Missing standard contributes `0`. |
| **Productivity %** | `metrics.ts` `calculateMetrics` | `ratio(earnedHours, productiveHours)` (%) | `productiveHours` from `TIME_ENTRY` (`category === "PRODUCTIVE"`) | `null` if `productiveHours === 0`. |
| **SLA Compliance %** | `metrics.ts` `calculateMetrics` | `ratio(onTime, due.length)` (%) | Items with `dueAt` inside `[start, min(end, asOf))` | On-time requires `completedAt <= dueAt && completedAt < end`; `null` if `due.length === 0`. |
| **Available Capacity Hours (Observed)** | `metrics.ts` `calculateMetrics` | `Math.max(0, paidHours - unavailableHours - reworkHours)` (hrs) | `TIME_ENTRY` within reporting period | `unavailableHours = LEAVE + BREAK + TRAINING + DOWNTIME`. |
| **Contribution & Margin %** | `metrics.ts` `calculateMetrics` | `contribution = revenue - labor - overhead`; `marginPct = ratio(contribution, revenue)` | `FINANCE` rows in period; `labor` includes overtime (`overtimeMultiplier || 1.5`) | `null` margin if `revenue === 0`; `payrollVariance = payroll ? labor - payroll : null`. |
| **Approved Weekly Launch Units** | `planning-model.ts` `approvedLaunchUnits` | `ONE_OFF`: full `units` if `startDate` in week; `WEEKLY`: `units * activeWeekdays / 5` (units/wk) | `planningWeekdays(week)` (Mon–Fri) | Non-`APPROVED` launches excluded (`0`). |
| **Forecast Weekly Gap Hours** | `planning-model.ts` `forecastWeek` | `requiredHours = (arrivals + openingBacklog + rework) / unitsPerHour`; `gapHours = Math.max(0, requiredHours - plannedHours)` | 5-day planning week (`WORKDAY_HOURS * 5`) | `plannedHours = plan.grossHours - plan.leaveHours - plan.supportHours`; `null` if `arrivals`, `openingBacklog`, or `plannedHours` is `null` or `unitsPerHour <= 0`. |
| **Deadline Resolution** | `operating-deadlines.ts` `resolveDeadline` | Supports `relative` (`elapsed` or `business` minutes via `ServiceCalendar`), `absolute` ISO instant, `recurring` (`daily`/`weekly` cutoff in zone with closure skip & DST safety), and `none`. | `arrivedAt` UTC instant + calendar windows | Returns `{ kind: "known", dueAt }`, `{ kind: "none" }`, or explicit `{ kind: "unresolved", reason }`. Never defaults missing policies silently. |
| **Demand Reconciliation** | `operating-demand.ts` `reconcileOperatingDemand` | Deduplicates `batches`, `items`, `approvedIntake` by `(source, id)` and `(queueId, intakeOccurrenceId)`; computes `remainingUnits` subtracting linked item units and `cancelledUnits`; reclassifies `rework`. | Account-scoped snapshot | Emits structured `DemandIssue` (`DUPLICATE_ID`, `INVALID_ITEM_LINK`, `INTAKE_OVER_RECEIPT`, `UNRESOLVED_DEADLINE`, etc.) rather than throwing or fabricating. |
| **Qualified Capacity & Shortfall** | `operating-capacity.ts` `calculateQualifiedCapacity` | Allocates net available qualified worker minutes (`scheduled - unavailable - overlap conflicts`) in ascending deadline order **only before each cohort's `cutoff` (`dueAt`)** at `(minutes / 60) * rate.unitsPerHour`. | `[from, through)` horizon per worker & queue | Detects assignment conflicts (`conflictingMinutes`), enforces `proficiency >= minimumProficiency`, checks rate conflicts/missing rates; excludes post-deadline capacity from on-time recovery; leaves undated demand `unitsAtRisk: null`. |
| **Transfer Simulation Impact** | `recovery-preview.ts` `previewCoverage` | `movedMinutes = to - from`; `donorDelta = -movedBefore(donor.deadlineMinute)`; `recipientDelta = movedBefore(recipient.deadlineMinute)`; `donorConsumedUnits = (abs(donorDelta)/60) * donorRate`; `recipientRecoveredUnits = max(0, recipientUncovered.before - recipientUncovered.after)`. | `[0, windowMinutes]` relative to `anchorStart`, truncated per queue `deadlineMinute` | Rejects `unqualified`, `onLeave`, `noSourceBlock`, `trackedWork`, `protectedTime`, `observedTime`, or `donorMinimum` violations before computing impact. |
| **Financial Close & Delta** | `financial-close.ts` `evaluateClosedFinancialEvidence`, `compareFinancialEvidence` | `grossMinor = INVOICE + positive CREDIT`; `contributionMinor = INVOICE - COST ± CREDIT` in integer minor currency units. | Closed `[from, through]` window in `reportingTimezone` with `closedAt >= periodEnd` and `closedAt <= now` | Returns `null` for incomplete (`complete !== true`), premature, duplicate `id`/`sourceRef`, or currency-mismatched evidence; never converts missing evidence into `0`. |

---

## 6. Configuration Precedence & Temporal Rules

1. **Precedence Order (`policyLevels` in `operating-policy.ts`):**
   `queue` → `archetype` → `account` → `enterprise`
   - An explicit `{ kind: "inherit" }` revision at a child scope clears that scope's override and falls through to the nearest active parent scope (`resolveScopedAttribute`).
   - Empty `teamIds` + `COO_EXECUTIVE` authority required to publish policy revisions; `OPS_MANAGER` has read access to history and registers operational inflow/batches within effective policy.
2. **Temporal Integrity (`effectiveAt`):**
   - Only revisions with `effectiveAt <= arrivalTime` govern arriving work (`resolveDefaultPolicy(queue, versions, at, accountId)`).
   - Scheduled future revisions (`effectiveAt > now`) remain inactive until their UTC timestamp arrives and do not retroactively mutate historical `WorkBatch` commitments or past `PulseIntervention` baselines (`PulseOperatingPolicyVersion` rows are append-only revisions).
3. **Calendars:**
   - **Service Calendar (`service_calendar` policy):** Governs business-clock turnaround timers and recurring cutoffs (`weeklyWindows`, `closures`, `businessDayMinutes`).
   - **Workforce Calendar (`SHIFT` / `LEAVE` / `QA` / `COACHING` entries):** Independent from service hours; overnight and multi-day shifts convert accurately across DST transitions (`localOperatingWindow`, `civilTime`), and `LEAVE`/`QA`/`COACHING` subtract strictly from available operator capacity.

---

## 7. Migration & Governance Decisions

- **Prisma Schema & Migration (`packages/database/prisma/migrations/20261214234500_unified_operating_model_and_duties/migration.sql`):**
  1. Added `enterprise` to `"pulse_schema"."PulseOperatingPolicyScope"`; added `"accountId"`, `"policyKind"` (default `'deadline'`), extended unique index to `(organizationId, scope, scopeKey, policyKind, effectiveAt)`.
  2. Added enum `"pulse_schema"."PulseDuty"` (`'FINANCE_CONTROLLER'`, `'OUTCOME_REVIEWER'`) and table `"pulse_schema"."PulseAccountDutyGrant"` with temporal bounds and audit columns (`effectiveFrom`, `effectiveUntil`, `grantedBy`, `revokedBy`, `revokedAt`, `reason`), plus foreign key cascade to `PulseAccountGrant`.
  3. **Conservative Data Backfill:** Migrated existing non-null JSON `duties` arrays from `PulseAccountGrant` into normalized `PulseAccountDutyGrant` rows while **keeping legacy `duties IS NULL` grants at zero duties (`fail-closed`)**.
- **Governance Defaults Enforced in Runtime:**
  - Normalized account-scoped effective-dated `PulseAccountDutyGrant`s govern `hasFinancialAttestation` (`FINANCE_CONTROLLER`) and `canVerifyOutcome` (`OUTCOME_REVIEWER`).
  - Transaction-level separation of duties rejects proposer/approver/executor/owner self-review (`outcome-review.ts`) and self-attestation (`financial-attestation.ts`, `financial-claims.ts`).
  - `OPS_MANAGER` retains commercial/margin read visibility (`hasFinancials`) without financial close or outcome verification powers.
  - **Environment prerequisite note:** Root schema includes `20260601143928_pgvector_embedding` (`CREATE EXTENSION vector`). Blank PostgreSQL instances without `pgvector` installed cannot execute `prisma db push` from scratch without `pgvector` or migrating from the seeded baseline dump.

---

## 8. Independent Expected-vs-Actual Test Results

### A. Section 9 Mandatory Golden Vertical Slice (`unified-foundation.test.ts` + `unified-foundation.integration.test.ts`)

| Scenario Metric | Independent Expected Oracle | Observed Engine Output | Status |
| --- | --- | --- | --- |
| Queue A 4d urgent override batch due | `2026-11-13T09:00:00.000Z` | `2026-11-13T09:00:00.000Z` | **PASS** |
| Queue A 7d inherited standard batch due | `2026-11-16T09:00:00.000Z` | `2026-11-16T09:00:00.000Z` | **PASS** |
| Queue A pre-transfer urgent shortfall | `100` units (`500 - 400`) | `100` (`unitsAtRisk`) | **PASS** |
| Donor queue pre-transfer spare headroom | `150` units (`250 - 100`) | `150` (`donorHeadroomBefore`) | **PASS** |
| Simulate transfer `10h @ 10 u/hr` — Urgent recovered | `100` units | `100` | **PASS** |
| Remaining urgent shortfall | `0` units | `0` | **PASS** |
| Donor capacity consumed | `100` units | `100` | **PASS** |
| Remaining donor headroom | `50` units | `50` | **PASS** |
| New donor shortfall | `0` units | `0` | **PASS** |
| Independent 800-unit standard cohort shortfall | `300` units (`800 - 500` capacity in days 5–7) | `300` (proves urgent resolution does not mask standard exposure) | **PASS** |
| Full Postgres E2E lifecycle (Configure → Register → Detect → Simulate → Approve → Persist → Execute → Verify → Close/Claim) | Persistent across sessions; `approveTransfer` updates board; outcome verified (`VERIFIED`); financial claim rejected without evidence & accepted with valid controller close; `NULL` legacy grant denied | Verified cleanly in `unified-foundation.integration.test.ts` | **PASS** |

### B. Automated Test Suites Executed

| Suite / Command | Scope | Result | Notes |
| --- | --- | --- | --- |
| `pnpm i18n:check` | Catalogue parity (`en` / `es`) | **7/7 passed** | All 7 tests in `catalogue.test.ts` passed. |
| `pnpm --dir apps/web typecheck` | Full Next.js + packages TS check | **Exit 0 (0 errors)** | Verified after final code edit (`7a6ad08`). |
| `pnpm --dir apps/web exec eslint --max-warnings 0 lib/pulse components/pulse trpc/routers/pulse*.ts trpc/apiRegistry.pulse.ts` | Pulse lint strict check | **Exit 0 (0 warnings)** | Note: repo-wide `apps/web` lint still has 32 pre-existing upstream warnings outside Pulse (`PulseSignInView.tsx`, `studio/`, `next.config.mjs`, `generate-conversation-audio.mjs`, `e2e/`). |
| `pnpm --dir apps/web exec vitest run --maxWorkers 2` | Full app unit/component tests | **121 files passed, 6 skipped (913 passed, 6 skipped)** | Skipped files are the 6 explicit opt-in DB integration suites below. |
| `PULSE_LIVE_TESTS=1 ... vitest run lib/pulse/recovery-board.integration.test.ts` | Live DB (`pul63_unified_test`) | **1/1 passed** | Tests leave visibility beyond UI limit on PostgreSQL. |
| `PULSE_UNIFIED_INTEGRATION=1 ... vitest run lib/pulse/unified-foundation.integration.test.ts` | Live DB (`pulse_unified_test`) | **1/1 passed** | Golden Vertical Slice + empty account + stale preview + governance isolation. |
| `PULSE_OPERATING_MODEL_E2E=1 PULSE_OPERATING_MODEL_INTEGRATION=1 ... vitest run lib/pulse/operating-model.integration.test.ts` | Live DB (`pulse_operating_unified_test`) | **1/1 passed** | Policy revisions, batch registration, preview invalidation. |
| `PUL66_LOCAL_*` (`outcome-review.integration.test.ts`, `financial-attestation.integration.test.ts`, `financial-claims.integration.test.ts`) | Upstream hardcoded `127.0.0.1:65439` harness | **3 skipped** | Guards refuse non-`65439` / hardcoded DB names; logic covered via 78 unit tests + `unified-foundation.integration.test.ts` + 3 PUL-66 Playwright suites. |
| `pnpm --dir apps/web build` | Prisma generate + Next.js production build | **Exit 0** | Clean production build across all routes. |

---

## 9. Browser Evidence & Exact Commands Executed

All browser checks ran in Chromium via Playwright against the integrated codebase:

1. **`playwright.pulse.config.ts` (`e2e/pulse.spec.ts`):** **6/6 passed (37.7s)** — `COO_EXECUTIVE`, `OPS_MANAGER`, `TEAM_LEAD`, `OPERATOR`, `IT_ADMIN`, `PLATFORM_ADMIN` navigation, deep links, scoped controls.
2. **`playwright.pulse-review.config.ts` (`e2e/pulse-review.spec.ts`):** **2/2 passed (26.1s)** — Outcome Reviewer review queue, decision history heading (`PUL-57`), verification/return/insufficient-evidence transitions, denied `TEAM_LEAD` review.
3. **`playwright.pulse-financial-close.config.ts` (`e2e/pulse-financial-close.spec.ts`):** **2/2 passed (18.1s)** — `FINANCE_CONTROLLER` vs `OUTCOME_REVIEWER` close evidence guards.
4. **`playwright.pulse-financial-comparison.config.ts` (`e2e/pulse-financial-comparison.spec.ts`):** **2/2 passed (14.9s)** — Financial close baseline/observation comparison workflow.
5. **`playwright.pul63.config.ts` (`e2e/pul63.spec.ts` against live `pul63_e2e_test` on `:31563`):** **1/1 passed (48.0s)** — Jordan stale-preview `409` rejection after leave insertion, `Approve transfer` persistence, receipt reopen & history navigation, Dev `team-day-board`, Asha `my-day` date scoping (`2026-11-09` vs `2026-11-10`), invalid account/date/queue error states.
6. **`playwright.pulse-operating-model.config.ts` (`e2e/pulse-operating-model.spec.ts` against live `pulse_om_e2e_test` on `:3124`):** **1/1 passed (1.8m)** — All 5 steps: COO archetype + queue policies, Jordan 4d override + 7d inherited batches, capacity preview + freshness staleness detection after prospective 5d change, automatic activation at UTC minute rollover, no-deadline queue + 4d batch override, cross-session persistence, non-leadership policy publish prohibition.
7. **`playwright.config.ts` (`e2e/sign-in.spec.ts`, `e2e/marketing-interactions.spec.ts`, `e2e/marketing-journey.spec.ts` on `:3012`):** **26/28 passed** — `sign-in.spec.ts` **3/3**, `marketing-interactions.spec.ts` **19/19**, `marketing-journey.spec.ts` **4/6** (PUL-58 3D stage, no-JS, reduced-motion passed; 2 pre-existing marketing dev-hydration / macOS skip-link checks failed unrelated to Pulse).
8. **`playwright.pulse-live.config.ts` (`e2e/pulse-live.spec.ts` against live `pul_live_e2e_test` on `:3015`):** **7/11 passed** — Login rollback, persona RBAC/negative `403` REST/tRPC checks, UI landing & account switching, Platform Admin, and cross-persona Operator→QA→Coaching→Leave→Forecast→Reallocate flow passed; 4 role-tab parity tests rendered with 0 `pageerror`s and failed solely due to stale title expectations (`Demand vs. planned supply`, `Forecast & FTE`, `Work & coaching`, `Assigned work`).

---

## 10. Remaining Defects, Blockers & Owner Decisions

1. **Owner Architectural Sign-Off (Anoop):**
   - Confirm permanent fail-closed default for legacy `PulseAccountGrant` rows with zero `PulseAccountDutyGrant` rows (`[]` instead of implicit `COO_EXECUTIVE` fallback). Any existing non-demo controllers/reviewers needing access post-migration should receive explicit audited `PulseAccountDutyGrant` rows.
2. **Stale Assertions in `apps/web/e2e/pulse-live.spec.ts` (4 role-tab tests):**
   - `pulse-live.spec.ts` (`pulse-parity.fixture.ts` / `h1` check on line 459) expects legacy headings (`Demand vs. planned supply`, `Forecast & FTE`, `Work & coaching`, `Assigned work`) while UI renders updated headings (`Demand & FTE outlook`, etc.). Preserved test assertions unweakened; align fixture titles in a dedicated cleanup ticket.
3. **Pre-Existing Upstream Warnings / Marketing Checks:**
   - 32 ESLint warnings outside Pulse (`PulseSignInView.tsx`, `studio/`, `next.config.mjs`, `generate-conversation-audio.mjs`, `e2e/`) block repo-wide `eslint --max-warnings 0`.
   - `marketing-journey.spec.ts` has 2 pre-existing `dev`-mode hydration (`operations-relay`) / macOS `Tab` skip-link issues.
4. **Environment Dependencies:**
   - Blank PostgreSQL environments require the `pgvector` extension (`20260601143928_pgvector_embedding`) before running the full Prisma migration chain from empty state.
   - `next build` bakes `NEXT_PUBLIC_URL` into `packages/auth/src/better-auth/auth-client.ts`; consider runtime `window.location.origin` fallback in a follow-up if running single production builds across multiple localhost ports.

---

## 11. Updated Cross-Persona Verification Matrix (PUL-61 Reconciliation)

Reconciling [pul-61-executive-assessment.md](../pul-61-executive-assessment.md) (`770` total Cartesian combinations, `176` applicable):

| Journey / Surface Group | Baseline (`0be4414` / PUL-61) | Status on `feat/pulse-unified-operational-foundation` | Evidence |
| --- | --- | --- | --- |
| **Journey 1: Operating Model Configuration → Batch Commitment & Demand** | Blocked (`Operating Model` unmerged) | **Cross-Session Verified (`L4`)** | `pulse-operating-model.spec.ts` (5/5 steps live), `operating-model.integration.test.ts`, `unified-foundation.test.ts`. |
| **Journey 2: Service Recovery (Jordan → Dev → Asha)** | `L4` strictly for fixed `09:00–17:00` 480m grid (`PUL-68` missing) | **Dynamic/Overnight `L4` Verified** | `pul63.spec.ts` (1/1 live), `recovery-board.integration.test.ts`, `unified-foundation.integration.test.ts` (Golden Vertical Slice). |
| **Journey 3: Outcome Review & Verification (`OUTCOME_REVIEWER`)** | Blocked (`PUL-57` defect, `PUL-66` unmerged) | **Normalized Duty + SoD Verified (`L4` unit/UI + DB)** | `pulse-review.spec.ts` (2/2), `outcome-review.test.ts`, `unified-foundation.integration.test.ts`, `DecisionHistory` heading fixed. |
| **Journey 4: Financial Close & Claims (`FINANCE_CONTROLLER`)** | Blocked (`PUL-66` unmerged, no duty table) | **Normalized Duty + Evidence Gate Verified (`L4` unit/UI + DB)** | `pulse-financial-close.spec.ts` (2/2), `pulse-financial-comparison.spec.ts` (2/2), `financial-attestation.test.ts`, `financial-claims.test.ts`, `unified-foundation.integration.test.ts`. |
| **Access Boundaries, Negative Probes, Empty Tenant** | Partial (`C-03`) | **Verified Across All Personas + Empty Account** | `pulse-live.spec.ts` tests 2/3/10 (`403` REST/tRPC), `unified-foundation.integration.test.ts` (null legacy grant + empty licensed account). |
| **Full PUL-61 176-Row CSV Matrix Automated Sweep** | `52` probed (`51` render + `1` shell), `124` unprobed | **Remaining bulk UI matrix sweep (`124` historic cells not individually re-logged in CSV)** | Critical operational, governance, financial, configuration, and negative journeys automated; static CSV rows left at PUL-61 baseline audit snapshot. |

---

## 12. Commit Checkpoints, Integration Instructions & Board Update

### Key Branch Commits Above `origin/hemanth/pulse-dev` (`0be4414`)
- `61db082` Integrate PUL-57: align Decision History heading with navigation
- `c47e466` Integrate PUL-58: isolate WebGL detection and 2D fallback
- `99c0912` Integrate PUL-61: role-screen inventory, traces, and gap register
- `feec11a` Merge branch `feat/pulse-operating-model-configuration`
- `5af9e9c` Merge branch `feat/pul-66-outcome-reviewer-journey-observation-que`
- `26269c0` Fix `DecisionHistory.test.tsx` TRPC mocks and carry `PlanningCapacity` intake basis fix
- `7aad6da` Unify operating model scopes, calendars, productivity standards, and normalized duty governance
- `fabb59f` Extend PUL-68 recovery engine for dynamic shifts, live deadline cohorts, and cutoff capacity
- `82104a9` Verify Golden Vertical Slice, edge cases, proficiency projection, and UX stabilization
- `7a6ad08` Fix `DutyGrantRecord` typing, `PulseAdmin` TS recursion, and unused import

### Local Integration Commands (Non-Destructive)
```bash
git fetch origin
git checkout -b integration/pulse-review origin/hemanth/pulse-dev
git merge --no-ff feat/pulse-unified-operational-foundation
pnpm --filter @workspace/database migrate:deploy
pnpm i18n:check && pnpm --dir apps/web typecheck && pnpm --dir apps/web build
```

### Paste-Ready Project Board Update
> **Pulse Unified Operational Foundation (`feat/pulse-unified-operational-foundation`) — CONDITIONAL Ready for Review against `hemanth/pulse-dev`**
> - Reconciled and merged `PUL-57` (`61db082`), `PUL-58` (`c47e466`), `PUL-61` (`99c0912`), `Operating Model Configuration` (`feec11a`), and `PUL-66` (`5af9e9c`), plus local `PlanningCapacity` intake-basis fix (`26269c0`).
> - Completed 4-scope canonical Operating Model (`queue`/`archetype`/`account`/`enterprise` + `{ kind: "inherit" }`, `business` clock, `recurring` cutoffs, service/productivity/commercial policies) and normalized `PulseAccountDutyGrant` (`FINANCE_CONTROLLER`, `OUTCOME_REVIEWER`) with fail-closed `NULL` legacy grants and SoD (`7aad6da`).
> - Resolved `PUL-68` dynamic recovery engine (removed `- 540` / `09:00–17:00` fixed grid, wired live demand cohorts, overnight shifts, cutoff-bounded donor headroom) (`fabb59f`) and fixed `proficiency` projection + `document.title` (`82104a9`, `7a6ad08`).
> - Verified via independent Golden Vertical Slice oracle (`500` 4d urgent / `800` 7d standard / `400` qualified cap / `150` donor spare / `10h@10` transfer → `100` recovered, `0` urgent shortfall, `50` donor headroom, `300` standard shortfall), Vitest (`121` files / `913` passed, `6` skipped DB opt-in), `3` live Postgres integration suites (`recovery-board`, `operating-model`, `unified-foundation`), `next build`, and Playwright E2E (`pulse`, `pulse-review`, `pulse-financial-close`, `pulse-financial-comparison`, live `pul63`, live `pulse-operating-model`, `sign-in`, `marketing-interactions`).
> - Open items for review/followup: Anoop sign-off on permanent fail-closed legacy grant default, `pulse-live.spec.ts` 4 stale heading strings, repo-wide pre-existing ESLint warnings outside Pulse, and CI `pgvector` availability.
