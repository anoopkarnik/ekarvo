export type SceneId =
  | "operational-layers"
  | "expertise-assembly"
  | "execution-fabric"
  | "multimodal-workspace"
  | "outcome-feedback"
  | "platform-architecture"
  | "connected-hero";

export type PlatformMode = "business" | "technology" | "governance";

export type SceneStageSpec = {
  id: string;
  label: string;
  caption: string;
  /** Progress marker in [0, 1] when animating continuously. */
  at: number;
};

export type WorkObjectSpec = {
  id: string;
  title: string;
  queue: string;
  volume: number;
  cutoff: string;
  skillId: string;
  status: "arriving" | "planned" | "routing" | "verified" | "exception";
};

export type SignalPoint = {
  x: number;
  y: number;
};

export type ExecutionMechanismKind =
  | "api"
  | "browser"
  | "document"
  | "conversation"
  | "deterministic"
  | "human";
