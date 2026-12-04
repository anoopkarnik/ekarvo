import { pulsePrototype } from "@workspace/database/pulse-prototype";
import { describe, expect, it } from "vitest";
import { foundationView } from "./foundation";

const model = pulsePrototype.referenceFoundation as unknown as Parameters<
  typeof foundationView
>[0];
const accounts = [
  { key: "meridian", name: "Meridian Healthcare" },
  { key: "northstar", name: "Northstar Financial" },
  { key: "sterling", name: "Sterling Health" },
];

describe("data foundation projection", () => {
  it("matches the prototype's observed effort for the closed week", () => {
    const view = foundationView(model, accounts, {});
    expect(view.period).toBe("2026-11-02/2026-11-06");
    expect(view.accounts[0]).toMatchObject({
      productionPeople: 48,
      workedFte: 45.9,
      workedMinutes: 1836 * 60,
      leaveMinutes: 84 * 60,
    });
    // 38.275 displays as 38.28 with two-decimal formatting.
    expect(view.accounts[0]!.productionFte).toBeCloseTo(38.275, 6);
    expect(view.accounts[2]).toMatchObject({
      productionPeople: 40,
      workedFte: 38.3,
    });
    expect(view.evidence).toHaveLength(60);
    expect(view.invoices).toHaveLength(2);
  });

  it("filters the source trail to one person", () => {
    const person = "person:roster:meridian-001";
    const view = foundationView(model, accounts, { person });
    expect(view.person).toBe(person);
    expect(view.evidence.every((row) => row.person === "Arden Alder")).toBe(
      true,
    );
  });
});
