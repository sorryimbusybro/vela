#!/usr/bin/env python3
"""Make the 8 loopable demo tracks in public/media/sounds and their flat SVG covers.

Pure standard-library synthesis (no samples, no third-party audio) followed by an
MP3 encode with ffmpeg. These are original demo tones made for the Vela app.

Usage: python3 scripts/make-sounds.py
Needs: ffmpeg with libmp3lame (set FFMPEG=/path/to/ffmpeg if it is not on PATH).
"""
from __future__ import annotations

import math
import os
import random
import shutil
import subprocess
import sys
import wave
from array import array

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT_DIR = os.path.join(ROOT, "public", "media", "sounds")
COVER_DIR = os.path.join(OUT_DIR, "covers")
TMP_DIR = os.path.join(ROOT, ".sound-build")

TWO_PI = math.pi * 2


def hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def add_note(
    left: array,
    right: array,
    start: float,
    midi: float,
    dur: float,
    wave: str = "sine",
    amp: float = 0.1,
    attack: float = 0.01,
    decay: float = 0.0,
    release: float = 0.08,
    pan: float = 0.5,
    detune: float = 0.0,
) -> None:
    freq = hz(midi) * (2.0 ** (detune / 1200.0))
    n = int(dur * SR)
    start_i = max(0, int(start * SR))
    if n <= 0 or start_i >= len(left):
        return
    if start_i + n > len(left):
        n = len(left) - start_i
    att_n = max(1, int(min(attack, dur * 0.5) * SR))
    rel_n = max(1, int(min(release, dur * 0.5) * SR))
    step = TWO_PI * freq / SR
    gl = min(1.0, pan * 2.0) ** 0.5
    gr = min(1.0, (1.0 - pan) * 2.0) ** 0.5
    sin = math.sin
    exp = math.exp
    tau = decay if decay > 0 else 0.0
    inv_tau = 1.0 / tau if tau > 0 else 0.0
    phase = 0.0
    for i in range(n):
        if i < att_n:
            env = i / att_n
        elif i >= n - rel_n:
            env = (n - i) / rel_n
        else:
            env = 1.0
        if tau > 0:
            env *= exp(-(i / SR) * inv_tau)
        s = 0.0
        if wave == "sine":
            s = sin(phase)
        elif wave == "tri":
            s = (2.0 / math.pi) * math.asin(sin(phase))
        elif wave == "saw":
            s = (sin(phase) + 0.5 * sin(2 * phase) + 0.33 * sin(3 * phase) + 0.25 * sin(4 * phase)) * 0.6
        elif wave == "square":
            s = (sin(phase) + 0.33 * sin(3 * phase) + 0.2 * sin(5 * phase)) * 0.75
        elif wave == "bell":
            s = sin(phase) + 0.35 * sin(2.76 * phase) * exp(-(i / SR) * 6.0)
        elif wave == "epiano":
            s = sin(phase) + 0.28 * sin(2 * phase) * exp(-(i / SR) * 4.0) + 0.1 * sin(3 * phase) * exp(-(i / SR) * 7.0)
        else:
            s = sin(phase)
        v = s * env * amp
        idx = start_i + i
        left[idx] += v * gl
        right[idx] += v * gr
        phase += step


def add_kick(left: array, right: array, start: float, amp: float = 0.42) -> None:
    n = int(0.28 * SR)
    start_i = int(start * SR)
    if start_i >= len(left):
        return
    n = min(n, len(left) - start_i)
    phase = 0.0
    for i in range(n):
        t = i / SR
        f = 46.0 + 95.0 * math.exp(-t * 26.0)
        phase += TWO_PI * f / SR
        env = math.exp(-t * 13.0) * min(1.0, i / 120.0)
        v = math.sin(phase) * env * amp
        idx = start_i + i
        left[idx] += v
        right[idx] += v


def add_noise(left: array, right: array, start: float, dur: float, amp: float, tau: float, rng: random.Random, bright: bool = True, pan: float = 0.5) -> None:
    n = int(dur * SR)
    start_i = int(start * SR)
    if start_i >= len(left):
        return
    n = min(n, len(left) - start_i)
    prev = 0.0
    gl = min(1.0, pan * 2.0) ** 0.5
    gr = min(1.0, (1.0 - pan) * 2.0) ** 0.5
    for i in range(n):
        t = i / SR
        w = rng.uniform(-1.0, 1.0)
        if bright:
            hp = w - prev
            prev = w
            w = hp * 0.7
        env = math.exp(-t / tau) * min(1.0, i / 40.0)
        v = w * env * amp
        idx = start_i + i
        left[idx] += v * gl
        right[idx] += v * gr


