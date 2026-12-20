// Keep the transport bounded and decoder-free on the server (16 kHz mono PCM).
export async function microphone(
  onCapture: (blob: Blob) => void,
  onError: () => void,
) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
  });
  const close = () => stream.getTracks().forEach((track) => track.stop());
  try {
    const recorder = new MediaRecorder(stream);
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const frame = new Float32Array(analyser.fftSize);
    const chunks: Blob[] = [];
    let lastSound = 0;
    let cancelled = false;
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const start = performance.now();
    const stop = (cancel = false) => {
      cancelled = cancel;
      clearInterval(timer);
      if (recorder.state !== "inactive") recorder.stop();
      close();
      if (context.state !== "closed") void context.close();
    };
    recorder.onstop = () => {
      stop(cancelled);
      if (!cancelled) onCapture(new Blob(chunks, { type: recorder.mimeType }));
    };
    recorder.onerror = () => {
      stop(true);
      onError();
    };
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(frame);
      const now = performance.now();
      if (frame.some((x) => Math.abs(x) > 0.055)) lastSound = now;
      if ((lastSound && now - lastSound > 1350) || now - start > 18000) stop();
    }, 100);
    try {
      recorder.start();
    } catch (e) {
      stop(true);
      throw e;
    }
    return stop;
  } catch (e) {
    close();
    throw e;
  }
}

export async function pcm16(blob: Blob) {
  const context = new OfflineAudioContext(1, 1, 16000);
  const source = await context.decodeAudioData(await blob.arrayBuffer());
  const samples = source.getChannelData(0);
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < pcm.length; i++)
    pcm[i] = Math.round(Math.max(-1, Math.min(1, samples[i]!)) * 32767);
  const bytes = new Uint8Array(pcm.buffer);
  let raw = "";
  for (let i = 0; i < bytes.length; i += 8192)
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(raw);
}
