# Pulse operating model configuration

## Integration baseline

The isolated implementation starts at `origin/hemanth/pulse-dev` (`5ca9fb4`) in `anoopkarnik/ekarvo`. PUL-63 (`c9076d0`) and PUL-66 (`6d71cbc`) are separate remote branch tips. A trial merge surfaced overlaps with PUL-63 in `PulseWorkspace.tsx` and `navigation.test.ts`. The PUL-66 trial merge tree had no textual conflicts. The named PUL-68 branch, original DEP-01–05 report and Anoop's environment file were unavailable in the selected attachments and repository refs. The five risk areas below were checked independently. Their original identifiers and wording remain unconfirmed.

| Area | Verified baseline | This branch |
| --- | --- | --- |
| Queue standards | `PulseWorkType` persists queue identity, archetype string, standard minutes, skill and legacy SLA hours. Planning omitted archetype from scope results and rendered the required skill as the archetype. The prototype inventory is a fixture-backed library. | Planning projects the persisted archetype. Leadership can publish commitment defaults against existing archetype identifiers, queues and engagements. Other archetype standards still belong to their existing source. |
| Commitments and calendars | Frontline `createWork` used elapsed queue SLA hours or 17:00 in the BPO timezone for an explicit calendar date. Service Commitments tracks observed/projected service outcomes with a fixed offset in its reporting-day validation. Planning spreads approved launch quantities over five weekdays. | Prospectively versioned deadline defaults and immutable batch commitment snapshots. Business-time and timezone/overnight conversion helpers are tested. Durable service calendars, recurring cutoffs and existing planning-calendar integration are pending. |
| Inflow and reconciliation | Approved `PulseLaunch` rows feed forecast and capacity projections. Frontline `INTAKE` is a reviewed receipt used for close and attestation. Frontline `WORK` is the dispatch lifecycle and produces `WORK_ITEM` evidence. There is no common occurrence or parent-batch key. | Operations Leads register dispatchable actual batches through the same WORK writer. The calculation accepts approved occurrences, receipts, and linked items. The live preview currently consumes registered batch rows only. |
| Workforce and capacity | Recovery projects a 09:00–17:00, 480-minute board. Qualification evidence carries skill and validity. Standard processing time exists, while detailed proficiency, productivity, protected QA and scheduled activity are incomplete. | Capacity allocation supports named published assignments across queues, qualified time, union of absences, and rate provenance. The live adapter uses current scoped persisted assignments plus available timed exceptions, certification records and the queue standard. It sources no demo fixture velocities or implicit shifts. |
| Review integrity | `PulseScenario` tracks a calculation version and baseline/result JSON. PUL-63 adds recovery receipts, and PUL-66 adds reviewer duties and outcome evidence checks on separate branches. | A read-only capacity preview detects source changes through a server recomputation. Operating policy writes and batch snapshots have their own audit provenance. Existing intervention, receipt and outcome storage is untouched. Scenario capture and validation at an intervention commit remain integration work. |

Source paths include `packages/database/prisma/{pulse,pulse-frontline,pulse-planning}.prisma`, `apps/web/lib/pulse/{planning-capacity,planning-scope,planning-model,planning-forecast,planning-launches,planning-dates,service-commitments,recovery-board,recovery-preview,schemas,imports,metrics,workflows}.ts`, `apps/web/lib/pulse/frontline/{commands,queries}.ts`, and `apps/web/trpc/routers/pulseProcedures.ts`. `PulseAdmin` serves IT administration. The new page uses the account role menu and the Operations Desk entry point.

## Model and ownership

```mermaid
erDiagram
    ClientAccount ||--o{ PulseOperatingPolicyVersion : owns
    ClientAccount ||--o{ PulseWorkType : owns
    ClientAccount ||--o{ PulseFrontlineEntry : owns
    ClientAccount ||--o{ PulseLaunch : plans
    ClientAccount ||--o{ PulseScenario : snapshots
    PulseWorkType ||--o{ PulseFrontlineEntry : scopes
    PulseFrontlineEntry ||--o| WORK_ITEM : produces
    PulseFrontlineEntry }o--o| PulseOperatingPolicyVersion : records_version
    PulseScenario ||--o| PulseIntervention : proposes
    ClientAccount ||--o{ PulseAuditEvent : audits
```

The archetype key stays the existing account-local `PulseWorkType.archetype` identifier. Batch policy and resolved deadline live in the WORK details with a nullable `dueAt` projection. A historical known `dueAt` is evidence of a deadline. Policy provenance requires a recorded version. Published schedule and qualification records continue to use existing entities.