def add_snare(left: array, right: array, start: float, amp: float, rng: random.Random) -> None:
    add_noise(left, right, start, 0.2, amp, 0.06, rng, bright=True)
    add_noise(left, right, start, 0.16, amp * 0.7, 0.0, rng, bright=False) if False else None
    n = int(0.12 * SR)
    start_i = int(start * SR)
    if start_i >= len(left):
        return
    n = min(n, len(left) - start_i)
    phase = 0.0
    for i in range(n):
        t = i / SR
        phase += TWO_PI * 185.0 / SR
        env = math.exp(-t / 0.035)
        v = math.sin(phase) * env * amp * 0.55
        idx = start_i + i
        left[idx] += v
        right[idx] += v


TRACKS = [
    {
        "id": "snd_kitchen_light",
        "bpm": 88,
        "bars": 8,
        "chords": [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 67]],
        "pad": ("epiano", 0.105, 0.03, 0.9),
        "arp": ("tri", 0.07, 2, [0, 1, 2, 3, 2, 1, 3, 2], 0.14),
        "bass": ("sine", 0.2, [(0, 0, 1.4), (1.5, 0, 0.45), (2.5, 7, 0.7), (3.25, 0, 0.55)], False),
        "kick": [(0, 0.34), (2.5, 0.26)],
        "hat": (2, 0.05, 0.02),
        "snare": [(1, 0.09), (3, 0.09)],
        "melody": None,
        "swing": 0.16,
    },
    {
        "id": "snd_slow_morning",
        "bpm": 76,
        "bars": 6,
        "chords": [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 64]],
        "pad": ("sine", 0.12, 0.35, 1.2),
        "arp": ("bell", 0.085, 2, [0, 2, 1, 3, 2, 0, 3, 1], 0.32),
        "bass": ("sine", 0.18, [(0, 0, 2.4), (2.5, 7, 0.9)], False),
        "kick": [(0, 0.2)],
        "hat": (2, 0.032, 0.018),
        "snare": [],
        "melody": None,
        "swing": 0.08,
    },
    {
        "id": "snd_neon_rain",
        "bpm": 104,
        "bars": 8,
        "chords": [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]],
        "pad": ("saw", 0.062, 0.05, 0.9),
        "arp": ("saw", 0.07, 4, [0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0, 2, 4, 3, 5, 2], 0.1),
        "bass": ("saw", 0.19, [(0, 0, 0.7), (0.75, 0, 0.35), (1.5, 0, 0.45), (2, 0, 0.7), (2.75, 0, 0.35), (3.5, 7, 0.45)], False),
        "kick": [(0, 0.4), (1, 0.36), (2, 0.4), (3, 0.36)],
        "hat": (2, 0.055, 0.02),
        "snare": [(1, 0.12), (3, 0.12)],
        "melody": [(0, 76, 1.5), (1.5, 76, 0.5), (2, 72, 1.0), (3, 69, 1.0), (4, 71, 1.5), (5.5, 69, 0.5), (6, 67, 1.8)],
        "swing": 0.0,
    },
    {
        "id": "snd_park_bench",
        "bpm": 92,
        "bars": 8,
        "chords": [[55, 59, 62, 67], [52, 55, 59, 64], [48, 52, 55, 60], [50, 54, 57, 62]],
        "pad": ("tri", 0.07, 0.05, 0.9),
        "arp": ("tri", 0.09, 2, [0, 2, 1, 3, 2, 4, 3, 1], 0.28),
        "bass": ("tri", 0.2, [(0, 0, 1.3), (2, 0, 0.8), (3, 7, 0.6)], False),
        "kick": [(0, 0.32), (2, 0.3)],
        "hat": (2, 0.055, 0.022),
        "snare": [(1, 0.1), (3, 0.1)],
        "melody": None,
        "swing": 0.1,
    },
    {
        "id": "snd_interval",
        "bpm": 120,
        "bars": 8,
        "chords": [[52, 55, 59, 64], [48, 52, 55, 60], [55, 59, 62, 67], [50, 54, 57, 62]],
        "pad": ("saw", 0.052, 0.04, 0.7),
        "arp": ("tri", 0.08, 4, [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 1, 3, 2, 4, 3, 1], 0.08),
        "bass": ("saw", 0.19, [(0, 0, 0.45), (0.5, 0, 0.4), (1.5, 0, 0.45), (2, 0, 0.45), (2.5, 0, 0.4), (3.5, 7, 0.45)], False),
        "kick": [(0, 0.4), (1, 0.36), (2, 0.4), (3, 0.36)],
        "hat": (4, 0.04, 0.014),
        "snare": [(1, 0.13), (3, 0.13)],
        "melody": [(0, 76, 0.75), (0.75, 76, 0.25), (1, 79, 1.0), (2, 76, 0.5), (2.5, 74, 0.5), (3, 71, 1.0), (4, 74, 1.0), (5, 71, 0.5), (5.5, 67, 0.5), (6, 69, 1.6)],
        "swing": 0.0,
    },
    {
        "id": "snd_pine_static",
        "bpm": 72,
        "bars": 6,
        "chords": [[48, 55, 59, 64], [50, 57, 60, 64], [52, 55, 59, 62], [53, 57, 60, 64]],
        "pad": ("saw", 0.075, 0.6, 1.4),
        "arp": ("bell", 0.075, 2, [0, -1, 2, -1, 1, -1, 3, -1], 0.5),
        "bass": ("sine", 0.17, [(0, 0, 3.4)], False),
        "kick": [],
        "hat": None,
        "snare": [],
        "melody": None,
        "air": 0.035,
        "swing": 0.0,
    },
    {
        "id": "snd_low_tide",
        "bpm": 84,
        "bars": 8,
        "chords": [[57, 61, 64, 69], [54, 57, 61, 66], [50, 54, 57, 62], [52, 56, 59, 64]],
        "pad": ("sine", 0.095, 0.1, 1.0),
        "arp": ("tri", 0.085, 2, [0, 2, 1, 3, 2, 4, 3, 1], 0.26),
        "bass": ("sine", 0.2, [(0, 0, 1.5), (2, 0, 0.9), (3, 7, 0.6)], False),
        "kick": [(0, 0.3), (2.5, 0.22)],
        "hat": (2, 0.045, 0.024),
        "snare": [],
        "melody": None,
        "swing": 0.12,
    },
    {
        "id": "snd_sunday_drive",
        "bpm": 112,
        "bars": 8,
        "chords": [[48, 52, 55, 60], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]],
        "pad": ("saw", 0.06, 0.04, 0.7),
        "arp": ("saw", 0.065, 2, [0, 1, 2, 3, 2, 1, 3, 2], 0.1),
        "bass": ("saw", 0.19, [(0, 0, 0.6), (1, 0, 0.5), (1.5, 7, 0.4), (2.5, 0, 0.5), (3, 0, 0.5), (3.5, 7, 0.4)], False),
        "kick": [(0, 0.38), (1.5, 0.24), (2, 0.38), (3.5, 0.22)],
        "hat": (2, 0.055, 0.02),
        "snare": [(1, 0.12), (3, 0.12)],
        "melody": [(0, 76, 1.0), (1, 79, 0.5), (1.5, 76, 0.5), (2, 74, 1.0), (3, 72, 1.0), (4, 74, 0.75), (4.75, 76, 0.25), (5, 79, 1.0), (6, 76, 1.6)],
        "swing": 0.04,
    },
]


