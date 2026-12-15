"""
Generate high-quality natural male MP3 audio for English Master
(Idioms, Slangs, Slang Examples, and Vocabulary for all 3 levels)
using Microsoft Neural Voices (edge-tts), with optional upload to Supabase Storage.

Usage (inside project .venv):
    .venv/Scripts/python scratch/generate_natural_audio.py --target idiom slang --accent us
    .venv/Scripts/python scratch/generate_natural_audio.py --target vocab --levels beginner english toefl --accent us
    .venv/Scripts/python scratch/generate_natural_audio.py --upload-only --target idiom slang vocab --accent us

Environment variable for --upload / --upload-only:
    SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
"""

import argparse
import asyncio
import csv
import os
import re
import time
from pathlib import Path
from typing import List, Tuple

try:
    import edge_tts
except ImportError:
    raise SystemExit("edge-tts belum terpasang. Jalankan di .venv: .venv/Scripts/pip install edge-tts httpx")

try:
    import httpx
except ImportError:
    httpx = None

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
AUDIO_DIR = ROOT / "assets" / "audio"

SUPABASE_URL = "https://tcynahxscnpxomrbvdzf.supabase.co"
SUPABASE_BUCKET = "audio"

VOICES = {
    "us": "en-US-AndrewMultilingualNeural",  # Natural warm conversational US male voice
    "uk": "en-GB-RyanNeural",                # Natural British male voice
}

VOCAB_FILES = {
    "beginner": "vocabulary_beginner.csv",
    "english": "vocabulary_english.csv",
    "toefl": "vocabulary_toefl.csv",
}


def clean_speech_text(text: str) -> str:
    if not text:
        return ""
    text = re.sub(r"\([^)]*\)", "", text)
    text = re.sub(r"\[[^\]]*\]", "", text)
    return text.strip()


def collect_idiom_items(accent: str) -> List[Tuple[str, Path, str]]:
    """Return list of (text, local_path, storage_rel_path)."""
    items = []
    with open(DATA_DIR / "idiom.csv", encoding="utf-8-sig") as f:
        for idx, row in enumerate(csv.DictReader(f), start=1):
            item_id = (row.get("Nomer") or row.get("No") or row.get("id") or str(idx)).strip()
            text = clean_speech_text((row.get("Idioms") or row.get("idiom") or "").strip())
            if item_id and text:
                rel = f"idiom/{accent}/{item_id}.mp3"
                items.append((text, AUDIO_DIR / rel, rel))
    return items


def collect_slang_items(accent: str) -> List[Tuple[str, Path, str]]:
    items = []
    with open(DATA_DIR / "slang.csv", encoding="utf-8-sig") as f:
        for idx, row in enumerate(csv.DictReader(f), start=1):
            item_id = (row.get("No") or row.get("id") or str(idx)).strip()
            slang = clean_speech_text((row.get("Slang Word") or row.get("slang") or "").strip())
            example = clean_speech_text((row.get("Example Sentence") or row.get("example") or "").strip())
            if item_id and slang:
                rel = f"slang/{accent}/{item_id}.mp3"
                items.append((slang, AUDIO_DIR / rel, rel))
            if item_id and example:
                rel_ex = f"slang_ex/{accent}/{item_id}.mp3"
                items.append((example, AUDIO_DIR / rel_ex, rel_ex))
    return items


def collect_vocab_items(accent: str, levels: List[str]) -> List[Tuple[str, Path, str]]:
    items = []
    for level in levels:
        filename = VOCAB_FILES.get(level)
        if not filename:
            continue
        csv_path = DATA_DIR / filename
        if not csv_path.exists():
            continue
        with open(csv_path, encoding="utf-8-sig") as f:
            for idx, row in enumerate(csv.DictReader(f), start=1):
                item_id = (row.get("id") or row.get("No") or str(idx)).strip()
                word = clean_speech_text((row.get("word") or "").strip())
                if item_id and word:
                    audio_id = f"{item_id}_{level}"
                    rel = f"vocab/{accent}/{audio_id}.mp3"
                    items.append((word, AUDIO_DIR / rel, rel))
    return items


async def generate_one(
    text: str,
    out_path: Path,
    voice: str,
    sem: asyncio.Semaphore,
    retries: int = 3,
) -> str:
    if out_path.exists() and out_path.stat().st_size > 200:
        return "skip"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(1, retries + 1):
        try:
            async with sem:
                communicate = edge_tts.Communicate(text=text, voice=voice)
                await communicate.save(str(out_path))
            if out_path.exists() and out_path.stat().st_size > 200:
                return "ok"
        except Exception:
            if attempt == retries:
                if out_path.exists() and out_path.stat().st_size == 0:
                    out_path.unlink(missing_ok=True)
                return "err"
            await asyncio.sleep(0.8 * attempt)
    return "err"


