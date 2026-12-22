// Microphone samples may only go to the signed-in, loopback-only desktop
// companion. Never follow an HTTP redirect or fall back to a hosted service.
type Mode = "probe" | "caption" | "speech";
type Result = {
  status: "ready" | "converted" | "uncertain" | "empty" | "heard";
  wav?: string;
  transcript?: string;
  processingMs?: number;
};
export function localOrigin(url: URL) {
  return (
    url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1")
  );
}
async function request(
  mode: Mode,
  body: ArrayBuffer,
  captions: boolean,
  strength: number,
  signal: AbortSignal,
): Promise<Result> {
  if (!localOrigin(new URL(location.href)))
    throw Error("Local processing only");
  const response = await fetch(new URL("/api/pulse/accent", location.origin), {
    method: "POST",
    mode: "same-origin",
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    signal,
    headers: {
      "Content-Type": "application/octet-stream",
      "X-Pulse-Mode": mode,
      "X-Pulse-Text": captions ? "1" : "0",
      "X-Pulse-Strength": String(strength),
    },
    body,
  });
  if (!response.ok) throw Error("Speech engine unavailable");
  return response.json();
}
export async function available(signal: AbortSignal) {
  try {
    return (
      (await request("probe", new ArrayBuffer(0), false, 0, signal)).status ===
      "ready"
    );
  } catch {
    return false;
  }
}

// Independent of the UI and recognizer. The rolling onset window protects
// quiet consonants before VAD opens. A 300 ms pause ends a turn.
export class Segmenter {
  private frames: Float32Array[] = [];
  private silence = 0;
  private speaking = false;
  add(data: Float32Array, voiced: boolean) {
    if (voiced) this.speaking = true;
    this.frames.push(data);
    if (!this.speaking) {
      if (this.frames.length > 2) this.frames.shift()?.fill(0);
      return;
    }
    this.silence = voiced ? 0 : this.silence + 1;
    if (this.silence >= 3 || this.frames.length >= 120) return this.flush();
  }
  flush() {
    let audio: Int16Array<ArrayBuffer> | undefined;
    if (this.speaking && this.frames.length >= 2) {
      audio = new Int16Array(this.frames.length * 2400);
      // Half-band filter before decimating from 48 to 24 kHz.
      let offset = 0;
      for (const frame of this.frames) {
        for (let i = 0; i < frame.length; i += 2) {
          const value =
            (frame[Math.max(i - 1, 0)]! + 2 * frame[i]! + frame[i + 1]!) * 0.25;
          audio[offset++] = Math.round(
            32767 * Math.max(-1, Math.min(1, value)),
          );
        }
      }
    }
    this.clear();
    return audio;
  }
  clear() {
    this.frames.forEach((f) => f.fill(0));
    this.frames = [];
    this.silence = 0;
    this.speaking = false;
  }
}

