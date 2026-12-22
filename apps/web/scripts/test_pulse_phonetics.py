"""Run from apps/web/scripts using python -m unittest test_pulse_phonetics."""

import unittest

import numpy as np

from pulse_phonetics import adapt, estimate_pitch


def vowel(rate, hz, duration=0.7):
    t = np.arange(int(rate * duration)) / rate
    phase = 2 * np.pi * hz * t
    return (
        0.12 * np.sin(phase) + 0.05 * np.sin(2 * phase) + 0.02 * np.sin(4 * phase)
    ).astype(np.float32)


class PhoneticTests(unittest.TestCase):
    def test_original_pitch_and_duration(self):
        for rate in (16000, 22050, 24000, 44100, 48000):
            with self.subTest(rate=rate):
                source, ref = vowel(rate, 145), vowel(rate, 190, 0.61)
                output = adapt(source, ref, rate)
                self.assertEqual(output.dtype, np.float32)
                self.assertEqual(len(source), len(output))
                self.assertLessEqual(np.max(abs(output)), 0.97)
                self.assertTrue(np.isfinite(output).all())
                self.assertAlmostEqual(estimate_pitch(output, rate), 145, delta=7)
                self.assertAlmostEqual(np.std(output), np.std(source), delta=0.01)

    def test_unvoiced_consonant_from_reference(self):
        rate = 24000
        source = vowel(rate, 145)
        reference = vowel(rate, 155)
        reference[6900:9500] = np.random.default_rng(3).normal(0, 0.05, 2600)
        output = adapt(source, reference)
        # The reference introduces high-frequency unvoiced energy absent
        # from the source. A simple gain or pitch effect cannot do this.
        high = np.abs(np.fft.rfft(output))[len(output) // 6 :]
        self.assertGreater(np.mean(high), 0.05)

    def test_bypass_copies_without_mutation(self):
        source, ref = vowel(24000, 130), vowel(24000, 180)
        output = adapt(source, ref, strength=0)
        np.testing.assert_array_equal(source, output)
        self.assertFalse(np.shares_memory(source, output))

    def test_invalid_or_unvoiced_audio_is_rejected(self):
        source = vowel(24000, 150)
        for bad in [
            np.zeros_like(source),
            source[:30],
            np.full_like(source, np.nan),
            source[:, None],
        ]:
            with self.assertRaises(ValueError):
                adapt(source, bad)
