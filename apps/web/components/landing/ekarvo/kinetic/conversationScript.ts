export type SpeakerId = "jordan" | "ekarvo";

export interface ConversationTurn {
  id: string;
  index: number;
  speaker: SpeakerId;
  speakerName: string;
  speakerRole: string;
  voicePersona: string;
  text: string;
  /** Inter-turn pause in milliseconds before advancing (600-1000ms before Ekarvo replies). */
  pauseAfterMs: number;
  /** Calibrated duration in ms used before generated Gemini audio manifest is present (updated from ffprobe once generated). */
  defaultDurationMs: number;
  /** Stage key triggered during this turn. */
  analysisStage:
    | "intake"
    | "capacity_gap"
    | "reallocation"
    | "automation"
    | "manual_risk"
    | "combined_plan";
  /** Approximate beat points within the turn [0..1] for finer analysis synchronization. */
  cueBeatRatio?: number;
}

export interface GeneratedTurnAsset {
  id: string;
  audioUrl: string;
  durationMs: number;
  /** Normalized [0..1] speech energy samples (28 bins across the turn) extracted from PCM/WAV. */
  waveform: number[];
}

export interface ConversationAudioManifest {
  model: string;
  audioUrl: string;
  voices: Record<SpeakerId, string>;
  generatedAt: string;
  turns: GeneratedTurnAsset[];
}

export const CONVERSATION_TURNS: readonly ConversationTurn[] = [
  {
    id: "turn-01",
    index: 0,
    speaker: "jordan",
    speakerName: "Jordan",
    speakerRole: "Operations Lead",
    voicePersona: "Conversational Indian English male",
    text: "Hey, can we take on another two hundred invoices next week without pushing our existing work back?",
    pauseAfterMs: 750,
    defaultDurationMs: 6255,
    analysisStage: "intake",
  },
  {
    id: "turn-02",
    index: 1,
    speaker: "ekarvo",
    speakerName: "Ekarvo",
    speakerRole: "Operating Intelligence",
    voicePersona: "Calm, articulate female advisor",
    text: "We're a little tight. We've got capacity for one thousand invoices, and that would take us to twelve hundred… but there is a way to make it work.",
    pauseAfterMs: 450,
    defaultDurationMs: 7235,
    analysisStage: "capacity_gap",
    cueBeatRatio: 0.25,
  },
  {
    id: "turn-03",
    index: 2,
    speaker: "jordan",
    speakerName: "Jordan",
    speakerRole: "Operations Lead",
    voicePersona: "Conversational Indian English male",
    text: "Okay. What would you change?",
    pauseAfterMs: 720,
    defaultDurationMs: 2501,
    analysisStage: "capacity_gap",
  },
  {
    id: "turn-04",
    index: 3,
    speaker: "ekarvo",
    speakerName: "Ekarvo",
    speakerRole: "Operating Intelligence",
    voicePersona: "Calm, articulate female advisor",
    text: "We could move qualified capacity across to cover another one hundred and twenty. That leaves eighty invoices, which are suitable for automated matching, subject to the usual approval checks.",
    pauseAfterMs: 480,
    defaultDurationMs: 11282,
    analysisStage: "automation",
    cueBeatRatio: 0.42,
  },
  {
    id: "turn-05",
    index: 4,
    speaker: "jordan",
    speakerName: "Jordan",
    speakerRole: "Operations Lead",
    voicePersona: "Conversational Indian English male",
    text: "And if we keep everything manual?",
    pauseAfterMs: 750,
    defaultDurationMs: 1972,
    analysisStage: "manual_risk",
  },
  {
    id: "turn-06",
    index: 5,
    speaker: "ekarvo",
    speakerName: "Ekarvo",
    speakerRole: "Operating Intelligence",
    voicePersona: "Calm, articulate female advisor",
    text: "Then we'd still be eighty short. We'd need extra capacity, or we'd have to revisit the delivery date.",
    pauseAfterMs: 480,
    defaultDurationMs: 6362,
    analysisStage: "manual_risk",
  },
  {
    id: "turn-07",
    index: 6,
    speaker: "jordan",
    speakerName: "Jordan",
    speakerRole: "Operations Lead",
    voicePersona: "Conversational Indian English male",
    text: "Right. Show me the combined option.",
    pauseAfterMs: 720,
    defaultDurationMs: 2933,
    analysisStage: "combined_plan",
  },
  {
    id: "turn-08",
    index: 7,
    speaker: "ekarvo",
    speakerName: "Ekarvo",
    speakerRole: "Operating Intelligence",
    voicePersona: "Calm, articulate female advisor",
    text: "Here it is. Existing capacity, the proposed reallocation, and the eighty invoices eligible for automation. You can review the assumptions before approving anything.",
    pauseAfterMs: 0,
    defaultDurationMs: 10266,
    analysisStage: "combined_plan",
  },
] as const;

export interface TurnTimelineSlot {
  turn: ConversationTurn;
  startMs: number;
  audioEndMs: number;
  slotEndMs: number;
  durationMs: number;
}

export function buildConversationTimeline(
  manifest?: ConversationAudioManifest | null,
): { slots: TurnTimelineSlot[]; totalDurationMs: number } {
  let cursor = 0;
  const slots: TurnTimelineSlot[] = [];

  for (const turn of CONVERSATION_TURNS) {
    const asset = manifest?.turns.find((t) => t.id === turn.id);
    const durationMs = asset?.durationMs ?? turn.defaultDurationMs;
    const startMs = cursor;
    const audioEndMs = startMs + durationMs;
    const slotEndMs = audioEndMs + turn.pauseAfterMs;
    slots.push({ turn, startMs, audioEndMs, slotEndMs, durationMs });
    cursor = slotEndMs;
  }

  return { slots, totalDurationMs: cursor };
}

