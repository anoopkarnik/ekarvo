import { PhraseStream } from "./phrase-stream";
type ASRResult = { result: { text?: string; partial?: string } };
type Recognizer = {
  acceptWaveformFloat(data: Float32Array, sampleRate: number): void;
  on(
    event: "result" | "partialresult" | "error",
    cb: (message: ASRResult) => void,
  ): void;
  retrieveFinalResult(): void;
  remove(): void;
};
type Model = {
  KaldiRecognizer: new (rate: number) => Recognizer;
  on(
    event: "load" | "error",
    cb: (message: { result?: boolean }) => void,
  ): void;
  terminate(): void;
};
type Runtime = { Model: new (url: string, level: number) => Model };

const root = "/pulse-voice/";
let loading: Promise<Runtime> | undefined;
function loadRecognizer() {
  if (!loading)
    loading = new Promise<Runtime>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = root + "recognizer.js";
      script.onload = () => {
        const runtime = (window as Window & { Vosk?: Runtime }).Vosk;
        if (runtime) resolve(runtime);
        else reject(new Error("Recognizer unavailable"));
      };
      script.onerror = () => reject(new Error("Recognizer unavailable"));
      document.head.append(script);
    }).catch((e) => {
      loading = undefined;
      throw e;
    });
  return loading;
}

export type Controls = {
  noise: boolean;
  clarity: boolean;
  strength: number;
  mode: "clarity" | "original" | "convert";
  compare: boolean;
  local: boolean;
};
export type Meter = { peak: number; active: boolean; probability: number };
type Handlers = {
  meter: (value: Meter) => void;
  status: (text: string) => void;
  error: () => void;
  caption: (words: string, final: boolean) => void;
  ready: (state: "off" | "loading" | "on" | "unavailable") => void;
};
type OutputContext = AudioContext & {
  setSinkId?: (deviceId: string) => Promise<void>;
};

