# Ekarvo public website redesign

8 December 2026 · `hemanth/pulse-dev`

## What changed

- Products carries a capacity decision from Pulse into Drive. Its recorded conversation and planning view use the same 1,200-request scenario. The service request then carries its source and policy through five work surfaces.
- Pulse presents seven suites and four role perspectives. Its planning exhibit uses the existing decision model and shows the donor floor, contribution, and approval conditions.
- Drive follows a service change through policy, reusable expertise, different execution environments, and receipt verification. Accounts payable is an optional case.
- Platform, Approach, and Trust show the handoffs between people and systems, model a delivery cutoff, and make the approval and evidence boundaries visible.
- Company leads with original editorial imagery about India’s delivery economy. Industries offers five workflow paths. Contact preserves the request contract and adapts the agenda to the visitor’s interest.

Product experiences on the marketing site use controlled examples. The cinematic landing page, authenticated Pulse, and protected demos retain their existing implementation. Product and release constraints are recorded in the [prior release record](public-website-release-2026-12-06.md) and [Pulse application documentation](../pulse/README.md).

## Media and verification

Jordan Malik’s portrait depicts a fictional operations lead. The 54.5-second Products conversation uses offline neural voices. The audio file is the source of timing for speaker changes, transcript, waveform, and planning outcomes. Drive retains its separate recorded case.

The ten reference plates informed hierarchy, product depth, and the movement of business objects. Site interactions use React, the existing Motion dependency, and SVG and CSS. No dependency was added.

The broad web test run passed 757 tests. The baseline doctor test suite still cannot import the missing `scripts/doctor.mjs`.

The production build passed. An independent Chromium review covered 21 public route entries at desktop and mobile widths, with additional 320px and 1024px checks for the core pages. The review exercised both recordings, product scenarios, keyboard controls, and eight route-boundary checks. Nineteen interaction cases and five accessibility and layout cases passed in isolated Playwright runs.
