# PUL-61 cross-persona journeys

Paths below are source-connected at audited commit `0be4414`. Browser observations and remaining evidence are in the evidence register.

## Engagement setup through a dated plan

```mermaid
flowchart LR
  A["Platform administrator provisions BPO"] --> B["BPO IT sets accounts, queues, teams and memberships"]
  B --> C["Authorized Leadership and Operations Lead open forecast"]
  C --> D["Operations Lead writes scoped weekly capacity plan"]
  D --> E["Senior Operator reviews proposed arrivals"]
  E --> F["Operations Lead publishes plan"]
```

Account and team IDs link organization membership to queue and workforce access. Weekly capacity mutations scope by account, queue and plan version. Approved launches feed planning demand. The baseline exposes queue structure and intake registers, with work archetype reference and operating-policy configuration still separate. Launch approval and actual receipt have separate lifecycles. [pulseProcedures.ts](../../apps/web/trpc/routers/pulseProcedures.ts) · [planning-capacity.ts](../../apps/web/lib/pulse/planning-capacity.ts) · [planning-model.ts](../../apps/web/lib/pulse/planning-model.ts)

## Service recovery and delivery

```mermaid
flowchart LR
  A["Jordan opens Operations Desk risk"] --> B["Recovery preview selects dated donor and receiving queue"]
  B --> C["Approval validates snapshot and published donor shift"]
  C --> D["Persisted shift change and decision receipt"]
  D --> E["Dev sees dated team allocation"]
  D --> F["Asha sees dated own assignment"]
  E --> G["Assignment, completion and separate QA"]
```

PUL-63 is included. Recovery approval recomputes the snapshot in a transaction and then reallocates the published donor shift. A changed recommendation, stale shift or infeasible interval blocks the write. The data dependency remains a dated worker allocation and queue operating assumptions. PUL-68's broader cutoff planner and the operating-model feature branch remain separate. [approveTransfer](../../apps/web/lib/pulse/frontline/commands.ts#L900-L995) · [recovery board](../../apps/web/lib/pulse/recovery-board.ts) · [frontline reader](../../apps/web/lib/pulse/frontline/queries.ts)

## Intake, quality, escalation and learning

```mermaid
flowchart LR
  A["Operator records own intake"] --> B["Senior Operator reviews receipt"]
  B --> C["Operations Lead closes or attests queue"]
  D["Senior Operator dispatches work"] --> E["Operator records work events"]
  E --> F["Reviewer records QA"]
  F --> G["Coaching or learning task"]
  E --> H["Scoped escalation or handover"]
```

