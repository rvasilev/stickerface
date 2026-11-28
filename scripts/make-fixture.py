#!/usr/bin/env python3
"""Generate the E2E fixture photos (deterministic, no network).

    python3 scripts/make-fixture.py

`fixture.jpg` is 1200x800: a flat background, a skin-tone blob where a face
would be, and a red corner square that detects any unintended change to a
region no sticker should touch. `fixture-rotated.jpg` is those SAME pixels
tagged EXIF Orientation=6, so a viewer that honours the tag shows it as
800x1200 (portrait) — the EXIF-orientation gate's fixture.
"""
from pathlib import Path

from PIL import Image, ImageDraw

DIR = Path(__file__).resolve().parent.parent / "tests" / "e2e"
OUT = DIR / "fixture.jpg"
OUT_ROT = DIR / "fixture-rotated.jpg"

# EXIF tag 274 is Orientation; 6 means "rotate 90 deg clockwise to display",
# i.e. the stored 1200x800 becomes 800x1200 on screen.
ORIENTATION_TAG = 274
ORIENTATION_ROTATE_CW = 6


def main() -> None:
    im = Image.new("RGB", (1200, 800), (20, 60, 120))
    d = ImageDraw.Draw(im)
    d.ellipse((500, 280, 700, 480), fill=(230, 180, 120))
    d.rectangle((0, 0, 60, 60), fill=(255, 0, 0))
    im.save(OUT, quality=95)

    exif = im.getexif()
    exif[ORIENTATION_TAG] = ORIENTATION_ROTATE_CW
    im.save(OUT_ROT, quality=95, exif=exif)

    print(f"wrote {OUT} {im.size}")
    print(f"wrote {OUT_ROT} {im.size} orientation={exif[ORIENTATION_TAG]}")


if __name__ == "__main__":
    main()
