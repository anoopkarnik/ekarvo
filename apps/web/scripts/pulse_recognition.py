"""Offline English speech recognition. Run with --setup to install model assets.

Uses NVIDIA Parakeet TDT 0.6b v3 (CC BY 4.0) via csukuangfj's quantized
ONNX export. https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3
https://creativecommons.org/licenses/by/4.0/
Only the explicit setup operation uses the network. No input is written to disk.
"""

import os
import re
import sys
from difflib import SequenceMatcher
from functools import lru_cache
from pathlib import Path

import numpy as np
import onnxruntime as ort

REPO = "csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8"
REVISION = "2bda32ec70b097a55adaa07d9a7173915b43cc78"
FILES = ["encoder.int8.onnx", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt"]
RATE = 16000
HOP = 0.08
BLANK = 8192


@lru_cache(maxsize=1)
def _frontend():
    # 25 ms Hann windows every 10 ms, 128 Slaney mel bands, per-band CMVN.
    step = np.log(6.4) / 27
    edges = np.linspace(0, 15 + np.log(8.0) / step, 130)
    hz = np.where(edges < 15, edges * 1000 / 15, 1000 * np.exp(step * (edges - 15)))
    f = np.linspace(0, 8000, 257)
    bank = []
    for a, b, c in zip(hz, hz[1:], hz[2:]):
        bank.append(
            np.maximum(0, np.minimum((f - a) / (b - a), (c - f) / (c - b)))
            * 2
            / (c - a)
        )
    window = np.float32(np.pad(np.hanning(400), (56, 56)))
    return window, np.float32(bank).T


def _features(x):
    window, filters = _frontend()
    y = np.r_[x[0], x[1:] - 0.97 * x[:-1]]
    frames = np.lib.stride_tricks.sliding_window_view(np.pad(y, (256, 256)), 512)[::160]
    power = np.abs(np.fft.rfft(frames * window)) ** 2
    fb = np.log(power @ filters + 2 ** (-24))
    fb = (fb - fb.mean(axis=0)) / (fb.std(axis=0, ddof=1) + 1e-5)
    return np.float32(fb.T[None, :, :])


class _Parakeet:
    def __init__(self, root):
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 3
        opts.inter_op_num_threads = 1
        opts.add_session_config_entry("session.intra_op.allow_spinning", "0")

        def load(file):
            return ort.InferenceSession(
                str(root / file), sess_options=opts, providers=["CPUExecutionProvider"]
            )

        self.enc, self.dec, self.joint = map(load, FILES[:3])
        self.tokens = [
            s.rsplit(" ", 1)[0] for s in (root / FILES[3]).read_text().splitlines()
        ]

    def _decode_token(self, token, h, c):
        pred, _, h, c = self.dec.run(
            None,
            {
                "targets": np.int32([[token]]),
                "target_length": np.int32([1]),
                "states.1": h,
                "onnx::Slice_3": c,
            },
        )
        return pred, h, c

    def decode(self, x, head, tail):
        feat = _features(np.pad(x, (head, tail)))
        out, lengths = self.enc.run(
            None,
            {
                "audio_signal": feat,
                "length": np.asarray([feat.shape[-1]], dtype=np.int64),
            },
        )
        zero = np.zeros((2, 1, 640), np.float32)
        pred, h, c = self._decode_token(BLANK, zero, zero)
        ts = steps = 0
        words = []
        seconds = len(x) / RATE
        while ts < lengths[0]:
            logits = self.joint.run(
                None,
                {"encoder_outputs": out[:, :, ts : ts + 1], "decoder_outputs": pred},
            )[0].reshape(-1)
            lexical = logits[: BLANK + 1]
            nxt = int(lexical.argmax())
            duration = int(logits[BLANK + 1 :].argmax())
            if nxt != BLANK:
                prob = float(1 / np.exp(lexical - lexical[nxt]).sum())
                symbol = self.tokens[nxt]
                start = max(0.0, ts * HOP - head / RATE)
                end = min(
                    seconds, max(0.0, (ts + max(1, duration)) * HOP - head / RATE)
                )
                if not symbol.startswith("<") and (
                    start < seconds or (words and not symbol.startswith("▁"))
                ):
                    value = symbol.lstrip("▁")
                    if symbol.startswith("▁") or not words:
                        if words:
                            words[-1]["end"] = min(words[-1]["end"], start)
                        words.append(
                            {
                                "word": "",
                                "start": start,
                                "end": end,
                                "confidence": 1.0,
                                "stable": False,
                            }
                        )
                    word = words[-1]
                    word["word"] += value
                    if any(c.isalnum() for c in value):
                        word["end"] = end
                        word["confidence"] = min(word["confidence"], prob)
                pred, h, c = self._decode_token(nxt, h, c)
                steps += 1
            if nxt == BLANK or steps >= 10:
                duration = max(1, duration)
            if duration > 0:
                steps = 0
            ts += duration
        return [w for w in words if w["word"]]


@lru_cache(maxsize=1)
def _model():
    from huggingface_hub.constants import HF_HUB_CACHE

    root = (
        Path(HF_HUB_CACHE)
        / ("models--" + REPO.replace("/", "--"))
        / "snapshots"
        / REVISION
    )
    if not all((root / file).is_file() for file in FILES):
        return None
    return _Parakeet(root)


def _lexemes(words):
    return [re.sub(r"[^\w']", "", w["word"].lower().replace("’", "'")) for w in words]


def recognize(pcm, listener=None, *, verify=False):
    """Recognize 0.1–20 s mono float PCM at 16 kHz, returning times in seconds.

    Confidence is the minimum lexical token posterior, not a calibrated accuracy.
    With verify=True, stable words also survived a second edge-padding decode.
    """
    x = np.asarray(pcm, dtype=np.float32)
    if x.ndim != 1 or not 1600 <= x.size <= RATE * 20 or not np.isfinite(x).all():
        raise ValueError("Expected mono 16 kHz PCM")
    result = {
        "transcript": "",
        "words": [],
        "engine": "none",
        "confidence": 0.0,
        "consistent": False,
    }
    if np.max(np.abs(x)) < 0.001:
        return result
    # Reject constant input, single tones and stationary low-level test signals
    # before inference. Silence can otherwise produce confident hallucinations.
    values = x[: x.size // 320 * 320].reshape(-1, 320)
    energy = values.std(axis=1)
    if np.max(energy) < 0.0005 or energy.std() < 0.01 * energy.mean():
        return result
    model = _model()
    if model is None:
        if listener is None:
            raise RuntimeError(
                "Run pulse_recognition.py --setup to install the offline recognizer."
            )
        parts, _ = listener.transcribe(
            x,
            language="en",
            beam_size=3,
            vad_filter=True,
            word_timestamps=True,
            condition_on_previous_text=False,
        )
        words = [
            {
                "word": w.word.strip(),
                "start": float(w.start),
                "end": float(w.end),
                "confidence": float(w.probability),
                "stable": False,
            }
            for part in parts
            for w in (part.words or [])
        ]
        result["engine"] = "whisper-small.en"
    else:
        result["engine"] = "parakeet-tdt-v3-int8"
        words = model.decode(x, 1280, 2400)
        if verify and words:
            other = model.decode(x, 0, 0)
            a, b = _lexemes(words), _lexemes(other)
            result["consistent"] = a == b
            for i, j, count in SequenceMatcher(
                None, a, b, autojunk=False
            ).get_matching_blocks():
                for k in range(count):
                    w = words[i + k]
                    w["stable"] = True
                    w["confidence"] = min(w["confidence"], other[j + k]["confidence"])
    result.update(
        words=words,
        transcript=" ".join(w["word"] for w in words),
        confidence=min((w["confidence"] for w in words), default=0.0),
    )
    return result


def ready():
    return _model() is not None


def setup():
    os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
    from huggingface_hub import snapshot_download

    snapshot_download(REPO, revision=REVISION, allow_patterns=FILES, max_workers=2)
    print("Local recognition assets ready.")


if __name__ == "__main__":
    if sys.argv[1:] != ["--setup"]:
        raise SystemExit("Use --setup to download local recognition weights.")
    setup()
