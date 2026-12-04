# Pulse prototype parity checklist — 2026-12-04

Reference: prototype at `http://localhost:4173` (source `~/Downloads/Pulse/Pulse/src`). The running prototype persists demo edits, so comparisons use a clean copy (fresh state, board switched to the archived **2026-11-09** date, browser clock frozen at 2026-11-09 12:00 IST) to match the repo seed's operating day.
Method: Playwright extraction of headings, tables (columns + row counts), selects, inputs, buttons and charts for every sidebar tab of every role, diffed against `/pulse?page=…` signed in as the seeded demo users.

Sidebar tabs: all 40 tab ids exist in the repo for the four roles, in the same rendered order (the prototype config lists Enterprise dataset second but renders it last; the repo matches the rendered order).

Legend: `[ ]` open · `[x]` ported and verified against the prototype.

## How synthetic study data is reproduced

The prototype computes several views from deterministic generators (`workforce.js`, `ops-command.js`, `queues.js`). `packages/database/src/pulsePrototypeViews.snapshot.mjs` runs those exported functions against the baseline scene and writes `pulsePrototypeViews.json` (served via `@workspace/database/pulse-prototype-views` and `apps/web/lib/pulse/prototype-views.ts`). Live repo records (capacity plans, open work, QA audits) are overlaid on the snapshot. Regenerate with:

```bash
node packages/database/src/pulsePrototypeViews.snapshot.mjs ~/Downloads/Pulse/Pulse > packages/database/src/pulsePrototypeViews.json
```

## Shared components (fix once, several pages)

- [x] Demo data: scene `board.absence` (Mira Sen, approved leave all day 2026-11-09) is now a schedule-origin LEAVE entry; it displaces shift time but is not listed as a request (prototype shows 0 requests)
- [x] Page header pass: prototype eyebrow + H1 + subtitle for planning, frontline and recovery pages (`components/pulse/PageHeader.tsx`, `pulse.pageHeaders`); studio pages (command center, decision lab, action center, quality, redesign, data foundation) carry their own

- [x] Leave: request type (Time off / Unexpected absence), request-for person, operating date (Mon–Fri), status list, **4-week approved leave calendar table** (week starting / approved hours / people / coverage) — leave-availability, team-requests, my-requests, operations-desk
- [x] Work & coaching: per-queue **Create tracked batch** form (units, due date, priority, tracking mode, case IDs, reason) — work-coaching (Ops, TL)
- [x] Audit-based training (QA learning): "Draft lessons from findings" — qa-desk, quality-coaching, my-development
- [x] Onboarding: lifecycle table (stage select, blocker, clearance checkbox, Save ONB-n), potential supply by start week, batch upload + CSV template, add candidate — onboarding-tracker (Ops, TL). Ops launch register ("Upcoming work and launches") shown under the tracker for Operations Leads
- [x] Skills & development: archetype readiness tables, renewal-due operators, capability dimensions, skills roster with search + skill filter, cross-training simulation (learner, supervised time, approve/reject) — capability-radar, skills-readiness
- [x] Human–AI work redesign: candidate step table, queue/task selects, pilot inputs, weekly estimate table, approve/reject — work-redesign (COO, Ops)
- [x] Decision history: action center, intervention receipts, executive decisions & receipts, decision outcome ledger — decision-history (COO, Ops)
- [x] Enterprise dataset: RCM phase / shift window / senior supervisor filters, Export 100 operators CSV
- [x] Forecast & FTE: named staffing intervals now include the connected board (16 h; Asha, Dev); missing strings added (fixes the 9 pre-existing type errors)

## Leadership

- [x] Portfolio (command center): decision priorities + briefing, filter bar (scope, historical period, horizon, granularity, benchmark, export CSV, reset), KPI strip (YTD margin 31.79% +3.54 pts, peak 269.1 FTE W+16, 2/3 accounts $843,814, $74,500 / 6.66%, readiness 3/3), forward chart with week pills, envelope inputs and selected-week diagnostic, 52-week history and cohort trace tabs, heatmap with severity / sort / group, expandable queues and cell diagnostic, contribution bridge + billing mix, decision inbox (all/open/approved) and studio over the studied presets (policy check, donor relief, 16-week outcome, demand/capacity bridge, account and portfolio economics, approve / defer / reject recorded), decision-loop strip — engine output snapshotted per filter (`leadership` in `pulsePrototypeViews.json`, `lib/pulse/leadership.ts`)
- [x] Pipeline & starts: start calendar, commitment window, staffing routes, hours bridge, staggered onboarding, **forecast with the proposed launch** (6,865 → 7,165 demand, 631 → 523 uncovered, $28,202 → $30,446 contribution), four-week intake outlook at the destination standard rate, **upcoming work and launches** register with weekly onboarding capacity (20 rows, `lib/pulse/launch-register.ts`, dated closure applied)
- [x] Contract & margin: close-based KPIs (invoice $110,000 / cost entries $70,000 / 36.36% / 1 of 20 days), contract & invoice bridge with variance, FTE reconciliation, dated time & cost source rows with total, concession panel (max $21,666.66 at 25%), gainshare inputs, three-method comparator with terms, productivity sensitivity, margin curve with floor crossing (≈60.06 u/FTE-day), shared leadership time & cost (`lib/pulse/shared-leadership.ts`), shared delivery record (COO now reads the account board read-only for this page)
- [x] Portfolio economics: proposal summary, weekly model table (baseline / proposal / downside), client margin after concession, maximum concession truncated to the cent, queue-level funding bridge (49 queues, residual $0, `lib/pulse/portfolio-funding.ts`), reconciled weekly model with YTD portfolio margin (31.8%) from the fixture history
- [x] Quality & coverage: sampling plan table, rework impact, defect recurrence filters, compare corrective action (owner, intervention, approve)
- [x] Decision lab: Meridian claims operations scenario, baseline vs scenario, compare illustrative options table, saved comparisons, inputs
- [x] Data foundation: observed effort by account with observation-period filter (Meridian 48 / 45.9 / 38.28 / 1,836 h / 84 h), source evidence with person filter (60-row trail), posted invoice & cost scope, reconciliation gaps — from the fixture `referenceFoundation` (`lib/pulse/foundation.ts`); missing `dataSource` label fixed
- [x] Workspace settings: account reference card (practice, 95% target, 9.90 u/h, 100 people / 45 queues, 31,730 units), demo scenes with descriptions, dataset preset & reset with active dataset line, planning spreadsheet import (example CSV, parse, current vs proposed), dataset exports

