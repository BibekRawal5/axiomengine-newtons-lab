#!/usr/bin/env python3
"""Generate a subtle, warm, low-volume ambient soundtrack for the 90s walkthrough video.

Uses only Python stdlib (wave, struct, math). Outputs 44.1 kHz stereo 16-bit PCM WAV,
mastered softly at peak 0.14 (~-17 dBFS) so it enhances the walkthrough without distracting.
"""

import math
import struct
import sys
import wave

SAMPLE_RATE = 44100
DEFAULT_DURATION = 122.0  # slightly longer than 120s video; fades to silence before 120.0s
FADE_IN_SEC = 2.0
TARGET_PEAK = 0.18  # ~ -14.9 dBFS (soft, clearly audible background music)

BPM = 76.0
BEAT_SEC = 60.0 / BPM
BAR_SEC = BEAT_SEC * 4.0  # ~3.1579 s per bar

# Frequencies (Hz)
NOTE = {
    "Bb1": 58.27,
    "C2": 65.41,
    "D2": 73.42,
    "F2": 87.31,
    "A2": 110.00,
    "C3": 130.81,
    "D3": 146.83,
    "E3": 164.81,
    "F3": 174.61,
    "G2": 98.00,
    "G3": 196.00,
    "A3": 220.00,
    "C4": 261.63,
    "D4": 293.66,
    "E4": 329.63,
    "F4": 349.23,
    "G4": 392.00,
    "A4": 440.00,
    "C5": 523.25,
    "D5": 587.33,
}

# Warm 4-bar chord loop: Fmaj9 -> Dm9 -> Bbmaj7 -> C6/9
CHORDS = [
    ("F2", ["F2", "C3", "E3", "G3", "A3"]),
    ("D2", ["D2", "A2", "C3", "E3", "F3"]),
    ("Bb1", ["Bb1", "F2", "A2", "C3", "D3"]),
    ("C2", ["C2", "G2", "A2", "D3", "E3"]),
]

# Delicate pentatonic plucked motifs per chord bar: (beat_offset, note_name, amp, pan)
MOTIFS = [
    [(0.0, "A4", 0.55, -0.25), (1.5, "C5", 0.42, 0.25), (2.75, "G4", 0.46, -0.15)],
    [(0.0, "F4", 0.52, 0.20), (1.5, "A4", 0.44, -0.22), (3.0, "C5", 0.36, 0.18)],
    [(0.0, "D5", 0.46, -0.28), (1.5, "A4", 0.48, 0.22), (2.75, "F4", 0.42, -0.10)],
    [(0.0, "G4", 0.52, 0.18), (1.5, "A4", 0.42, -0.20), (2.75, "C5", 0.40, 0.28)],
]


def soft_attack_env(t_local: float, dur: float, attack: float, release: float) -> float:
    if t_local < 0.0 or t_local > dur:
        return 0.0
    if t_local < attack:
        return 0.5 - 0.5 * math.cos(math.pi * (t_local / attack))
    rem = dur - t_local
    if rem < release:
        return 0.5 - 0.5 * math.cos(math.pi * (rem / release))
    return 1.0


