import { describe, expect, it } from "vitest";
import {
  EKARVO_CAPABILITIES,
  PULSE_SEVEN_PILLARS,
  getCapabilitiesForTier,
  getPublicCapabilities,
} from "./capabilities";

describe("ekarvo capability registry & tier exposure policy", () => {
  it("covers all seven Pulse capability pillars", () => {
    expect(PULSE_SEVEN_PILLARS.map((p) => p.pillar)).toEqual([
      "PLAN",
      "ORCHESTRATE",
      "PERFORM",
      "ASSURE",
      "DEVELOP",
      "ECONOMIZE",
      "TRANSFORM",
    ]);
    const pulsePillars = new Set(
      EKARVO_CAPABILITIES.filter((c) => c.product === "PULSE").map(
        (c) => c.pillar,
      ),
    );
    for (const { pillar } of PULSE_SEVEN_PILLARS) {
      expect(pulsePillars.has(pillar)).toBe(true);
    }
  });

  it("strips internal routes, procedures, formulas, and conceptual claims from Tier 1 public view", () => {
    const tier1 = getPublicCapabilities();
    expect(tier1.length).toBeGreaterThan(0);

    for (const item of tier1) {
      expect(Object.keys(item)).toEqual([
        "id",
        "title",
        "product",
        "pillar",
        "summary",
        "maturityBadge",
      ]);
      expect(item).not.toHaveProperty("apiProcedures");
      expect(item).not.toHaveProperty("dataSources");
      expect(item).not.toHaveProperty("securityControls");
      expect(item).not.toHaveProperty("summaryInternal");
      expect(item.id).not.toBe("drive.external-erp-auto-remediation");
      expect(item.id).not.toBe("studio.short-lived-demo-access");
    }
  });

  it("excludes conceptual items from validated production queries when requested", () => {
    const validatedOnly = getCapabilitiesForTier(2, { excludeConceptual: true });
    expect(
      validatedOnly.some((c) => c.maturity === "CONCEPTUAL" || c.maturity === "PLANNED"),
    ).toBe(false);
    expect(validatedOnly.some((c) => c.id === "studio.short-lived-demo-access")).toBe(
      true,
    );
  });
});
