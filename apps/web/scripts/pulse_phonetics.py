"""Local, phrase-level phonetic rearticulation. Call only with a verified same-text reference."""

from __future__ import annotations

from math import gcd

import numpy as np
from scipy import fft, signal
from scipy.ndimage import gaussian_filter1d, median_filter
from scipy.spatial.distance import cdist


def _frames(x, hop, length):
    padded = np.pad(x, (length // 2, length // 2))
    return np.lib.stride_tricks.sliding_window_view(padded, length)[::hop]


def _pitch(audio, rate):
    # Normalized autocorrelation on a band-limited, decimated signal.
    fs = 8000
    divisor = gcd(rate, fs)
    dec = signal.resample_poly(audio, fs // divisor, rate // divisor)
    lo = int(fs / 390)
    hi = int(fs / 65)
    frames = _frames(dec, round(fs * 0.01), hi * 3)
    frames = frames - frames.mean(1, keepdims=True)
    n = fft.next_fast_len(4 * hi)
    ac = fft.irfft(abs(fft.rfft(frames, n)) ** 2, n)[:, : hi + 1]
    sums = np.cumsum(frames**2, axis=1)
    power = sums[:, ::-1][:, : hi + 1]
    shifted = sums[:, [-1]] - np.pad(sums[:, :hi], ((0, 0), (1, 0)))
    ac /= np.sqrt(power * shifted + 1e-14)
    peaks = (ac[:, 1:-1] > ac[:, :-2]) & (ac[:, 1:-1] >= ac[:, 2:])
    score = np.where(peaks, ac[:, 1:-1], 0.0) * (1 - np.arange(1, hi) * 0.15 / hi)
    index = score[:, lo - 1 :].argmax(axis=1) + lo
    i = np.arange(len(ac))
    left, c, right = ac[i, index - 1], ac[i, index], ac[i, index + 1]
    d = np.clip((left - right) / (2 * (left + right - 2 * c) + 1e-12), -0.5, 0.5)
    f0 = fs / (index + d)
    voiced = (c > 0.5) & (
        power[:, 0] > max(1.0e-6, np.percentile(power[:, 0], 90) * 0.002)
    )
    return f0, voiced


def estimate_pitch(source, rate=24000):
    """Median voiced pitch in Hz. 0 means the pitch could not be resolved."""
    f0, voiced = _pitch(np.asarray(source, dtype=np.float32), rate)
    return float(np.median(f0[voiced])) if np.any(voiced) else 0.0


def _analysis(x, rate):
    # Features every 10 ms. Pool neighboring harmonics into perceptual bands.
    hop = round(0.01 * rate)
    n = fft.next_fast_len(hop * 4)
    frames = _frames(x, hop, n) * np.hanning(n).astype("f")
    power = abs(fft.rfft(frames)) ** 2
    limit = min(7400, rate * 0.48)
    centers = 700 * np.expm1(np.linspace(0, np.log1p(limit / 700), 34))
    f = np.arange(power.shape[1]) * rate / n
    a, b, c = np.array([centers[:-2], centers[1:-1], centers[2:]])[:, :, None]
    bank = np.maximum(0, np.minimum((f - a) / (b - a), (c - f) / (c - b))).astype("f")
    bank /= bank.sum(1, keepdims=True)
    levels = 10 * np.log10(power @ bank.T + 1e-8)
    energy = 10 * np.log10(power.sum(1) + 1e-8)
    f0, voiced = _pitch(x, rate)
    m = len(energy)
    pitch_index = np.minimum(
        np.round(np.arange(m) * hop * 100 / rate).astype(int), len(f0) - 1
    )
    f0, voiced = f0[pitch_index], voiced[pitch_index]
    if voiced.sum() < 4:
        raise ValueError("Insufficient voiced speech")
    pitch = np.interp(np.arange(m), np.where(voiced)[0], np.log(f0[:m][voiced]))
    pitch = np.exp(gaussian_filter1d(median_filter(pitch, 5), 1.15))
    feature = levels - levels.mean(1, keepdims=True)
    energy -= np.percentile(energy, 95)
    feature -= feature[energy > -24].mean(0)
    cep = fft.dct(feature, norm="ortho")[:, 1:13]
    features = np.column_stack([cep, np.maximum(energy, -40) * 1.5, voiced * 16])
    return features, levels, energy, pitch, voiced, centers[1:-1]


def _align(source, target):
    # Monotone DTW at 20 ms with slope penalties and a weak timing prior.
    a, b = source[::2], target[::2]
    n, m = len(a), len(b)
    i, j = np.arange(n), np.arange(m)
    cost = cdist(a, b)
    cost += np.minimum(((i[:, None] / n - j / m) * min(n, m)) ** 2 * 0.075, 60)
    p = cost[0].cumsum() + 10 * j
    rows = [p]
    for row in cost[1:]:
        # Vectorized equivalent of the left, up and diagonal DTW recurrence.
        prefix = np.cumsum(row + 10)
        p = prefix + np.minimum.accumulate(
            np.minimum(p + 10, np.r_[np.inf, p[:-1]]) + row - prefix
        )
        rows.append(p)
    i, j = n - 1, m - 1
    path = [(i, j)]
    while i or j:
        if i and j:
            up, left, diag = (
                rows[i - 1][j] + 10,
                rows[i][j - 1] + 10,
                rows[i - 1][j - 1],
            )
            if diag <= min(up, left):
                i -= 1
                j -= 1
            elif up < left:
                i -= 1
            else:
                j -= 1
        elif i:
            i -= 1
        else:
            j -= 1
        path.append((i, j))
    i, j = np.array(path[::-1]).T
    pos = np.bincount(j, weights=i) / np.bincount(j)
    pos = gaussian_filter1d(pos, 1.0)
    return np.interp(np.arange(len(target)), np.arange(m) * 2, pos * 2)


def _cycles(hz):
    # Integrate frequency at frame centers, then locate successive pitch marks.
    phase = np.cumsum(np.r_[0.0, (hz[:-1] + hz[1:]) * 0.005])
    return np.interp(np.arange(phase[-1] + 0.5), phase, np.arange(len(hz)))


def _psola(ref, ref_pitch, dst_pitch, ref_index, rate):
    hop = round(0.01 * rate)
    grains = _cycles(ref_pitch)
    centers = _cycles(dst_pitch)
    requested = np.interp(centers, np.arange(len(ref_index)), ref_index)
    chosen = np.interp(requested, grains, np.arange(len(grains))).round().astype(int)
    s = np.rint(grains[chosen] * hop).astype(int)
    d = np.rint(centers * hop).astype(int)
    # Use a pitch-synchronous Hann crossfade. Repetitions or omissions of
    # whole cycles change pitch without transposing formants or fricatives.
    periods = rate / np.interp(centers, np.arange(len(dst_pitch)), dst_pitch)
    radius = int(np.ceil(periods.max()))
    k = np.arange(-radius, radius + 1)
    w = 0.5 + 0.5 * np.cos(np.pi * np.clip(k / periods[:, None], -1, 1))
    src = np.pad(ref, radius * 2)
    idx = d[:, None] + k + radius
    samples = src[np.clip(s[:, None] + k + radius * 2, 0, len(src) - 1)]
    y = np.bincount(
        idx.ravel(),
        weights=(samples * w).ravel(),
        minlength=len(ref_index) * hop + 2 * radius,
    )
    return y[radius : radius + len(ref_index) * hop].astype("f")


def _filter(wave, db, centers, rate):
    hop = round(0.01 * rate)
    n = hop * 4
    window = np.hanning(n).astype("f")
    spectrum = fft.rfft(_frames(wave, hop, n)[: len(db)] * window)
    freq = np.arange(spectrum.shape[1]) * rate / n
    pos = np.interp(freq, centers, np.arange(len(centers)))
    i = np.minimum(pos.astype(int), len(centers) - 2)
    shifted = db[:, i] + (db[:, i + 1] - db[:, i]) * (pos - i)
    processed = fft.irfft(spectrum * (10 ** (shifted / 20)).astype("f")) * window
    out = np.zeros(len(wave) + n, dtype="f")
    for k in range(4):
        samples = processed[k::4].ravel()
        out[k * hop : k * hop + len(samples)] += samples
    return out[n // 2 : n // 2 + len(wave)] * (2 / 3)


def adapt(
    source: np.ndarray, reference: np.ndarray, rate: int = 24000, strength: float = 0.85
) -> np.ndarray:
    """Apply an aligned US pronunciation to mono floating-point speech.

    The reference must say the same words. Input and output are in memory,
    with no stored profiles. A value of zero returns the original unchanged.
    """
    x, r = [np.asarray(a, dtype="f") for a in (source, reference)]
    if (
        not isinstance(rate, int)
        or not 16000 <= rate <= 48000
        or not 0 <= strength <= 1
    ):
        raise ValueError("Invalid settings")
    for a in x, r:
        if (
            a.ndim != 1
            or not rate * 0.2 <= len(a) <= rate * 20
            or not np.isfinite(a).all()
            or np.max(abs(a)) > 2.0
        ):
            raise ValueError("Expected mono speech")
    if not strength:
        return x.copy()
    a, sl, se, sp, sv, centers = _analysis(x, rate)
    b, rl, re, rp, rv, _ = _analysis(r, rate)
    st = _align(a, b)
    si = np.clip(np.rint(st).astype(int), 0, len(sp) - 1)
    # Keep the target's phone order but inherit source stress and syllable pacing.
    t = np.arange(len(b))
    tempo = (0.15 + 0.5 * strength) * t + (0.85 - 0.5 * strength) * st * len(b) / len(a)
    target = np.interp(np.linspace(tempo[0], tempo[-1], len(a)), tempo, t)
    source_at = np.interp(target, t, st)
    transfer = np.interp(source_at, np.arange(len(a)), sp)
    ref_hz = np.interp(target, t, rp)
    baseline = np.median(sp[sv]) / np.median(rp[rv])
    voice = np.interp(target, t, rv)
    desired = transfer**0.93 * (ref_hz * baseline) ** 0.07
    desired = np.clip(desired, ref_hz * 0.63, ref_hz * 1.58)
    pitch = ref_hz + gaussian_filter1d(voice, 1.25) * (desired - ref_hz)
    y = _psola(r, rp, pitch, target, rate)
    # Restore the source's average spectral color and aligned vowel detail.
    diff = sl[si] - rl
    diff -= diff.mean(1, keepdims=True)
    color = np.median(sl[sv], axis=0) - np.median(rl[rv], axis=0)
    color -= color.mean()
    share = gaussian_filter1d((sv[si] & rv).astype(float), 1.5)[:, None]
    db = np.clip(
        1.3 * color + (1.05 - 0.32 * strength) * share * (diff - 1.3 * color), -16, 16
    )
    dynamic = gaussian_filter1d(db, 1.5, axis=0)
    dyn = np.clip(se[si] - re, -7, 7)
    dynamic += 0.85 * gaussian_filter1d(dyn, 2.0)[:, None]
    y = _filter(y, dynamic[np.rint(target).astype(int)], centers, rate)
    # Preserve the actual speaker's glottal pulse in jointly voiced segments.
    # Place both sets of grains on the same pitch grid. Only cross-fade in
    # regions of reliable alignment so consonant releases come from the target.
    voiced_source = _psola(x, sp, pitch, source_at, rate)
    source_color = np.clip((color - diff) * (0.25 + 0.5 * strength), -9, 9)
    source_shape = gaussian_filter1d(source_color, 1.0, axis=0)
    source_shape -= 0.35 * gaussian_filter1d(dyn, 2.0)[:, None]
    voiced_source = _filter(
        voiced_source, source_shape[np.rint(target).astype(int)], centers, rate
    )
    coeff = np.sqrt(np.mean(x * x) / max(1e-12, np.mean(y * y)))
    y *= coeff
    m = np.minimum(1, np.maximum(0, (np.minimum(se[si], re) + 25) / 14))
    weight = np.interp(target, t, gaussian_filter1d((sv[si] & rv) * m, 1.6))
    weight = gaussian_filter1d(np.clip((weight - 0.24 - 0.4 * strength) * 5, 0, 1), 0.8)
    wet = np.interp(
        np.arange(len(y)), np.arange(len(weight)) * round(0.01 * rate), weight
    )
    wet = np.clip(wet, 0, 1)
    mix = np.sqrt(wet) * voiced_source + np.sqrt(1 - wet) * y
    # Keep the low-frequency glottal pulse from the speaker and the upper
    # formants from the US rendering. A zero-phase crossover preserves the
    # temporal alignment and avoids doubling the consonants.
    sos = signal.butter(4, 1700 - 1300 * strength, fs=rate, output="sos")
    y = (y + signal.sosfiltfilt(sos, mix - y)).astype("f")
    y = y[: len(x)]
    gain = min(
        float(np.sqrt(np.mean(x * x) / max(1e-12, np.mean(y * y)))),
        0.96 / max(1e-9, np.max(abs(y))),
    )
    if not np.isfinite(y).all() or np.max(np.abs(y)) < 1e-6:
        raise ValueError("Could not align voiced speech")
    return (y * gain).astype(np.float32)
