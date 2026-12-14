# Pulse Operating Model Configuration Implementation Plan

**Goal** — Preserve batch commitments while making account, archetype and queue deadline policies configurable.

**Ownership** — PulseWorkType remains the queue and supplies the existing archetype identifier. PulseFrontlineEntry WORK remains the schedulable work order. INTAKE remains receipt and closure evidence. PulseRecord WORK_ITEM remains operational evidence. Add an account-scoped immutable deadline policy version table, with audited writes. Reuse PulseAuditEvent and serializable transactions.

**First release contract** — Resolve the effective version at actual arrival. Batch commitments store their resolution and policy version. Default changes are prospective. Leadership configures the defaults. Operations Leads can establish or tighten a batch deadline within an authorized queue and team. Releasing an inherited requirement requires a separately approved governance workflow.

**Alternatives considered** — Reusing a mutable queue SLA column would lose the effective history and conflate explicit none with unknown. A new batch table would create a second dispatch lifecycle. Versioned policy rows and an immutable commitment on existing work orders preserve current identities and workflows.

- [ ] Verify the integration base and legacy write/read paths. Compare PUL-63/PUL-66 branch contracts separately.
- [ ] Prove precedence, role boundaries, override constraints, and history through failing fixtures. Implement common version and resolution contracts.
- [ ] Persist version and batch writes through scoped tRPC procedures. Update existing work creation and expose read provenance.
- [ ] Implement service-calendar/demand and qualified-capacity calculations with deterministic fixtures. Keep source reconciliation explicit.
- [ ] Connect the Operating Model workspace and contextual intake to those procedures. Exercise the authenticated browser against disposable PostgreSQL.
- [ ] Verify schema, tests and build. Record every unproven criterion and owner approval needed before integration.