export interface AnalysisSnapshot {
  activeTurnIndex: number;
  isThinkingPause: boolean;
  demand: number;
  baseCapacity: number;
  reallocated: number;
  automated: number;
  uncoveredGap: number;
  showCommitments: boolean;
  showConstraint: boolean;
  showInterventions: boolean;
  highlightManualRisk: boolean;
  showCombinedPlan: boolean;
  reviewReady: boolean;
  statusHeadline: string;
  constraintCopy: string;
}

export function deriveAnalysisSnapshot(
  currentTimeMs: number,
  slots: readonly TurnTimelineSlot[],
): AnalysisSnapshot {
  if (slots.length === 0) {
    return {
      activeTurnIndex: 0,
      isThinkingPause: false,
      demand: 1200,
      baseCapacity: 1000,
      reallocated: 120,
      automated: 80,
      uncoveredGap: 0,
      showCommitments: true,
      showConstraint: true,
      showInterventions: true,
      highlightManualRisk: false,
      showCombinedPlan: true,
      reviewReady: true,
      statusHeadline: "1,000 + 120 + 80 = 1,200 invoices planned",
      constraintCopy:
        "The plan requires confirmed donor capacity and approved eligibility for automated matching.",
    };
  }

  let activeIdx = 0;
  let isThinkingPause = false;
  let localRatio = 0;

  for (let i = 0; i < slots.length; i++) {
    const s = slots[i]!;
    if (currentTimeMs >= s.startMs && currentTimeMs <= s.slotEndMs) {
      activeIdx = i;
      isThinkingPause = currentTimeMs > s.audioEndMs;
      localRatio = Math.max(
        0,
        Math.min(1, (currentTimeMs - s.startMs) / Math.max(1, s.durationMs)),
      );
      break;
    }
    if (currentTimeMs > s.slotEndMs) {
      activeIdx = i;
      localRatio = 1;
    }
  }

  // Stage-driven deterministic synchronization tied directly to the 8 conversation turns
  const baseCapacity = 1000;
  const demand = 1200;

  // Before Ekarvo's second half of turn 4, reallocation ramps first then automation
  let reallocated = 0;
  let automated = 0;
  let showConstraint = false;
  let showInterventions = false;
  let highlightManualRisk = false;
  let showCombinedPlan = false;
  let reviewReady = false;
  let statusHeadline =
    "Evaluating +200 incoming invoices on top of 1,000 committed";
  let constraintCopy =
    "Existing manual team holds 1,000 weekly invoices; adding 200 pushes demand to 1,200.";

  if (activeIdx === 0) {
    statusHeadline =
      "Incoming ask: 1,000 existing + 200 new invoices (1,200 total)";
    constraintCopy =
      "Checking qualified capacity across AP Close and donor queues for next week.";
  } else if (activeIdx === 1 || activeIdx === 2) {
    showConstraint = true;
    statusHeadline =
      "Capacity gap surfaced: 1,000 qualified vs. 1,200 demand (−200)";
    constraintCopy =
      "The current plan falls 200 invoices short of next week's requested volume.";
  } else if (activeIdx === 3) {
    showConstraint = true;
    showInterventions = true;
    reallocated =
      localRatio >= (slots[activeIdx]!.turn.cueBeatRatio ?? 0.42) ? 120 : 0;
    automated = localRatio >= 0.57 ? 80 : 0;
    statusHeadline = "Checking availability of qualified staff";
    constraintCopy = "A transfer must preserve the source queues’ commitments.";
    if (reallocated) {
      statusHeadline = "With qualified staff reassigned, 80 invoices remain";
      constraintCopy =
        "Qualified staff can cover 120 more invoices if their source queues retain enough capacity.";
    }
    if (automated) {
      statusHeadline =
        "120 more invoices through staffing and 80 through approved matching";
      constraintCopy =
        "The remaining 80 invoices are eligible for automated matching, subject to approval.";
    }
  } else if (activeIdx === 4 || activeIdx === 5) {
    showConstraint = true;
    showInterventions = true;
    reallocated = 120;
    automated = 0;
    highlightManualRisk = true;
    statusHeadline = "Manual-only path: 1,120 covered · 80 invoices short";
    constraintCopy =
      "Keeping all queues manual leaves an 80-invoice deficit requiring overtime or a pushed delivery date.";
  } else if (activeIdx === 6) {
    showConstraint = true;
    showInterventions = true;
    reallocated = 120;
    statusHeadline = "Compare the manual plan with approved matching";
    constraintCopy =
      "The manual plan still leaves 80 invoices outside next week’s capacity.";
  } else {
    showConstraint = true;
    showInterventions = true;
    reallocated = 120;
    automated = 80;
    showCombinedPlan = true;
    reviewReady = localRatio >= 0.68;
    statusHeadline = "Combined plan: 1,000 + 120 + 80 = 1,200 invoices";
    constraintCopy =
      "The combined option reaches 1,200 planned invoices if staffing and invoice eligibility are confirmed.";
  }

  return {
    activeTurnIndex: activeIdx,
    isThinkingPause,
    demand,
    baseCapacity,
    reallocated,
    automated,
    uncoveredGap: Math.max(
      0,
      demand - (baseCapacity + reallocated + automated),
    ),
    showCommitments: true,
    showConstraint,
    showInterventions,
    highlightManualRisk,
    showCombinedPlan,
    reviewReady,
    statusHeadline,
    constraintCopy,
  };
}
