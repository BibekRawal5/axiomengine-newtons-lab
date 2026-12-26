#!/usr/bin/env python3
"""Synthesize a natural 8-chapter 2-minute voiceover using Cartesia TTS (cloned voice)
and mix it with quieter, sidechain-ducked ambient music for the 120s walkthrough.

Usage:
  CARTESIA_API_KEY="..." python3 submission/generate_voiceover.py [output_wav]
"""

import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
import wave
from pathlib import Path

DEFAULT_VOICE_ID = "24286014-284e-4b79-966f-2d5dba3aba2c"
WORK_DIR = Path("/tmp/vo")
CHAPTERS_JSON = Path("/tmp/demo_chapters.json")
TARGET_DURATION = 120.0

SCRIPTS = {
    "ch1": "Welcome to Newton's Lab, the live prototype for AxiomEngine. Instead of static PDFs or chatbots, every law begins in plain English with a real human voice button, and every force arrow sits cleanly outside the crate using real physics.",
    "ch2": "For younger learners, our Simple Physics Guide includes fourteen real human-voice explanations, never robotic browser speech. Tap any word like Surface grip or Mass versus weight to hear it explained simply, while the voice invites you to slide the bars and experiment live.",
    "ch3": "Watch what happens when I drag Push force below the red eighty-eight Newton grip notch. Static friction matches it to hold the crate still. Push past it, and it breaks free. One tap isolates a textbook Free-Body Diagram, and you can switch to Dark Mode anytime for comfortable viewing.",
    "ch4": "Next, Context Re-Skinning. Switching to Law Three swaps Earth concrete for lunar regolith. Weight and friction drop six times, while inertial mass stays twenty kilograms, revealing Newton's Third Law reaction pairs live.",
    "ch5": "Switching to Law One launches an Alpine Ice Sled gliding at four point five meters per second with zero push force, showing inertia right away, and you can flip seamlessly back to Light Mode anytime.",
    "ch6": "In Quiz mode, students must predict before the simulation unlocks. If I fall for the classic trap, thinking doubling mass halves acceleration to two point five three, the engine catches the misconception in under a millisecond and escalates Socratic hints.",
    "ch7": "Right below the simulation sits a simple, kid-friendly Why It Works explanation with its own real human-voice button, a hands-on experiment prompt, and exact math tucked cleanly at the bottom, followed by live velocity and acceleration graphs comparing your guess against reality.",
    "ch8": "New Variant regenerates fresh valid numbers to stop answer sharing. Under the hood, every slider updates a SymPy and Pint verified JSON schema, scaling across one thousand questions for sixty-five cents in GPT-6 Luna batch compute.",
}

FALLBACK_STARTS = [
    ("ch1", 0.4),
    ("ch2", 15.0),
    ("ch3", 31.0),
    ("ch4", 47.0),
    ("ch5", 62.0),
    ("ch6", 75.0),
    ("ch7", 94.0),
    ("ch8", 108.0),
]

API_ATTEMPTS = [
    ("sonic-3", "2026-08-14"),
    ("sonic-3", "2025-04-16"),
    ("sonic-2", "2025-04-16"),
]


def load_schedule() -> tuple[float, list[tuple[str, float, float, str]]]:
    if CHAPTERS_JSON.exists():
        meta = json.loads(CHAPTERS_JSON.read_text(encoding="utf-8"))
        total = float(meta.get("durationSec", TARGET_DURATION))
        raw = [(c["id"], float(c["startSec"])) for c in meta.get("chapters", []) if c["id"] in SCRIPTS]
    else:
        total = TARGET_DURATION
        raw = FALLBACK_STARTS

    schedule = []
    for i, (cid, start) in enumerate(raw):
        next_start = raw[i + 1][1] if i + 1 < len(raw) else total
        # Start 0.3s into chapter, leave 0.45s clean breathing pause before next chapter
        actual_start = round(start + 0.3, 2)
        budget = max(4.0, round(next_start - actual_start - 0.45, 2))
        schedule.append((cid, actual_start, budget, SCRIPTS[cid]))
    return total, schedule