## Configuration catalogue

| Configuration | Scope and effective clock | Governance | Support |
| --- | --- | --- | --- |
| Elapsed TAT and explicit no deadline | Engagement, existing archetype or queue. An immutable revision starts now or at a future UTC instant. | Account-wide COO grant with a scoped queue as context. | API and UI |
| Batch exception | Actual arrival on an authorized queue and team. Elapsed TAT or absolute deadline. | Operations Lead. Requires a rationale and an idempotency key. | API and UI |
| Deadline and provenance | Work order stores its resolved state, source, selected policy version, effective date, required skill and exception status. | Transactional write alongside WORK_ITEM evidence and audit receipt. | API and UI |
| Work units, proficiency, qualification and productivity standards | Workforce and queue relationships. | Role and source ownership require approval. | Existing queue standard and certification read, and richer calculation input types |
| Service calendars and workforce schedules | Independent relations. | Contract and scheduling governance remain separate. | Business-calendar calculator and existing published shift/leave read |

| Precedence | Deadline policy | Required skill and other standards |
| --- | --- | --- |
| Batch exception | Establishes a deadline when none is configured or tightens the inherited deadline. Relaxation or removal of an established deadline is rejected. | Existing queue skill is resolved independently. |
| Queue default | Highest scope for an account-authorized, effective default. | Queue keeps its stored standard fields. |
| Archetype and engagement defaults | Most recent effective row at each scope. The archetype precedes the engagement. | Related standards require their own effective-dated records. |
| Legacy queue standard | Persisted positive `slaHours` becomes elapsed hours from recorded arrival. Unusable values are unresolved. Historical explicit-date creation retains the legacy rule until a configured revision applies. | Existing qualification and processing values keep their original source. |

A deadline snapshot is fixed when work is recorded. New arrivals resolve the policy effective at their arrival. Schedules use server time or a validated UTC offset. This slice publishes prospective defaults. Modification of an established obligation remains approval-gated.

## Calculation and API contracts

Elapsed minutes and hours are duration-based and an elapsed day is 24 hours. The business-calendar helper accrues actual minutes in configured local-day windows. A business day requires an explicit nominal minute count. Overnight windows carry to the next local date. Spring gaps contribute no nonexistent minutes and fall-back repeats contribute both sets of actual minutes. Calendar closures remove service windows independently of any worker's schedule.

Demand normalization accepts one record per approved launch occurrence. Actual receipts consume the matching occurrence by identity and quantity. Linked items partition the original batch volume. Completed and cancelled volume reduces remaining demand at the same unit of measure, with inconsistencies reported. Undated work remains load without an SLA cutoff. Unresolved deadlines produce data-quality issues. The forecast and dispatch metrics still need shared occurrence and item foreign keys. Legacy WORK_ITEM evidence continues to represent the original record count.

Qualified capacity allocates elapsed production time from named queue assignments. It subtracts overlapping absences once, withholds conflicting queue assignments, checks qualifications and work arrival time, and processes available work by earliest deadline and then priority. Rate choice is effective-dated and matches queue, work unit and subtype. Explicit worker-specific rates precede queue rates, with measured, planned and standard provenance. The live adapter uses the inverse of the stored queue processing standard as its sole planning rate. Deadline summaries are disjoint cohorts. Risk is unresolved beyond the preview horizon, and task allocation is a deterministic projection with divisible work units.

| tRPC under `pulse.operatingModel` | Contract |
| --- | --- |
| `read` | Scoped queue and delivery teams, capabilities, effective policy and provenance, revision history, registered batches and immutable deadline summaries |
| `savePolicy` | Account-level leadership, scoped version append, required reason, audited effective old and new values |
| `registerBatch` | Operations Lead, allowed delivery team, actual arrival, integer units and priority, optional deadline exception. Reuses dispatch and raw evidence writers. |
| `previewCapacity` | Selected visible queue, UTC range of at most 14 days, scoped live workload and named schedule, deterministic output and fingerprint |
| `validateCapacity` | Re-reads the same actor/account scope and compares a fresh fingerprint. This is the read boundary for a future transaction-bound approval check. |

## Database rehearsal and review

Prisma validation and generation use the full checked-in schema. A Prisma-generated diff creates one enum, one table, its unique effective-date index and a scoped account foreign key. The diff consists entirely of additions. The exact additive diff applied against a disposable PostgreSQL baseline, rolled back inside a transaction, and reapplied successfully. The local PostgreSQL 15 test databases omit the unrelated AI embedding column because this installation lacks its pgvector extension. The Prisma model and the generated Pulse diff retain the real schema. The normal migration file and integration deployment require the repository owner's migration workflow.