def render(track: dict) -> tuple[array, array, float]:
    bpm = track["bpm"]
    beat = 60.0 / bpm
    bars = track["bars"]
    dur = bars * 4 * beat
    n = int(dur * SR) + 1
    left = array("f", [0.0]) * n
    right = array("f", [0.0]) * n
    rng = random.Random(track["id"])
    chords = track["chords"]
    swing = track.get("swing", 0.0)
    max_t = dur - 0.02

    # Pads: long soft chords, notes spread across the stereo field.
    if track.get("pad"):
        wave, amp, attack, release = track["pad"]
        for bar in range(bars):
            chord = chords[bar % len(chords)]
            t0 = bar * 4 * beat
            for k, midi in enumerate(chord):
                pan = 0.25 + 0.5 * (k / max(1, len(chord) - 1))
                add_note(left, right, t0, midi, min(4 * beat + 0.15, max_t - t0), wave, amp, attack, 0.0, release, pan)

    # Bass.
    if track.get("bass"):
        wave, amp, pattern, _third = track["bass"]
        for bar in range(bars):
            root = chords[bar % len(chords)][0] - 24
            while root < 33:
                root += 12
            while root > 50:
                root -= 12
            t0 = bar * 4 * beat
            for off, semi, beats in pattern:
                start = t0 + off * beat
                if start >= max_t:
                    continue
                add_note(left, right, start, root + semi, min(beats * beat, max_t - start), wave, amp, 0.012, 0.0, min(0.09, beats * beat * 0.4), 0.5)

    # Arpeggio.
    if track.get("arp"):
        wave, amp, div, pat, decay = track["arp"]
        step = beat / div
        steps = int(dur / step)
        for s in range(steps):
            idx = pat[s % len(pat)]
            if idx < 0:
                continue
            chord = chords[(int(s * step / (4 * beat))) % len(chords)]
            note = chord[idx % len(chord)] + 12 * (1 + idx // len(chord))
            swing_off = swing * step if s % 2 == 1 else 0.0
            start = s * step + swing_off
            if start >= max_t:
                continue
            nd = min(step * 2.2, max_t - start)
            pan = 0.62 if s % 2 == 0 else 0.4
            add_note(left, right, start, note, nd, wave, amp, 0.006, decay, min(0.06, nd * 0.4), pan)

    # Lead melody, repeated over two bars.
    if track.get("melody"):
        mel = track["melody"]
        loop_len = 8 * beat
        loops = int(dur / loop_len) + 1
        for loop in range(loops):
            for off, midi, beats in mel:
                start = loop * loop_len + off * beat
                if start >= max_t:
                    continue
                nd = min(beats * beat, max_t - start)
                add_note(left, right, start, midi, nd, "square", 0.07, 0.012, 0.0, min(0.1, nd * 0.35), 0.55)
                add_note(left, right, start, midi, nd, "tri", 0.055, 0.012, 0.0, min(0.1, nd * 0.35), 0.45)

    # Drums.
    for bar in range(bars):
        t0 = bar * 4 * beat
        for b, amp in track.get("kick", []):
            start = t0 + b * beat
            if start < max_t:
                add_kick(left, right, start, amp)
        for b, amp in track.get("snare", []):
            start = t0 + b * beat
            if start < max_t:
                add_snare(left, right, start, amp, rng)
        hat = track.get("hat")
        if hat:
            div, amp, tau = hat
            step = beat / div
            for s in range(int(4 * div)):
                acc = 1.0 if s % 2 == 0 else 0.62
                if div == 4 and s % 4 == 2:
                    acc = 0.8
                start = t0 + s * step + (swing * step if s % 2 == 1 else 0.0)
                if start < max_t:
                    add_noise(left, right, start, 0.09, amp * acc, tau, rng, bright=True, pan=0.58)
        if track.get("air"):
            swell = 4 * beat
            add_noise(left, right, t0, swell, track["air"], swell * 0.55, rng, bright=False, pan=0.3)
            add_noise(left, right, t0 + swell * 0.5, swell * 0.5, track["air"] * 0.7, swell * 0.4, rng, bright=False, pan=0.7)

    # Master: trim to loop length, soft fade edges, normalize, stereo widen slightly.
    out_n = int(dur * SR)
    left = left[:out_n]
    right = right[:out_n]
    peak = 0.0
    for i in range(out_n):
        l = left[i]
        r = right[i]
        al = -l if l < 0 else l
        ar = -r if r < 0 else r
        if al > peak:
            peak = al
        if ar > peak:
            peak = ar
    gain = 0.84 / peak if peak > 0.84 else 1.0
    fade_in = int(0.008 * SR)
    fade_out = int(0.02 * SR)
    for i in range(out_n):
        g = gain
        if i < fade_in:
            g *= i / fade_in
        if i >= out_n - fade_out:
            g *= (out_n - 1 - i) / fade_out
        left[i] *= g
        right[i] *= g
    return left, right, dur


def write_wav(path: str, left: array, right: array) -> None:
    n = len(left)
    pcm = array("h", [0]) * (n * 2)
    for i in range(n):
        l = int(max(-1.0, min(1.0, left[i])) * 32767)
        r = int(max(-1.0, min(1.0, right[i])) * 32767)
        pcm[i * 2] = l
        pcm[i * 2 + 1] = r
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


COVER_COLORS = {
    "snd_kitchen_light": ("#7E1F31", "#F3EDE3", "#C99A3D"),
    "snd_slow_morning": ("#E7DCCB", "#1B1A17", "#7E1F31"),
    "snd_neon_rain": ("#23303A", "#F3EDE3", "#7E1F31"),
    "snd_park_bench": ("#5C6B4C", "#F3EDE3", "#C99A3D"),
    "snd_interval": ("#C99A3D", "#1B1A17", "#7E1F31"),
    "snd_pine_static": ("#DDE1D6", "#23303A", "#7E1F31"),
    "snd_low_tide": ("#3E5560", "#F3EDE3", "#C99A3D"),
    "snd_sunday_drive": ("#F3EDE3", "#7E1F31", "#1B1A17"),
}


def write_cover(sound_id: str, index: int) -> None:
    bg, fg, accent = COVER_COLORS[sound_id]
    shapes = []
    # Flat geometric art, one variant per track. Colours only, no text.
    if index % 4 == 0:
        shapes.append(f'<circle cx="200" cy="210" r="118" fill="{fg}"/>')
        shapes.append(f'<circle cx="200" cy="210" r="46" fill="{bg}"/>')
        shapes.append(f'<circle cx="200" cy="210" r="14" fill="{accent}"/>')
        shapes.append(f'<rect x="34" y="34" width="76" height="10" fill="{accent}"/>')
    elif index % 4 == 1:
        shapes.append(f'<rect x="70" y="190" width="40" height="140" rx="6" fill="{fg}"/>')
        shapes.append(f'<rect x="132" y="130" width="40" height="200" rx="6" fill="{accent}"/>')
        shapes.append(f'<rect x="194" y="90" width="40" height="240" rx="6" fill="{fg}"/>')
        shapes.append(f'<rect x="256" y="160" width="40" height="170" rx="6" fill="{fg}"/>')
        shapes.append(f'<circle cx="286" cy="78" r="26" fill="{accent}"/>')
    elif index % 4 == 2:
        shapes.append(f'<circle cx="200" cy="200" r="140" fill="none" stroke="{fg}" stroke-width="14"/>')
        shapes.append(f'<circle cx="200" cy="200" r="88" fill="none" stroke="{accent}" stroke-width="14"/>')
        shapes.append(f'<circle cx="200" cy="200" r="36" fill="{fg}"/>')
        shapes.append(f'<rect x="300" y="52" width="48" height="48" fill="{accent}"/>')
    else:
        shapes.append(f'<rect x="0" y="252" width="400" height="148" fill="{fg}"/>')
        shapes.append(f'<circle cx="200" cy="252" r="104" fill="{accent}"/>')
        shapes.append(f'<rect x="0" y="252" width="400" height="148" fill="{fg}" opacity="0.001"/>')
        shapes.append(f'<circle cx="200" cy="122" r="44" fill="{fg}"/>')
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="Sound cover">'
        f'<rect width="400" height="400" fill="{bg}"/>' + "".join(shapes) + "</svg>\n"
    )
    with open(os.path.join(COVER_DIR, f"{sound_id}.svg"), "w", encoding="utf-8") as f:
        f.write(svg)