def wav_duration(path: Path) -> float:
    """Read true WAV duration even when streaming APIs write 0xFFFFFFFF RIFF chunk length."""
    try:
        out = subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "stream=sample_rate,channels,bits_per_sample",
                "-of",
                "json",
                str(path),
            ],
            text=True,
        )
        info = json.loads(out)["streams"][0]
        sr = int(info.get("sample_rate", 44100))
        ch = int(info.get("channels", 1))
        bps = int(info.get("bits_per_sample", 16))
        bytes_per_sec = sr * ch * max(1, bps // 8)
        head = path.read_bytes()[:4096]
        data_pos = head.find(b"data")
        header_len = (data_pos + 8) if data_pos != -1 else 44
        actual_data_bytes = max(0, path.stat().st_size - header_len)
        return actual_data_bytes / float(bytes_per_sec)
    except Exception:
        with wave.open(str(path), "rb") as wf:
            return wf.getnframes() / float(wf.getframerate())


def synthesize_cartesia(text: str, out_path: Path, api_key: str, voice_id: str, chosen: list) -> None:
    attempts = [tuple(chosen)] if chosen else API_ATTEMPTS
    last_err = None
    for model_id, version in attempts:
        payload = {
            "model_id": model_id,
            "transcript": text,
            "voice": {"mode": "id", "id": voice_id},
            "language": "en",
            "output_format": {
                "container": "wav",
                "encoding": "pcm_s16le",
                "sample_rate": 44100,
            },
        }
        req = urllib.request.Request(
            "https://api.cartesia.ai/tts/bytes",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {api_key}",
                "Cartesia-Version": version,
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                audio_bytes = resp.read()
            if len(audio_bytes) < 200:
                raise RuntimeError(f"Empty audio returned ({len(audio_bytes)} bytes)")
            out_path.write_bytes(audio_bytes)
            if not chosen:
                chosen.extend([model_id, version])
                print(f"Using Cartesia model={model_id}, version={version}")
            return
        except urllib.error.HTTPError as e:
            body = ""
            try:
                body = e.read().decode("utf-8", errors="ignore")[:300]
            except Exception:
                pass
            last_err = f"HTTP {e.code} ({model_id}/{version}): {body}"
            if e.code in (400, 422) and not chosen:
                continue
            raise RuntimeError(last_err) from e
    raise RuntimeError(last_err or "Cartesia synthesis failed")


def time_fit_if_needed(src: Path, dst: Path, max_dur: float) -> tuple[Path, float]:
    dur = wav_duration(src)
    if dur <= max_dur:
        return src, dur
    ratio = dur / max_dur
    if ratio > 1.30:
        raise RuntimeError(
            f"Clip {src.name} is {dur:.2f}s vs max {max_dur:.2f}s (ratio {ratio:.2f}x > 1.30x); trim script copy."
        )
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(src),
            "-filter:a",
            f"atempo={ratio:.4f}",
            "-ar",
            "44100",
            "-ac",
            "2",
            str(dst),
        ],
        check=True,
    )
    new_dur = wav_duration(dst)
    print(f"  time-fit {src.name}: {dur:.2f}s -> {new_dur:.2f}s (atempo={ratio:.3f}x)")
    return dst, new_dur


def detect_volume(media_path: Path) -> str:
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(media_path), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True,
        text=True,
        check=False,
    )
    lines = [ln.strip() for ln in proc.stderr.splitlines() if "mean_volume" in ln or "max_volume" in ln]
    return " | ".join(lines)


