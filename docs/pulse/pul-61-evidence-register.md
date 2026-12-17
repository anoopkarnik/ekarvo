# PUL-61 evidence register

Audited source revision `0be4414b3f0c043b13a48dd840519959f6601c6f` on `origin/hemanth/pulse-dev`. Playwright exercised this checkout on `localhost:3161` on 14 December 2026 IST. PostgreSQL database `pulse_pul61_audit` was a disposable local copy of the existing synthetic fixture. It contained Meridian Healthcare and a newer unrelated operating-model table from the fixture source. The audited code used its own generated Prisma client and baseline Pulse procedures. Product inspection was read-only. Sign-ins created disposable authentication sessions.

Each browser evidence ID is `B-<ROLE>-<SCREEN>` with punctuation in the screen converted to underscores and letters in uppercase. The browser pass used supported Better Auth sign-in, separate Chromium contexts and direct route navigation. It checked each resulting browser heading, matching operational sidebar link, page errors and local API responses of 400 or greater through the observation window. Admin navigation uses its own tab controls. Screenshots are cropped to the content area of synthetic screens. Authenticated trace archives remain local because request snapshots can contain session metadata.

`RENDERED` records a screen and at least one content heading. This is page-entry evidence. `SHELL ONLY` records a visible heading without an independently observed content landmark in that window. `FALLBACK OBSERVED` records the safe rendered destination on a targeted denied access probe. Visible sidebar controls, account context, error handling, detailed data semantics, actions and durability each require further evidence when claimed. HTTP status in the browser table is the final document response. API status is recorded separately. Browser combinations absent from this register were not verified.

## Source and regression evidence

| ID | Related screens or concerns | Evidence at audited SHA | Result |
| --- | --- | --- | --- |
| S-NAV | Operational pages, admin tabs and legacy suite aliases | `apps/web/lib/pulse/navigation.ts:3–144` | Four operational roles, one role-specific hidden page, five BPO tabs, account and legacy fallbacks |
| S-ROUTE | `/pulse`, `/pulse/admin`, `/admin/bpos`, Pulse REST endpoints | `apps/web/lib/route-policy.ts:104–116` | Session entry, platform admin constraint and registered Pulse API entry policy |
| S-ACCESS | Operational grants, workers, BPO IT and provisioning | `apps/web/lib/pulse/access.ts:12–150`, `apps/web/lib/pulse/frontline/scope.ts:23–55` | Authoritative checks distinguished from shell navigation |
| T-FOCUSED | Pulse services, authorization predicates and registry | `pnpm --dir apps/web exec vitest run --maxWorkers 2 lib/pulse tests/integration/routePolicy.test.ts trpc/routers/__tests__/apiRegistry.test.ts` | 35 files passed, one skipped. 220 tests passed, one skipped. |

## Browser observations

The sample contains 57 observations. 5 fallback observed, 51 rendered, 1 shell only.

