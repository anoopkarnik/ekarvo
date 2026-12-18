import { expect, it } from "vitest";
import { isTransferredBlock } from "./transfer-dispatch";

const block = {
  kind: "SHIFT",
  status: "PUBLISHED",
  sourceId: "original",
  teamId: "donor",
  workerId: "asha",
  operatingDate: "2026-12-19",
  workTypeId: "claims",
};
const receipt = {
  ...block,
  id: "original",
  status: "REPLACED",
  workTypeId: "billing",
  details: {
    snapshot: JSON.stringify({
      sourceBlockId: "original",
      workerId: "asha",
      operatingDate: block.operatingDate,
      donorId: "billing",
      recipientId: "claims",
    }),
  },
};
it("binds the recipient block to its exact approved move", () => {
  expect(isTransferredBlock(block, receipt)).toBe(true);
  expect(isTransferredBlock(block, null)).toBe(false);
  expect(
    isTransferredBlock(block, { ...receipt, details: { snapshot: "{" } }),
  ).toBe(false);
  expect(isTransferredBlock(block, { ...receipt, details: {} })).toBe(false);
});
it.each([
  { workerId: "other" },
  { sourceId: "other" },
  { teamId: "other" },
  { workTypeId: "billing" },
  { workTypeId: "other" },
  { operatingDate: "2026-12-20" },
  { status: "REPLACED" },
  { kind: "WORK" },
])("rejects a mismatched or superseded segment %j", (change) => {
  expect(isTransferredBlock({ ...block, ...change }, receipt)).toBe(false);
});