def main() -> None:
    out_path = sys.argv[1] if len(sys.argv) > 1 else "/tmp/demo_bg_music.wav"
    duration = float(sys.argv[2]) if len(sys.argv) > 2 else DEFAULT_DURATION
    fade_out_end = max(10.0, duration - 2.0)
    fade_out_start = max(4.0, fade_out_end - 4.5)
    total_samples = int(SAMPLE_RATE * duration)
    two_pi = 2.0 * math.pi

    left = [0.0] * total_samples
    right = [0.0] * total_samples

    # 1. Warm felt pad + sub root across all bars
    num_bars = int(math.ceil(duration / BAR_SEC)) + 1
    for bar_idx in range(num_bars):
        bar_start = bar_idx * BAR_SEC
        if bar_start >= fade_out_end + 0.5:
            break
        root_name, chord_notes = CHORDS[bar_idx % len(CHORDS)]
        dur = BAR_SEC + 0.55  # gentle overlap across chord changes
        s_start = int(bar_start * SAMPLE_RATE)
        s_end = min(total_samples, int((bar_start + dur) * SAMPLE_RATE))

        root_freq = NOTE[root_name]
        freqs = [NOTE[n] for n in chord_notes]
        note_count = len(freqs)
        pad_scale = 0.22 / math.sqrt(note_count)

        # Gentle chord voicing shimmer (skip sub duplication inside pad)
        for i in range(s_start, s_end):
            t_local = (i - s_start) / SAMPLE_RATE
            env = soft_attack_env(t_local, dur, 0.42, 0.72)
            # Slow breathing LFO
            lfo = 0.90 + 0.10 * math.sin(two_pi * 0.16 * (i / SAMPLE_RATE))
            env *= lfo

            pl = 0.0
            pr = 0.0
            for idx, f in enumerate(freqs):
                # Subtle stereo detune +/- 0.25 Hz
                det = 0.25 if (idx % 2 == 0) else -0.25
                ph_l = two_pi * (f - det) * t_local
                ph_r = two_pi * (f + det) * t_local
                pl += (
                    math.sin(ph_l)
                    + 0.18 * math.sin(2.0 * ph_l)
                    + 0.04 * math.sin(3.0 * ph_l)
                )
                pr += (
                    math.sin(ph_r)
                    + 0.18 * math.sin(2.0 * ph_r)
                    + 0.04 * math.sin(3.0 * ph_r)
                )

            # Warm pure sine sub root
            sub = 0.20 * math.sin(two_pi * root_freq * t_local)

            left[i] += env * (pl * pad_scale + sub)
            right[i] += env * (pr * pad_scale + sub)

    # 2. Delicate plucked felt upper notes (subtle, airy cadence)
    for bar_idx in range(num_bars):
        bar_start = bar_idx * BAR_SEC
        if bar_start >= fade_out_end - 0.5:
            break
        # Gently skip plucks on the very first half-bar for an understated intro
        motif = MOTIFS[bar_idx % len(MOTIFS)]
        # Light alternating variation on even/odd phrases so it stays fresh
        phrase_scale = 0.85 if (bar_idx // 4) % 2 == 0 else 1.0
        for beat_off, note_name, amp, pan in motif:
            if bar_idx == 0 and beat_off < 1.0:
                continue
            note_start = bar_start + beat_off * BEAT_SEC
            if note_start >= fade_out_end - 0.3:
                continue
            f = NOTE[note_name]
            note_dur = 2.4
            s_start = int(note_start * SAMPLE_RATE)
            s_end = min(total_samples, int((note_start + note_dur) * SAMPLE_RATE))

            gain_l = 0.5 * (1.0 - pan) * amp * 0.26 * phrase_scale
            gain_r = 0.5 * (1.0 + pan) * amp * 0.26 * phrase_scale
            # Smooth equal-power-ish tilt
            for i in range(s_start, s_end):
                t_local = (i - s_start) / SAMPLE_RATE
                if t_local < 0.015:
                    att = t_local / 0.015
                else:
                    att = 1.0
                dec = math.exp(-2.6 * t_local)
                # Warm felt tone: fundamental + subtle fading 2nd harmonic
                tone = math.sin(two_pi * f * t_local) + 0.14 * math.exp(-6.0 * t_local) * math.sin(
                    two_pi * 2.0 * f * t_local
                )
                sig = att * dec * tone
                left[i] += sig * gain_l
                right[i] += sig * gain_r

    # 3. Multi-tap cross-fed stereo delay for soft spatial warmth
    taps = [
        (int(0.21 * SAMPLE_RATE), 0.26),
        (int(0.37 * SAMPLE_RATE), 0.16),
        (int(0.53 * SAMPLE_RATE), 0.10),
    ]
    rev_l = [0.0] * total_samples
    rev_r = [0.0] * total_samples
    for i in range(total_samples):
        dl = left[i]
        dr = right[i]
        for delay_samp, g in taps:
            j = i - delay_samp
            if j >= 0:
                # Cross-feed L/R for gentle stereo halo
                dl += g * (0.65 * right[j] + 0.35 * left[j])
                dr += g * (0.65 * left[j] + 0.35 * right[j])
        rev_l[i] = dl
        rev_r[i] = dr

    # 4. Gentle 1-pole low-pass filter (~1800 Hz cutoff) for silky analog warmth
    fc = 1800.0
    alpha = math.exp(-two_pi * fc / SAMPLE_RATE)
    one_minus_alpha = 1.0 - alpha
    yl = 0.0
    yr = 0.0
    for i in range(total_samples):
        yl = one_minus_alpha * rev_l[i] + alpha * yl
        yr = one_minus_alpha * rev_r[i] + alpha * yr
        rev_l[i] = yl
        rev_r[i] = yr

    # 5. Cosine fade-in, cosine fade-out, trailing silence
    fade_in_samp = int(FADE_IN_SEC * SAMPLE_RATE)
    fade_out_s = int(fade_out_start * SAMPLE_RATE)
    fade_out_e = int(fade_out_end * SAMPLE_RATE)

    peak = 0.0
    for i in range(total_samples):
        if i < fade_in_samp:
            w = 0.5 - 0.5 * math.cos(math.pi * (i / fade_in_samp))
        elif i < fade_out_s:
            w = 1.0
        elif i < fade_out_e:
            p = (i - fade_out_s) / (fade_out_e - fade_out_s)
            w = 0.5 + 0.5 * math.cos(math.pi * p)
        else:
            w = 0.0
        sl = rev_l[i] * w
        sr = rev_r[i] * w
        rev_l[i] = sl
        rev_r[i] = sr
        al = abs(sl)
        ar = abs(sr)
        if al > peak:
            peak = al
        if ar > peak:
            peak = ar

    # 6. Normalize softly to TARGET_PEAK (~ -17 dBFS) and write stereo 16-bit PCM WAV
    scale = (TARGET_PEAK / peak) if peak > 1e-9 else 0.0
    frames = bytearray(total_samples * 4)
    idx = 0
    for i in range(total_samples):
        il = max(-32767, min(32767, int(round(rev_l[i] * scale * 32767.0))))
        ir = max(-32767, min(32767, int(round(rev_r[i] * scale * 32767.0))))
        struct.pack_into("<hh", frames, idx, il, ir)
        idx += 4

    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(frames)

    print(f"Wrote {out_path} ({duration:.1f}s stereo, peak normalized to {TARGET_PEAK:.2f} / {20 * math.log10(TARGET_PEAK):.1f} dBFS)")


if __name__ == "__main__":
    main()
