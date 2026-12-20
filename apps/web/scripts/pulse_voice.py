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
    styles = {
        "pulse": (0.74 * voices["af_heart"] + 0.26 * voices["af_bella"], "en-us"),
        "us": (voices["af_heart"], "en-us"),
        "uk": (voices["bf_emma"], "en-gb"),
        "low": (voices["am_michael"], "en-us"),
    }


def process(request):
    if request["kind"] == "listen":
        raw = base64.b64decode(request["pcm"], validate=True)
        pcm = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768
        if not 1600 <= pcm.size <= 16_000 * 20:
            raise ValueError()
        parts, _ = listener.transcribe(pcm, language="en", beam_size=3, vad_filter=True,
                                       vad_parameters={"min_silence_duration_ms": 350},
                                       condition_on_previous_text=False)
        return {"transcript": " ".join(p.text.strip() for p in parts)[:500]}
    text = request["text"].strip()
    if not 0 < len(text) <= 500:
        raise ValueError()
    voice, lang = styles[request["profile"]]
    audio, rate = speaker.create(text, voice=voice, speed=1.01, lang=lang)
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
