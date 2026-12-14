import { createHash } from "node:crypto";
import type { RecoveryBoard } from "./recovery-preview";

/** Hash the operational inputs, independent of database row order. */
export function recoverySnapshot(
  board: RecoveryBoard,
  evidence: unknown[] = [],
): string {
  const ordered = <T>(rows: T[]) =>
    rows.map((row) => JSON.stringify(row)).sort();
  return createHash("sha256")
    .update(
      JSON.stringify({
        donor: board.donor,
        recipient: board.recipient,
        windowMinutes: board.windowMinutes ?? 480,
        anchorStart: board.anchorStart ?? null,
        people: ordered(board.people),
        shifts: ordered(board.shifts),
        conflicts: ordered(board.conflicts ?? []),
        leave: ordered(board.leave),
        activeWork: ordered(board.activeWork),
        blocked: ordered(board.blocked ?? []),
        observed: ordered(board.observed),
        evidence: ordered(evidence),
      }),
    )
    .digest("hex");
}
