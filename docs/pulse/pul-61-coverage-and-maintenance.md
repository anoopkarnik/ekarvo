# PUL-61 coverage and maintenance

## Screen boundary

The December 5 execution plan sets the scope. Inventory the Pulse product and entry funnel, the workspace selector, BPO administration and platform BPO provisioning. General SaaS billing, CMS, generic support and unrelated marketing product lines are excluded unless they own a direct Pulse task.

Assign a canonical ID to a page, an independently actionable screen state, or a specified missing destination. Physical Next.js routes use their paths. Pulse page views use the actual `page` slug. Administrative tabs use `admin-<tab>`. Legacy suite links, conditional empty states, the receipt deep link, intelligence drawer, material embedded tabs and two proposed assurance destinations have their own rows. Cosmetic disclosures, pagination and combinations of filters belong to their parent. The identified surface count includes compatibility links and specified missing destinations. It is not a count of physical routes or implemented screens.

Compare `navigation.ts` role maps and compatibility resolver, the App Router page tree, `PulseWorkspace`, `FrontlineViews`, `PlanningViews`, `PulseAdmin`, the Pulse translations, route policy, and actual role authority. The separate Pulse reference graph helps locate product concepts. The Ekarvo integration worktree is the authority for current implementation.

## Roles and denominators

The 10 columns of authority in the role universe are four Pulse account roles, BPO IT, platform admin, organization member without a Pulse grant, anonymous visitor, and two separately specified account duties. The duties have policy definitions and no dedicated persisted grant in this baseline. The inventory is their complete Cartesian product with the discovered surfaces. Counts of conditional access include visitors to public routes and required session or account context.

Stable keys are `PUL61/<persona-key>/<screen-id>`. The same screen ID links to technical edges and findings. On a new route, add every role projection, including denied, then record the authoritative procedure guard independently of navigation. When a route is renamed, retain a compatibility record until the old URL has been removed. For shared changes, issue one finding and link the affected screen IDs.

## Evidence

A source route record establishes that the registry or component exposes the entry. It does not prove runtime or persistence. A browser route check covers the sampled persona, fixture and invocation only. L3 requires evidence of a persisted or authoritative input, and L4–L5 require workflow and regression evidence. Keep unsupported levels explicit. Normalize files as UTF-8 CSV using a CSV parser rather than line splitting. Validate unique keys, complete Cartesian coverage, trace links by exact screen ID, and findings against that same screen set. Keep evidence in the documentation directory and avoid including authenticated traces or sensitive payloads in Git.
