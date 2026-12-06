# Ekarvo Target Architecture (Four-Tier Model)

Ekarvo operates one canonical product and calculation core across four distinct access tiers to maximize buyer conviction while protecting proprietary algorithms, pricing models, and tenant isolation.

---

## 1. Four-Tier Access & Experience Topology

| Tier | Environment | Primary Audience | Authentication & Isolation | Key Surfaces |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1** | **Public Ekarvo Website** | Enterprise buyers, partners, general visitors | Unauthenticated (`auth: "public"`); zero access to internal APIs, proprietary algorithms, or customer data | `/landing`, `/landing/products`, `/landing/products/operations-os`, `/landing/products/autonomous-execution`, `/landing/approach`, `/landing/platform`, `/landing/trust`, `/landing/company`, `/landing/contact` |
| **Tier 2** | **Ekarvo Experience Studio** | Ekarvo presenters & invited prospects | Configurator (`/studio`, `/api/studio/links`) requires Better Auth presenter session (`guardRoute`). Presenter View (`/studio/present`) eliminates audience login and authenticates server-side via HMAC-SHA256 invite tokens / HttpOnly `ekarvo_studio_session` cookie | `/studio`, `/studio/present`, `/api/studio/links`, `/api/studio/links/[id]/revoke`, `/api/studio/exchange`, `/api/studio/session` |
| **Tier 3** | **Enterprise Sandbox** | Qualified enterprise evaluation committees | Invite-only isolated prospect org + `BpoProfile` (`seeded` / fenced accounts) managed via existing Pulse provisioning & entitlements | `/workspace`, `/pulse` (scoped seeded / fenced orgs), target Prisma entitlement extensions documented in `implementation-backlog.md` |
| **Tier 4** | **Ekarvo Enterprise** | Live customer operators, Finance Controllers, Outcome Reviewers, Executives | Better Auth sessions, multi-tenant Postgres organization scoping, `PulseAccountGrant`, `PulseTeamGrant`, duty separation (`FINANCE_CONTROLLER`, `OUTCOME_REVIEWER`) | `/workspace`, `/pulse`, `/admin/bpos`, `/api/trpc/*`, `/api/pulse/*` |

---

## 2. Shared Architectural Foundations (Six Platform Layers)

1. **Experience Layer:** Role-scoped dark slate-teal workspaces (`/workspace`, `/pulse`, `/studio/present`) paired with the preserved cinematic Tier 1 landing experience (`/landing`).
2. **Intelligence Core:** Canonical capacity forecasting (`apps/web/lib/pulse/planning-model.ts`), interval-merged shift & leave deductions (`planning-leave.ts`, `planning-staffing.ts`), and commercial scenario comparisons kept aligned across Enterprise and Studio checkpoints.
3. **Orchestration Engine:** Human-in-the-loop `PulseIntervention` lifecycle (`PROPOSED -> APPROVED -> ACTIVE -> COMPLETED -> VERIFIED`), Decision Inbox, and Drive Outcome Contract bounded preview checkpoints.
4. **Assurance & Controls:** `route-policy.ts` central trust table + `guardRoute` session/role/rate guards + `canTransition` / `hasFinancialAttestation` / `canVerifyOutcome` policy engine.
5. **Data & Context Ledger:** Multi-schema Postgres (`pulse_schema`, auth `public` schemas) isolating every organization, `ClientAccount`, scenario snapshot, and audit event (`PulseAuditEvent`).
6. **Integration Gateway:** Structured import/export pipelines (`/api/pulse/imports`, `/api/pulse/export`) validated with Zod schemas and session guards.

---

## 3. Canonical Operating Loop

`Detect -> Understand -> Simulate -> Authorize -> Execute -> Verify -> Learn`

- **Pulse** governs **Detect, Understand, Simulate, Economize, and Empirical Baseline Learning**.
- **Drive** (with Pulse Human-in-the-Loop gates) structures **Authorize, Execute, and Evidence Verification**.
