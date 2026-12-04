import views from "./pulsePrototypeViews.json" with { type: "json" };

/**
 * View models the prototype computes for its baseline scene (closed-week cohort
 * study, synthetic skills roster, cross-training simulations). Regenerate with
 * `node src/pulsePrototypeViews.snapshot.mjs <prototype dir>`.
 */
export const pulsePrototypeViews = views;
export type PulsePrototypeViews = typeof views;
