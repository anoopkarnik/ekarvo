# Ekarvo Security & Intellectual Property Protection Architecture

**Design Standard:** Build exhaustively. Reveal selectively. Demonstrate outcomes without leaking proprietary calculation weights, source maps, or internal operational ontologies.

---

## 1. Remediated Attack & IP Exposure Surfaces

| Risk Surface | Baseline Observation | Implemented Control |
| :--- | :--- | :--- |
| **Production Browser Source Maps** | `next.config.mjs` did not explicitly disable browser source maps. | Set `productionBrowserSourceMaps: false` in `apps/web/next.config.mjs`. |
| **Unconditional Asset CORS** | `/_next/:path*` sent `Access-Control-Allow-Origin: http://localhost:5173` in all environments. | Scoped `/_next/:path*` dev CORS headers strictly to `NODE_ENV === "development"`. |
| **Client Calculation Imports** | `PlanningForecast.tsx` and `PlanningLaunches.tsx` imported `isPlanningDate` and `planningMonday` directly from `@/lib/pulse/planning-model`, pulling server forecast formulas into their module graph. | Extracted pure date helpers into `apps/web/lib/pulse/planning-dates.ts` and updated client imports. Server modules re-export cleanly with zero test breakage. |
| **Tier 1 Metadata & Capability Leaks** | Public pages lacked a formal maturity & exposure filter separating conceptual Drive ideas from implemented systems and restricting internal specs. | Created server-side `apps/web/lib/ekarvo/capabilities.ts` (`getPublicCapabilities` strips internal API routes, table names, formulas, and conceptual claims). |
| **Audience Demo Authentication** | Prospects had no isolated demonstration link path outside `/sign-in` credential logins. | Built HMAC-SHA256 `apps/web/lib/studio/access.ts` with `HttpOnly` exchange cookies, strict `synthetic:meridian-healthcare` tenant locking, and immediate revocation. |

---

## 2. Central Route Trust Policy Integrity

All new Studio and Workspace routes strictly conform to `apps/web/lib/route-policy.ts` and are automatically verified by `apps/web/tests/integration/routePolicy.test.ts`:
- `/workspace` (`match: "prefix"`, `auth: "session"`, `allowGuest: false`)
- `/studio` (`match: "exact"`, `auth: "session"`, `allowGuest: false`)
- `/studio/present` (`match: "exact"`, `auth: "public"` at Edge middleware only — server component fails closed unless HMAC invite token, `ekarvo_studio_session` cookie, or authorized Better Auth session verifies cleanly)
- `/api/studio/links` & `/api/studio/links/[id]/revoke` (`auth: "session"`, `guardRoute` + Zod `safeParse`)
- `/api/studio/exchange` (`auth: "public"`, Zod `safeParse`, timing-safe HMAC check -> `HttpOnly` cookie)
- `/api/studio/session` (`auth: "public"`, `DELETE` clears cookie; `GET` requires valid verified demo cookie or non-guest Better Auth session)

---

## 3. Remaining Database-Level Hardening Path (Planned Coordination)

- Because `apps/web/.env` connects to live Neon PostgreSQL, no uncoordinated destructive migrations were executed during this sprint.
- Coordinating additive Prisma tables for durable multi-region revocation (`StudioDemoInvite`) and explicit `PulseDuty` column storage on `PulseAccountGrant` (currently modeled via `PULSE_DUTIES` policy helpers and unit-tested in `policy.test.ts`) is tracked in `docs/ekarvo/implementation-backlog.md`.
