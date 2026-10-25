"""
Generate the original lo-fi loop used by the site (assets/audio/lofi-tinta.mp3).
No external samples — everything is synthesised with numpy, so it is safe to ship.

Usage: python tools/build_audio.py
Requires numpy + ffmpeg on PATH (or edit FFMPEG below).
"""
from __future__ import annotations

import subprocess
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "audio"
OUT.mkdir(parents=True, exist_ok=True)

SR = 44100
BPM = 72.0
BEAT = 60.0 / BPM
BAR = BEAT * 4
BARS = 8
N = int(round(BAR * BARS * SR))          # exact loop length in samples
T = np.arange(N) / SR
rng = np.random.default_rng(2026)

FFMPEG = r"D:\Users\dwi.susilowati\AppData\Local\Programs\Python\Python312\Scripts\ffmpeg.exe"


def midi_hz(m: float) -> float:
    return 440.0 * 2 ** ((m - 69) / 12)


def add(buf: np.ndarray, sig: np.ndarray, start: float, gain: float = 1.0) -> None:
    """Add a signal at a time (seconds), wrapping around the loop seamlessly."""
    i0 = int(round(start * SR)) % N
    idx = (i0 + np.arange(sig.size)) % N
    np.add.at(buf, idx, sig * gain)


def env(n: int, a: float, d: float, s: float = 0.0, r: float = 0.0, sustain: float = 1.0,
        total: float | None = None) -> np.ndarray:
    """Simple ADSR-ish envelope in seconds."""
    a_n, d_n, r_n = int(a * SR), int(d * SR), int(r * SR)
    hold = max(0, n - a_n - d_n - r_n)
    parts = [
        np.linspace(0, 1, a_n, endpoint=False) if a_n else np.array([]),
        np.linspace(1, sustain, d_n, endpoint=False) if d_n else np.array([]),
        np.full(hold, sustain),
        np.linspace(sustain, 0, r_n) if r_n else np.array([]),
    ]
    e = np.concatenate(parts)
    if e.size < n:
        e = np.pad(e, (0, n - e.size))
    return e[:n]


def lowpass(x: np.ndarray, cutoff: float = 3200.0) -> np.ndarray:
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):          # one-pole; mono only, fine at build time
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def pad_chord(notes: list[int], dur: float) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for m in notes:
        f = midi_hz(m)
        for det in (-0.12, 0.0, 0.12):          # gentle chorus
            ff = f * 2 ** (det / 1200)
            sig += np.sin(2 * np.pi * ff * t + rng.uniform(0, 6.28))
            sig += 0.28 * np.sin(2 * np.pi * ff * 2 * t)
            sig += 0.09 * np.sin(2 * np.pi * ff * 3 * t)
    sig /= (len(notes) * 3.4)
    e = env(n, 1.1, 0.5, r=1.4, sustain=0.85)
    return sig * e


def bass(m: int, dur: float) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi_hz(m)
    sig = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2 * t)
    sig += 0.12 * np.sin(2 * np.pi * f * 3 * t)
    e = np.exp(-t * 2.6) * np.clip(t / 0.012, 0, 1)
    return sig * e


def bell(m: int, dur: float = 2.4) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi_hz(m)
    sig = (
        np.sin(2 * np.pi * f * t)
        + 0.4 * np.sin(2 * np.pi * f * 2.01 * t)
        + 0.16 * np.sin(2 * np.pi * f * 3.02 * t)
    )
    e = np.exp(-t * 2.1) * np.clip(t / 0.008, 0, 1)
    return sig * e


def kick(dur: float = 0.42) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 68 * np.exp(-t * 22) + 42
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = np.sin(phase) * np.exp(-t * 7.5)
    click = rng.normal(0, 1, n) * np.exp(-t * 180) * 0.12
    return sig + click


def brush(dur: float = 0.22) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    # cheap bandpass: difference of two moving averages
    k1, k2 = 6, 30
    b = np.convolve(noise, np.ones(k1) / k1, mode="same") - np.convolve(noise, np.ones(k2) / k2, mode="same")
    return b * np.exp(-t * 26) * 1.4


def hat(dur: float = 0.07) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    hp = noise - np.convolve(noise, np.ones(7) / 7, mode="same")
    return hp * np.exp(-t * 80)


