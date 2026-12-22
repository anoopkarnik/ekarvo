/* global AudioWorkletProcessor, sampleRate, registerProcessor */
// Runs on the audio render thread. One 480-sample frame plus RNNoise's
// overlap frame. There is no utterance buffer or synthesis in this path.
const N = 480;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// Each opt-in consumer gets its own bounded queue. Transfers leave the
// worklet with no copy and never block rendering on the main thread.
class Chunks {
  constructor(port, forSpeech) {
    this.port = port;
    this.forSpeech = forSpeech;
    this.run = 0;
    this.pcm = new Float32Array(10 * N);
    this.enabled = false;
    this.reset();
  }
  reset() {
    this.pcm.fill(0);
    this.offset = this.pending = this.skip = 0;
    this.voiced = this.dropped = false;
  }
  configure(enable, skip, run = 0) {
    if (this.enabled === !!enable && this.run === run) return;
    this.run = run;
    this.reset();
    this.enabled = !!enable;
    // Ignore any partial frame and the RNNoise overlap from before opt-in.
    if (this.enabled) this.skip = skip;
  }
  ack() {
    if (this.pending > 0) this.pending--;
  }
  append(frame, detected) {
    if (!this.enabled) return;
    if (this.skip) {
      this.skip--;
      return;
    }
    this.pcm.set(frame, this.offset);
    this.voiced ||= detected;
    this.offset += N;
    if (this.offset < this.pcm.length) return;
    if (this.pending < 6) {
      const samples = this.pcm;
      this.port.postMessage(
        this.forSpeech
          ? { speech: samples, voiced: this.voiced, run: this.run }
          : { samples },
        [samples.buffer],
      );
      this.pending++;
      this.pcm = new Float32Array(10 * N);
      this.dropped = false;
    } else {
      // Never stitch an utterance together across a missing chunk.
      if (this.forSpeech && !this.dropped)
        this.port.postMessage({ speechDrop: true, run: this.run });
      this.dropped = true;
      this.pcm.fill(0);
    }
    this.offset = 0;
    this.voiced = false;
  }
}

class PulseLive extends AudioWorkletProcessor {
  constructor({ processorOptions: config }) {
    super();
    const env = {
      emscripten_memcpy_big: (dst, src, n) => {
        new Uint8Array(this.wasm.memory.buffer).copyWithin(dst, src, src + n);
        return dst;
      },
      emscripten_resize_heap: () => 0,
      __assert_fail: () => {
        throw Error("Audio processor failed");
      },
    };
    this.wasm = new WebAssembly.Instance(config.module, { env }).exports;
    this.wasm.__wasm_call_ctors();
    if (sampleRate !== 48000 || this.wasm.rnnoise_get_frame_size() !== N)
      throw Error("Unsupported sample rate");
    this.state = this.wasm.rnnoise_create(0);
    const ptr = () =>
      new Float32Array(this.wasm.memory.buffer, this.wasm.malloc(N * 4), N);
    this.input = ptr();
    this.clean = ptr();
    this.dry = new Float32Array(N);
    this.out = new Float32Array(N);
    this.enhanced = new Float32Array(N);
    this.index = this.frames = this.peak = this.hold = this.speech = 0;
    this.gain = this.gate = 1;
    this.wet = config.settings.bypass ? 0 : 1;
    this.captions = new Chunks(this.port, false);
    this.utterances = new Chunks(this.port, true);
    this.configure(config.settings);
    this.alive = true;
    this.port.onmessage = ({ data }) => {
      if (!this.alive) return;
      if (data.ack || data.speechAck) {
        if (data.ack) this.captions.ack();
        if (data.speechAck && (data.run ?? 0) === this.utterances.run)
          this.utterances.ack();
        return;
      }
      if (data.stop) {
        this.alive = false;
        this.captions.reset();
        this.utterances.reset();
        this.wasm.rnnoise_destroy(this.state);
        for (const buf of [this.input, this.clean]) {
          buf.fill(0);
          this.wasm.free(buf.byteOffset);
        }
        this.dry.fill(0);
        this.out.fill(0);
        this.enhanced.fill(0);
        return;
      }
      this.configure(data);
    };
  }
  configure(settings) {
    this.settings = settings;
    const skip = this.index ? 2 : this.frames ? 1 : 0;
    this.captions.configure(settings.transcribe, skip);
    this.utterances.configure(settings.utterance, skip, settings.run);
  }
  processFrame() {
    const voice = this.wasm.rnnoise_process_frame(
      this.state,
      this.clean.byteOffset,
      this.input.byteOffset,
    );
    const options = this.settings;
    let energy = 0;
    for (let i = 0; i < N; i++) {
      this.clean[i] /= 32768;
      energy += this.clean[i] ** 2;
    }
    const rms = Math.sqrt(energy / N);
    const detected = voice > 0.52 && rms > 0.001;
    if (detected) this.hold = 22;
    else if (this.hold > 0) this.hold--;
    this.speech = Math.max(voice, this.speech * 0.9);
    const active = this.hold > 0;
    const gain = active && rms > 0.003 ? clamp(0.092 / rms, 0.55, 2.1) : 1;
    const level = options.clarity ? gain : 1;
    const step = ((level - this.gain) * (level < this.gain ? 0.23 : 0.025)) / N;
    const gate = options.noise && !active ? 0.14 : 1;
    const floor = ((gate - this.gate) * (gate > this.gate ? 1 : 0.17)) / N;
    const wet = ((options.bypass ? 0 : 1) - this.wet) / N;
    for (let i = 0; i < N; i++) {
      const dry = this.dry[i];
      this.dry[i] = this.input[i] / 32768;
      // Retain some dry signal while speaking to protect soft consonants.
      const x = options.noise ? this.clean[i] * 0.9 + dry * 0.1 : dry;
      this.gate += floor;
      this.gain += step;
      this.wet += wet;
      const y = x * this.gate * this.gain;
      this.enhanced[i] =
        Math.abs(y) < 0.82
          ? y
          : Math.sign(y) *
            (0.82 + 0.17 * Math.tanh((Math.abs(y) - 0.82) / 0.17));
      this.out[i] = dry + this.wet * (this.enhanced[i] - dry);
      this.peak = Math.max(this.peak, Math.abs(this.out[i]));
    }
    // Original comparison changes only the playback branch.
    this.captions.append(this.enhanced, detected);
    this.utterances.append(this.enhanced, detected);
    if (++this.frames % 8 === 0) {
      this.port.postMessage({
        peak: this.peak,
        active,
        probability: this.speech,
      });
      this.peak = 0;
    }
  }
  process(inputs, outputs) {
    if (!this.alive) return false;
    const input = inputs[0]?.[0],
      output = outputs[0][0];
    for (let i = 0; i < output.length; i++) {
      output[i] = this.out[this.index];
      this.input[this.index++] = input ? input[i] * 32768 : 0;
      if (this.index === N) {
        this.processFrame();
        this.index = 0;
      }
    }
    return true;
  }
}
registerProcessor("pulse-live", PulseLive);
