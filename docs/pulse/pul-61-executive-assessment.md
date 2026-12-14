# PUL-61 Stage A assessment

Audited Ekarvo integration commit `0be4414b3f0c043b13a48dd840519959f6601c6f` on `feat/pul-61-stage-a-route-inventory-every-role-scree` (branched from `origin/hemanth/pulse-dev`). The December 5 execution plan (`docs/pulse/2026-12-05-sol-execution-plan.md`) is the intended behavior baseline. PUL-63 (`c9076d0`) is included in `0be4414`. Intervening or parallel unmerged branches at closure are `origin/fix/pul-57-decision-history-opens-a-page-titled-act` (`ee34d47`), `origin/fix/pul-58-3d-stage-can-render-blank-if-the-three-j` (`677a3d4`), `origin/feat/pul-66-outcome-reviewer-journey-observation-que` (`6d71cbc`), and `origin/feat/pulse-operating-model-configuration` (`f82ebe3`). A standalone PUL-68 branch remains absent from fetched refs.

Pulse combines a Next.js workspace with tRPC services and account-scoped Prisma data. Leadership evaluates account delivery and margin. Operations Leads plan recovery and manage staffing. Senior Operators coordinate assigned teams and QA. Operators execute assigned work and record intake. BPO IT manages organization setup and ingestion, and platform administrators provision workspaces. **Finance Controller** and **Outcome Reviewer** are missing persisted account-scoped duty assignments (`PULSE_DUTIES` helpers exist in `policy.ts`, while `PulseAccountGrant`, `PulseInvitationGrant`, `getBpoAccess`, and `writeGrants` lack duty storage/projection at `0be4414`).

## Closure findings and cross-session verification

1. **Cross-session persistence verified on isolated `pulse_pul61_audit` (`http://localhost:3161`, C-01–C-06):**
   - Unapproved recovery previews (`recovery-options`, `capacity-planning`) and intake drafts (`my-day--intake-receipts`) stayed isolated and did not appear as committed changes across refresh or separate sessions.
   - Jordan’s `approveTransfer` persisted across page reload, reopened via `?receipt=...`, and surfaced in separate authorized Dev (`team-day-board`) and Asha (`my-day`) sessions while remaining strictly bounded by operating date (`2026-11-09` vs `2026-11-10`) and account (`meridian` vs `sterling`).
   - Asha’s submitted intake (`recordIntake`) propagated to Dev’s `Pending intake receipts` and persisted as `Approved` after Dev’s `approveIntake` and reload.
   - Jordan’s weekly capacity assumption (`saveCapacity`) persisted across reload and appeared in Dev’s `forecast-review`.
   - Leadership’s Decision Lab simulation approval (`recordSimulation`) persisted to `decision-history` (`Intervention receipts & decision log`).
2. **Confirmed blockers & defects at `0be4414`:**
   - **PUL-57 (`F-001`, S4 — Standalone UI terminology defect):** `decision-history` still renders `"Action center"` as its `<h1>` at `0be4414` (`C-06`); fix is ready on `fix/pul-57-decision-history-opens-a-page-titled-act` (`ee34d47`) with no schema or authorization dependency.
   - **PUL-66 / Governance (`F-002`, `F-005`, S2 — Functional & governance dependencies):** Unlike `PUL-57`'s isolated label mismatch, `PUL-66` introduces structural governance and assurance dependencies absent from `0be4414` (`C-06`): persisted `FINANCE_CONTROLLER` / `OUTCOME_REVIEWER` duty assignments, separation-of-duties enforcement, standalone `OutcomeReviewQueue`, return-for-evidence transitions, `PulseFinancialClose`, and `PulseFinancialClaim` (staged on `feat/pul-66-outcome-reviewer-journey-observation-que` at `6d71cbc`).
   - **PUL-63 verification boundary & Operating Model / PUL-68 (`F-003`, `F-004`, S2):** `PUL-63` (`approveTransfer` + dated recovery receipt) retains verified status (`L4`) **only within the tested fixed `09:00–17:00` (480-minute) single-day recovery-grid and seeded Meridian assumptions (`C-01`–`C-03`)**. Fixed `17:00` / queue-`slaHours` deadline fallbacks also remain in `0be4414`. Flexible shifts, overnight/multi-day schedules, dynamic commitments, and effective-dated policy/calendar scenarios (`Operating Model Configuration @ f82ebe3` / `PUL-68`) remain unverified and require subsequent regression testing after integration.
   - **Residual unverified paths (`F-006`, `F-007`):** Post-window `pulse.transition` (`VERIFIED`), leave/shift overlap write conflicts, negative REST import/export tenant browser probes, explicit non-default `Operations desk → Capacity planning` queue/date handoffs, empty tenants, and full mobile/keyboard accessibility sweeps remain `NOT VERIFIED` at runtime.