| Evidence ID | Persona | Screen / check | Requested → final | First heading and sample landmark | Sidebar link | Result / status | IST | Screenshot |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B-COO_EXECUTIVE-PORTFOLIO | COO_EXECUTIVE | portfolio | `/pulse?page=portfolio` | Command center · Peak exposure of 269.1 FTE hits in W+16 (2027-02-22) | Visible | RENDERED / 200 | 22:38:41 | [PNG](pul-61-evidence/coo_executive-portfolio.png) |
| B-COO_EXECUTIVE-FORECAST | COO_EXECUTIVE | forecast | `/pulse?page=forecast` | Demand & FTE outlook · Demand & FTE outlook | Visible | RENDERED / 200 | 22:38:59 | NOT CAPTURED |
| B-COO_EXECUTIVE-CONTRACT_MARGIN | COO_EXECUTIVE | contract-margin | `/pulse?page=contract-margin` | Contract & margin · Contract and invoice bridge | Visible | RENDERED / 200 | 22:39:08 | NOT CAPTURED |
| B-COO_EXECUTIVE-PORTFOLIO_ECONOMICS | COO_EXECUTIVE | portfolio-economics | `/pulse?page=portfolio-economics` | Portfolio economics · Can we offer a client discount? | Visible | RENDERED / 200 | 22:39:11 | NOT CAPTURED |
| B-COO_EXECUTIVE-QUALITY_COVERAGE | COO_EXECUTIVE | quality-coverage | `/pulse?page=quality-coverage` | Quality intelligence · Sampling plan & coverage denominator | Visible | RENDERED / 200 | 22:39:13 | NOT CAPTURED |
| B-COO_EXECUTIVE-CAPABILITY_RADAR | COO_EXECUTIVE | capability-radar | `/pulse?page=capability-radar` | Skills & development · Cross-Archetype Skills & Certification Readiness | Visible | RENDERED / 200 | 22:39:16 | NOT CAPTURED |
| B-COO_EXECUTIVE-WORK_REDESIGN | COO_EXECUTIVE | work-redesign | `/pulse?page=work-redesign` | Human–AI redesign · Which step can move? | Visible | RENDERED / 200 | 22:39:18 | NOT CAPTURED |
| B-COO_EXECUTIVE-DECISION_LAB | COO_EXECUTIVE | decision-lab | `/pulse?page=decision-lab` | Decision lab · Meridian Healthcare · Claims operations | Visible | RENDERED / 200 | 22:39:21 | NOT CAPTURED |
| B-COO_EXECUTIVE-DECISION_HISTORY | COO_EXECUTIVE | decision-history | `/pulse?page=decision-history` | Action center · Intervention receipts & decision log | Visible | RENDERED / 200 | 22:39:24 | [PNG](pul-61-evidence/coo_executive-decision-history.png) |
| B-COO_EXECUTIVE-DATA_FOUNDATION | COO_EXECUTIVE | data-foundation | `/pulse?page=data-foundation` | Data foundation · Observed effort | Visible | RENDERED / 200 | 22:39:27 | NOT CAPTURED |
| B-COO_EXECUTIVE-WORKSPACE_SETTINGS | COO_EXECUTIVE | workspace-settings | `/pulse?page=workspace-settings` | Dataset preset & demo reset · Meridian Healthcare | Visible | RENDERED / 200 | 22:39:29 | NOT CAPTURED |
| B-COO_EXECUTIVE-ENTERPRISE_DATASET | COO_EXECUTIVE | enterprise-dataset | `/pulse?page=enterprise-dataset` | Enterprise dataset · Enterprise Dataset Hub | Visible | RENDERED / 200 | 22:39:40 | NOT CAPTURED |
| B-COO_EXECUTIVE-PIPELINE_STARTS | COO_EXECUTIVE | pipeline-starts | `/pulse?page=pipeline-starts` | Pipeline & starts · Start calendar | Visible | RENDERED / 200 | 22:40:17 | NOT CAPTURED |
| B-IT_ADMIN-ADMIN_CLIENTS | IT_ADMIN | admin-clients | `/pulse/admin?tab=clients` | BPO administration · Client accounts | NOT APPLICABLE | RENDERED / 200 | 22:39:41 | NOT CAPTURED |
| B-IT_ADMIN-ADMIN_STRUCTURE | IT_ADMIN | admin-structure | `/pulse/admin?tab=structure` | BPO administration · Organization & roster | NOT APPLICABLE | RENDERED / 200 | 22:39:42 | NOT CAPTURED |
| B-IT_ADMIN-ADMIN_IMPORTS | IT_ADMIN | admin-imports | `/pulse/admin?tab=imports` | BPO administration · Data imports | NOT APPLICABLE | RENDERED / 200 | 22:39:44 | NOT CAPTURED |
| B-IT_ADMIN-ADMIN_MAPPING | IT_ADMIN | admin-mapping | `/pulse/admin?tab=mapping` | BPO administration · Source field mappings | NOT APPLICABLE | RENDERED / 200 | 22:39:45 | NOT CAPTURED |
| B-IT_ADMIN-DENIED_OPERATIONS_DESK | IT_ADMIN | denied-operations-desk | `/pulse?page=operations-desk` → `/pulse/admin` | BPO administration · People & client access | NOT APPLICABLE | FALLBACK OBSERVED / 200 | 22:39:47 | NOT CAPTURED |
| B-IT_ADMIN-ADMIN_MEMBERS | IT_ADMIN | admin-members | `/pulse/admin?tab=members` | BPO administration · People & client access | NOT APPLICABLE | RENDERED / 200 | 22:40:23 | NOT CAPTURED |
| B-OPERATOR-MY_DAY | OPERATOR | my-day | `/pulse?page=my-day` | My day · Your shift is on track. | Visible | RENDERED / 200 | 22:39:20 | [PNG](pul-61-evidence/operator-my-day.png) |
| B-OPERATOR-MY_QUALITY | OPERATOR | my-quality | `/pulse?page=my-quality` | My quality · Review history | Visible | RENDERED / 200 | 22:39:24 | NOT CAPTURED |
| B-OPERATOR-MY_DEVELOPMENT | OPERATOR | my-development | `/pulse?page=my-development` | My development · My learning objectives (0 open · 0 total) | Visible | RENDERED / 200 | 22:39:27 | NOT CAPTURED |
| B-OPERATOR-DENIED_CAPACITY_PLANNING | OPERATOR | denied-capacity-planning | `/pulse?page=capacity-planning` | My day · Your shift is on track. | Hidden | FALLBACK OBSERVED / 200 | 22:39:30 | NOT CAPTURED |
| B-OPERATOR-DENIED_PULSE_ADMIN | OPERATOR | denied-pulse-admin | `/pulse/admin` → `/pulse` | My day · Your shift is on track. | Hidden | FALLBACK OBSERVED / 200 | 22:39:32 | NOT CAPTURED |
| B-OPERATOR-MY_REQUESTS | OPERATOR | my-requests | `/pulse?page=my-requests` | My requests · Request time off or absence | Visible | RENDERED / 200 | 22:40:33 | NOT CAPTURED |
| B-OPERATOR-ASSIGNED_WORK | OPERATOR | assigned-work | `/pulse?page=assigned-work` | My work & coaching · Accepted output (metric label) | Visible | RENDERED / 200 | 22:41:59 | NOT CAPTURED |
| B-OPS_MANAGER-OPERATIONS_DESK | OPS_MANAGER | operations-desk | `/pulse?page=operations-desk` | Operations desk · 90 units need coverage on connected intraday shift. | Visible | RENDERED / 200 | 22:38:41 | [PNG](pul-61-evidence/ops_manager-operations-desk.png) |
| B-OPS_MANAGER-FORECAST | OPS_MANAGER | forecast | `/pulse?page=forecast` | Demand & FTE outlook · Demand & FTE outlook | Visible | RENDERED / 200 | 22:38:59 | NOT CAPTURED |
| B-OPS_MANAGER-CAPACITY_PLANNING | OPS_MANAGER | capacity-planning | `/pulse?page=capacity-planning` | Capacity planning · Weekly capacity planning | Visible | RENDERED / 200 | 22:39:01 | [PNG](pul-61-evidence/ops_manager-capacity-planning.png) |
| B-OPS_MANAGER-WHOLE_DAY_ALLOCATIONS | OPS_MANAGER | whole-day-allocations | `/pulse?page=whole-day-allocations` | Whole-day allocations · Split or reallocate a shift block | Visible | RENDERED / 200 | 22:39:09 | NOT CAPTURED |
| B-OPS_MANAGER-WORK_QUEUES | OPS_MANAGER | work-queues | `/pulse?page=work-queues` | Work management · Shift handoffs | Visible | RENDERED / 200 | 22:39:11 | NOT CAPTURED |
| B-OPS_MANAGER-LEAVE_AVAILABILITY | OPS_MANAGER | leave-availability | `/pulse?page=leave-availability` | Team requests · Request time off or absence | Visible | RENDERED / 200 | 22:39:13 | NOT CAPTURED |
| B-OPS_MANAGER-TEAM_PERFORMANCE | OPS_MANAGER | team-performance | `/pulse?page=team-performance` | Performance explorer · Recorded throughput & allocated time | Visible | RENDERED / 200 | 22:39:16 | NOT CAPTURED |
| B-OPS_MANAGER-QUALITY_COACHING | OPS_MANAGER | quality-coaching | `/pulse?page=quality-coaching` | Quality & coaching · Investigate before choosing an intervention | Visible | RENDERED / 200 | 22:39:18 | NOT CAPTURED |
| B-OPS_MANAGER-ONBOARDING_TRACKER | OPS_MANAGER | onboarding-tracker | `/pulse?page=onboarding-tracker` | Onboarding tracker · Lifecycle stage, prerequisite clearance & allocation | Visible | RENDERED / 200 | 22:39:21 | NOT CAPTURED |
| B-OPS_MANAGER-WORK_REDESIGN | OPS_MANAGER | work-redesign | `/pulse?page=work-redesign` | Human–AI redesign · Which step can move? | Visible | RENDERED / 200 | 22:39:26 | NOT CAPTURED |
| B-OPS_MANAGER-RECOVERY_OPTIONS | OPS_MANAGER | recovery-options | `/pulse?page=recovery-options` | Coverage options · Evaluate an interval | Visible | RENDERED / 200 | 22:39:28 | [PNG](pul-61-evidence/ops_manager-recovery-options.png) |
| B-OPS_MANAGER-DECISION_HISTORY | OPS_MANAGER | decision-history | `/pulse?page=decision-history` | Action center · Intervention receipts & decision log | Visible | RENDERED / 200 | 22:39:30 | [PNG](pul-61-evidence/ops_manager-decision-history.png) |
| B-OPS_MANAGER-ENTERPRISE_DATASET | OPS_MANAGER | enterprise-dataset | `/pulse?page=enterprise-dataset` | Enterprise dataset · Enterprise Dataset Hub | Visible | RENDERED / 200 | 22:39:32 | NOT CAPTURED |
| B-OPS_MANAGER-QUALITY_COVERAGE | OPS_MANAGER | quality-coverage | `/pulse?page=quality-coverage` | Quality intelligence · Sampling plan & coverage denominator | Hidden | RENDERED / 200 | 22:39:34 | NOT CAPTURED |
| B-OPS_MANAGER-WORK_COACHING | OPS_MANAGER | work-coaching | `/pulse?page=work-coaching` | Work execution & coaching · Create queue work | Visible | RENDERED / 200 | 22:40:17 | NOT CAPTURED |
| B-OPS_MANAGER-SKILLS_READINESS | OPS_MANAGER | skills-readiness | `/pulse?page=skills-readiness` | Skills & development · Cross-Archetype Skills & Certification Readiness | Visible | RENDERED / 200 | 22:40:20 | NOT CAPTURED |
| B-PUBLIC-LANDING | PUBLIC | /landing | `/landing` | Make ambition operational. · Work breaks at the handoff. | NOT APPLICABLE | RENDERED / 200 | 22:38:35 | NOT CAPTURED |
| B-PUBLIC-LANDING_PRODUCTS_OPERATIONS_OS | PUBLIC | /landing/products/operations-os | `/landing/products/operations-os` | Run the operation with the whole picture. · Seven suites. One operating environment. | NOT APPLICABLE | RENDERED / 200 | 22:38:36 | [PNG](pul-61-evidence/public-operations-os.png) |
| B-PUBLIC-SIGN_IN | PUBLIC | /sign-in | `/sign-in` | See it through · Sign in | NOT APPLICABLE | RENDERED / 200 | 22:38:39 | NOT CAPTURED |
| B-PUBLIC-PULSE | PUBLIC | /pulse | `/pulse` → `/landing` | Make ambition operational. · Work breaks at the handoff. | NOT APPLICABLE | FALLBACK OBSERVED / 200 | 22:38:42 | NOT CAPTURED |
| B-PUBLIC-ADMIN_BPOS | PUBLIC | /admin/bpos | `/admin/bpos` → `/landing` | Make ambition operational. · Work breaks at the handoff. | NOT APPLICABLE | FALLBACK OBSERVED / 200 | 22:38:56 | NOT CAPTURED |
| B-PUBLIC-LANDING_DEMO | PUBLIC | /landing/demo | `/landing/demo` | Test a decision and inspect its evidence. · Close a capacity gap.See the trade-offs. | NOT APPLICABLE | RENDERED / 200 | 22:41:53 | NOT CAPTURED |
| B-PUBLIC-SIGN_UP | PUBLIC | /sign-up | `/sign-up` | Create an account | NOT APPLICABLE | SHELL ONLY / 200 | 22:41:54 | NOT CAPTURED |
| B-PUBLIC-LANDING_PRODUCTS_OPERATIONS_OS_WORKFLOW_EXAMPLE | PUBLIC | /landing/products/operations-os#workflow-example | `/landing/products/operations-os#workflow-example` | Can we take on 200 more items? · What if someone is unexpectedly out? | NOT APPLICABLE | RENDERED / 200 | 22:41:56 | NOT CAPTURED |
| B-TEAM_LEAD-TEAM_DAY_BOARD | TEAM_LEAD | team-day-board | `/pulse?page=team-day-board` | Team day board · Team allocation | Visible | RENDERED / 200 | 22:38:58 | [PNG](pul-61-evidence/team_lead-team-day-board.png) |
| B-TEAM_LEAD-WORK_COACHING | TEAM_LEAD | work-coaching | `/pulse?page=work-coaching` | Work execution & coaching · Create queue work | Visible | RENDERED / 200 | 22:39:00 | NOT CAPTURED |
| B-TEAM_LEAD-QA_DESK | TEAM_LEAD | qa-desk | `/pulse?page=qa-desk` | QA desk · Review completed work output (Independent QA) | Visible | RENDERED / 200 | 22:39:08 | [PNG](pul-61-evidence/team_lead-qa-desk.png) |
| B-TEAM_LEAD-FORECAST_REVIEW | TEAM_LEAD | forecast-review | `/pulse?page=forecast-review` | Forecast review · Weekly forecasts for review | Visible | RENDERED / 200 | 22:39:11 | NOT CAPTURED |
| B-TEAM_LEAD-ONBOARDING_TRACKER | TEAM_LEAD | onboarding-tracker | `/pulse?page=onboarding-tracker` | Onboarding tracker · Lifecycle stage, prerequisite clearance & allocation | Visible | RENDERED / 200 | 22:39:13 | NOT CAPTURED |
| B-TEAM_LEAD-TEAM_REQUESTS | TEAM_LEAD | team-requests | `/pulse?page=team-requests` | Team requests · Request time off or absence | Visible | RENDERED / 200 | 22:39:16 | NOT CAPTURED |
| B-TEAM_LEAD-QUEUE_ASSIGNMENTS | TEAM_LEAD | queue-assignments | `/pulse?page=queue-assignments` | Queue assignments · Allocate work with coverage & track lifecycle | Visible | RENDERED / 200 | 22:40:17 | NOT CAPTURED |

