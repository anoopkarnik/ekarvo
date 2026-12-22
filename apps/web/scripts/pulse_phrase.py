"""Short-turn local English pronunciation conversion. No files, telemetry or hosted APIs."""

import base64
import io
import re
import time

import numpy as np
import soundfile
from scipy.signal import resample_poly

from pulse_phonetics import adapt, estimate_pitch
from pulse_recognition import recognize

RATE = 24000


def encode_wave(wave):
    buffer = io.BytesIO()
    soundfile.write(buffer, wave, RATE, format="WAV", subtype="PCM_16")
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def uncertain(result):
    """A conservative guard against synthesizing an unrecognized utterance."""
    scores = [w["confidence"] for w in result["words"] if re.search(r"\w", w["word"])]
    return (
        not scores
        or not result["consistent"]
        or not np.isfinite(scores).all()
        or np.mean(scores) < 0.70
        or min(scores) < 0.40
    )


def phrase(request, listener, synthesize):
    start = time.monotonic()
    raw = base64.b64decode(request["pcm"], validate=True)
    source = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768
    if not RATE // 5 <= len(source) <= 12 * RATE:
        raise ValueError("Invalid duration")
    reply = {"status": "empty"}
    if np.max(abs(source)) < 0.004:
        return reply
    decoded = recognize(
        resample_poly(source, 2, 3),
        listener=listener,
        verify=bool(request.get("convert")),
    )
    text = decoded["transcript"].strip()
    if not text:
        return reply
    reply["status"] = "heard"
    if request.get("captions") is True:
        reply["transcript"] = text[:500]
    if not request.get("convert"):
        return reply
    if len(text) > 360 or uncertain(decoded):
        return {**reply, "status": "uncertain"}
    # A guide supplies new phonetic targets. Only the adapted waveform can
    # leave this function, never the unmodified guide voice.
    pitch = estimate_pitch(source, RATE)
    ref, sr = synthesize(
        {
            "text": text,
            "profile": "low" if pitch < 155 else "us",
            "spokenSeconds": max(0.25, len(source) / RATE - 0.55),
        }
    )
    if sr != RATE:
        raise ValueError("Unexpected guide rate")
    # Very different durations can signal missed words or hallucinations.
    if not 0.40 < len(ref) / len(source) < 2.1:
        return {**reply, "status": "uncertain"}
    strength = float(request["strength"])
    if not 0 <= strength <= 1:
        raise ValueError("Invalid strength")
    voice = adapt(source, np.asarray(ref, dtype=np.float32), RATE, strength)
    if (
        voice.ndim != 1
        or not 0 < len(voice) < RATE * 24
        or not np.isfinite(voice).all()
        or np.max(abs(voice)) < 0.002
    ):
        raise ValueError("Invalid speech")
    return {
        **reply,
        "status": "converted",
        "wav": encode_wave(voice),
        "processingMs": round(1000 * (time.monotonic() - start)),
    }
