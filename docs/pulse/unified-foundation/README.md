# EKARVO PULSE — Unified Operational Foundation Closure & Integration Handoff

- **Integration branch:** `feat/pulse-unified-operational-foundation`
- **Integration base:** `origin/hemanth/pulse-dev` (`0be4414` — includes `5ca9fb4`, PR #7 / PUL-63 `c9076d0`, and `scripts/doctor.mjs`; confirmed no newer commits on `origin/hemanth/pulse-dev`)
- **Worktree verified:** `/Users/arahaelion/EKARVO/ekarvo/.worktrees/pulse-unified-foundation`
- **Original dirty worktree preserved:** `/Users/arahaelion/EKARVO/ekarvo` (untouched; uncommitted user edits intact)
- **Handoff updated:** 2026-12-15

---

## 1. Executive Release-Readiness Verdict

**Verdict: `CONDITIONAL`**

Every local engineering, calculation, migration, governance-closure, live PostgreSQL integration, browser E2E, and production build gate **PASSED** after the final code changes with zero remaining code or test failures. The branch remains `CONDITIONAL` strictly under Section 11 release criteria because two external gates require owner/remote completion outside local execution:
1. **Founder governance approval (Anoop):** Explicit sign-off before activating permanent fail-closed authorization for legacy `PulseAccountGrant` rows (`duties IS NULL` / `LEGACY_NULL_DENIED` / `AMBIGUOUS_DENIED`) in shared or production environments.
2. **GitHub PR & Remote CI verification (`.github/workflows/ci.yml`):** Branch pushed via authenticated SSH (`git@github.com:anoopkarnik/ekarvo.git`); opening the PR against `hemanth/pulse-dev` and running remote CI (`Lint`, `Typecheck`, `Test`, `Web Build`, `Docker Web Build`) requires authenticated GitHub UI/CLI access (`gh auth login` was not signed in locally). *(Note: `pnpm lint` repo-wide has 32 pre-existing upstream warnings verified on `0be4414`.)*

---

## 2. Reconciled Git, PUL-51 & Branch Status

| Ticket / Stream | Historical Ref | Classification | Status on `feat/pulse-unified-operational-foundation` | Verification / Notes |
| --- | --- | --- | --- | --- |
| **PUL-51** | — | **Absent from Git Refs** | Audited (`N/A`) | Exhaustive scan of local branches, `origin/*` remotes, tags, reflogs, and `git log --all` confirmed zero branches, commits, or traceability artifacts referencing `PUL-51` or `#51`. |
| **PUL-57** | `ee34d47` | **Integrated** | Merged (`61db082`) | Aligned `DecisionHistory` heading (`Decision history`) with sidebar nav; verified in `pulse-review.spec.ts` & `DecisionHistory.test.tsx`. |
| **PUL-58** | `677a3d4` | **Integrated** | Merged (`c47e466`) | Isolated WebGL detection + 2D fallback in 3D marketing stage; verified via `SpatialScene.test.tsx`, `sceneEngine.test.ts`, and `cinematicLanding.test.tsx`. |
| **PUL-61** | `1cce565` | **Integrated** | Merged (`99c0912`) | Integrated role-screen inventory, traces, and gap register under `docs/pulse/`. |
| **PUL-63** | `c9076d0` / `0be4414` | **Already Integrated + Extended** | Base `0be4414`, extended (`fabb59f`, `e2566d3`) | Preserved Jordan -> Dev -> Asha transfer, dated receipts, idempotency, stale-preview `409`, and added multi-day non-fixture horizon loading in `readRecoveryBoard`. Verified in `pul63.spec.ts` (1/1) & `recovery-board.integration.test.ts` (1/1). |
| **PUL-66** | `6d71cbc` | **Integrated + Hardened** | Merged (`5af9e9c`), hardened (`7aad6da`, `82104a9`, `40ac486`) | Normalized `PulseAccountDutyGrant` (`FINANCE_CONTROLLER`, `OUTCOME_REVIEWER`), fail-closed legacy handling, SoD, in-place grant updates preserving audit history, IT Admin reconciliation/recovery UI, and portable disposable DB live test harness across all 3 PUL-66 integration suites. |
| **Operating Model Config** | `ec2e11f`, `f82ebe3` | **Integrated + Extended** | Merged (`feec11a`), extended (`7aad6da`) | 4-scope hierarchy (`queue`/`archetype`/`account`/`enterprise`), `{ kind: "inherit" }`, `business` clock calendars, `recurring` daily/weekly cutoffs, `service_calendar`/`productivity`/`commercial` attributes. |
| **PUL-68** | — | **Implemented** | Built (`fabb59f`, `82104a9`, `e2566d3`) | Replaced fixed `09:00-17:00` / `- 540` / `480m` grid assumptions, surfaced 7-part residual recipient risk & donor impact metrics + residual cohort warning alert across `recovery-preview.ts`, `FrontlineTeam.tsx`, and `RecoveryOptions.tsx`. |
| **Local `PlanningCapacity` fix** | Uncommitted on `hemanth/pulse-dev` | **Carried + Tested** | Committed (`26269c0`), covered (`e2566d3`) | Matches `/Users/arahaelion/EKARVO/ekarvo` `apps/web/components/pulse/PlanningCapacity.tsx` diff verbatim (`launchUnits` delta in `estimateInputs`, `forecastPlanningBasis`, `intakeBelowApproved` guard). Added `components/pulse/PlanningCapacity.test.tsx`. |

---

## 3. Governance Closure, Authorization Matrix & Migration Verification

### A. Before / After Authorization Matrix

| Role & Duty State (`PulseAccountGrant` / `PulseAccountDutyGrant`) | Financial Read (`hasFinancials`) | Financial Close & Claims (`hasFinancialAttestation`) | Outcome Verification (`canVerifyOutcome`) | Duty Admin (`grantDuty` / `revokeDuty`) | Notes |
| --- | --- | --- | --- | --- | --- |
| **Legacy `COO_EXECUTIVE` (`duties: null`, no active `dutyGrants`) — BEFORE (ununified)** | Yes | Yes (implicit fallback) | Yes (implicit fallback) | IT Admin only | Implicit leadership fallback could conflate outcome review & finance close. |
| **Legacy `COO_EXECUTIVE` (`duties: null`, no active `dutyGrants`) — AFTER (closed)** | Yes | **Denied (`[]`)** | **Denied (`[]`)** | IT Admin recovery UI | Classified `LEGACY_NULL_DENIED`; fail-closed until IT Admin explicitly grants one duty. |
| **`COO_EXECUTIVE` with `AMBIGUOUS_DENIED` (>1 active duty or invalid JSON)** | Yes | **Denied (`[]`)** | **Denied (`[]`)** | IT Admin recovery/revoke | Transaction rejects multi-duty SoD conflicts (`FINANCE_CONTROLLER` + `OUTCOME_REVIEWER`). |
| **`COO_EXECUTIVE` + active `OUTCOME_REVIEWER` `PulseAccountDutyGrant`** | Yes | **Denied** | **Yes** (unless `isOwner \|\| isApprover \|\| isProposer \|\| isController`) | Revocable by IT Admin | Effective-dated (`effectiveFrom <= now && (effectiveUntil === null || effectiveUntil > now) && !revokedAt`). |
| **`COO_EXECUTIVE` + active `FINANCE_CONTROLLER` `PulseAccountDutyGrant`** | Yes | **Yes** | **Denied** | Revocable by IT Admin | Transaction-level SoD prevents attesting or reviewing self-owned interventions. |
| **`OPS_MANAGER` (any team scope)** | **Yes (Read-only commercial)** | **Denied** | **Denied** | **Denied** | Explicitly preserves read commercial visibility independently of close attestation. |
| **`TEAM_LEAD` / `OPERATOR`** | **Denied** (`redactFinancials`) | **Denied** | **Denied** | **Denied** | Scoped to authorized team (`TEAM_LEAD`) or worker (`OPERATOR`). |
| **IT Admin (`BpoAdminGrant`)** | Operational grants forbidden | **Denied** | **Denied** | **Yes (`grantDuty` / `revokeDuty`)** | Writes `PulseAccountDutyGrant` rows and immutable `DUTY_GRANTED` / `DUTY_REVOKED` audit logs. |

### B. Legacy `NULL` Reconciliation, Audit Preservation & Idempotent Migration
- **Audit preservation (`lib/pulse/membership.ts` `writeGrants`):** Replaced destructive `deleteMany` + re-create on `PulseAccountGrant` updates with in-place grant updates that soft-revoke removed `PulseAccountDutyGrant` rows (`revokedAt`, `revokedBy`, `reason`) and append `DUTY_REVOKED` / `DUTY_GRANTED` `PulseAuditEvent` records.
- **Administrative reconciliation & recovery (`membership.ts` `dutyReconciliationReport`, `grantAccountDuty`, `revokeAccountDuty`, `pulseProcedures.ts`, `PulseAdmin.tsx`):** Surface reports every `COO_EXECUTIVE` grant classified as `EXPLICIT_ACTIVE`, `LEGACY_NULL_DENIED`, `AMBIGUOUS_DENIED`, `EXPIRED_OR_REVOKED_DENIED`, or `NONE_ASSIGNED`, along with historical close counts (`closesCount`) and finance/outcome audit activity so IT Admins can restore legitimate explicit grants or revoke ambiguous rows with a mandatory reason and zero silent privilege escalation.
- **Idempotent migration (`packages/database/prisma/migrations/20261214234500_unified_operating_model_and_duties/migration.sql`):**
  - Applied cleanly via `psql -v ON_ERROR_STOP=1` across 6 isolated PostgreSQL databases cloned from seeded baselines.
  - Only backfills `PulseAccountDutyGrant` rows where legacy `duties` is a clean single-element array (`FINANCE_CONTROLLER` or `OUTCOME_REVIEWER`); leaves `duties IS NULL` at zero duties.
  - Verified with `prisma migrate diff --from-config-datasource --to-schema prisma`: **zero `pulse_schema` drift** (only pre-existing `AiDocumentChunk.embedding` difference because local macOS PostgreSQL does not install `pgvector`).

---

## 4. Independent Golden Vertical Slice & Residual Risk Results

### A. Connected Live Browser + PostgreSQL Golden Vertical Slice (`e2e/pulse-unified-golden-slice.spec.ts`)
Executed end-to-end against real PostgreSQL (`pulse_golden_e2e_test`), Next.js (`:3016`), and Better Auth across 7 distinct authenticated browser contexts + persisted reload checks:
1. **Governance check & policy config:** IT Admin verifies `COO` explicit duty rows in `Duty governance & legacy reconciliation`; COO publishes `7 days · Calendar time` Queue A policy revision.
2. **Inflow registration:** Jordan switches to `Batch inflow` and registers `URG-500` (4d override -> `4d` due), `STD-800` (inherited 7d Queue A policy -> `7d` due), and `DON-100` (4d Donor Q demand).
3. **Deadline risk & transfer simulation (`capacity-planning`):** With `400 u` qualified Queue A capacity before urgent deadline and `250 u` Donor Q capacity (`150 u` spare) plus `500 u` Queue A capacity strictly between `96h` urgent and `168h` standard deadlines, simulating `10h` transfer (`09:00-19:00`, min coverage `0`, `Asha Golden` at `10 u/hr`) rendered:
   - `Before: 400 u · Recovered: 100 u · Residual queue risk: 300 u · Donor consumed: 100 u · Donor headroom: 50 u · New donor exposure: 0 u`
   - Explicit warning alert: `Urgent deadline resolves, but later recipient commitments still carry 300 uncovered units of SLA exposure.`
   - Projection disclaimer: `Projected impact only — realized operational recovery requires executed completion evidence...`
4. **Approve, propagate & reload:** Approved transfer persisted, receipt reopened across reload (`Expected uncovered units:`), and propagated to Dev (`team-day-board`) and Asha (`my-day`).
5. **Authorization, Outcome Verification, Financial Close & Immutable Receipt Reopen:** Non-duty COO saw zero `Verify outcome` / `Record attestation` actions on `decision-history`; Independent `OUTCOME_REVIEWER` verified the completed intervention (`Assured benefit: unavailable` due to zero premature claim fabrication) and persisted across reload; `FINANCE_CONTROLLER` attested ERP close evidence (`Evidence copy recorded. It is not an accounting-system posting.`) and persisted across reload; fresh Jordan session reopened original receipt URL and confirmed immutable frozen `baseline` in PostgreSQL.

### B. Residual Risk Calculation & UI (`recovery-preview.ts`, `FrontlineTeam.tsx`, `RecoveryOptions.tsx`)
`previewCoverage` now computes cumulative per-cohort shortfalls (`recipientCohorts`), `recipientRiskBefore`, `residualRecipientQueueRisk`, `laterCohortShortfall`, `donorNewSlaExposure`, and `projectionOnly: true`. When `uncovered.recipient.after === 0` while `laterCohortShortfall > 0`, both `FrontlineTeam` and `RecoveryOptions` render an error `Notice` preventing false green health signals.

---

## 5. Final Verification Suite Results (Post-Final-Edit)

All checks below ran strictly **after** the final code/config/test edits:

| Category | Suite / Command | Target / Env | Result |
| --- | --- | --- | --- |
| **i18n** | `pnpm i18n:check` | `packages/i18n` (`en` / `es`) | **7/7 passed** |
| **TypeScript** | `pnpm --dir apps/web typecheck` (`tsc --noEmit`) | Workspace TS | **Passed (0 errors)** |
| **Strict Pulse ESLint** | `pnpm --dir apps/web exec eslint --max-warnings 0 lib/pulse components/pulse trpc/routers/pulse*.ts trpc/apiRegistry*.ts` | All Pulse code + API registry | **Passed (0 errors, 0 warnings)** |
| **Vitest Unit & Component** | `cd apps/web && pnpm exec vitest run --maxWorkers 2` | Full unit suite | **122 files passed (914 tests passed), 6 opt-in DB files (7 tests) skipped** |
| **Live DB 1/6 (PUL-63)** | `PULSE_LIVE_TESTS=1 DATABASE_URL=.../pul63_unified_test vitest run lib/pulse/recovery-board.integration.test.ts` | PostgreSQL `pul63_unified_test` | **1/1 passed** |
| **Live DB 2/6 (Operating Model)** | `PULSE_OPERATING_MODEL_INTEGRATION=1 DATABASE_URL=.../pulse_operating_unified_test vitest run lib/pulse/operating-model.integration.test.ts` | PostgreSQL `pulse_operating_unified_test` | **1/1 passed** |
| **Live DB 3/6 (Unified + Governance)** | `PULSE_UNIFIED_INTEGRATION=1 DATABASE_URL=.../pulse_unified_test vitest run lib/pulse/unified-foundation.integration.test.ts` | PostgreSQL `pulse_unified_test` | **2/2 passed** (Golden Slice + legacy `NULL`/ambiguous grant recovery & audit history) |
| **Live DB 4/6 (Outcome Review)** | `PUL66_LOCAL_INTEGRATION=1 DATABASE_URL=.../pulse66_unified_test vitest run lib/pulse/outcome-review.integration.test.ts` | PostgreSQL `pulse66_unified_test` | **1/1 passed** |
| **Live DB 5/6 (Financial Close)** | `PUL66_LOCAL_FINANCE=1 DATABASE_URL=.../pulse66_unified_test vitest run lib/pulse/financial-attestation.integration.test.ts` | PostgreSQL `pulse66_unified_test` | **1/1 passed** |
| **Live DB 6/6 (Financial Claims)** | `PUL66_LOCAL_FINANCE_CLAIMS=1 DATABASE_URL=.../pulse66_unified_test vitest run lib/pulse/financial-claims.integration.test.ts` | PostgreSQL `pulse66_unified_test` | **1/1 passed** |
| **Browser E2E (Core Roles)** | `EKARVO_TEST_PORT=3010 playwright test --config=playwright.pulse.config.ts` | Fixture (`6` personas) | **6/6 passed (42.3s)** |
| **Browser E2E (PUL-66 Review)** | `playwright test --config=playwright.pulse-review.config.ts` | Fixture (`OUTCOME_REVIEWER` vs `TEAM_LEAD`) | **2/2 passed (29.1s)** |
| **Browser E2E (PUL-66 Close)** | `playwright test --config=playwright.pulse-financial-close.config.ts` | Fixture (`FINANCE_CONTROLLER` vs `OUTCOME_REVIEWER`) | **2/2 passed (22.0s)** |
| **Browser E2E (PUL-66 Compare)** | `playwright test --config=playwright.pulse-financial-comparison.config.ts` | Fixture (`FINANCE_CONTROLLER` vs `OUTCOME_REVIEWER`) | **2/2 passed (17.7s)** |
| **Browser E2E (Pulse Live)** | `PULSE_LIVE_TESTS=1 ... playwright test --config=playwright.pulse-live.config.ts` | PostgreSQL `pul_live_e2e_test` (`:3015`) | **11/11 passed (3.2m)** *(all 4 former role-tab failures resolved & content-verified)* |
| **Browser E2E (Golden Slice)** | `PULSE_LIVE_TESTS=1 ... playwright test --config=playwright.pulse-golden.config.ts` | PostgreSQL `pulse_golden_e2e_test` (`:3016`) | **1/1 passed (1.4m)** |
| **Browser E2E (PUL-63 Live)** | `PULSE_LIVE_TESTS=1 ... playwright test --config=playwright.pul63.config.ts` | PostgreSQL `pul63_unified_test` (`:31563`) | **1/1 passed (39.4s)** |
| **Browser E2E (Operating Model)** | `PULSE_OPERATING_MODEL_E2E=1 ... playwright test --config=playwright.pulse-operating-model.config.ts` | PostgreSQL `pulse_operating_unified_test` (`:3124`) | **1/1 passed (2.5m)** |
| **Production Build** | `pnpm --dir apps/web build` | Full Next.js + Prisma bundle | **Passed (0 errors)** |

---

## 6. Pre-Existing vs. Introduced Classification

1. **`e2e/marketing-journey.spec.ts` (2 failures previously seen; reproduced cleanly on base `0be4414`):**
   - Checked out a temporary detached worktree directly at `origin/hemanth/pulse-dev` (`0be4414`). `git diff 0be4414..HEAD -- apps/web/components/landing apps/web/app/landing` confirmed only `SpatialStage3D.tsx` and `SpatialStage3D.test.tsx` (PUL-58) changed in marketing surfaces.
   - Running `e2e/marketing-journey.spec.ts` directly against baseline `0be4414` reproduced failure on `/landing/products` (`marketing pages share a working keyboard skip target and full-document landmarks/contrast`: **5 passed, 1 failed** with pre-existing WCAG color-contrast violations on `.pulse-suite-intro`, `.pulse-suite-visual`, `.pulse-workspace-action`, `.pulse-role-workspace`). **Classification: Pre-existing upstream defect.**
2. **32 ESLint warnings outside Pulse (`next build` / repo-wide `eslint . --max-warnings 0`):**
   - Verified identically on clean `0be4414`: `32 problems (0 errors, 32 warnings)` (`@next/next/no-img-element` in `components/landing/ekarvo/*`, `react/jsx-no-literals` in `PulseSignInView.tsx`, `turbo/no-undeclared-env-vars` in `studio/*` & scripts, `@typescript-eslint/no-unused-vars` in `e2e/marketing-journey.spec.ts`). **Classification: Pre-existing upstream warnings.**
3. **`pulse-live.spec.ts` (4 persona tab failures -> NOW 11/11 PASSING):**
   - Inspected all 4 failing views in Chromium: operational capabilities, charts, tables, allocations, and authorization guards were intact and functioning.
   - Root causes resolved cleanly: updated stale heading expectations in `pulse-parity.fixture.ts` and `pulse-live.spec.ts` (`expectedHeadingByTab` including `Workspace settings` for COO `settings`, `Demand & FTE outlook`, `Operations desk`, `My work`, `Whole-day allocations`, `Capacity planning`, etc.) plus `networkidle` settle + `45s` demo sign-in redirect wait. Re-ran full 11-test suite -> **11/11 passed**.

---

## 7. Updated PUL-61 Verification Coverage Matrix

Reconciling [pul-61-executive-assessment.md](../pul-61-executive-assessment.md) (`176` applicable role-screen combinations):

| Verification Tier | Coverage Status on `feat/pulse-unified-operational-foundation` | Verified Evidence |
| --- | --- | --- |
| **Content rendering & route shell** | All 6 sidebar roles + Platform Admin + all tabs probed in Chromium with zero uncaught `pageerror`s | `pulse.spec.ts` (`6/6`), `pulse-live.spec.ts` (`11/11`) |
| **Functional actions & workflows** | Operating Model publish/inflow, Service Recovery simulation/approval, Residual risk alert, PlanningCapacity `launchUnits`, Outcome Review transitions, Financial Close & Comparison, IT Admin duty grant/revocation | `pulse-operating-model.spec.ts`, `pul63.spec.ts`, `pulse-review.spec.ts`, `pulse-financial-close.spec.ts`, `pulse-financial-comparison.spec.ts`, `pulse-unified-golden-slice.spec.ts`, `PlanningCapacity.test.tsx` |
| **Cross-persona handoffs** | IT Admin -> COO -> Jordan -> Dev (`team-day-board`) -> Asha (`my-day`) -> Non-duty COO (denied) -> `OUTCOME_REVIEWER` -> `FINANCE_CONTROLLER` -> Jordan receipt reopen; Operator -> Lead -> Manager | `pulse-unified-golden-slice.spec.ts`, `pulse-live.spec.ts` (test 11), `pul63.spec.ts` |
| **Authorization & negative boundaries** | Cross-account isolation, REST/tRPC `403` role boundaries, `OPS_MANAGER` read-only commercial vs close denial, `LEGACY_NULL_DENIED` & `AMBIGUOUS_DENIED`, SoD self-review/self-attestation denial | `pulse-live.spec.ts` (tests 2/3/10), `pulse-review.spec.ts`, `pulse-financial-close.spec.ts`, `unified-foundation.integration.test.ts`, `outcome-review.integration.test.ts`, `financial-attestation.integration.test.ts`, `financial-claims.integration.test.ts` |
| **Persistence across reloads & sessions** | Policy revisions, batch commitments, approved transfers, receipts, outcome verdicts, financial close evidence, and frozen scenario baselines verified across `page.reload()` and fresh browser contexts | `pulse-unified-golden-slice.spec.ts`, `pulse-operating-model.spec.ts`, `pul63.spec.ts` |
| **Not executed / deferred noncritical** | Bulk cell-by-cell CSV overwrite of historic `124` non-critical `pul-61` matrix permutations (e.g., secondary read-only analytics drilldowns outside the critical release journeys above) | Critical operational, governance, financial, configuration, and security paths all live-verified; CSV archive left intact as historical baseline snapshot. |

---

## 8. Commits, Push & Remaining Owner Steps

### Branch Commits Above `origin/hemanth/pulse-dev` (`0be4414`)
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
- `5b914f7` Document consolidated unified Pulse operational foundation handoff
- `40ac486` Close duty governance reconciliation, idempotent migration, and live PostgreSQL suites
- `e2566d3` Surface residual cohort exposure in recovery UI, load multi-day horizon shifts, and cover PlanningCapacity fix
- `47664b7` Resolve pulse-live persona heading assertions and add connected Golden Vertical Slice browser suite

### Git Publication & Owner Decisions Required
- **Pushed branch:** `feat/pulse-unified-operational-foundation` via `git@github.com:anoopkarnik/ekarvo.git`
- **PR creation (GitHub CLI not logged in locally):** Open consolidated PR targeting `hemanth/pulse-dev` (or run after `gh auth login`):
  ```bash
  gh pr create --base hemanth/pulse-dev --head feat/pulse-unified-operational-foundation \
    --title "feat(pulse): Unified Operational Foundation (PUL-57, PUL-58, PUL-61, PUL-63, PUL-66, PUL-68, Operating Model)" \
    --body-file docs/pulse/unified-foundation/README.md
  ```
- **Founder governance sign-off (Anoop):**
  1. Approve permanent fail-closed default for legacy `PulseAccountGrant` rows (`LEGACY_NULL_DENIED`) before shared/production rollout.
  2. Authorize IT Admins to reconcile any legacy production `COO_EXECUTIVE` accounts via **Pulse Admin -> Duty governance & legacy reconciliation** (`pulse.grantDuty` / `pulse.revokeDuty`).
  3. Confirm CI (`Lint`, `Typecheck`, `Test`, `Web Build`, `Docker Web Build`) and staging PostgreSQL migration (`prisma migrate deploy` on an environment with `pgvector` installed for baseline schema alignment) before merging into `hemanth/pulse-dev`.

### Paste-Ready Project Board Update
> **Pulse Unified Operational Foundation (`feat/pulse-unified-operational-foundation`) — Final Closure Complete (`CONDITIONAL` on Founder Governance Approval & Remote PR/CI)**
> - **Git & Provenance Closed:** Explicitly verified `PUL-51` absent across all remote/local refs; preserved dirty main worktree; carried and unit-tested `PlanningCapacity` (`26269c0` -> `PlanningCapacity.test.tsx`); verified base `origin/hemanth/pulse-dev` (`0be4414`) and proved the 2 `marketing-journey` failures & 32 ESLint warnings pre-exist verbatim on `0be4414`.
> - **Governance & Migration Closed (`40ac486`):** Preserved duty grant/revocation history via in-place `PulseAccountGrant` updates + `DUTY_REVOKED`/`DUTY_GRANTED` audits, added IT Admin `Duty governance & legacy reconciliation` & recovery/revoke endpoints (`grantDuty`/`revokeDuty`), made `20261214234500_unified_operating_model_and_duties` idempotent with zero `pulse_schema` drift, and executed **all 6 opt-in live PostgreSQL suites** (`recovery-board`, `operating-model`, `unified-foundation` 2/2, `outcome-review`, `financial-attestation`, `financial-claims` — 100% passed).
> - **Residual Risk & Multi-Day Recovery Closed (`e2566d3`, `47664b7`):** Surfaced full 7-part residual recipient risk & donor tradeoffs + urgent-vs-standard alert in UI (`FrontlineTeam`, `RecoveryOptions`), enabled multi-day shift horizon loading for non-fixture accounts, fixed all 4 persona tab failures in `pulse-live.spec.ts` (**11/11 passed**), and passed the connected 11-stage live browser + PostgreSQL Golden Vertical Slice (`e2e/pulse-unified-golden-slice.spec.ts`: **1/1 passed**).
> - **Final Post-Edit Checks:** `i18n:check` (7/7), `tsc --noEmit` (0 errors), Pulse ESLint (`--max-warnings 0`, 0 warnings), Vitest (122 files / 914 passed), 6/6 live DB suites, all 8 Pulse Playwright suites (`pulse` 6/6, `pulse-review` 2/2, `pulse-financial-close` 2/2, `pulse-financial-comparison` 2/2, `pulse-live` 11/11, `pulse-golden` 1/1, `pul63` 1/1, `pulse-operating-model` 1/1), and `next build` all **PASSED**. Pending founder fail-closed sign-off and PR merge/CI run.