## Read-only authorization probes

| Evidence ID | Persona | Procedure | Relationship | Expected | Observed |
| --- | --- | --- | --- | --- | --- |
| A-01 | OPERATOR | `pulse.frontline.board` | own account/my-day | 200 | 200  |
| A-02 | OPERATOR | `pulse.frontline.board` | own account/QA Desk | 403 | 403 FORBIDDEN |
| A-03 | OPERATOR | `pulse.dashboard` | own account/dashboard | 403 | 403 FORBIDDEN |
| A-04 | IT_ADMIN | `pulse.administration` | own BPO | 200 | 200  |
| A-05 | IT_ADMIN | `pulse.dashboard` | operational client | 403 | 403 FORBIDDEN |
| A-06 | OPS_MANAGER | `pulse.dashboard` | own account | 200 | 200  |
| A-07 | OPS_MANAGER | `pulse.dashboard` | other client account | 403 | 403 FORBIDDEN |

## Targeted handoff trace

**J-OPS-CAPACITY**. Jordan opened Operations Desk and clicked **Review capacity plan**. Capacity planning rendered its **Weekly capacity planning** landmark. The resulting query carried `page` only because the tested entry used the default account and operating date. The test establishes the rendered handoff from the default scope. Entry with an explicit non-default account, non-default operating date, and a selected queue still needs separate verification. The authenticated Playwright trace is held locally at `/tmp/pul61-jordan-readonly-trace.zip`.