type SpeechSettings = {
  convert: boolean;
  captions: boolean;
  compare: boolean;
  strength: number;
};
type Events = {
  status: (text: string) => void;
  caption: (text: string, final: boolean) => void;
};
export class PhraseStream {
  private segmenter = new Segmenter();
  private abort = new AbortController();
  private clips = new Set<AudioBufferSourceNode>();
  private busy = false;
  private queued?: Int16Array<ArrayBuffer>;
  private next = 0;
  private lastUse = Date.now();
  private silenceNeeded = 0;
  private done?: () => void;
  constructor(
    private ctx: AudioContext,
    private destination: AudioNode,
    private settings: SpeechSettings,
    private events: Events,
  ) {}
  add(frame: Float32Array, voiced: boolean) {
    // After a discontinuity, wait for a clean boundary. Do not render the
    // trailing fragment of a sentence as a new standalone statement.
    if (this.silenceNeeded) {
      this.silenceNeeded = voiced ? 3 : this.silenceNeeded - 1;
      frame.fill(0);
      return;
    }
    // The browser panel can stay open while the local models are paged
    // out. Start waking the companion as speech begins, without sending PCM.
    if (voiced && !this.busy && Date.now() - this.lastUse > 15000) {
      void available(this.abort.signal);
    }
    if (voiced) this.lastUse = Date.now();
    const audio = this.segmenter.add(frame, voiced);
    if (audio) this.submit(audio);
  }
  drop() {
    this.segmenter.clear();
    this.silenceNeeded = 3;
    this.events.status("Speech interrupted. Please repeat the last sentence.");
  }
  private submit(audio: Int16Array<ArrayBuffer>) {
    if (!this.busy) {
      void this.run(audio);
      return;
    }
    if (!this.queued) {
      this.queued = audio;
      return;
    }
    audio.fill(0);
    this.events.status(
      "Please pause between phrases. The last one was skipped.",
    );
  }
  private play(buffer: AudioBuffer, gap = 0) {
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.destination);
    this.clips.add(source);
    source.onended = () => {
      this.clips.delete(source);
      source.disconnect();
      source.buffer = null;
    };
    const start = Math.max(this.next, this.ctx.currentTime) + gap;
    source.start(start);
    this.next = start + buffer.duration;
  }
  private original(audio: Int16Array) {
    const b = this.ctx.createBuffer(1, audio.length, 24000);
    const x = b.getChannelData(0);
    for (let i = 0; i < audio.length; i++) x[i] = audio[i]! / 32768;
    this.play(b);
  }
  private async run(audio: Int16Array<ArrayBuffer>) {
    const { captions, compare, strength } = this.settings;
    const convert = this.settings.convert && !this.done;
    this.busy = true;
    const signal = this.abort.signal;
    try {
      if (!this.done)
        this.events.status(
          convert ? "Converting pronunciation…" : "Transcribing…",
        );
      const value = await request(
        convert ? "speech" : "caption",
        audio.buffer,
        captions,
        strength,
        signal,
      );
      if (signal.aborted) return;
      if (captions && value.transcript)
        this.events.caption(value.transcript, true);
      if (this.done) return;
      if (!convert) {
        this.events.status("Listening for the next phrase");
        return;
      }
      if (this.next > this.ctx.currentTime + 12) {
        this.events.status("Please pause until playback catches up.");
        return;
      }
      if (value.status !== "converted" || !value.wav) {
        this.original(audio);
        this.events.status("Wording uncertain. Playing the source voice.");
        return;
      }
      const data = Uint8Array.from(atob(value.wav), (c) => c.charCodeAt(0));
      const converted = await this.ctx.decodeAudioData(data.buffer);
      if (signal.aborted || this.done) return;
      if (compare) this.original(audio);
      this.play(converted, compare ? 0.25 : 0);
      this.events.status(
        (compare ? "Source, then US English" : "US English") +
          " · " +
          ((value.processingMs ?? 0) / 1000).toFixed(1) +
          " s processing",
      );
    } catch {
      if (!signal.aborted && !this.done) {
        if (convert) this.original(audio);
        this.events.status(
          convert
            ? "Conversion interrupted. Playing the source voice."
            : "The local recognizer did not respond.",
        );
      }
    } finally {
      audio.fill(0);
      this.busy = false;
      const pending = this.queued;
      this.queued = undefined;
      if (pending && !signal.aborted) void this.run(pending);
      else this.done?.();
    }
  }
  // Release playback immediately. Only flush the last requested transcript.
  async finishText() {
    this.silence();
    const last = this.segmenter.flush();
    if (!last && !this.busy) return;
    await new Promise<void>((resolve) => {
      const timer = window.setTimeout(() => this.close(), 7000);
      this.done = () => {
        window.clearTimeout(timer);
        resolve();
      };
      if (last) this.submit(last);
    });
  }
  close() {
    this.abort.abort();
    this.done?.();
    this.segmenter.clear();
    this.queued?.fill(0);
    this.queued = undefined;
    this.silence();
  }
  private silence() {
    for (const s of this.clips) {
      s.stop();
      s.disconnect();
      s.buffer = null;
    }
    this.clips.clear();
  }
}