Before production integration, Anoop or the owning team should confirm who may release customer deadlines, how to bind an approved launch occurrence and an imported work item to a receipt, which records can establish planned and measured productivity and protected QA, and what data the PUL-63/PUL-66 compatible scenario snapshot must retain. Historical commitments with a due date and no recorded policy version remain explicitly unattributed. Historical records without a date or policy remain unresolved.

## Acceptance evidence

A PASS covers the stated criterion only where the cited execution level exercised it. BLOCKED records the missing product adapter or verification. Calculator fixtures and live workflow checks are identified separately in the evidence column.

| Criterion | Status | Evidence or remaining dependency |
| --- | --- | --- |
| AC-01 | PASS | Pure precedence tests and persisted archetype policy resolution in PostgreSQL |
| AC-02 | PASS | Queue override preserves the independently resolved skill in the policy fixture |
| AC-03 | PASS | PostgreSQL work-order write resolves a four-day commitment for 500 units against seven days |
| AC-04 | PASS | PostgreSQL registers a deadline-bearing batch with an explicit no-deadline policy |
| AC-05 | PASS | PostgreSQL keeps the earlier bound deadline while registering a second batch after a policy revision |
| AC-06 | PASS | Normalized 500-unit batch with 100 explicitly linked units remains 500 in the calculation contract |
| AC-07 | PASS | Persisted work commitment survives a prospective seven-to-five-day policy version |
| AC-08 | BLOCKED | Governance and impact-preview commit for changing an existing obligation |
| AC-09 | BLOCKED | Reconciliation fixture passes. Live approved launches lack the receipt occurrence identity. |
| AC-10 | PASS | Normalized partial completion and cancellation volumes in the demand calculation fixture |
| AC-11 | PASS | Business-time calculator with explicit windows, holidays, closures and nominal day minutes |
| AC-12 | BLOCKED | Production policy assignment to distinct service and workforce calendars |
| AC-13 | PASS | Overnight DST/time-zone calendar tests and capacity with explicit-offset overnight shifts |
| AC-14 | PASS | Qualification filtering fixtures and PostgreSQL published schedule with approved leave |
| AC-15 | PASS | Rate selection and queue/subtype-specific rates in the capacity contract |
| AC-16 | PASS | Overlapping unavailable intervals deducted once in capacity fixtures |
| AC-17 | PASS | Separate explicitly undated and unresolved states in deadline/demand/capacity tests |
| AC-18 | PASS | Capacity fixture prevents processing before the work's arrival |
| AC-19 | PASS | Deterministic multiple cutoff cohorts, capacity accounting and forecast projected allocations in unit tests |
| AC-20 | PASS | PostgreSQL verifies policy and batch invalidation. The Meridian browser preview becomes stale after a future policy publication. |
| AC-21 | BLOCKED | PUL-63/PUL-66 integration proving historical intervention preservation end to end |
| AC-22 | PASS | Separate PostgreSQL reads retrieve persisted revisions and committed batch history |
| AC-23 | PASS | PostgreSQL rejects unauthorized configuration, registration, cross-account reads and deadline relaxation |
| AC-24 | BLOCKED | Joint Planning, Operations and Outcome Reviewer journey on a common integration base |
| AC-25 | BLOCKED | Remaining calendar, scheduling, qualification and productivity configuration screens |

## Verification commands

- `pnpm --dir apps/web typecheck` and targeted ESLint with zero warnings.
- `pnpm i18n:check` for English and Spanish message parity.
- `pnpm --dir packages/database exec prisma validate --schema prisma` for the complete source schema.
- `pnpm --dir apps/web exec vitest run --maxWorkers 2` for the web suite. The baseline Doctor suite fails at import because the published integration branch lacks `scripts/doctor.mjs`. The final regression run executed 797 passing tests and skipped the opt-in database test.
- `PULSE_OPERATING_MODEL_INTEGRATION=1 pnpm --dir apps/web exec vitest run lib/pulse/operating-model.integration.test.ts` with a disposable, seeded local `pulse_operating_` PostgreSQL database. This test verifies concurrent request replay, queue ownership, cross-account rejection, immutable commitments, cutoff units, approved leave, and invalidation after policy and demand changes.
- `PULSE_OPERATING_MODEL_E2E=1 pnpm --dir apps/web exec playwright test --config playwright.pulse-operating-model.config.ts` against the local preview on port 3124. The test uses real Meridian accounts and saves screenshots and a trace to the configured Playwright output directory.
