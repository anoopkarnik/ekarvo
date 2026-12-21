# /// script
# requires-python = ">=3.11,<3.13"
# dependencies = ["faster-whisper>=1.1,<2", "kokoro-onnx==0.6.1", "soundfile>=0.13,<1"]
# ///
"""Run uv run scripts/pulse_voice.py --setup once, then omit --setup.
The server shares a private Unix socket with the local web process. No audio files.
"""
import base64
import contextlib
import fcntl
import hashlib
import io
import json
import os
import re
from pathlib import Path
import socketserver
import sys
import urllib.request

HOME = Path.home() / ".local/share/ekarvo-voice"
HOME.mkdir(mode=0o700, exist_ok=True, parents=True)
HOME.chmod(0o700)
SOCKET = HOME / "runtime.sock"
SETUP = "--setup" in sys.argv
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
if not SETUP:
    os.environ["HF_HUB_OFFLINE"] = "1"

import numpy as np
import soundfile
from faster_whisper import WhisperModel
from kokoro_onnx import Kokoro


def asset(name, checksum):
    path = HOME / name
    if SETUP and not path.exists():
        url = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
        urllib.request.urlretrieve(url + name, path)
    with path.open("rb") as model:
        if hashlib.file_digest(model, "sha256").hexdigest() != checksum:
            raise RuntimeError(f"Unexpected checksum for {name}")
    return str(path)


model = asset("kokoro-v1.0.onnx", "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5")
profiles = asset("voices-v1.0.bin", "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d")
listener = WhisperModel("small.en", device="cpu", compute_type="int8",
                        cpu_threads=4, local_files_only=not SETUP)
speaker = Kokoro(model, profiles)
with np.load(profiles) as voices:
    # Blend speaker embeddings before synthesis so pitch and timing stay coupled.
    styles = {
        "pulse": (.64 * voices["af_heart"] + .23 * voices["af_bella"] + .13 * voices["af_sarah"], "en-us", .98),
        "us": (.68 * voices["af_heart"] + .32 * voices["af_sarah"], "en-us", .99),
        "uk": (.78 * voices["bf_emma"] + .22 * voices["bf_isabella"], "en-gb", .98),
        "low": (.63 * voices["am_michael"] + .37 * voices["am_fenrir"], "en-us", 1.0),
    }


def cadence(pcm):
    """Use time between the first and last voiced frames, excluding edge silence."""
    frames = pcm[:len(pcm) // 320 * 320].reshape(-1, 320)
    levels = np.sqrt(np.mean(frames ** 2, axis=1))
    active = np.flatnonzero(levels > max(.004, np.max(levels) * .065))
    if active.size == 0:
        return None
    return float((active[-1] - active[0] + 1) * .02)


def for_speech(text):
    # Keep the editable transcript intact. Only expand unambiguous speech cues.
    text = text.replace("’", "'").replace("…", "...").replace(" — ", ", ")
    text = re.sub(r"\b(QA|SLA|FTE|AI|PTO|SOP|KPI|ETA|CSV|API|PDF)\b",
                  lambda match: " ".join(match[0].upper()), text)
    text = re.sub(r"(?<=\d)%", " percent", text)
    text = re.sub(r"(?<=\d),(?=\d{3}\b)", "", text)
    def ordinal(match):
        day = int(match[2])
        suffix = "th" if 11 <= day <= 13 else {1:"st", 2:"nd", 3:"rd"}.get(day % 10, "th")
        return f"{match[1]} {day}{suffix}"
    text = re.sub(r"\b(January|February|March|April|May|June|July|August|September|October|November|December) (0?[1-9]|[12]\d|3[01])\b", ordinal, text)
    if text[-1] not in ".?!":
        text += "."
    return text


def synthesize(request):
    text = request["text"].strip()
    if not 0 < len(text) <= 500:
        raise ValueError()
    voice, lang, speed = styles[request["profile"]]
    # Gently follow the original delivery on longer phrases without racing on
    # short recordings or distorting the speaker with a pitch-shift filter.
    seconds = request.get("spokenSeconds")
    words = len(text.split())
    if seconds and request["profile"] != "pulse" and words >= 5:
        speed *= float(np.clip((words * 60 / seconds / 155) ** .35, .92, 1.08))
    audio, rate = speaker.create(for_speech(text), voice=voice, speed=speed, lang=lang,
                                 sentence_pause=.31, clause_pause=.13)
    # Keep quiet consonants, leave playback headroom and avoid hard starts/stops.
    peak = float(np.max(np.abs(audio)))
    if not np.isfinite(peak) or peak < .001:
        raise ValueError()
    audio = audio * min(1.6, .90 / peak)
    fade = min(len(audio) // 2, int(rate * .003))
    if fade:
        ramp = np.linspace(0, 1, fade)
        audio[:fade] *= ramp
        audio[-fade:] *= ramp[::-1]
    return np.pad(audio, (int(rate * .075), int(rate * .22))), rate


def process(request):
    if request["kind"] == "listen":
        raw = base64.b64decode(request["pcm"], validate=True)
        pcm = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768
        if not 1600 <= pcm.size <= 16_000 * 20:
            raise ValueError()
        parts, _ = listener.transcribe(pcm, language="en", beam_size=3, vad_filter=True,
                                       vad_parameters={"min_silence_duration_ms": 350},
                                       condition_on_previous_text=False)
        response = {"transcript": " ".join(p.text.strip() for p in parts)[:500]}
        seconds = cadence(pcm)
        if seconds:
            response["spokenSeconds"] = seconds
        return response
    audio, rate = synthesize(request)
    buf = io.BytesIO()
    soundfile.write(buf, audio, rate, format="WAV", subtype="PCM_16")
    return {"wav": base64.b64encode(buf.getvalue()).decode("ascii")}


class Handler(socketserver.StreamRequestHandler):
    def handle(self):
        self.request.settimeout(5)
        try:
            result = process(json.loads(self.rfile.readline(900_000)))
        except Exception:
            # Never include customer speech or exception text in server logs.
            result = {"error": True}
        with contextlib.suppress(OSError):
            self.wfile.write(json.dumps(result).encode())


if __name__ == "__main__":
    lock = (HOME / "runtime.lock").open("w")
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    SOCKET.unlink(missing_ok=True)
    with socketserver.UnixStreamServer(str(SOCKET), Handler) as service:
        SOCKET.chmod(0o600)
        print("Pulse English voice ready", flush=True)
        try:
            service.serve_forever()
        finally:
            SOCKET.unlink(missing_ok=True)
