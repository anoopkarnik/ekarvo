/* global AudioWorkletProcessor, sampleRate, registerProcessor */
// Runs on the audio render thread. One 480-sample frame plus RNNoise's
// overlap frame. There is no utterance buffer or synthesis in this path.
const N = 480;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const ORDER = 12;
const BINS = 160;
const STEP = 25;
const taps = ORDER + 1;

// Move a broad spectral resonance without resampling the waveform. The zero
// pair attenuates the measured peak, the pole pair restores it nearby.
class Resonance {
  constructor(bandwidth) {
    this.r = Math.exp((-Math.PI * bandwidth) / 48000);
    this.x1 = this.x2 = this.y1 = this.y2 = 0;
    this.from = this.to = 0;
  }
  tune(source, destination, strength) {
    if (!this.from) this.from = this.to = source;
    this.from += 0.32 * (source - this.from);
    this.to += 0.32 * (source + strength * (destination - source) - this.to);
    this.b = -2 * this.r * Math.cos((2 * Math.PI * this.from) / 48000);
    this.a = -2 * this.r * Math.cos((2 * Math.PI * this.to) / 48000);
  }
  filter(x) {
    if (!this.from) return x;
    const y =
      x +
      this.b * this.x1 -
      this.a * this.y1 +
      this.r * this.r * (this.x2 - this.y2);
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

// Approximate English vowel regions in Hz. A conservative pull within a
// region preserves pitch and timing. Do not transform ambiguous consonants.
const vowels = [
  [300, 2300],
  [400, 1960],
  [520, 1800],
  [680, 1700],
  [640, 1200],
  [740, 1080],
  [570, 880],
  [450, 1020],
  [330, 910],
  [480, 1450],
  [510, 1650],
];
class Vowels {
  constructor() {
    this.frame = new Float32Array(240);
    this.window = Float32Array.from(
      this.frame,
      (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / 239),
    );
    this.signal = new Float32Array(240);
    this.corr = new Float64Array(taps);
    this.coeff = new Float64Array(taps);
    this.temp = new Float64Array(taps);
    this.power = new Float64Array(BINS);
    this.cos = new Float32Array(BINS * taps);
    this.sin = new Float32Array(BINS * taps);
    for (let k = 0; k < BINS; k++)
      for (let j = 0; j < taps; j++) {
        const angle = (2 * Math.PI * k * STEP * j) / 12000;
        this.cos[k * taps + j] = Math.cos(angle);
        this.sin[k * taps + j] = Math.sin(angle);
      }
    this.first = new Resonance(160);
    this.second = new Resonance(215);
    this.previous = 0;
  }
  analyze(audio, strength) {
    this.frame.copyWithin(0, 120);
    let crossings = 0;
    for (let i = 0; i < N; i += 4) {
      const x = (audio[i] + audio[i + 1] + audio[i + 2] + audio[i + 3]) * 0.25;
      if (x * this.previous < 0) crossings++;
      this.frame[120 + i / 4] = x - 0.96 * this.previous;
      this.previous = x;
    }
    if (strength <= 0 || crossings > 34) return false;
    // Autocorrelation LPC on the most recent 20 ms, decimated to 12 kHz.
    const x = this.signal,
      r = this.corr,
      a = this.coeff;
    for (let i = 0; i < x.length; i++) x[i] = this.frame[i] * this.window[i];
    for (let k = 0; k < taps; k++) {
      let v = 0;
      for (let i = k; i < x.length; i++) v += x[i] * x[i - k];
      r[k] = v;
    }
    if (r[0] < 1e-7) return false;
    let error = r[0] * 1.001;
    a.fill(0);
    a[0] = 1;
    for (let i = 1; i < taps; i++) {
      let v = r[i];
      for (let j = 1; j < i; j++) v += a[j] * r[i - j];
      const reflection = -v / error;
      if (Math.abs(reflection) >= 1) return false;
      this.temp.set(a);
      for (let j = 1; j < i; j++) a[j] += reflection * this.temp[i - j];
      a[i] = reflection;
      error *= 1 - reflection * reflection;
    }
    if (error / r[0] > 0.64) return false;
    for (let k = 0; k < BINS; k++) {
      let re = 1,
        im = 0;
      for (let j = 1; j < taps; j++) {
        re += a[j] * this.cos[k * taps + j];
        im += a[j] * this.sin[k * taps + j];
      }
      this.power[k] = 1 / (re * re + im * im + 1e-9);
    }
    let f1 = 0,
      f2 = 0,
      f3 = 0;
    for (let k = 9; k < BINS - 1; k++) {
      if (
        this.power[k] <= this.power[k - 1] ||
        this.power[k] <= this.power[k + 1]
      )
        continue;
      const hz = k * STEP;
      if (!f1) f1 = hz;
      else if (!f2 && hz - f1 > 265) f2 = hz;
      else if (f2 && hz - f2 > 270) {
        f3 = hz;
        break;
      }
    }
    if (f1 > 975 || f2 < 700 || f2 > 2900) return false;
    const scale = f3 ? clamp(f3 / 2775, 0.91, 1.14) : 1;
    let best = Infinity,
      t1 = f1,
      t2 = f2;
    for (let i = 0; i < vowels.length; i++) {
      const v = vowels[i],
        d1 = scale * v[0] - f1,
        d2 = scale * v[1] - f2;
      const distance = (d1 / 140) ** 2 + (d2 / 290) ** 2;
      if (distance < best) {
        best = distance;
        t1 = f1 + clamp(d1, -100, 100);
        t2 = f2 + clamp(d2, -175, 175);
      }
    }
    if (best > 1.8) return false;
    this.first.tune(f1, t1, strength * 0.48);
    this.second.tune(f2, t2, strength * 0.48);
    return true;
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
    this.index =
      this.frames =
      this.peak =
      this.hold =
      this.mix =
      this.speech =
        0;
    this.gain = this.gate = 1;
    this.wet = config.settings.bypass ? 0 : 1;
    this.vowels = new Vowels();
    this.settings = config.settings;
    this.captionFrame = new Float32Array(4800);
    this.pending = 0;
    this.offset = 0;
    this.alive = true;
    this.port.onmessage = ({ data }) => {
      if (data.ack) {
        this.pending = Math.max(0, this.pending - 1);
        return;
      }
      if (!data.transcribe) {
        this.captionFrame.fill(0);
        this.pending = 0;
        this.offset = 0;
      }
      if (data.stop) {
        this.alive = false;
        this.wasm.rnnoise_destroy(this.state);
        for (const buf of [this.input, this.clean]) {
          buf.fill(0);
          this.wasm.free(buf.byteOffset);
        }
        this.dry.fill(0);
        this.out.fill(0);
        this.vowels.frame.fill(0);
        return;
      }
      this.settings = data;
    };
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
    if (voice > 0.52 && rms > 0.001) this.hold = 22;
    else if (this.hold > 0) this.hold--;
    this.speech = Math.max(voice, this.speech * 0.9);
    const active = this.hold > 0;
    const adjust = this.vowels.analyze(this.clean, active ? options.soften : 0);
    const gain = active && rms > 0.003 ? clamp(0.092 / rms, 0.55, 2.1) : 1;
    const level = options.clarity ? gain : 1;
    const step = ((level - this.gain) * (level < this.gain ? 0.23 : 0.025)) / N;
    const gate = options.noise && !active ? 0.14 : 1;
    const floor = ((gate - this.gate) * (gate > this.gate ? 1 : 0.17)) / N;
    const blend = (((adjust ? 1 : 0) - this.mix) * 0.5) / N;
    const wet = ((options.bypass ? 0 : 1) - this.wet) / N;
    for (let i = 0; i < N; i++) {
      const dry = this.dry[i];
      this.dry[i] = this.input[i] / 32768;
      // Retain some dry signal while speaking to protect soft consonants.
      const x = options.noise ? this.clean[i] * 0.9 + dry * 0.1 : dry;
      const shaped = this.vowels.second.filter(this.vowels.first.filter(x));
      this.gate += floor;
      this.gain += step;
      this.mix += blend;
      this.wet += wet;
      const enhanced = (x + this.mix * (shaped - x)) * this.gate * this.gain;
      const y = dry + this.wet * (enhanced - dry);
      this.out[i] =
        Math.abs(y) < 0.82
          ? y
          : Math.sign(y) *
            (0.82 + 0.17 * Math.tanh((Math.abs(y) - 0.82) / 0.17));
      this.peak = Math.max(this.peak, Math.abs(this.out[i]));
    }
    // Audio never crosses the worklet boundary unless captions are enabled.
    // Limit in-flight audio if the recognizer or UI thread falls behind.
    if (options.transcribe) {
      this.captionFrame.set(this.out, this.offset);
      this.offset += N;
      if (this.offset === this.captionFrame.length) {
        if (this.pending < 6) {
          const samples = this.captionFrame;
          this.port.postMessage({ samples }, [samples.buffer]);
          this.captionFrame = new Float32Array(4800);
          this.pending++;
        }
        this.offset = 0;
      }
    }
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
    if (!input) return true;
    for (let i = 0; i < output.length; i++) {
      output[i] = this.out[this.index];
      this.input[this.index++] = input[i] * 32768;
      if (this.index === N) {
        this.processFrame();
        this.index = 0;
      }
    }
    return true;
  }
}
registerProcessor("pulse-live", PulseLive);