## Operations Lead

- [x] Operations desk: weekly planning, open challenges, decision consequences, role references, intraday coverage headline, availability, pod/week/phase filters, queue tables, shared delivery record
- [x] Capacity planning: dated staffing assumption form, pod coverage & multi-queue status table, connected shift, potential supply by start week
- [x] Whole-day allocations: split/reallocate block form, allocation matrix, schedule table
- [x] Work queues: service targets form, enterprise delivery queues table, queue evidence & shift handoff
- [x] Team performance: performance explorer (pod attainment, skill adjustments, operator directory, raw/adjusted output, paid time, work mix, supervision)
- [x] Quality & coaching: investigation, enterprise batch review evidence, closed-week analysis
- [x] Recovery options: coverage options (only the page header differs; see header pass)

## Senior Operator

- [x] Team day board: intraday coverage decision (candidates, move start/end, minimum donor coverage, approve transfer), quick links
- [x] Queue assignments: queue table (active batches, assigned blocks, net accepted, awaiting QA)
- [x] QA desk: audit form (practitioner, outcome, queue, defect reason, severity, cases, batch ref, rubric, review start/end), recorded reviews & reviewer effort
- [x] Forecast review: challenge form (queue, week, revised volume, rationale), requirement table

## Operator

- [x] My day: schedule table, recent days table, record received work, quick actions
- [x] My quality: review history, "what the records support" table
- [x] My development: learning objectives, demonstrated experience, next conversation agenda, assigned learning

## Deliberate differences (need a product decision)

- Senior Operator scope: the repo limits a Senior Operator to assigned teams (25 operators / 25 queues for Dev Kapoor); the prototype lets Dev audit and view all 100 operators / 45 queues. Widening it changes the access model.
- Launch propagation: the prototype approves a launch and then propagates signed demand to a chosen destination queue as a second step. The repo's "Approve and propagate signed demand" does both in one decision on the launch's queue (Appeals review for Meridian); the intake outlook is a preview of what that approval writes. The register's write forms (pursuits, signed scope lines, readiness tasks, calendar rules, moving a joining date) are not ported — the demo baseline has none recorded, so the read-only register matches.
- Data foundation scope: the prototype's foundation spans six legacy accounts (adds Atlas, Beacon, Summit); the repo shows the demo accounts the viewer can open (3), so portfolio totals cover those three.
- Planning spreadsheet: the CSV is parsed and compared with the current planned leave % and defect rate, but not applied — the repo has no persisted account-level leave/defect assumption feeding its forecast. "Open native planning" goes to Forecast & FTE.
- Demo scenes: the repo starts a scene from a select + "Start demo scene" button instead of one button per scene; the scene descriptions are shown below.
- Portfolio studio: the prototype re-runs its forward engine for any lever values. The repo shows the exact simulated results for each decision's studied presets ("Load 1–4") and records approve / defer / reject; free-form lever edits, "Recalculate impact" and re-forecasting the snapshot after approval are not available. The contract-aware alternatives study (JSON scenario, 8-facet briefing) and "Custom date range" are not ported. The prototype engine itself fails for 26/52-week monthly views, so those combinations show as unavailable.
- Header back link: the prototype's "← Back to portfolio" breadcrumb is replaced by the repo's header account selector ("All accounts").
- QA disputes: the prototype lets operators dispute findings and seniors adjudicate. The repo has no dispute record yet, so "Open QA disputes" stays 0.

## Verification (2026-12-04)

- Full extraction of all 40 tabs for the four roles against the clean prototype copy; remaining diff lines are the deliberate differences above or extractor artifacts (prototype row headers `<th scope="row">`, upper-case CSS headers, collapsed `<details>` content, links counted as buttons).
- `pnpm --dir apps/web typecheck` clean; Pulse unit tests pass (`lib/pulse`); `pnpm i18n:check` passes. `tests/doctor.test.ts` fails because `scripts/doctor.mjs` is not in this repository (pre-existing).
- No database migration is needed: new records reuse `PulseFrontlineEntry` kinds (`SIMULATION` with `program: "executive"`).
