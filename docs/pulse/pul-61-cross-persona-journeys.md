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
| PUL-57 | `ee34d47` branch tip outside HEAD ancestry. Current route retains heading mismatch. |
| PUL-63 | `c9076d0` included in HEAD via merge `0be4414`. Dated service recovery source path present. |
| PUL-66 | `6d71cbc` branch tip outside HEAD ancestry. Follow-up outcome-review workflow excluded from this baseline. |
| PUL-68 | No matching fetched branch reference found. Baseline cutoff and explicit configuration gaps remain visible in source. |
| Operating Model Configuration | `f82ebe3` branch tip outside HEAD ancestry. Audit baseline retains existing timing and SLA defaults. |
