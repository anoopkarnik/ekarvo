"use client";

import { useEffect, useRef, useState } from "react";
import cachedRecording from "@/public/audio/products-conversation/manifest.json";
import {
  buildConversationTimeline,
  type ConversationAudioManifest,
} from "./conversationScript";

const recording: ConversationAudioManifest = cachedRecording;
const timeline = buildConversationTimeline(recording);
const waveformSamples = 36;
const idleBars = Array.from({ length: waveformSamples }, (_, index) => {
  const profile = recording.turns[0]?.waveform ?? [];
  return Math.max(
    0.12,
    profile[Math.floor((index * profile.length) / waveformSamples)] ?? 0.12,
  );
});

function recordedWave(timeMs: number) {
  const slot = timeline.slots.find(({ slotEndMs }) => timeMs < slotEndMs);
  const waveform = recording.turns.find(
    ({ id }) => id === slot?.turn.id,
  )?.waveform;
  if (!slot || !waveform || timeMs >= slot.audioEndMs) {
    return idleBars.map(() => 0.12);
  }
  const position = (timeMs - slot.startMs) / slot.durationMs;
  return idleBars.map((_, index) => {
    const time = position + (index - 17.5) / 100;
    const sample = waveform[Math.floor(time * waveform.length)] ?? 0.08;
    return Math.max(0.12, sample);
  });
}

export function useConversationRecording(forcedTimeMs?: number) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTimeMs, setCurrentTimeMs] = useState(
    forcedTimeMs ?? timeline.totalDurationMs,
  );
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [bars, setBars] = useState(idleBars);
  const hasStarted = useRef(false);

  useEffect(() => {
    if (!playing) return;
    let previous = -Infinity;
    let frame = 0;
    function readMediaClock(now: number) {
      const audio = audioRef.current;
      if (audio && !audio.paused && now - previous >= 32) {
        const actualTime = Math.min(
          audio.currentTime * 1000,
          timeline.totalDurationMs,
        );
        previous = now;
        setCurrentTimeMs(actualTime);
        setBars(recordedWave(actualTime));
      }
      frame = requestAnimationFrame(readMediaClock);
    }
    frame = requestAnimationFrame(readMediaClock);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function seek(timeMs: number) {
    const target = Math.max(0, Math.min(timeMs, timeline.totalDurationMs));
    if (audioRef.current) audioRef.current.currentTime = target / 1000;
    hasStarted.current = true;
    setCurrentTimeMs(target);
    setBars(recordedWave(target));
  }

  function fail() {
    setUnavailable(true);
    setLoading(false);
    setPlaying(false);
  }

  function play(restart = false) {
    const audio = audioRef.current;
    if (!audio) return;
    if (unavailable) {
      setUnavailable(false);
      audio.load();
    }
    if (restart || !hasStarted.current || audio.ended) seek(0);
    setPlaying(true);
    setLoading(audio.readyState < 3);
    void audio.play()?.catch((error: DOMException) => {
      if (error.name !== "AbortError") fail();
    });
  }

  function pause() {
    audioRef.current?.pause();
    setLoading(false);
    setPlaying(false);
  }

  return {
    audioRef,
    audioUrl: recording.audioUrl,
    timeline,
    currentTimeMs,
    playing,
    loading,
    unavailable,
    bars,
    seek,
    play,
    pause,
    fail,
    onWaiting: () => setLoading(true),
    onPlaying: () => setLoading(false),
    onEnded: () => {
      setPlaying(false);
      setLoading(false);
      setCurrentTimeMs(timeline.totalDurationMs);
    },
  };
}
