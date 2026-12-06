# Public website release · 6 December 2026

## Design selection

The Products centerpiece follows one client commitment through a Pulse decision and a proposed Drive execution receipt. The cream panel shows a cropped Decision Lab exhibit from the integrated product. The dark green panel shows proposed authority, execution and evidence. Both products have their own route visible from the same composition.

Three visual concepts were reviewed. The delivery relay was selected for the direct connection from client commitment to the two products. The operating review presented detailed source and receipt information but crowded the opening message. The commitment blueprint conveyed governance but required too many separate visual objects in the first view. The implementation uses native HTML and SVG icons with the actual Pulse image crops. The generated concepts are visual references.

| Reference                                               | Cue used in the design direction                                                     |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [Apple MacBook Pro](https://www.apple.com/macbook-pro/) | Give the main product composition most of the first viewport below a short headline. |
| [Stripe Payments](https://stripe.com/payments)          | Connect one tangible business scenario to the related product surface.               |
| [Linear](https://linear.app/)                           | Crop real interface material at a readable scale and retain meaningful UI labels.    |
| [Palantir AIP](https://www.palantir.com/platforms/aip/) | Explain the relationship between a business action and its controls.                 |
| [Anthropic](https://www.anthropic.com/)                 | Use typography and clear language to keep governance legible.                        |

## Scope

This release covers Products, Pulse, Drive, Approach, Platform, Industries, Trust, Company and Contact in the Next.js application. The cinematic landing, authenticated Pulse and operational engines stay on their existing implementation paths. The worktree uses local `main`. Changes from `hemanth/pulse-dev` were used as reference, including the synthetic source for two cropped product images.

### Public evidence and access

- Pulse imagery shows a modeled capacity decision and a commercial study on synthetic data. The crops exclude full navigation, user identity and account labels.
- Drive and the Platform architecture are presented as proposed. Existing synthetic simulations remain available on the public demo route. The website does not add a public presenter route or change protected route policy.
- The existing support email pipeline accepts private-demo inquiries. The request is validated server-side, rate limited, and assigned a retry key. Acceptance requires a configured email provider and support inbox. Live mailbox delivery depends on runtime configuration and remains unverified.
- Company makes a public overview available. Investor material, confidential roadmap, market-size figures and unconfirmed integration claims are outside the public release copy.

## Verification and remaining evidence

| Check                                                        | Result                                                                                                                                                                                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Current development site on `hemanth/pulse-dev`              | Reviewed all 10 marketing route headings in a browser and captured the Products comparison view.                                                                                                                               |
| Production web build                                         | Passed. The route report includes the new Industries page and existing protected Pulse routes.                                                                                                                                 |
| Scoped marketing, form and route-policy tests                | 236 tests passed.                                                                                                                                                                                                              |
| Email package                                                | 17 tests passed.                                                                                                                                                                                                               |
| Full web tests                                               | 712 tests passed. A pre-existing doctor suite could not load because `scripts/doctor.mjs` is missing.                                                                                                                          |
| Browser accessibility, navigation and responsive screenshots | Playwright runner could not bind its local port. The screenshot assertions cover 1440, 1280, 768 and 390 pixels for the rebuilt routes. Installed application renders and page performance still require browser verification. |
| Live email receipt                                           | A mocked form and provider check covers rejection, retry and acceptance. Confirm delivery with the intended mailbox in a configured environment.                                                                               |

Run the marketing verification suite from a checkout that can bind a local server.

```sh
EKARVO_TEST_PORT=3041 pnpm --dir apps/web exec playwright test --config playwright.config.ts e2e/marketing-journey.spec.ts e2e/marketing-interactions.spec.ts e2e/marketing-parity.spec.ts
```