## Recommended implementation sequence and Anoop’s approval items

1. **Integrate PUL-57 (`ee34d47`) and PUL-58 (`677a3d4`):** Low-risk bug fixes; PUL-57 resolves `F-001` (`Decision history` terminology alignment), and PUL-58 resolves `F-009` (`SpatialStage3D` WebGL probe/fallback in sibling website scope).
2. **Approve governance & duty persistence architecture before integrating PUL-66 (`6d71cbc`):** Anoop’s architectural approval is required on:
   - **Duty persistence model:** Proposed nullable `duties Json?` on `PulseAccountGrant`/`PulseInvitationGrant` (staged in `feat/pul-66`, subject to architectural approval) versus the alternative of **normalized account-scoped duty assignments** (relational duty table keyed by grant + duty) paired with **transaction-level separation-of-duties** checks inside `serial()` transactions.
   - **Pre-migration grant fallback & `OPS_MANAGER` financial scope:** Whether pre-migration grants (`duties = NULL`) fail closed (`[]`) or retain legacy `COO_EXECUTIVE` fallback, and whether `OPS_MANAGER` retains read-only commercial/margin visibility (`hasFinancials`) while close attestation (`FINANCE_CONTROLLER`) and outcome verification (`OUTCOME_REVIEWER`) remain mutually exclusive `COO_EXECUTIVE` duties.
3. **Evaluate and integrate Operating Model Configuration (`f82ebe3`) before PUL-68:** Confirm effective-dated queue calendars, flexible shift boundaries, and dynamic commitment/deadline-cohort rules, followed by dedicated regression testing beyond the fixed 480-minute day.
4. **Close remaining runtime test gaps (`F-006`, `F-007`):** Add regression coverage for post-window `VERIFIED` outcomes, leave/shift overlap conflicts, REST 403 tenant boundaries, empty licensed tenants, and parameterized deep links.

The inventory and browser coverage counts below measure discovery and verification breadth, **not** weighted product readiness.

## Coverage and acceptance

The baseline contains 77 surface IDs and 10 identities or duties (`770` unique `PUL61/<ROLE>/<SCREEN>` rows). The `176` applicable combinations consist of `33` full and `143` conditional entries; the non-applicable/denied/unimplemented subset (`594` rows) comprises `424` denied, `166` not applicable, and `4` specified absent duty combinations. The technical register contains `267` rows across all 77 surface IDs, including 12 prioritized action-level rows tracing component, procedure/action, validation, authorization, domain service, persistence, and downstream workflow.

In [pul-61-role-screen-inventory.csv](pul-61-role-screen-inventory.csv), browser coverage is reported across both denominators separately:
- **All 770 role–screen combinations:** `57` of `770` (`7.4%`) have recorded browser observations (`51` `Render observed`, `1` `Shell only` on `/sign-up`, `5` `Observed fallback` / redirect on denied probes), and `713` (`92.6%`) remain `NOT VERIFIED` (`589` non-applicable/denied/unimplemented + `124` unprobed applicable rows).
- **Subset of 176 applicable combinations:** `52` of `176` (`29.5%`) have browser entry observations (`51` `Render observed` + `1` `Shell only`), and `124` of `176` (`70.5%`) remain `NOT VERIFIED` in the browser. ([pul-61-evidence-register.md](pul-61-evidence-register.md) additionally logs the `#workflow-example` anchor observation and `8` cross-session probes `C-01`–`C-08`.)
- **Maturity breakdown (`180` inside denominator + `590` `NOT APPLICABLE` = `770`):** `6` `L4` (cross-session persistence verified on `pulse_pul61_audit` within tested baseline assumptions), `99` `L3`, `8` `L2`, `19` `L1`, `4` `L0` (absent duty combinations), and `44` applicable combinations with `NOT VERIFIED`. [pul-61-gap-register.csv](pul-61-gap-register.csv) records `9` deduplicated findings (`2` confirmed defects, `3` architectural dependencies, `1` missing capability, `2` unverified functionality items, `1` product improvement opportunity).