def main() -> int:
    ffmpeg = os.environ.get("FFMPEG") or shutil.which("ffmpeg")
    if not ffmpeg:
        print("ffmpeg not found. Set FFMPEG=/path/to/ffmpeg (needs libmp3lame).", file=sys.stderr)
        return 1
    os.makedirs(COVER_DIR, exist_ok=True)
    os.makedirs(TMP_DIR, exist_ok=True)
    total = 0
    for index, track in enumerate(TRACKS):
        left, right, dur = render(track)
        wav_path = os.path.join(TMP_DIR, f"{track['id']}.wav")
        mp3_path = os.path.join(OUT_DIR, f"{track['id']}.mp3")
        write_wav(wav_path, left, right)
        subprocess.run(
            [ffmpeg, "-y", "-loglevel", "error", "-i", wav_path, "-codec:a", "libmp3lame", "-b:a", "96k", "-ar", str(SR), "-ac", "2", mp3_path],
            check=True,
        )
        write_cover(track["id"], index)
        size = os.path.getsize(mp3_path)
        total += size
        print(f"{track['id']}.mp3  {dur:5.2f}s  {size / 1024:6.1f} KB")
    for name in os.listdir(TMP_DIR):
        os.remove(os.path.join(TMP_DIR, name))
    os.rmdir(TMP_DIR)
    print(f"total {total / 1024:.0f} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