// Live clarity runs on the audio thread. Conversion and higher accuracy
// captions only use a companion on the same machine.
export class LiveSpeech {
  private context: OutputContext;
  private stream?: MediaStream;
  private processor?: AudioWorkletNode;
  private monitor: GainNode;
  private direct: GainNode;
  private listening = false;
  private captions = false;
  private phrases?: PhraseStream;
  private run = 0;
  private model?: Model;
  private recognizer?: Recognizer;
  private captionRun = 0;
  private pending = 0;
  private finishing?: () => void;
  private closed = false;
  private controls: Controls;
  constructor(
    private events: Handlers,
    initial: Controls,
  ) {
    this.controls = initial;
    this.context = new AudioContext({
      sampleRate: 48000,
      latencyHint: "interactive",
    });
    this.monitor = this.context.createGain();
    this.monitor.gain.value = 0;
    this.monitor.connect(this.context.destination);
    this.direct = this.context.createGain();
    this.direct.connect(this.monitor);
  }
  async start() {
    const ctx = this.context;
    await ctx.resume();
    const mic = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    if (this.closed) {
      mic.getTracks().forEach((t) => t.stop());
      return;
    }
    this.stream = mic;
    const track = mic.getAudioTracks()[0]!;
    track.onended = () => {
      if (!this.closed) this.events.error();
    };
    const [module] = await Promise.all([
      fetch(root + "rnnoise.wasm", {
        cache: "no-store",
        mode: "same-origin",
      }).then(async (res) => {
        if (!res.ok) throw Error("Missing noise processor");
        return WebAssembly.compile(await res.arrayBuffer());
      }),
      ctx.audioWorklet.addModule(root + "live.js"),
    ]);
    if (this.closed) return;
    if (ctx.sampleRate !== 48000) throw Error("48 kHz input required");
    const processor = new AudioWorkletNode(ctx, "pulse-live", {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      channelCountMode: "explicit",
      channelCount: 1,
      outputChannelCount: [1],
      processorOptions: { module, settings: this.controls },
    });
    this.processor = processor;
    processor.onprocessorerror = () => {
      if (!this.closed) this.events.error();
    };
    processor.port.onmessage = ({ data }) => {
      if (this.closed) return;
      if (data.speech) {
        processor.port.postMessage({ speechAck: true, run: data.run });
        if (this.phrases && data.run === this.run)
          this.phrases.add(data.speech, data.voiced);
        else data.speech.fill(0);
      } else if (data.speechDrop) {
        if (data.run === this.run) this.phrases?.drop();
      } else if (data.samples) {
        const pcm = data.samples as Float32Array;
        if (this.recognizer) {
          this.pending++;
          this.recognizer.acceptWaveformFloat(pcm, 48000);
        } else processor.port.postMessage({ ack: true });
        pcm.fill(0);
      } else this.events.meter(data);
    };
    const source = ctx.createMediaStreamSource(mic);
    const rumble = ctx.createBiquadFilter();
    rumble.type = "highpass";
    rumble.frequency.value = 68;
    rumble.Q.value = 0.7;
    const presence = ctx.createBiquadFilter();
    presence.type = "peaking";
    presence.frequency.value = 2800;
    presence.Q.value = 0.8;
    this.presence = presence;
    this.rumble = rumble;
    this.configure(this.controls);
    source
      .connect(rumble)
      .connect(processor)
      .connect(presence)
      .connect(this.direct);
    const outputs = ctx.setSinkId
      ? await navigator.mediaDevices.enumerateDevices().catch(() => [])
      : [];
    return {
      outputs: outputs.filter(
        (d) =>
          d.kind === "audiooutput" && d.deviceId && d.deviceId !== "default",
      ),
      echo: track.getSettings().echoCancellation,
    };
  }
  private presence?: BiquadFilterNode;
  private rumble?: BiquadFilterNode;
  configure(controls: Controls) {
    if (this.closed) return;
    this.controls = controls;
    const bypass = controls.mode === "original";
    const convert = controls.mode === "convert";
    this.direct.gain.value = convert ? 0 : 1;
    this.phrases?.close();
    this.phrases = undefined;
    if (
      !this.closed &&
      controls.local &&
      (this.captions || (convert && this.listening))
    ) {
      this.phrases = new PhraseStream(
        this.context,
        this.monitor,
        {
          convert: convert && this.listening,
          strength: controls.strength,
          compare: controls.compare,
          captions: this.captions,
        },
        this.events,
      );
    }
    this.processor?.port.postMessage({
      noise: controls.noise,
      clarity: controls.clarity,
      bypass,
      transcribe: !!this.recognizer,
      utterance: !!this.phrases,
      run: ++this.run,
    });
    const active = controls.clarity && !bypass;
    this.presence?.gain.setTargetAtTime(
      active ? 2.2 : 0,
      this.context.currentTime,
      0.015,
    );
    this.rumble?.frequency.setTargetAtTime(
      active ? 68 : 5,
      this.context.currentTime,
      0.015,
    );
  }
  async listen(enabled: boolean, sink: string) {
    const ctx = this.context;
    this.monitor.gain.cancelScheduledValues(ctx.currentTime);
    this.monitor.gain.value = 0;
    this.listening = false;
    this.configure(this.controls);
    if (enabled) {
      if (ctx.setSinkId) await ctx.setSinkId(sink);
      await ctx.resume();
      if (!this.closed) {
        this.listening = true;
        this.configure(this.controls);
        this.monitor.gain.setTargetAtTime(1, ctx.currentTime, 0.01);
      }
    }
  }
  resetTranscript() {
    if (this.controls.local) {
      this.configure(this.controls);
      return;
    }
    if (!this.model || !this.recognizer) return;
    this.recognizer.remove();
    this.recognizer = undefined;
    this.configure(this.controls);
    this.createRecognizer(this.model);
  }
  private createRecognizer(model: Model) {
    const recognizer = new model.KaldiRecognizer(48000);
    this.recognizer = recognizer;
    this.pending = 0;
    recognizer.on("error", () => {
      if (this.recognizer !== recognizer) return;
      if (this.finishing) this.stop();
      else {
        void this.transcribe(false);
        this.events.ready("unavailable");
      }
    });
    for (const event of ["partialresult", "result"] as const) {
      recognizer.on(event, (msg) => {
        if (this.recognizer !== recognizer) return;
        this.processor?.port.postMessage({ ack: true });
        this.events.caption(
          msg.result.text ?? msg.result.partial ?? "",
          event === "result",
        );
        if (--this.pending === 0 && this.finishing) this.stop();
      });
    }
    this.configure(this.controls);
  }
  async transcribe(enable: boolean) {
    if (this.controls.local) {
      this.captions = enable;
      this.configure(this.controls);
      this.events.ready(enable ? "on" : "off");
      return;
    }
    const version = ++this.captionRun;
    this.recognizer = undefined;
    this.model?.terminate();
    this.model = undefined;
    this.configure(this.controls);
    const current = () => !this.closed && version === this.captionRun;
    const fail = () => {
      if (!current()) return;
      this.captionRun++;
      this.recognizer = undefined;
      this.model?.terminate();
      this.model = undefined;
      this.configure(this.controls);
      this.events.ready("unavailable");
    };
    if (!enable) {
      this.events.ready("off");
      return;
    }
    this.events.ready("loading");
    try {
      const runtime = await loadRecognizer();
      if (!current()) return;
      const model = new runtime.Model(
        new URL(root + "english.tar.gz", location.href).href,
        -1,
      );
      this.model = model;
      model.on("error", fail);
      model.on("load", (msg) => {
        if (!current()) return;
        if (!msg.result) {
          fail();
          return;
        }
        try {
          this.createRecognizer(model);
          this.events.ready("on");
        } catch {
          fail();
        }
      });
    } catch {
      fail();
    }
  }
  // Release capture immediately, then allow already submitted speech to
  // produce its last text result. Closing the panel cancels this as well.
  async finish() {
    if (this.phrases && this.captions) {
      this.stopAudio();
      await this.phrases.finishText();
      return this.stop();
    }
    this.stopAudio();
    const recognizer = this.recognizer;
    if (!recognizer) return this.stop();
    await new Promise<void>((resolve) => {
      const timeout = window.setTimeout(() => this.stop(), 1000);
      this.finishing = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      this.pending++;
      recognizer.retrieveFinalResult();
    });
  }
  private stopAudio() {
    if (this.closed) return;
    this.closed = true;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.processor?.port.postMessage({ stop: true });
    this.processor?.port.close();
    this.processor?.disconnect();
    this.monitor.disconnect();
    this.processor = undefined;
    void this.context.close();
  }
  stop() {
    this.stopAudio();
    this.phrases?.close();
    this.phrases = undefined;
    this.finishing?.();
    this.finishing = undefined;
    this.recognizer = undefined;
    this.model?.terminate();
    this.model = undefined;
  }
}