**B-PUBLIC-LANDING_PRODUCTS_OPERATIONS_OS_WORKFLOW_EXAMPLE**. The public **Explore a decision** link reached the in-page example. Selecting overtime produced a 60-unit uncovered result from synthetic inputs. The observed interaction uses local client state.

**B-COO_EXECUTIVE-DECISION_HISTORY**. The Decision history sidebar link is present. The view at this revision rendered **Action center** as its first heading. The accompanying screenshot and route observation supply direct evidence for the PUL-57 terminology finding.

**B-OPERATOR-DENIED_CAPACITY_PLANNING**. The requested URL remained visible while navigation rendered **My day**. Authority evidence comes from the server-side probe rows in addition to this UI fallback.

## Cross-session persistence and negative-boundary probes

Executed on 14 December 2026 IST against the isolated local server (`http://localhost:3161`) backed by PostgreSQL database `pulse_pul61_audit` (`0be4414`, Meridian Healthcare anchor date `2026-11-09` and Sterling Health comparison account) using separate authenticated Playwright browser contexts for Jordan (`manager1@pulse-demo.test`), Dev (`teamlead01@pulse-demo.test`), Asha (`asha@pulse-demo.test`), and David (`coo@pulse-demo.test`).

| Evidence ID | Personas / contexts | Flow verified | Key observations | Result |
| --- | --- | --- | --- | --- |
| C-01 | Jordan (`OPS_MANAGER`), Dev (`TEAM_LEAD`), Asha (`OPERATOR`), David (`COO_EXECUTIVE`) | Unapproved preview & draft isolation | Jordan previewed recovery on `recovery-options` and `capacity-planning` without approving (`savedAllocBefore=0`); Dev (`team-day-board`) and Asha (`my-day`) saw `0` recovery receipts. Asha saved intake draft `PUL61-INT-863746d4`; Dev's pending intake list did not show the draft (`priorDraftHiddenFromDev=true`). | PASS |
| C-02 | Jordan → Dev → Asha (separate sessions) | Dated service recovery approval, refresh & receipt reopen | Jordan approved `approveTransfer` on `2026-11-09` (`Asha Rao · Denial follow-up → Appeals review`), refreshed `capacity-planning`, clicked **Open receipt** (`?page=capacity-planning&...&receipt=...SHIFT:BASE-1`), and refreshed again with `Expected uncovered units:` still visible. Separate Dev (`team-day-board`) and Asha (`my-day`) sessions both displayed the persisted receipt. | PASS |
| C-03 | Asha (`my-day`), David (`decision-history`), Jordan (`capacity-planning`) | Conflicting date, account & invalid input isolation | Asha on `date=2026-11-10` saw `0` `2026-11-09` receipts. David on `sterling` saw `0` Meridian receipts. Jordan received explicit alerts on `account=unavailable-account` (`The requested account is unavailable.`) and `date=invalid` (`The requested operating date is invalid.`). | PASS |
| C-04 | Asha → Dev (separate sessions) | Submitted intake & senior approval persistence | Asha submitted `PUL61-INT-SUB-3b7523` (`recordIntake`). Dev observed it in **Pending intake receipts** after reload, expanded and clicked **Approve receipt** (`approveIntake`), and Asha observed `Approved` status after reload. | PASS |
| C-05 | Jordan → Dev (separate sessions) | Weekly capacity assumption save & review visibility | Jordan saved capacity assumption `PUL61-CAP-7dd2c4` on `capacity-planning` (`q1`) and observed it after reload; Dev observed `PUL61-CAP-7dd2c4` in `forecast-review` (`team-lead01@pulse-demo.test` separate context). | PASS |
| C-06 | David (`COO_EXECUTIVE`) | Decision Lab simulation persistence & Decision History gap | David approved a simulated action on `decision-lab`; `Planning simulation` persisted in `decision-history` across reload. Page heading at `0be4414` remained `Action center` (PUL-57). Neither `Outcome review queue` nor `Financial close` existed at `0be4414` (`hasOutcomeQueueText=false`, `hasFinancialCloseText=false`). | PASS (baseline) / FAIL (PUL-57 heading) / MISSING (`PUL-66` assurance) |
| C-07 | David (`COO_EXECUTIVE`) / `FINANCE_CONTROLLER` / `OUTCOME_REVIEWER` | Post-window outcome `VERIFIED` transition & financial attestation | Source confirms `workflows.ts:500-566` enforces `ownerId !== userId`, `APPROVED` audit actor exclusion, closed observation window (`action.end <= now`), and observed records. Runtime `VERIFIED` transition after window close and `FINANCE_CONTROLLER`/`OUTCOME_REVIEWER` grant writes were not executed in `0be4414` (missing persisted duties & standalone review/close models). | NOT VERIFIED (runtime) / MISSING IMPLEMENTATION |
| C-08 | BPO IT / `OPS_MANAGER` / `TEAM_LEAD` | Leave/shift overlap write conflicts, REST import/export negative browser probes, non-default `Operations desk → Capacity planning` handoff | Source guards exist (`ensureNoOverlap`, `imports/route.ts`, `export/route.ts`), and `J-OPS-CAPACITY` covered default scope only; runtime overlap writes, REST 403 browser probes, and parameterized non-default queue handoff remain open. | NOT VERIFIED |
