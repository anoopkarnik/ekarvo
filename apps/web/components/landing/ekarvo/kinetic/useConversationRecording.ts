"use client";

import { useEffect, useRef, useState } from "react";
import recording from "@/public/audio/products-conversation/manifest.json";
import {
  buildConversationTimeline,
  findConversationSlot,
} from "./conversationScript";

const timeline = buildConversationTimeline(recording);

function samplePeak(timeMs: number) {
  const slot = findConversationSlot(timeMs, timeline.slots);
  if (timeMs >= slot.audioEndMs) return 0;
  const position = (timeMs - slot.startMs) / (slot.audioEndMs - slot.startMs);
  return slot.waveform[Math.floor(position * slot.waveform.length)] ?? 0;
}

const peaks = Array.from({ length: 140 }, (_, index) => {
  const bin = timeline.totalDurationMs / 140;
  const start = index * bin;
  return Math.max(
    samplePeak(start + bin / 4),
    samplePeak(start + bin / 2),
    samplePeak(start + (3 * bin) / 4),
  );
});

const playbackRates = [1, 1.25, 1.5] as const;

export function useConversationRecording(forcedTimeMs?: number) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const playRequest = useRef(0);
  const [currentTimeMs, setCurrentTimeMs] = useState(forcedTimeMs ?? 0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [rateIndex, setRateIndex] = useState(0);
  const playbackRate = playbackRates[rateIndex]!;

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    if (!playing) return;
    let previous = -Infinity;
    let frame = 0;
    function readMediaClock(now: number) {
      const audio = audioRef.current;
      if (audio && !audio.paused && !audio.seeking && now - previous >= 45) {
        previous = now;
        setCurrentTimeMs(
          Math.min(audio.currentTime * 1000, timeline.totalDurationMs),
        );
      }
      frame = requestAnimationFrame(readMediaClock);
    }
    frame = requestAnimationFrame(readMediaClock);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function seek(targetMs: number) {
    const target = Math.max(0, Math.min(targetMs, timeline.totalDurationMs));
    if (audioRef.current) audioRef.current.currentTime = target / 1000;
    setCurrentTimeMs(target);
  }

  function fail() {
    setUnavailable(true);
    setLoading(false);
    setPlaying(false);
  }

  function play(restart = false) {
    const audio = audioRef.current;
    if (!audio) return;
    const request = ++playRequest.current;
    if (unavailable) {
      setUnavailable(false);
      audio.load();
    }
    if (restart || audio.ended || currentTimeMs >= timeline.totalDurationMs)
      seek(0);
    else if (unavailable) audio.currentTime = currentTimeMs / 1000;
    setPlaying(true);
    setLoading(audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA);
    void audio.play()?.catch(() => {
      if (request === playRequest.current) fail();
    });
  }

  function onPause() {
    setPlaying(false);
    setLoading(false);
  }

  function pause() {
    playRequest.current++;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      setCurrentTimeMs(
        Math.min(audio.currentTime * 1000, timeline.totalDurationMs),
      );
    }
    onPause();
  }

  return {
    audioRef,
    audioUrl: recording.audioUrl,
    currentTimeMs,
    timeline,
    peaks,
    playing,
    loading,
    unavailable,
    playbackRate,
    cycleSpeed: () =>
      setRateIndex((index) => (index + 1) % playbackRates.length),
    seek,
    play,
    pause,
    fail,
    onPause,
    onWaiting: () => setLoading(true),
    onPlaying: () => setLoading(false),
    onEnded: () => {
      onPause();
      setCurrentTimeMs(timeline.totalDurationMs);
    },
  };
}
