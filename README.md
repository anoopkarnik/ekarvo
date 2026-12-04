<div align="center">

# SaaS Forge

### Source repo and shipped starter for a full-stack SaaS boilerplate

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/anoopkarnik/saas-forge)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node Version](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)
[![pnpm](https://img.shields.io/badge/pnpm-10.4.1-orange.svg)](https://pnpm.io)

[What Ships Today](#-what-ships-today) •
[Choose Your Path](#-choose-your-path) •
[Quick Start](#-quick-start) •
[Environment](#-environment) •
[Commands](#-commands)

</div>

SaaS Forge is a `pnpm` + `Turborepo` monorepo. This repository is the source of truth for the web app, desktop app, mobile app, shared auth/database/UI packages, and the scaffold/download flow. The shipped starter lives at `templates/saas-boilerplate` and is kept in lockstep with the shared SaaS code.

This README documents what is shipped today. It intentionally focuses on the live source repo and the released SaaS starter template. Other directories inside `templates/` are not documented here because they are not part of the released template workflow yet.

## ✨ What Ships Today

- **Web app**: Next.js 15 app with auth flows, the EKARVO landing experience, repository-owned documentation, legal pages, user management, uploads, payment webhooks, and the SaaS scaffold/download API.
- **Desktop app**: Electron app with auth, documentation viewer, support surfaces, admin user management.
- **Mobile app**: Expo app with auth, documentation viewer, settings, support flows, and admin screens.
- **Shared platform modules**: Better Auth, tRPC, Prisma/Postgres, React Email/Resend, shared UI components, Blob/R2 storage, BetterStack logging, Google Analytics, and Upstash rate limiting.
- **Starter template workflow**: `templates/saas-boilerplate`, `template-overrides/saas-boilerplate`, and the clean staged copy at `.generated/saas-boilerplate`.

## 🧭 Choose Your Path

### Use the full source repo

Choose this if you want the scaffold/download system, all three apps, and the shared packages.

### Use the shipped SaaS starter

Choose this if you want to validate or inspect the clean SaaS starter that the scaffold flow packages from `templates/saas-boilerplate`.

## 🚀 Quick Start

### Bootstrap the full repo with the CLI

```bash
npx saas-forge my-saas-app
cd my-saas-app

pnpm doctor   # fills the .env files, checks each service, offers to set up the database
pnpm dev
```

The CLI clones this repository, copies `apps/web/.env.example` to `apps/web/.env`, and installs dependencies for you.

### Clone and run the full repo manually

```bash
git clone https://github.com/anoopkarnik/saas-forge.git
cd saas-forge
pnpm install

# Linux only: if Electron fails to start because the binary was skipped
node node_modules/.pnpm/electron@<version>/node_modules/electron/install.js

pnpm doctor
pnpm dev
```

`pnpm doctor` asks for each missing value, generates secrets, checks every configured service with a live call, and writes `apps/web/.env`, `packages/database/.env` and the native apps' env files. It then offers to run `pnpm generate`, `pnpm migrate` and `pnpm seed`. In CI, `pnpm doctor --check` exits non-zero when something would stop the app, and `--json` prints the same report for tooling. Secret values are never printed.

If you plan to run the native clients too, review `apps/desktop/.env.example` and `apps/mobile/.env.example` after the web env is set up.

### Validate the shipped SaaS starter locally

```bash
pnpm template:check-sync
pnpm template:prepare
pnpm template:build
```

`template:prepare` stages a clean copy of the starter into `.generated/saas-boilerplate`, installs its dependencies, and runs Prisma generate before building or testing it.

Default local URLs:

| Surface | URL | Notes |
|---|---|---|
| Web | `http://localhost:3000` | Next.js app |
| Desktop renderer | `http://localhost:5173` | Electron renderer dev server |
| Mobile web preview | `http://localhost:8081` | Expo web preview |

## ⚙️ Environment

The canonical config surface for the root repo is [`apps/web/.env.example`](apps/web/.env.example). The scaffold/download flow uses the same model to populate the starter template and the mobile/desktop env files.

Run `pnpm doctor` to fill these in, or copy them by hand:

```bash
cp apps/web/.env.example apps/web/.env

# optional: review native/client defaults too
cp apps/desktop/.env.example apps/desktop/.env
cp apps/mobile/.env.example apps/mobile/.env
cp packages/database/.env.example packages/database/.env
```

Then fill in the modules you plan to use:

```env
## PROJECT
NEXT_PUBLIC_THEME=
NEXT_PUBLIC_SAAS_NAME=
NEXT_PUBLIC_COMPANY_NAME=
NEXT_PUBLIC_URL=
NEXT_PUBLIC_THEME_TYPE="dark"

## DOCUMENTATION
# Documentation is maintained in packages/database/src/docs.

## AUTH
NEXT_PUBLIC_AUTH_FRAMEWORK="better-auth"
NEXT_PUBLIC_AUTH_EMAIL=true
NEXT_PUBLIC_AUTH_GOOGLE=false
NEXT_PUBLIC_AUTH_GITHUB=false
NEXT_PUBLIC_AUTH_LINKEDIN=false
BETTER_AUTH_SECRET=
AUTH_GITHUB_CLIENT_ID=
AUTH_GITHUB_CLIENT_SECRET=
AUTH_GOOGLE_CLIENT_ID=
AUTH_GOOGLE_CLIENT_SECRET=
AUTH_LINKEDIN_CLIENT_ID=
AUTH_LINKEDIN_CLIENT_SECRET=
RESEND_API_KEY=

## SUPPORT
NEXT_PUBLIC_SUPPORT_MAIL=
NEXT_PUBLIC_CALENDLY_BOOKING_URL=
NEXT_PUBLIC_EMAIL_CLIENT="none"

## STORAGE / DATA
NEXT_PUBLIC_IMAGE_STORAGE="vercel_blob"
BLOB_READ_WRITE_TOKEN=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
NEXT_PUBLIC_R2_PUBLIC_URL=
DATABASE_URL=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

## OBSERVABILITY
NEXT_PUBLIC_ALLOW_RATE_LIMIT="upstash"
BETTERSTACK_TELEMETRY_SOURCE_TOKEN=
BETTERSTACK_TELEMETRY_INGESTING_HOST=
NEXT_PUBLIC_GOOGLE_ANALYTICS_MEASUREMENT_ID=

## PAYMENTS
NEXT_PUBLIC_PAYMENT_GATEWAY=
DODO_PAYMENTS_API_KEY=
DODO_PAYMENTS_WEBHOOK_KEY=
DODO_PAYMENTS_RETURN_URL=
DODO_PAYMENTS_ENVIRONMENT=
DODO_CREDITS_PRODUCT_ID=
NEXT_PUBLIC_DODO_PAYMENTS_URL=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

Also see:

- [`apps/web/.env.example`](apps/web/.env.example)
- [`apps/desktop/.env.example`](apps/desktop/.env.example)
- [`apps/mobile/.env.example`](apps/mobile/.env.example)
- [`packages/database/.env.example`](packages/database/.env.example)

## 🌍 Languages

The web app, its emails and the shared UI are translated through `packages/i18n` (English and Spanish today). There is no language prefix in URLs: a signed-in user's choice is saved on their account, visitors get a cookie, and everyone else gets their browser language or the default set in `/admin/settings` (`NEXT_PUBLIC_DEFAULT_LOCALE`).

To add a language:

1. Add its code to `LOCALES` in `packages/i18n/src/config.ts`.
2. Copy `packages/i18n/src/messages/en` to `packages/i18n/src/messages/<code>` and translate the JSON files.
3. Add the language's own name to `common.locales` in every locale.
4. Run `pnpm i18n:check`: it fails on missing keys, broken ICU syntax or placeholders that differ from English.

## 🚢 CI, Deployment, and Self-Hosting

GitHub Actions validates changes before merge. Vercel remains the default hosted deployment path: Vercel Git integration owns preview deployments, production deployments from `main`, rollback, runtime logs, and deployment protection. GitHub Actions does not need `VERCEL_TOKEN`, `VERCEL_ORG_ID`, or `VERCEL_PROJECT_ID` unless you later move to prebuilt/manual Vercel deploys.

Recommended required branch protection checks:

- `Lint`
- `Typecheck`
- `Test`
- `Web Build`
- `Docker Web Build`

For Vercel, configure the project for `apps/web` and set preview and production environment variables separately. Required core values are `NEXT_PUBLIC_URL`, `DATABASE_URL`, and `BETTER_AUTH_SECRET`. Enable optional groups only when the matching integration is used: OAuth client IDs/secrets, `RESEND_API_KEY`, Blob/R2 storage, Upstash rate limiting, Stripe or Dodo payments, BetterStack, Google Analytics, and PageSpeed credentials.

### Deploy EKARVO with Coolify

1. Add EKARVO as a separate Git application on the server that hosts HRS Hikers. Select **Docker Compose** as the build strategy, set the base directory to `/`, and set the Compose location to `/docker-compose.yml`. [Coolify Docker Compose setup](https://coolify.io/docs/applications/builds/docker-compose)
2. Assign EKARVO's HTTPS domain to the `web` service on internal port `3010`. Coolify's proxy handles HTTPS, and the Compose file leaves the host port free. Under **Advanced → Build**, set **Build arguments** to **Managed manually in Dockerfile**. [Coolify build settings](https://coolify.io/docs/applications/configuration/advanced#build-arguments)
3. Set `NEXT_PUBLIC_URL` to the public HTTPS origin and make it available at build time and runtime. Set `DATABASE_URL` to a dedicated EKARVO database with `pgvector` available and `BETTER_AUTH_SECRET` to a value generated with `openssl rand -base64 32`. Keep both secrets runtime-only. If the database is another Coolify resource on the same server, put the two resources on a shared private network and use the database's internal hostname. [Coolify environment variables](https://coolify.io/docs/applications/configuration/environment-variables)
4. Apply the existing Prisma migrations from a checkout that can reach the target database before the first deployment and before rolling out changes that require a new schema. Set `DATABASE_URL` privately in your shell and run:

   ```bash
   pnpm --dir packages/database migrate:deploy
   ```

5. Deploy and verify `/api/healthcheck` on EKARVO's domain. Enable **Deploy on push (webhooks)** for the selected branch using your GitHub App or repository webhook. [Coolify automatic deployments](https://coolify.io/docs/applications/deployments/automatic-deployments)

In Coolify’s managed Compose mode, add settings for the integrations you use directly in **Environment Variables**. Coolify passes runtime settings through its generated environment file. You can delete unused optional entries there once Coolify reloads the updated Compose configuration. [Web environment example](apps/web/.env.example) · [Coolify Compose env files](https://coolify.io/docs/applications/builds/docker-compose#env-files-from-the-repository)

For email sign-in, set `NEXT_PUBLIC_AUTH_EMAIL=true`, `NEXT_PUBLIC_EMAIL_CLIENT=resend`, `NEXT_PUBLIC_SUPPORT_MAIL`, and `RESEND_API_KEY`. Keep server credentials runtime-only. For the public build arguments declared in `Dockerfile.web`, make any configured values available at build time and runtime, then rebuild after changing them.

The stack runs the Next.js web app. PostgreSQL and any optional Inngest or FastAPI services run separately.

### Run the web container locally

Set the required values in a gitignored root `.env` or export them in your shell. Use `NEXT_PUBLIC_URL=http://localhost:3010` and a database address reachable from Docker. To open the app locally, publish the port to loopback for this run:

```bash
docker compose build web
docker compose run --rm -p 127.0.0.1:3010:3010 web
```

For an optional setting, pass `-e KEY` to `docker compose run` to use its value from your shell or root `.env`. For optional public settings declared in `Dockerfile.web`, also pass `--build-arg KEY=value` to `docker compose build`.

## 🧱 Project Layout

```text
saas-forge/
├── apps/
│   ├── web/                  # Next.js app + scaffold/download API
│   ├── desktop/              # Electron app
│   └── mobile/               # Expo app
├── packages/
│   ├── auth/                 # Better Auth setup and clients
│   ├── database/             # Prisma schema, client, and seed scripts
│   ├── email/                # Resend + React Email integration
│   ├── observability/        # Logging utilities
│   └── ui/                   # Shared UI components, blocks, and helpers
├── scripts/
│   ├── cli.js                # Repo bootstrap CLI
│   ├── bump-template-version.mjs
│   │                         # Boilerplate version bump + template restage
│   ├── publish-template-branch.mjs
│   │                         # Publish template branch and version tag
│   └── sync-template.mjs     # Root-to-template sync tool
├── templates/
│   └── saas-boilerplate/     # Shipped SaaS starter source
├── template-overrides/
│   └── saas-boilerplate/     # Intentional starter-only differences
└── .generated/
    └── saas-boilerplate/     # Clean staged starter used for validation/builds
```

Only `templates/saas-boilerplate` is part of the released template workflow today. Other directories inside `templates/` are not documented here because they are not user-ready.

## 🧪 Commands

### Root workspace

| Task | Command |
|---|---|
| Start all apps | `pnpm dev` |
| Build all workspaces | `pnpm build` |
| Lint all workspaces | `pnpm lint` |
| Typecheck all TypeScript workspaces | `pnpm typecheck` |
| Run all tests | `pnpm test` |
| Run coverage | `pnpm test:coverage` |
| Build web Docker image | `pnpm docker:build:web` |
| Start Docker web on its Compose network | `pnpm docker:up` |
| Format Markdown/TS/TSX | `pnpm format` |

### Single app or package checks

| Task | Command |
|---|---|
| Web dev | `pnpm --dir apps/web dev` |
| Web build | `pnpm --dir apps/web build` |
| Web typecheck | `pnpm --dir apps/web typecheck` |
| Mobile dev | `pnpm --dir apps/mobile dev` |
| Desktop dev | `pnpm --dir apps/desktop dev` |

### Database

| Task | Command |
|---|---|
| Generate Prisma client | `pnpm generate` |
| Check env and services | `pnpm doctor --check` |
| Run local migrations | `pnpm migrate` |
| Deploy production migrations | `pnpm --dir packages/database migrate:deploy` |
| Seed database | `pnpm seed` |
| Reset database | `pnpm reset` |

### Starter template workflow

| Task | Command |
|---|---|
| Sync template from root | `pnpm template:sync` |
| Check template drift | `pnpm template:check-sync` |
| Stage clean starter copy | `pnpm template:stage` |
| Bump boilerplate version + restage | `pnpm template:version <semver>` |
| Stage + install + Prisma generate | `pnpm template:prepare` |
| Build staged starter | `pnpm template:build` |
| Test staged starter | `pnpm template:test` |
| Starter coverage | `pnpm template:test:coverage` |
| Publish template branch + tag | `pnpm template:publish --version <semver>` |

### Notes on template sync

- `templates/saas-boilerplate` is the managed starter source.
- `.generated/saas-boilerplate` is the clean staged copy used for template validation and root build tracing.
- `pnpm build` stages the starter first because `/api/scaffold` packages the clean staged copy.
- `pnpm template:check-sync` fails if generated artifacts such as `node_modules`, `.next`, `.turbo`, `coverage`, `dist`, or `build` are present inside the managed template tree.

### Push a new boilerplate version to GitHub

When you want to release a new starter version such as `1.0.1`, use this flow:

1. Bump the boilerplate version metadata and restage the managed template:

```bash
pnpm template:version 1.0.1
```

2. Verify the template is synced cleanly before pushing:

```bash
pnpm template:check-sync
```

If you changed template-managed files manually and did not use `pnpm template:version`, run:

```bash
pnpm template:stage
pnpm template:check-sync
```

3. Review the changed files:

```bash
git status
git diff
```

4. Commit the version bump on `main` and push it:

```bash
git add package.json template-sync.manifest.json template-overrides/saas-boilerplate/package.json templates/saas-boilerplate .generated/saas-boilerplate scripts/bump-template-version.mjs README.md
git commit -m "chore: release boilerplate v1.0.1"
git push origin main
```

5. Publish the template branch and tag:

```bash
pnpm template:publish --version 1.0.1
```

This publishes:

- Branch: `template/saas-boilerplate`
- Tag: `template/v1.0.1`
- Version file inside the starter: `.boilerplate-version`

Use this to preview the version bump without editing files:

```bash
pnpm template:version --dry-run 1.0.1
```

Use this to publish the template branch locally without pushing:

```bash
pnpm template:publish --version 1.0.1 --no-push
```

## 🤝 Contributing and Docs

- [Contributing guide](docs/CONTRIBUTING.md)
- [Security policy](docs/SECURITY.md)
- [Changelog](docs/CHANGELOG.md)

If you change shared SaaS behavior, make the change in the root repo first and then propagate it with `pnpm template:sync`.

## 💬 Support

- Email: [support@saasforge.dev](mailto:support@saasforge.dev)
- Issues: [GitHub Issues](https://github.com/anoopkarnik/saas-forge/issues)
- Discussions: [GitHub Discussions](https://github.com/anoopkarnik/saas-forge/discussions)
- Repository: [github.com/anoopkarnik/saas-forge](https://github.com/anoopkarnik/saas-forge)

## 📝 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

## EKARVO landing page

`/landing` uses the EKARVO experience ported from `/home/anoop/Downloads/untitled`. Its components and interactive scene data live in `apps/web/components/landing/ekarvo/`; page styles are scoped in `apps/web/app/landing/ekarvo.css`. The briefing form uses the existing support email job and shows success only after the server accepts the request.

Landing, legal and public documentation content is maintained in the repository. The content editors, upload endpoint, provider configuration, AI content drafting, and content database models have been removed. The Prisma-generated `20261023112246_remove_cms` migration removes the eight old content tables. Apply checked-in migrations with `pnpm --dir packages/database migrate:deploy`; this does not reset the database. `prisma migrate reset` deletes existing data and is only appropriate for disposable databases.
