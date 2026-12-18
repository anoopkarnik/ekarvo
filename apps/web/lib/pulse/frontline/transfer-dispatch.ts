type Block = {
  kind: string;
  status: string;
  operatingDate: string;
  workerId: string | null;
  teamId: string;
  workTypeId: string | null;
  sourceId: string | null;
};

type Receipt = Omit<Block, "sourceId"> & { id: string; details: unknown };

/** Only the published recipient segment of an approved move authorizes a loan.
 * A manual reallocation also has a sourceId, but no transfer receipt. */
export function isTransferredBlock(block: Block, parent?: Receipt | null) {
  if (
    !parent ||
    !block.sourceId ||
    parent.id !== block.sourceId ||
    block.kind !== "SHIFT" ||
    block.status !== "PUBLISHED" ||
    parent.kind !== "SHIFT" ||
    parent.status !== "REPLACED" ||
    !block.workerId ||
    parent.workerId !== block.workerId ||
    parent.teamId !== block.teamId ||
    parent.operatingDate !== block.operatingDate ||
    !block.workTypeId ||
    parent.workTypeId === block.workTypeId
  )
    return false;
  const snapshot = (parent.details as { snapshot?: unknown } | null)?.snapshot;
  if (typeof snapshot !== "string") return false;
  try {
    const receipt = JSON.parse(snapshot);
    return (
      receipt?.sourceBlockId === parent.id &&
      receipt.workerId === block.workerId &&
      receipt.operatingDate === block.operatingDate &&
      receipt.donorId === parent.workTypeId &&
      receipt.recipientId === block.workTypeId
    );
  } catch {
    return false;
  }
}
