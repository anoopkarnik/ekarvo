# Ekarvo Demo Experience Architecture (Tier 2 Experience Studio)

**Core Objective:** Deliver high-conviction executive product walkthroughs without forcing prospects through a conventional SaaS sign-in screen, while keeping cryptographic server-side authorization and strict synthetic data isolation.

---

## 1. End-to-End Authentication & Isolation Flow

```text
Authorized Presenter (/studio, Better Auth session)
  └─ POST /api/studio/links (Zod validated, guardRoute "/api/studio/links")
       └─ Mints HMAC-SHA256 invite token locked to tenantScope = "synthetic:meridian-healthcare"
            └─ Prospect opens /studio/present?invite=<token> (ZERO audience login page)
                 ├─ Server validates HMAC signature (timingSafeEqual), expiry, scope, revocation store
                 ├─ Client exchanges token -> POST /api/studio/exchange (sets HttpOnly ekarvo_studio_session cookie)
                 └─ Invalid / Expired / Revoked -> clean denial page; ZERO Meridian payload rendered
```

---

## 2. Key Studio Components

1. **Journey Composer & Demo Access Manager (`/studio`, `StudioConfigurator.tsx`):**
   - Protected by Edge session check + server `auth.api.getSession` (`role !== "guest"`).
   - Configures prospect session label, audience track (`CEO`, `COO`, `CFO`, `CIO`, `BPO_LEADER`), link expiration TTL (15m to 7d), and allowed persona lenses (`OPS_DIRECTOR`, `FINANCE_CONTROLLER`, `OUTCOME_REVIEWER`, `SUPERVISOR`).
   - Provides immediate one-click revocation (`POST /api/studio/links/[id]/revoke`).

2. **Distraction-Free Presenter Mode (`/studio/present`, `PresenterWorkspace.tsx`):**
   - Audience-facing view using unified `#091519` dark slate-teal visual language.
   - Displays persistent **`MERIDIAN SYNTHETIC · ISOLATED`** indicator, session expiry countdown, scoped persona lens switcher (strictly constrained to `allowedPersonas`), live canonical Pulse engine checkpoint simulation (`runSyntheticCapacityCheckpoint` backed by `forecastWeek`), and maturity tags (`Validated Core` vs `Controlled Preview` vs `Conceptual Roadmap`).
   - Supports direct authorized presenter launch (`?audience=COO`) without exposing credential-based persona logins.

3. **Security & Isolation Boundaries (`apps/web/lib/studio/access.ts`):**
   - Verified in `apps/web/lib/studio/access.test.ts`:
     - Tampered payload or wrong HMAC signature returns `invalid_signature` / `malformed`.
     - Expired tokens return `expired`.
     - Revoked link IDs return `revoked` immediately before expiry.
     - Non-synthetic `tenantScope` payloads are rejected (`invalid_scope`).
     - Unauthorized role lenses are rejected via `isPersonaAllowedInSession`.
