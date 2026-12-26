#!/usr/bin/env python3
"""Synthesize 14 kid-friendly Cartesia voice-clone clips for Newton's Lab.

Reads CARTESIA_API_KEY strictly from the environment (never hardcoded).
Outputs compact 64 kbps mono 44.1 kHz MP3 files into public/audio/<id>.mp3.

Usage:
  CARTESIA_API_KEY="..." python3 submission/generate_app_voices.py
"""

import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

DEFAULT_VOICE_ID = "24286014-284e-4b79-966f-2d5dba3aba2c"
OUT_DIR = Path("public/audio")
TEMP_DIR = Path("/tmp/app-voices")

CLIPS = [
    (
        "law-first",
        "Newton's First Law is all about inertia. Things sitting still love staying still, and things already moving want to keep gliding until something stops them. Why don't you experiment? Go ahead, click Watch inertia glide, then open Surface grip and drag it up or down to see how much farther the sled slides!",
    ),
    (
        "law-second",
        "Newton's Second Law connects push, mass, and speed. Push harder and things speed up faster. Make the crate heavier and it becomes harder to accelerate. Why don't you experiment? Go ahead, slide the Push force bar higher, then drag the Object mass bar heavier and hit Run motion to see what happens!",
    ),
    (
        "law-third",
        "Newton's Third Law says forces always come in twin pairs. Whenever you push on something, it pushes right back on you just as hard in the opposite direction. Why don't you try it? Click Reveal Lunar reaction pairs, then move the Thruster push bar and watch the twin dashed arrows push back live!",
    ),
    (
        "term-force",
        "Push force is simply how hard you shove or pull an object, measured in Newtons. One Newton feels like the light weight of a small apple in your hand. Go ahead, drag the Push force bar left or right, or grab the blue handle right on the picture, and press Run motion!",
    ),
    (
        "term-friction",
        "Friction is the invisible surface grip between the object and the ground, like sneakers gripping a gym floor. Until your push beats the red grip notch, friction holds it completely still. Why don't you experiment? Move the Push force bar just past the red grip notch, press Run motion, and watch it snap free!",
    ),
    (
        "term-mass",
        "Mass is how much stuff an object is made of, measured in kilograms. Weight is how hard gravity pulls down on that mass. Go ahead and switch from Crate on Earth to Rover on the Moon! Notice how weight shrinks six times, while the object's mass stays the exact same!",
    ),
    (
        "term-inertia",
        "Inertia is an object's stubbornness. Resting objects resist starting, and moving objects resist stopping. Try switching to the Ice Sled, drag Push force all the way down to zero, and hit Run motion to watch inertia keep it gliding forward!",
    ),
    (
        "term-net-force",
        "Net force is simply the leftover push after friction fights back. If your push and friction tie, net force is zero and the speed cannot change. Go ahead, slide the Push force bar up and watch the purple Net arrow grow bigger!",
    ),
    (
        "term-acceleration",
        "Acceleration means how quickly speed is changing every single second. A big push on a light object gives fast acceleration. Why don't you experiment? Slide Object mass down to a lighter number, keep Push force high, and hit Run motion to watch it zoom!",
    ),
    (
        "quiz-budge-static",
        "Here is why the crate stays completely still! Think of the floor's grip like rubber shoes digging into concrete. Right now, the floor can hold back more force than your push, so it simply matches your push and cancels it out. Why don't you experiment? Go ahead, slide the Push force bar past the red grip notch and press Run motion to watch it finally break free!",
    ),
    (
        "quiz-budge-kinetic",
        "Here is why the crate takes off! Your push is stronger than the floor's maximum grip, so the crate snaps free and begins sliding. Once it slides, friction drops slightly, leaving extra leftover push to speed it up every second. Why don't you experiment? Drag Push force below the red grip notch, hit Reset, and run the simulation to see it stick in place!",
    ),
    (
        "quiz-double-mass",
        "Here is the sneaky trick with doubling mass! Making the crate twice as heavy does not just make it twice as stubborn to speed up; it also presses twice as hard into the rough floor, which doubles the friction fighting against you. That leaves way less leftover push! Why don't you experiment? Switch to the Ice Sled where friction is tiny, and see how differently doubling mass behaves!",
    ),
    (
        "quiz-earth-moon",
        "Here is why you cannot just divide Earth's thrust by six! Moon gravity is six times weaker, so the rover weighs much less and barely drags on moon dust. Still, its mass is the exact same heavy metal, so speeding it up still takes strong thruster push. Why don't you experiment? Toggle between Crate and Rover and compare the yellow Weight arrow to the blue Push arrow!",
    ),
    (
        "sandbox-guide",
        "Welcome to Sandbox mode! You are the scientist here. Why don't you experiment? Go ahead, drag the Push force bar past the red grip notch, adjust the Object mass bar, press Run motion, and see what happens when you switch worlds between Concrete, the Moon, and Polished Ice!",
    ),
]

API_ATTEMPTS = [
    ("sonic-3", "2026-08-14"),
    ("sonic-3", "2025-04-16"),
    ("sonic-2", "2025-04-16"),
]


def synthesize(text: str, wav_path: Path, api_key: str, voice_id: str, chosen: list) -> None:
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
                data = resp.read()
            if len(data) < 200:
                raise RuntimeError(f"Empty audio returned ({len(data)} bytes)")
            wav_path.write_bytes(data)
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


def wav_to_mp3(wav_path: Path, mp3_path: Path) -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(wav_path),
            "-af",
            "highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ar",
            "44100",
            "-ac",
            "1",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "64k",
            str(mp3_path),
        ],
        check=True,
    )


def main() -> None:
    api_key = os.environ.get("CARTESIA_API_KEY", "").strip()
    if not api_key:
        print("Error: set CARTESIA_API_KEY in the environment.", file=sys.stderr)
        sys.exit(1)
    voice_id = os.environ.get("CARTESIA_VOICE_ID", DEFAULT_VOICE_ID).strip()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    TEMP_DIR.mkdir(parents=True, exist_ok=True)

    chosen: list = []
    total_bytes = 0
    for clip_id, text in CLIPS:
        mp3_path = OUT_DIR / f"{clip_id}.mp3"
        if mp3_path.exists() and mp3_path.stat().st_size > 15000:
            sz = mp3_path.stat().st_size
            total_bytes += sz
            print(f"  skip existing {mp3_path.name} ({sz // 1024} KB)")
            continue
        wav_path = TEMP_DIR / f"{clip_id}.wav"
        synthesize(text, wav_path, api_key, voice_id, chosen)
        wav_to_mp3(wav_path, mp3_path)
        wav_path.unlink(missing_ok=True)
        sz = mp3_path.stat().st_size
        total_bytes += sz
        print(f"  wrote {mp3_path.name} ({sz // 1024} KB)")

    print(f"Done: {len(CLIPS)} clips ready in {OUT_DIR}/ ({total_bytes / 1024:.0f} KB total)")


if __name__ == "__main__":
    main()
