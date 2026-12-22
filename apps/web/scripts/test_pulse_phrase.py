"""Local-only tests for the boundary between recognition and resynthesis."""

import base64
import unittest
from unittest.mock import Mock, patch

import numpy as np

import pulse_phrase as module


class Conversion(unittest.TestCase):
    def setUp(self):
        data = np.ones(24000, dtype="<i2") * 1000
        self.req = {
            "pcm": base64.b64encode(data.tobytes()).decode(),
            "captions": False,
            "convert": True,
            "strength": 0.85,
        }
        self.decoded = {
            "words": [{"word": "test", "confidence": 0.94}],
            "transcript": "test",
            "consistent": True,
        }

    def test_never_resynthesize_unstable_or_low_confidence_phrases(self):
        for changes in [
            {"consistent": False},
            {"words": []},
            {"words": [{"word": "test", "confidence": 0.05}]},
        ]:
            with patch.object(
                module, "recognize", return_value={**self.decoded, **changes}
            ):
                speak = Mock()
                self.assertEqual(
                    module.phrase(self.req, None, speak), {"status": "uncertain"}
                )
                speak.assert_not_called()

    def test_caption_only_does_not_generate_audio(self):
        with patch.object(module, "recognize", return_value=self.decoded):
            speak = Mock()
            response = module.phrase(
                {**self.req, "captions": True, "convert": False}, None, speak
            )
            self.assertEqual(response, {"status": "heard", "transcript": "test"})
            speak.assert_not_called()

    def test_no_text_without_consent_and_no_reference_playback(self):
        guide = np.random.default_rng(3).normal(0, 0.1, 24000).astype("f")
        with (
            patch.object(module, "recognize", return_value=self.decoded),
            patch.object(module, "estimate_pitch", return_value=125.0),
            patch.object(module, "adapt", return_value=-guide),
        ):
            response = module.phrase(self.req, None, lambda arg: (guide, 24000))
            self.assertNotIn("transcript", response)
            self.assertEqual(response["wav"], module.encode_wave(-guide))
            self.assertNotEqual(response["wav"], module.encode_wave(guide))

    def test_no_inference_for_silence(self):
        data = base64.b64encode(bytes(48000)).decode()
        with patch.object(module, "recognize") as recognize:
            self.assertEqual(
                module.phrase({**self.req, "pcm": data}, None, None),
                {"status": "empty"},
            )
            recognize.assert_not_called()


if __name__ == "__main__":
    unittest.main()
