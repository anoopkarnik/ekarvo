import { expect, it } from "vitest";
import { frontlineChangeInput } from "./input";

const receipt = {
  accountId: "account-a",
  organizationId: "organization-a",
  requestId: "e16a1001-10aa-42c7-98bc-0ad1e1235021",
  operatingDate: "2026-11-09",
  action: "recordIntake",
  subject: "REC-001",
  workTypeId: "queue-a",
  declaredUnits: 12,
  units: 12,
};

it("accepts a dated receipt and rejects inconsistent or oversized counts", () => {
  expect(frontlineChangeInput.safeParse(receipt).success).toBe(true);
  expect(
    frontlineChangeInput.safeParse({ ...receipt, units: 11 }).success,
  ).toBe(false);
  expect(
    frontlineChangeInput.safeParse({
      ...receipt,
      declaredUnits: 50001,
      units: 50001,
    }).success,
  ).toBe(false);
  expect(frontlineChangeInput.safeParse({ ...receipt, units: 0 }).success).toBe(
    false,
  );
});
