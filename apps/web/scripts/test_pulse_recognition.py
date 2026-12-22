"""Offline regression tests. Set PULSE_ARCTIC_DIR for the optional CMU benchmark."""

import csv
import os
import re
import statistics
import time
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np

import pulse_recognition as stt


def _word(text, confidence=0.95):
    return {
        "word": text,
        "start": 0.1,
        "end": 0.2,
        "confidence": confidence,
        "stable": False,
    }


class Recognition(unittest.TestCase):
    def setUp(self):
        self.pcm = np.random.default_rng(42).normal(0, 0.1, 16000).astype("f")

    @patch.object(stt, "_model")
    def test_invalid_input_never_starts_recognizer(self, load):
        for x in (
            np.ones(1599),
            np.ones((4000, 2)),
            np.ones(320001),
            np.full(16000, np.nan),
        ):
            with self.assertRaises(ValueError):
                stt.recognize(x)
        load.assert_not_called()

    @patch.object(stt, "_model")
    def test_silence_and_constant_signals_do_not_become_words(self, load):
        for x in (np.zeros(16000), np.full(16000, 0.08)):
            self.assertEqual(stt.recognize(x)["transcript"], "")
        load.assert_not_called()

    @patch.object(stt, "_model")
    def test_default_single_pass_no_stability_claim(self, load):
        load.return_value.decode.return_value = [_word("Four."), _word("teams", 0.7)]
        r = stt.recognize(self.pcm)
        self.assertEqual(load.return_value.decode.call_count, 1)
        self.assertEqual(r["transcript"], "Four. teams")
        self.assertEqual(r["confidence"], 0.7)
        self.assertFalse(r["consistent"])

    @patch.object(stt, "_model")
    def test_verification_marks_only_matching_words(self, load):
        load.return_value.decode.side_effect = [
            [_word("Four"), _word("teams.")],
            [_word("For"), _word("teams", 0.69)],
        ]
        r = stt.recognize(self.pcm, verify=True)
        self.assertFalse(r["consistent"])
        self.assertEqual([w["stable"] for w in r["words"]], [False, True])
        self.assertEqual(r["confidence"], 0.69)

    @patch.object(stt, "_model", return_value=None)
    def test_missing_model_does_not_download_or_enable_unverified_conversion(
        self, load
    ):
        with self.assertRaisesRegex(RuntimeError, "--setup"):
            stt.recognize(self.pcm)
        part = SimpleNamespace(
            words=[
                SimpleNamespace(word=" Confirm", start=0.1, end=0.8, probability=0.94)
            ]
        )
        listener = SimpleNamespace(transcribe=lambda x, **k: ([part], None))
        r = stt.recognize(self.pcm, listener=listener, verify=True)
        self.assertEqual(r["transcript"], "Confirm")
        self.assertFalse(r["consistent"])
        self.assertFalse(r["words"][0]["stable"])

    @unittest.skipUnless(os.environ.get("PULSE_ARCTIC_DIR"), "CMU corpus not supplied")
    def test_held_out_indian_english(self):
        import soundfile as sf

        root = Path(os.environ["PULSE_ARCTIC_DIR"])
        with (root / "prompts").open() as f:
            refs = dict(csv.reader(f))
        delays = []
        errors = total = 0

        def tokens(text):
            return re.sub(r"[^a-z ']", "", text.lower().replace("’", "'")).split()

        for speaker in ("ksp", "slp"):
            for i in range(220, 240):
                key = f"arctic_a{i:04d}"
                audio, sr = sf.read(root / speaker / f"{key}.wav", dtype="float32")
                self.assertEqual(sr, 16000)
                t = time.perf_counter()
                r = stt.recognize(audio)
                delays.append(time.perf_counter() - t)
                self.assertTrue(r["words"])
                for w in r["words"]:
                    self.assertTrue(0 <= w["start"] <= w["end"] <= len(audio) / sr)
                    self.assertTrue(0 <= w["confidence"] <= 1)
                ref = tokens(refs[key])
                hypothesis = tokens(r["transcript"])
                prev = list(range(len(hypothesis) + 1))
                for a in ref:
                    row = [prev[0] + 1]
                    for j, b in enumerate(hypothesis):
                        row.append(
                            min(row[-1] + 1, prev[j + 1] + 1, prev[j] + (a != b))
                        )
                    prev = row
                total += len(ref)
                errors += prev[-1]
        print(
            f"CMU WER {errors}/{total} ({errors / total:.2%}), median {statistics.median(delays):.3f}s"
        )
        self.assertLess(errors / total, 0.12)


if __name__ == "__main__":
    unittest.main()
