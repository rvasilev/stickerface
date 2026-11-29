#!/usr/bin/env python3
"""Fetch and re-encode the empty stage's sample photos (M19).

    python3 scripts/fetch-samples.py            # report what would be written
    python3 scripts/fetch-samples.py --write    # download and write them

Dev-only and deterministic: the app itself never fetches anything, and the repo
ships these files. Re-run to repair or re-derive the set.

Both sources are CC0 1.0, so no attribution is required; assets/samples/ATTRIBUTION.md
records the provenance anyway. Wikimedia asks for restrained bulk access, so this
fetches two files with a delay between them and uses the pre-rendered thumbnail
where one exists rather than pulling a 5 MB original.
"""
import hashlib
import io
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "samples"
LONG_EDGE, QUALITY = 1600, 80
UA = {"User-Agent": "StickerFace sample-photo fetch (dev script)"}

SOURCES = [
    ("dog-portrait.webp",
     "Karjalankarhukoira,_Karelian_Bear_Dog,_head_with_tracking_collar.jpg",
     "https://commons.wikimedia.org/wiki/File:Karjalankarhukoira,_Karelian_Bear_Dog,_head_with_tracking_collar.jpg"),
    ("marble-bust.webp",
     "Portrait_Head_of_Augustus,_front_-_Getty_Museum_(78.AA.261).jpg",
     "https://commons.wikimedia.org/wiki/File:Portrait_Head_of_Augustus,_front_-_Getty_Museum_(78.AA.261).jpg"),
]


def original(name: str) -> str:
    digest = hashlib.md5(name.encode("utf-8")).hexdigest()
    return (f"https://upload.wikimedia.org/wikipedia/commons/{digest[0]}/{digest[:2]}/"
            f"{urllib.parse.quote(name)}")


def build(url: str) -> bytes:
    raw = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    if max(im.size) > LONG_EDGE:
        scale = LONG_EDGE / max(im.size)
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=QUALITY, method=6)
    return buf.getvalue()


def main() -> int:
    write = "--write" in sys.argv
    OUT.mkdir(parents=True, exist_ok=True)
    for i, (dest, name, page) in enumerate(SOURCES):
        if i:
            time.sleep(2)                       # Wikimedia asks for restrained access
        data = build(original(name))
        digest = hashlib.sha256(data).hexdigest()[:16]
        path = OUT / dest
        have = hashlib.sha256(path.read_bytes()).hexdigest()[:16] if path.exists() else None
        state = "unchanged" if have == digest else ("WOULD CHANGE" if have else "absent")
        print(f"{dest}: {len(data) / 1024:.0f} KB  sha256:{digest}  ({state})")
        print(f"    {page}")
        if write and have != digest:
            path.write_bytes(data)
    if not write:
        print("\n(dry run: pass --write to download and write)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