Frontline entries carry account, demo run, date, queue/team or worker scope and revision. Intake close persists receipt IDs and rejects unresolved receipts. Work transitions and QA commands govern the operational lifecycle. Read models combine dated records and, where enabled, fixture evidence. Training completion and demonstrated work quality have separate evidence paths. [frontline commands](../../apps/web/lib/pulse/frontline/commands.ts#L388-L529) · [frontline state](../../apps/web/lib/pulse/frontline/state.ts) · [frontline reads](../../apps/web/lib/pulse/frontline/queries.ts)

## Decision review and outcomes

```mermaid
flowchart LR
  A["Leadership models a scenario"] --> B["Scoped intervention proposed"]
  B --> C["Approver reserves and approves"]
  C --> D["Owner executes and completes"]
  D --> E["Eligible independent reviewer verifies after observation window"]
  E --> F["Decision history and observed metrics"]
  X["Finance attestation and duty-based review dependency"] -.-> E
```

The generic intervention uses organization/account, team scope, scenario ID, intervention ID, version and audit context. Verification rejects the owner and approver and calculates observations from available scoped records after the window closes. Independent financial evidence and explicit reviewer assignment remain gaps. The Decision history sidebar leads to an internal heading of “Action center” at this revision. [DecisionHistory](../../apps/web/components/pulse/DecisionHistory.tsx#L25-L92) · [transitionAction](../../apps/web/lib/pulse/workflows.ts#L472-L567)

| Dependency | Fetched evidence and audited integration |
| --- | --- |
| PUL-57 | `origin/fix/pul-57-decision-history-opens-a-page-titled-act @ ee34d47` (branched from `origin/main @ 71c3ce6`) outside HEAD ancestry. Audited `0be4414` still renders `Action center` as the `decision-history` `<h1>`. |
| PUL-58 | `origin/fix/pul-58-3d-stage-can-render-blank-if-the-three-j @ 677a3d4` (Website `SpatialStage3D.tsx`, branched from `0be4414`) outside HEAD ancestry and outside Pulse workspace scope. |
| PUL-63 | `c9076d0` included in HEAD via merge `0be4414`. Dated service recovery source path present and cross-session verified on `pulse_pul61_audit` (`C-01`–`C-03`). |
| PUL-66 | `origin/feat/pul-66-outcome-reviewer-journey-observation-que @ 6d71cbc` outside HEAD ancestry. Adds `duties Json?`, `PulseFinancialClose`, `PulseFinancialClaim`, `OutcomeReviewQueue`, `FinancialClosePanel`, `FinancialComparisonPanel`. |
| PUL-68 | No matching fetched branch reference found. Baseline `09:00–17:00` 480-minute recovery grid and `17:00`/queue-SLA deadline defaults remain in `0be4414`. |
| Operating Model Configuration | `origin/feat/pulse-operating-model-configuration @ f82ebe3` outside HEAD ancestry. Adds `PulseOperatingPolicyVersion`, `OperatingModelConfiguration.tsx`, and effective-dated capacity/deadline engines (`operating-*.ts`) not yet merged into `0be4414`. |
| Integration base (`main` vs `hemanth/pulse-dev`) | `origin/main @ 71c3ce6` predates `5ca9fb4` (landing test fix) and `0be4414` (PUL-63 merge); `0be4414` on `origin/hemanth/pulse-dev` is the active integration snapshot for this audit. |

## Vertical journey maturity assessment

| Vertical journey | Audited maturity (`0be4414`) | Verified runtime evidence | Exact blockers & missing contracts |
| --- | --- | --- | --- |
| 1. Operational configuration → inflow → planning | **L2/L3 (Partial — BLOCKED)** | `admin-structure` renders (`B-IT_ADMIN-ADMIN_STRUCTURE`); Asha intake draft/submit → Dev approval persisted (`C-04`); Jordan capacity assumption → Dev forecast review persisted (`C-05`). | Missing effective-dated operational policies, queue calendars, and cutoff-aware capacity/deadline contracts in `0be4414` (`F-003`, `F-004`; staged separately in `Operating Model Configuration @ f82ebe3` / `PUL-68`). |
| 2. Jordan → Dev → Asha service recovery | **L4 (Verified within tested fixed-grid assumptions)** | Unapproved preview stayed uncommitted (`C-01`); Jordan transfer approval persisted across refresh, reopened via `?receipt=`, and appeared in separate Dev (`team-day-board`) and Asha (`my-day`) sessions with strict date/account isolation (`C-02`, `C-03`). | Verified status is bounded to the fixed `09:00–17:00` (480-minute) single-day grid and seeded Meridian assumptions (`recovery-board.ts:70-78`, `commands.ts:950-959`). Flexible shifts, multi-day/overnight schedules, dynamic commitments, and non-default Operations Desk handoff link parity (`F-003`, `F-007`) require subsequent regression testing. |
| 3. Decision execution → observation → outcome verification | **L2/L3 (Partial — BLOCKED)** | COO Decision Lab simulation approval persisted in `decision-history` (`C-06`); `workflows.ts:472-567` implements `transitionAction` with owner/approver exclusion & window check. | Distinct from `PUL-57`'s standalone UI/localization terminology defect (`F-001`, fixed in `ee34d47`), end-to-end verification is blocked by `PUL-66` structural/governance dependencies: standalone `OutcomeReviewQueue`, return-for-evidence state, and persisted `OUTCOME_REVIEWER` duty assignment are absent in `0be4414` (`F-002`, `F-005`; staged in `6d71cbc`), and post-window `VERIFIED` execution remains `NOT VERIFIED` (`F-006`). |
| 4. Operational intervention → financial benefit assurance | **L1 (BLOCKED)** | `contract-margin` and `portfolio-economics` render modeled studies (`savePricingStudy` traced in `planning-commercial.ts:389-470`). | No `FINANCE_CONTROLLER` duty persistence (`F-002`), no immutable `PulseFinancialClose` attestation, and no separate `PulseFinancialClaim` benefit recognition contract in `0be4414` (`F-005`; staged in `PUL-66 @ 6d71cbc`). |
