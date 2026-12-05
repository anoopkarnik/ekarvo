# Ekarvo Implementation Backlog (Truthful Status Tracker)

**Working Branch:** `hemanth/pulse-dev`  
**Legend:** `[DONE]` Implemented & verified on branch · `[PARTIAL]` Implemented as bounded slice / synthetic preview · `[PLANNED]` Architectural target awaiting DB migration or follow-on sprint.

---

## P0 — Security, IP Protection, Tier 1 Transformation, Experience Studio & Enterprise Home

| ID | Initiative | Status | Code & Verification Evidence |
| :--- | :--- | :--- | :--- |
| **P0-1** | Redesign `/sign-in` with Pulse continuous Möbius canvas & high contrast | `[DONE]` | `apps/web/app/(auth)/sign-in/*` |
| **P0-2** | Fix double leave subtraction on overlapping shifts/leaves | `[DONE]` | `apps/web/lib/pulse/planning-leave.ts`, `planning-model.test.ts` |
| **P0-3** | Finance Controller & Outcome Reviewer duty guards + self-verify block | `[DONE]` | `apps/web/lib/pulse/policy.ts`, `workflows.ts`, `policy.test.ts` |
| **P0-4** | Capability Registry & Tier 1-4 exposure boundary filter | `[DONE]` | `apps/web/lib/ekarvo/capabilities.ts`, `capabilities.test.ts` |
| **P0-5** | Bundle & IP hardening (`planning-dates.ts`, source maps off, dev-only CORS) | `[DONE]` | `apps/web/next.config.mjs`, `planning-dates.ts` |
| **P0-6** | Transform Tier 1 secondary pages (`/products`, `operations-os`, `autonomous-execution`, `approach`, `platform`, `trust`, `company`, `contact`, `legal/*`) | `[DONE]` | `apps/web/app/landing/**`, `ContactWorkflowForm.tsx`, `legal/**` |
| **P0-7** | Experience Studio Tier 2 Configurator, Presenter Mode & HMAC Invite Security | `[DONE]` | `apps/web/lib/studio/*`, `app/studio/*`, `app/api/studio/*` |
| **P0-8** | Unified Enterprise Workspace Shell (Decision Inbox, Notifications, Cmd+K) | `[DONE]` | `apps/web/app/(home)/workspace/page.tsx`, `workspace-service.ts`, `EnterpriseWorkspaceShell.tsx` |
| **P0-9** | Additive Prisma schema columns for `PulseDuty` persistence & durable DB `StudioDemoInvite` | `[PLANNED]` | Documented; deferred cleanly to avoid uncoordinated live Neon DB changes |

---

## P1 — Differentiated Operating Experiences

| ID | Initiative | Status | Scope & Notes |
| :--- | :--- | :--- | :--- |
| **P1-1** | Operational Digital Twin Account/SLA Dependency View | `[DONE]` | Live Prisma-backed `TwinAccountNode` view inside `/workspace` |
| **P1-2** | Decision-to-Outcome Replay Timeline | `[DONE]` | Interactive baseline -> result -> status chain across `PulseIntervention` records in `/workspace` |
| **P1-3** | Ask Ekarvo Grounded Operational Evidence Console | `[DONE]` | Permission-scoped query engine in `workspace-service.ts` citing ledger records only (`workspace-service.test.ts`) |
| **P1-4** | Inline Draft Scenario Calculators decoupling client `forecastWeek` & `comparePricing` completely to tRPC mutations | `[PARTIAL]` | `PlanningForecast` & `PlanningLaunches` decoupled via `planning-dates.ts`; `PlanningCapacity` & `PlanningCommercial` remain behind Tier-4 session auth for sub-ms interactive draft edits |
| **P1-5** | Enterprise Sandbox Provisioning UI (Tier 3 invite expiration & dataset templates) | `[PLANNED]` | Currently handled via `/admin/bpos` seeding presets & Studio links; self-serve Tier 3 admin UI queued next |

---

## P2 — Autonomous Execution & Flywheel Depth

| ID | Initiative | Status | Scope & Notes |
| :--- | :--- | :--- | :--- |
| **P2-1** | Intelligence Flywheel automatic post-verification weight recalibration | `[PLANNED]` | Surface modeled as `CONTROLLED_PREVIEW`; automatic baseline mutation awaits Phase-2 ML/regression harness |
| **P2-2** | Unattended Multi-ERP Automated Write-Backs (Drive GA Connectors) | `[CONCEPTUAL]` | Marked `CONCEPTUAL` in `capabilities.ts` and Tier 1 disclosures |