def main() -> None:
    api_key = os.environ.get("CARTESIA_API_KEY", "").strip()
    if not api_key:
        print("Error: set CARTESIA_API_KEY in the environment.", file=sys.stderr)
        sys.exit(1)
    voice_id = os.environ.get("CARTESIA_VOICE_ID", DEFAULT_VOICE_ID).strip()
    out_wav = Path(sys.argv[1] if len(sys.argv) > 1 else str(WORK_DIR / "final_mix.wav"))
    bg_music = Path(os.environ.get("BG_MUSIC_WAV", str(WORK_DIR / "bg_music.wav")))

    total_dur, schedule = load_schedule()
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    # Generate matching ambient music bed
    script_dir = Path(__file__).resolve().parent
    music_dur = total_dur + 2.0
    print(f"Generating {music_dur:.1f}s ambient background music at {bg_music}...")
    subprocess.run([sys.executable, str(script_dir / "generate_music.py"), str(bg_music), str(music_dur)], check=True)

    chosen_model_ver: list = []
    placed_clips: list[tuple[str, float, Path]] = []

    print(f"Synthesizing {len(schedule)} narration chapters via Cartesia for {total_dur:.1f}s video...")
    for cid, start_sec, max_dur, text in schedule:
        raw_wav = WORK_DIR / f"{cid}.wav"
        fit_wav = WORK_DIR / f"{cid}_fit.wav"
        if raw_wav.exists() and raw_wav.stat().st_size > 10000:
            print(f"  reusing cached {raw_wav.name} ({raw_wav.stat().st_size // 1024} KB)")
        else:
            synthesize_cartesia(text, raw_wav, api_key, voice_id, chosen_model_ver)
        use_path, dur = time_fit_if_needed(raw_wav, fit_wav, max_dur)
        print(f"  {cid}: start={start_sec:5.2f}s | dur={dur:5.2f}s / budget={max_dur:5.2f}s | end={start_sec + dur:6.2f}s")
        placed_clips.append((cid, start_sec, use_path))

    # Build clean stereo voice bus
    vo_bus = WORK_DIR / "vo_bus.wav"
    vo_inputs = ["-f", "lavfi", "-t", str(total_dur), "-i", "anullsrc=r=44100:cl=stereo"]
    filter_parts = []
    mix_labels = ["[0:a]"]
    for idx, (_, start_sec, clip_path) in enumerate(placed_clips, start=1):
        vo_inputs.extend(["-i", str(clip_path)])
        delay_ms = int(round(start_sec * 1000))
        lbl = f"[v{idx}]"
        filter_parts.append(
            f"[{idx}:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay={delay_ms}|{delay_ms}{lbl}"
        )
        mix_labels.append(lbl)

    filter_parts.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:normalize=0,"
        f"highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11[vo_clean]"
    )
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            *vo_inputs,
            "-filter_complex",
            ";".join(filter_parts),
            "-map",
            "[vo_clean]",
            "-t",
            str(total_dur),
            "-ar",
            "44100",
            "-ac",
            "2",
            str(vo_bus),
        ],
        check=True,
    )
    print("Voice bus volume:", detect_volume(vo_bus))

    # Produce significantly quieter music bed (-10 dB) + sidechain ducking under voiceover
    fade_st = max(10.0, total_dur - 4.5)
    ducked_music = WORK_DIR / "ducked_music.wav"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(bg_music),
            "-i",
            str(vo_bus),
            "-filter_complex",
            f"[0:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=-10dB,atrim=0:{total_dur},afade=t=out:st={fade_st}:d=4.5[m];"
            "[m][1:a]sidechaincompress=threshold=0.03:ratio=4:attack=180:release=650[md]",
            "-map",
            "[md]",
            "-t",
            str(total_dur),
            "-ar",
            "44100",
            "-ac",
            "2",
            str(ducked_music),
        ],
        check=True,
    )
    print("Ducked music bed volume:", detect_volume(ducked_music))

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(vo_bus),
            "-i",
            str(ducked_music),
            "-filter_complex",
            "[0:a][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[out]",
            "-map",
            "[out]",
            "-t",
            str(total_dur),
            "-ar",
            "44100",
            "-ac",
            "2",
            str(out_wav),
        ],
        check=True,
    )
    print(f"Wrote final mix: {out_wav}")
    print("Final mix volume:", detect_volume(out_wav))


if __name__ == "__main__":
    main()