**Acceptance summary:** **20 PASS**, **2 BLOCKED** (`AC-08`, `AC-14`), **0 FAIL** across all 22 criteria (`AC-01`–`AC-22`). `AC-11` is `PASS` strictly for implemented `0be4414` baseline workflows verified via `C-01`–`C-06`; unverified runtime transitions/conflicts and unmerged `PUL-66` / `Operating Model` / `PUL-68` capabilities remain blocked under `AC-08` and `AC-14`.

| Acceptance | Status | Evidence or limit |
| --- | --- | --- |
| AC-01 | PASS | Role-access matrix, Prisma account grants, policy duty helpers, and governance gap analysis |
| AC-02 | PASS | All 77 discovered surface IDs in the classified source inventory |
| AC-03 | PASS | 77 × 10 unique Cartesian rows (770) |
| AC-04 | PASS | Stable, unique `PUL61/<ROLE>/<SCREEN>` inventory keys |
| AC-05 | PASS | Physical routes, query views, embedded states, and compatibility aliases in the inventory |
| AC-06 | PASS | Primary tasks, responsibilities, and expected outcomes in applicable rows |
| AC-07 | PASS | Component and shell source evidence in the inventory and 267-row trace register |
| AC-08 | BLOCKED | Core operational actions traced and 5 cross-session mutations verified (`C-01`–`C-06`), while post-window `VERIFIED`, overlap conflicts, and unmerged `PUL-66`/`Operating Model` mutations remain open (`C-07`, `C-08`, `F-006`) |
| AC-09 | PASS | Domain services and calculation contracts in trace and calculation registers |
| AC-10 | PASS | Data and fixture categories in the calculation register; unverified bindings remain explicit |
| AC-11 | PASS | Persistence verified in isolated `pulse_pul61_audit` across Jordan, Dev, Asha, and David with refresh, receipt reopen, unapproved preview isolation, and date/account isolation (`C-01`–`C-06`); unmerged `PUL-66` close/claim persistence remains excluded from `0be4414` |
| AC-12 | PASS | Source expectations, read-only observations, and cross-session writes recorded separately |
| AC-13 | PASS | Scoped guard inspection and positive/negative live probes (`A-01`–`A-07`, `C-03`) |
| AC-14 | BLOCKED | Journey 2 (`Jordan → Dev → Asha` recovery within `09:00–17:00`) reached `L4`; Journeys 1, 3, and 4 remain blocked on `Operating Model Configuration` / `PUL-68` and `PUL-66` governance/close contracts |
| AC-15 | PASS | Observed renders, shell-only, redirects, fallbacks, and unverified projections distinguished |
| AC-16 | PASS | Cross-persona journey, vertical maturity, and dependency register |
| AC-17 | PASS | 9 deduplicated findings across confirmed defects, missing capabilities, architectural dependencies, unverified functionality, and UX improvement |
| AC-18 | PASS | Named dependency refs (`PUL-57`, `PUL-58`, `PUL-63`, `PUL-66`, `PUL-68`, `Operating Model Configuration`) and integration ancestry |
| AC-19 | PASS | Counts reconciled across `pul-61-role-screen-inventory.csv`, `pul-61-technical-traceability.csv`, `pul-61-gap-register.csv`, and `pul-61-evidence-register.md` |
| AC-20 | PASS | `docs/pulse`-only commit scope |
| AC-21 | PASS | Synthetic screenshots and documentation only; no secrets or production data modified |
| AC-22 | PASS | Machine-readable UTF-8 CSVs and linked maintenance guide |
