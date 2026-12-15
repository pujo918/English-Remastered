"""
Generate high-quality natural human-like MP3 audio for English Master
(Idioms, Slangs, Slang Examples, and optionally Vocabulary) using Microsoft Neural Voices (edge-tts).

Usage (inside a virtual environment with edge-tts installed):
    python scratch/generate_natural_audio.py --target idiom slang --accent us
    python scratch/generate_natural_audio.py --target idiom slang --accent uk
"""

import argparse
import asyncio
import csv
from pathlib import Path

try:
    import edge_tts
except ImportError:
    raise SystemExit("edge-tts belum terpasang. Install di venv: uv pip install edge-tts (atau pip install edge-tts di venv)")

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
AUDIO_DIR = ROOT / "assets" / "audio"

VOICES = {
    "us": "en-US-AndrewMultilingualNeural",  # Very natural, warm conversational US voice
    "uk": "en-GB-SoniaNeural",               # Natural British English voice
}


async def generate_one(text: str, out_path: Path, voice: str, sem: asyncio.Semaphore):
    if out_path.exists() and out_path.stat().st_size > 0:
        return "skip"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    async with sem:
        communicate = edge_tts.Communicate(text=text, voice=voice)
        await communicate.save(str(out_path))
        return "ok"


async def process_idioms(accent: str, sem: asyncio.Semaphore):
    voice = VOICES[accent]
    tasks = []
    with open(DATA_DIR / "idiom.csv", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            item_id = (row.get("Nomer") or row.get("No") or row.get("id") or "").strip()
            text = (row.get("Idioms") or row.get("idiom") or "").strip()
            if item_id and text:
                out = AUDIO_DIR / "idiom" / accent / f"{item_id}.mp3"
                tasks.append(generate_one(text, out, voice, sem))
    results = await asyncio.gather(*tasks, return_exceptions=True)
    ok = sum(1 for r in results if r == "ok")
    skip = sum(1 for r in results if r == "skip")
    print(f"[idiom/{accent}] generated={ok}, skipped={skip}, total={len(tasks)}")


async def process_slang(accent: str, sem: asyncio.Semaphore):
    voice = VOICES[accent]
    tasks = []
    with open(DATA_DIR / "slang.csv", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            item_id = (row.get("No") or row.get("id") or "").strip()
            slang = (row.get("Slang Word") or row.get("slang") or "").strip()
            example = (row.get("Example Sentence") or row.get("example") or "").strip()
            if item_id and slang:
                tasks.append(generate_one(slang, AUDIO_DIR / "slang" / accent / f"{item_id}.mp3", voice, sem))
            if item_id and example:
                tasks.append(generate_one(example, AUDIO_DIR / "slang_ex" / accent / f"{item_id}.mp3", voice, sem))
    results = await asyncio.gather(*tasks, return_exceptions=True)
    ok = sum(1 for r in results if r == "ok")
    skip = sum(1 for r in results if r == "skip")
    print(f"[slang/{accent}] generated={ok}, skipped={skip}, total={len(tasks)}")


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", nargs="+", default=["idiom", "slang"], choices=["idiom", "slang"])
    parser.add_argument("--accent", default="us", choices=["us", "uk"])
    parser.add_argument("--concurrency", type=int, default=6)
    args = parser.parse_args()

    sem = asyncio.Semaphore(args.concurrency)
    if "idiom" in args.target:
        await process_idioms(args.accent, sem)
    if "slang" in args.target:
        await process_slang(args.accent, sem)


if __name__ == "__main__":
    asyncio.run(main())
