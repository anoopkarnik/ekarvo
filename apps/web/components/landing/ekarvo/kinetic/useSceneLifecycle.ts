"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { SceneStageSpec } from "./types";

export interface SceneLifecycleOptions {
  stages: readonly SceneStageSpec[];
  /** Total choreography duration in milliseconds (6–9s recommended). */
  durationMs?: number;
  /** Play once automatically upon entering the viewport. */
  autoPlay?: boolean;
  /** Initial stage index for SSR and first-frame presentation. */
  initialStage?: number;
  /** Controlled override from dev gallery or test harness. */
  forcedReducedMotion?: boolean;
  /** Controlled stage override from dev gallery. */
  forcedStage?: number;
  /** Optional continuous repeat; defaults to false (play once & hold completed composition). */
  loop?: boolean;
}

export interface SceneLifecycleState {
  containerRef: RefObject<HTMLDivElement | null>;
  inView: boolean;
  hasEntered: boolean;
  docHidden: boolean;
  reducedMotion: boolean;
  playing: boolean;
  completed: boolean;
  progress: number;
  stageIndex: number;
  stage: SceneStageSpec;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  replay: () => void;
  goToStage: (index: number) => void;
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

function resolveStageIndex(
  stages: readonly SceneStageSpec[],
  progress: number,
): number {
  let active = 0;
  for (let i = 0; i < stages.length; i += 1) {
    if (progress + 0.001 >= stages[i]!.at) {
      active = i;
    }
  }
  return active;
}

/**
 * Shared deterministic lifecycle for Ekarvo scenes:
 * - Plays once automatically on viewport entry (retaining final frame cleanly)
 * - Pauses off-screen via IntersectionObserver and when document is hidden
 * - Supports prefers-reduced-motion cleanly with meaningful static states
 * - Cleans up animation frames and observers on unmount
 */
export function useSceneLifecycle({
  stages,
  durationMs = 7400,
  autoPlay = true,
  initialStage = 0,
  forcedReducedMotion,
  forcedStage,
  loop = false,
}: SceneLifecycleOptions): SceneLifecycleState {
  const safeInitial = Math.max(0, Math.min(stages.length - 1, initialStage));
  const initialProgress = stages[safeInitial]?.at ?? 0;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [docHidden, setDocHidden] = useState(false);
  const [systemReduced, setSystemReduced] = useState(false);
  const [userPlaying, setUserPlaying] = useState(autoPlay);
  const [progress, setProgress] = useState(initialProgress);
  const [completed, setCompleted] = useState(false);

  const reducedMotion = forcedReducedMotion ?? systemReduced;
  const effectivePlaying =
    userPlaying &&
    !completed &&
    !reducedMotion &&
    (inView || hasEntered) &&
    !docHidden &&
    forcedStage === undefined;

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSystemReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibility = () => setDocHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver !== "function") {
      setInView(true);
      setHasEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setHasEntered(true);
      },
      { threshold: 0.14 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (forcedStage !== undefined) {
      const clampedIdx = Math.max(0, Math.min(stages.length - 1, forcedStage));
      setProgress(stages[clampedIdx]?.at ?? 0);
      return;
    }
    if (reducedMotion) {
      setProgress(1);
      setCompleted(true);
    }
  }, [forcedStage, reducedMotion, stages]);

  useEffect(() => {
    if (!effectivePlaying) return;
    let frameId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(64, now - lastTs);
      lastTs = now;
      setProgress((prev) => {
        const next = prev + dt / durationMs;
        if (next >= 1) {
          if (loop) return 0;
          setCompleted(true);
          setUserPlaying(false);
          return 1;
        }
        return next;
      });
      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [effectivePlaying, durationMs, loop]);

  const stageIndex =
    forcedStage !== undefined
      ? Math.max(0, Math.min(stages.length - 1, forcedStage))
      : resolveStageIndex(stages, progress);

  const stage = stages[stageIndex] ?? stages[0]!;

  const play = useCallback(() => {
    setCompleted(false);
    setUserPlaying(true);
  }, []);

  const pause = useCallback(() => setUserPlaying(false), []);

  const togglePlay = useCallback(() => {
    setUserPlaying((p) => {
      if (!p) setCompleted(false);
      return !p;
    });
  }, []);

  const replay = useCallback(() => {
    setCompleted(false);
    setProgress(0);
    setUserPlaying(true);
  }, []);

  const goToStage = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(stages.length - 1, index));
      setCompleted(clamped === stages.length - 1);
      setProgress(clamp01(stages[clamped]?.at ?? 0));
    },
    [stages],
  );

  return {
    containerRef,
    inView,
    hasEntered,
    docHidden,
    reducedMotion,
    playing: effectivePlaying,
    completed,
    progress,
    stageIndex,
    stage,
    play,
    pause,
    togglePlay,
    replay,
    goToStage,
  };
}
