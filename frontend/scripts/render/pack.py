"""Turns finished renders into the pictures the site serves.

python scripts/render/pack.py <renders_dir> public/images
"""
import pathlib
import sys

from PIL import Image

source, target = map(pathlib.Path, sys.argv[1:3])
target.mkdir(parents=True, exist_ok=True)
for file in sorted(source.glob("*.png")):
    # Next.js compresses again for each screen, so this copy keeps more detail than a visitor receives.
    Image.open(file).convert("RGB").save(target / f"{file.stem}.webp", quality=88, method=6)
