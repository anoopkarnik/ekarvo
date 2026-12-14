# PUL-61 role and permission matrix

Scope is the published integration snapshot `0be4414b3f0c043b13a48dd840519959f6601c6f`. Enforcement below comes from source inspection. Browser results are tracked in the evidence register.

| Persona or duty | Identity and grant | Intended scope | Source-observed reads and actions | Governance boundary |
| --- | --- | --- | --- | --- |
| Public visitor | Unauthenticated | Public product and authentication entry | Public pages and demo-account discovery where enabled | Protected Pulse route requires a session. Public demo discovery is a distinct route. |
| Signed-in user without a Pulse grant | Global user and optional organization membership | Join or select an authorized workspace | Bootstrap can return membership information | Account operations require a visible account grant. Membership alone grants no operational authority. |
| Practice or account leadership / COO | `COO_EXECUTIVE` per account | Portfolio review, revenue and margin, planning and decision governance | Portfolio covers accounts with eligible COO grants. Can use financial and generic intervention capabilities. | A portfolio selection does not add account grants. Review enforces owner and approver exclusion on verification. |
| Operations Lead / Jordan | `OPS_MANAGER` per account | Delivery desk, workforce, forecasts, capacity and recovery | Planning, account operations, recovery approval and queue closure. Existing financial read access. | Server requires account scope. Recovery recomputes preview and rejects stale state. |
| Senior Operator / Dev | `TEAM_LEAD` plus explicit team assignments | Queue dispatch, QA, coaching and receipt review | Team-filtered records, team tasks and permitted frontline transitions | Scope is constrained to assigned teams. The source forbids self-approval on the intake approval path. |
| Operator / Asha | `OPERATOR` plus a currently active worker identity | Own work, evidence, development, requests and intake | Frontline procedures explicitly opt into operator access and constrain records to the linked worker or an authorized team/queue context | Generic operations access excludes operators by default. `accountAccess` resolves active worker ID within the selected account and organization. |
| BPO IT administrator | `BpoAdminGrant` | Client and workforce structure, invitations, imports and mapping | `pulse.administration` and related account configuration and import writes | `requireIt` demands the IT grant. Operational grant projection returns no grants for a BPO IT administrator. |
| Platform administrator | Global `admin` and usable session | Provision and operate BPO tenants at platform level | Platform BPO procedures protected by platform-level admin checks | A platform role by itself does not produce a Pulse account grant. |
| Finance Controller | Proposed account duty `FINANCE_CONTROLLER` | Independently attest financial evidence | Policy contains duty helpers. Persisted account-grant schema and grant projection have no duty field. | No dedicated attestation identity at the audited revision. General financial access is available to COO and OPS. |
| Outcome Reviewer | Proposed account duty `OUTCOME_REVIEWER` | Independently verify comparable realized outcomes | Existing verification is a transition on an intervention, with financial-role and independence constraints. | Duty-specific assignment and a standalone review queue are absent from the audited grant and route registries. |

## Route and procedure checks

- `/pulse?page=…` uses the role page allowlist. An unsupported selection resolves to the role's first page. Hidden Operations Lead `quality-coverage` is explicitly allowed. Legacy `suite` aliases may reach suite-level pages for non-operators. Inspect the governing procedure for each legacy entry separately. [navigation.ts](../../apps/web/lib/pulse/navigation.ts#L54-L123)
- `/pulse` and `/pulse/admin` share the session route-policy guard. The BPO administration procedures independently require the IT role. `/admin/bpos` has a session and global admin route rule. [route-policy.ts](../../apps/web/lib/route-policy.ts#L104-L116) · [access.ts](../../apps/web/lib/pulse/access.ts#L131-L150)
- Account access checks organization membership, tenant suspension, archived/demo account visibility, account grants, requested team scope, and worker activity. A failed account or team authorization raises `FORBIDDEN`. The admin UI and sidebar are convenience controls. [access.ts](../../apps/web/lib/pulse/access.ts#L12-L129) · [policy.ts](../../apps/web/lib/pulse/policy.ts#L26-L60)
- Object writes such as an intervention transition check organization, resolved account, scenario team scope, active demo run, version and legal state transitions. Outcome verification additionally checks owner, approver, observation window and evidence availability. [workflows.ts](../../apps/web/lib/pulse/workflows.ts#L472-L567)
- REST imports require IT access, whereas intelligence resolves account scope and export reuses authorized readers. Payload, tenant binding, and role checks live in the linked handlers. Browser denial and cross-tenant requests are NOT VERIFIED by this source review. [imports](../../apps/web/app/api/pulse/imports/route.ts) · [intelligence](../../apps/web/app/api/pulse/intelligence/route.ts) · [export](../../apps/web/app/api/pulse/export/route.ts)

Authority findings and unverified risks are recorded in the [gap register](pul-61-gap-register.csv).

## Severity convention for Anoop’s review

The December 5 plan identifies priorities and evidence expectations. This register proposes S1 for confirmed critical security or data-loss exposure, S2 for material operational, authorization or financial risk, S3 for recoverable functional impairment, and S4 for terminology or minor navigation friction. Priority remains a separate sequencing decision. An unverified capability is NOT RATED.