def crackle() -> np.ndarray:
    n = N
    out = rng.normal(0, 0.006, n)
    # sparse vinyl pops
    for _ in range(190):
        pos = rng.integers(0, n)
        length = rng.integers(20, 120)
        amp = rng.uniform(0.01, 0.05)
        seg = rng.normal(0, 1, length) * np.exp(-np.linspace(0, 6, length)) * amp
        idx = (pos + np.arange(length)) % n
        np.add.at(out, idx, seg)
    # soft hiss
    hiss = np.convolve(rng.normal(0, 1, n), np.ones(18) / 18, mode="same") * 0.02
    return out + hiss


def build() -> np.ndarray:
    pad = np.zeros(N)
    low = np.zeros(N)
    keys = np.zeros(N)
    drums = np.zeros(N)

    chords = [
        [53, 57, 60, 64],   # Fmaj7
        [57, 60, 64, 67],   # Am7
        [50, 53, 57, 60],   # Dm7
        [46, 50, 53, 57],   # Bbmaj7
    ]
    bass_roots = [41, 45, 38, 34]   # F2, A2, D2, Bb1

    melody = [
        (0, 77, 0.9), (1.5, 72, 0.7), (2.5, 69, 1.1),
        (4, 76, 0.8), (5.5, 72, 0.7), (6.5, 69, 1.2),
        (8, 74, 0.9), (9.5, 72, 0.7), (10.5, 69, 1.0),
        (12, 72, 0.9), (13.5, 69, 0.8), (14.5, 65, 1.4),
        (16, 77, 0.9), (17.5, 72, 0.7), (18.5, 69, 1.1),
        (20, 76, 0.8), (21.5, 72, 0.7), (22.5, 69, 1.2),
        (24, 74, 0.9), (25.5, 72, 0.8), (26.5, 69, 1.0),
        (28, 72, 0.9), (29.5, 69, 0.8), (30.5, 65, 1.6),
    ]

    for bar in range(BARS):
        chord = chords[bar % len(chords)]
        start = bar * BAR
        add(pad, pad_chord(chord, BAR + 0.4), start, 1.0)

        root = bass_roots[bar % len(bass_roots)]
        add(low, bass(root, 1.1), start, 0.55)
        add(low, bass(root, 0.8), start + 2 * BEAT, 0.34)
        add(low, bass(root + 7, 0.5), start + 3.5 * BEAT, 0.16)

        # soft kick on 1 & 3, brush on 2 & 4, hats on 8ths
        add(drums, kick(), start, 0.55)
        add(drums, kick(), start + 2 * BEAT, 0.45)
        add(drums, brush(), start + BEAT, 0.42)
        add(drums, brush(), start + 3 * BEAT, 0.46)
        for eighth in range(8):
            g = 0.16 if eighth % 2 else 0.10
            add(drums, hat(), start + eighth * BEAT / 2, g)

    for beat, m, dur in melody:
        add(keys, bell(m, dur + 1.2), beat * BEAT, 0.20)

    mix = pad * 0.58 + low * 0.5 + keys * 0.42 + drums * 0.55
    mix = lowpass(mix, 5200)
    mix += crackle()
    # stereo: tiny width from a short delay
    d = int(0.011 * SR)
    left = mix
    right = np.roll(mix, d) * 0.96
    st = np.stack([left, right], axis=1)
    st = np.tanh(st * 1.15)
    st = st / (np.max(np.abs(st)) + 1e-9) * 0.89
    # fade at the very start to avoid a click on play (loop itself is seamless)
    fade = int(0.03 * SR)
    st[:fade] *= np.linspace(0, 1, fade)[:, None]
    return st


def write_wav(path: Path, st: np.ndarray) -> None:
    pcm = (np.clip(st, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    print("• synthesising loop …")
    st = build()
    wav = OUT / "lofi-tinta.wav"
    write_wav(wav, st)
    mp3 = OUT / "lofi-tinta.mp3"
    cmd = [
        FFMPEG, "-y", "-i", str(wav),
        "-codec:a", "libmp3lame", "-b:a", "128k",
        "-metadata", "title=Lo-fi Tinta", "-metadata", "artist=Irkham Daffa Fahrezi",
        "-metadata", "album=Buku Sketsa", str(mp3),
    ]
    try:
        subprocess.run(cmd, check=True, capture_output=True)
        wav.unlink(missing_ok=True)
        print(f"done — {mp3.name}: {mp3.stat().st_size/1024:.0f} KB, {st.shape[0]/SR:.1f}s")
    except Exception as exc:      # noqa: BLE001
        print("ffmpeg failed:", exc)
        print(f"kept wav — {wav.name}: {wav.stat().st_size/1024/1024:.1f} MB")
