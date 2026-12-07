import narration from "./conversationNarration.json";

export const speakers = {
  jordan: { name: "Jordan Malik", role: "Operations lead" },
  ekarvo: { name: "Ekarvo", role: "Operating intelligence" },
} as const;

export const decisions = {
  ask: {
    label: "Intake",
    headline: "Can we take 200 more?",
    detail:
      "An incoming batch would take next week’s queue from 1,000 to 1,200 requests.",
  },
  constraint: {
    label: "Constraint",
    headline: "200 requests short",
    detail:
      "The current team can cover the work already committed. The incoming batch needs another source of capacity.",
  },
  reallocate: {
    label: "Reallocate",
    headline: "Qualified staff cover 120",
    detail:
      "Reassign qualified time from a queue that can still meet its own commitments. The remaining gap is 80 requests.",
  },
  automate: {
    label: "Automate",
    headline: "80 meet the routing rules",
    detail:
      "The remaining requests are eligible for automated routing. A lead reviews the rules and confirms scope first.",
  },
  plan: {
    label: "Combined plan",
    headline: "1,200 requests covered in the plan",
    detail:
      "Review the transfer and routing assumptions before accepting the new work. The current commitments stay protected.",
  },
} as const;

export type SpeakerId = keyof typeof speakers;
export type DecisionStage = keyof typeof decisions;

export interface ConversationTurn {
  id: string;
  speaker: SpeakerId;
  text: string;
  pauseAfterMs: number;
  stage: DecisionStage;
}

export interface GeneratedTurnAsset {
  id: string;
  durationMs: number;
  waveform: number[];
}

export interface ConversationAudioManifest {
  audioUrl: string;
  turns: GeneratedTurnAsset[];
}

export interface TurnTimelineSlot {
  turn: ConversationTurn;
  startMs: number;
  audioEndMs: number;
  endMs: number;
  waveform: number[];
}

export function buildConversationTimeline(manifest: ConversationAudioManifest) {
  let cursor = 0;
  const slots = (narration as ConversationTurn[]).map(
    (turn): TurnTimelineSlot => {
      const asset = manifest.turns.find(
        (candidate) => candidate.id === turn.id,
      );
      if (!asset) throw new Error(`Missing conversation audio for ${turn.id}`);
      const startMs = cursor;
      const audioEndMs = startMs + asset.durationMs;
      cursor = audioEndMs + turn.pauseAfterMs;
      return {
        turn,
        startMs,
        audioEndMs,
        endMs: cursor,
        waveform: asset.waveform,
      };
    },
  );
  return { slots, totalDurationMs: cursor };
}

export function deriveAnalysisSnapshot(stage: DecisionStage) {
  const demand = 1200;
  const base = 1000;
  const reallocated =
    stage === "reallocate" || stage === "automate" || stage === "plan"
      ? 120
      : 0;
  const automated = stage === "automate" || stage === "plan" ? 80 : 0;
  const covered = base + reallocated + automated;
  return {
    demand,
    base,
    reallocated,
    automated,
    covered,
    remaining: demand - covered,
  };
}

export function findConversationSlot(
  timeMs: number,
  slots: readonly TurnTimelineSlot[],
) {
  return slots.find((slot) => timeMs < slot.endMs) ?? slots[slots.length - 1]!;
}
