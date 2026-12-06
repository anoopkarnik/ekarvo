# Ekarvo Enterprise Experience Audit

**Repository:** `/Users/arahaelion/EKARVO/ekarvo`  
**Branch:** `hemanth/pulse-dev`  
**Audit Scope:** Public website routes (`/landing/*`), authentication gates (`/sign-in`, `route-policy.ts`, `middleware.ts`), Experience Studio tier gap, Pulse integrated calculation/policy core, and Enterprise workspace journeys.

---

## 1. Key Structural Findings Identified at Baseline

1. **Disjointed Product Identity Across Tier Transitions**
   - `/landing` delivered a dark atmospheric film aesthetic whereas secondary product pages, legal metadata descriptions, and unauthenticated journeys exhibited mismatched tone or placeholder wording (`"Read the privacy policy for this SaaS application."` and generic Policy Generator / Terms of Use Generator footers in `apps/web/app/landing/legal/*` and `apps/web/blocks/landing/*`).
   - `/landing/products/operations-os` linked unauthenticated visitors directly toward `/sign-in` instead of a structured private demonstration flow.

2. **Public Exposure & Bundle Surface Risks**
   - Client components (`PlanningForecast.tsx`, `PlanningLaunches.tsx`, `PlanningCapacity.tsx`, `PlanningCommercial.tsx`) imported calendar helpers directly from `@/lib/pulse/planning-model`, pulling server forecasting functions (`forecastWeek`, `summarizeForecast`) alongside utility helpers.
   - `apps/web/next.config.mjs` lacked explicit `productionBrowserSourceMaps: false` and emitted an unconditional `Access-Control-Allow-Origin: http://localhost:5173` header across `/_next/:path*` regardless of environment.
   - `/api/pulse/demo-accounts` returned hardcoded demo credentials when enabled via environment flags without a dedicated audience-facing demonstration layer that separates prospects from password/credential logins.

3. **Pulse Calculation & Duty Separation Findings (Validated & Remediated Earlier on Branch)**
   - **Leave Overlap Double-Subtraction:** Overlapping approved leaves or leaves spanning overlapping shifts subtracted duplicate worker-hours from capacity planning and forecasting (`apps/web/lib/pulse/planning-leave.ts`). Fixed via interval union merging and covered by regression tests (`planning-model.test.ts`).
   - **Role Duty Separation:** Finance Controller attestation and Outcome Reviewer verification needed strict enforcement without multiplying sidebar permutations. Fixed with `PULSE_DUTIES` (`FINANCE_CONTROLLER`, `OUTCOME_REVIEWER`) and self-verification denial (`COMPLETED -> VERIFIED` blocked for action owners and approvers) in `apps/web/lib/pulse/policy.ts` and `apps/web/lib/pulse/workflows.ts`.

4. **Missing Unified Ekarvo Experience Layers**
   - No internal Experience Studio configurator or cryptographically scoped, revocable presenter invite system existed to remove login friction for qualified prospect walkthroughs.
   - No single Enterprise Home anchored Pulse operational desks, Drive bounded execution governance, Decision Inbox, Notification Center, and `Cmd+K` permission-aware command navigation in one shell.

---

## 2. Remediations Implemented on `hemanth/pulse-dev`

- Created server-side Capability Registry (`apps/web/lib/ekarvo/capabilities.ts`) categorizing validated, preview, and conceptual items strictly by `minTier` and `maturity`.
- Extracted pure planning calendar utilities to `apps/web/lib/pulse/planning-dates.ts` and decoupled `PlanningForecast.tsx` and `PlanningLaunches.tsx`.
- Hardened `apps/web/next.config.mjs` (`productionBrowserSourceMaps: false` and dev-only `/_next/:path*` CORS).
- Updated public website secondary pages (`/landing/products`, `/landing/products/operations-os`, `/landing/products/autonomous-execution`, `/landing/approach`, `/landing/platform`, `/landing/trust`, `/landing/company`, `/landing/contact`, `/landing/legal/*`) to eliminate placeholder copy, organize Pulse into 7 capability pillars, explicitly separate conceptual Drive capabilities from validated production features, document Ekarvo's 7-stage loop (`Detect -> Understand -> Simulate -> Authorize -> Execute -> Verify -> Learn`), and publish the 9 Trust domains without fabricated audit claims.
- Delivered Tier 2 Ekarvo Experience Studio (`/studio`, `/studio/present`, `/api/studio/*`) and Tier 4 Enterprise Home (`/workspace`).