async def run_generation(
    label: str,
    items: List[Tuple[str, Path, str]],
    voice: str,
    concurrency: int,
):
    start = time.time()
    sem = asyncio.Semaphore(concurrency)
    ok = skip = err = 0
    batch_size = 100
    total = len(items)

    for i in range(0, total, batch_size):
        chunk = items[i : i + batch_size]
        results = await asyncio.gather(
            *(generate_one(text, path, voice, sem) for text, path, _ in chunk)
        )
        ok += sum(1 for r in results if r == "ok")
        skip += sum(1 for r in results if r == "skip")
        err += sum(1 for r in results if r == "err")
        done = min(i + batch_size, total)
        elapsed = time.time() - start
        print(f"[{label}] {done}/{total} (ok={ok}, skip={skip}, err={err}) - {elapsed:.1f}s", flush=True)


async def upload_one(
    client: "httpx.AsyncClient",
    local_path: Path,
    rel_path: str,
    sem: asyncio.Semaphore,
    retries: int = 3,
) -> str:
    if not local_path.exists() or local_path.stat().st_size < 200:
        return "missing"
    url = f"{SUPABASE_URL}/storage/v1/object/{SUPABASE_BUCKET}/{rel_path}"
    data = local_path.read_bytes()
    headers = {
        "Content-Type": "audio/mpeg",
        "x-upsert": "true",
        "cache-control": "31536000",
    }
    for attempt in range(1, retries + 1):
        try:
            async with sem:
                res = await client.post(url, content=data, headers=headers)
            if res.status_code in (200, 201):
                return "ok"
            if attempt == retries:
                return f"err:{res.status_code}"
        except Exception:
            if attempt == retries:
                return "err:exc"
        await asyncio.sleep(0.6 * attempt)
    return "err"


async def run_upload(
    label: str,
    items: List[Tuple[str, Path, str]],
    service_key: str,
    concurrency: int,
):
    if httpx is None:
        raise SystemExit("httpx belum terpasang. Install di .venv: .venv/Scripts/pip install httpx")
    start = time.time()
    sem = asyncio.Semaphore(concurrency)
    ok = missing = err = 0
    total = len(items)
    batch_size = 100

    limits = httpx.Limits(max_connections=concurrency + 4, max_keepalive_connections=concurrency)
    headers = {
        "Authorization": f"Bearer {service_key}",
        "apikey": service_key,
    }
    async with httpx.AsyncClient(headers=headers, timeout=30.0, limits=limits) as client:
        for i in range(0, total, batch_size):
            chunk = items[i : i + batch_size]
            results = await asyncio.gather(
                *(upload_one(client, path, rel, sem) for _, path, rel in chunk)
            )
            ok += sum(1 for r in results if r == "ok")
            missing += sum(1 for r in results if r == "missing")
            err += sum(1 for r in results if r.startswith("err"))
            done = min(i + batch_size, total)
            elapsed = time.time() - start
            print(f"[upload:{label}] {done}/{total} (ok={ok}, missing={missing}, err={err}) - {elapsed:.1f}s", flush=True)


async def main():
    parser = argparse.ArgumentParser(description="Generate & upload natural male Neural MP3 audio.")
    parser.add_argument(
        "--target",
        nargs="+",
        default=["idiom", "slang"],
        choices=["idiom", "slang", "vocab"],
    )
    parser.add_argument(
        "--levels",
        nargs="+",
        default=["beginner", "english", "toefl"],
        choices=["beginner", "english", "toefl"],
    )
    parser.add_argument("--accent", default="us", choices=["us", "uk"])
    parser.add_argument("--concurrency", type=int, default=8)
    parser.add_argument("--upload", action="store_true", help="Upload generated MP3s to Supabase Storage")
    parser.add_argument("--upload-only", action="store_true", help="Skip generation, only upload existing MP3s")
    args = parser.parse_args()

    voice = VOICES[args.accent]
    service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if (args.upload or args.upload_only) and not service_key:
        raise SystemExit(
            "SUPABASE_SERVICE_ROLE_KEY belum diset.\n"
            "Ambil dari Supabase Dashboard -> Project Settings -> API (service_role secret),\n"
            "lalu jalankan:\n"
            '  $env:SUPABASE_SERVICE_ROLE_KEY="eyJ..." ; .venv/Scripts/python scratch/generate_natural_audio.py --upload-only --target idiom slang vocab'
        )

    groups = []
    if "idiom" in args.target:
        groups.append((f"idiom/{args.accent}", collect_idiom_items(args.accent)))
    if "slang" in args.target:
        groups.append((f"slang/{args.accent}", collect_slang_items(args.accent)))
    if "vocab" in args.target:
        groups.append((f"vocab/{args.accent}", collect_vocab_items(args.accent, args.levels)))

    for label, items in groups:
        if not args.upload_only:
            await run_generation(label, items, voice, args.concurrency)
        if args.upload or args.upload_only:
            await run_upload(label, items, service_key, min(args.concurrency, 12))


if __name__ == "__main__":
    asyncio.run(main())
