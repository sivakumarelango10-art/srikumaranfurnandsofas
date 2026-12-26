"""Makes the repeating fabric surfaces in public/fabrics, used by the live 3D view and the pictures.

Run: python scripts/render/textures.py <out_dir>
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

OUT = Path(sys.argv[1])
N = 512
rng = np.random.default_rng(1999)
y, x = np.mgrid[0:N, 0:N] / N
TAU = 2 * np.pi


def noise(low, high):
    """Seamless noise holding only the waves that repeat `low` to `high` times across the tile."""
    f = np.fft.fftfreq(N, 1 / N)
    radius = np.hypot(*np.meshgrid(f, f))
    band = np.exp(-(((radius - (low + high) / 2) / ((high - low) / 2 + 0.5)) ** 2))
    n = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * band).real
    return n / n.std()


def cells(count):
    """Distances to the nearest and second-nearest of `count` scattered points, wrapping at the edges."""
    points = rng.random((count, 2))
    distance, _ = cKDTree(points, boxsize=1).query(np.stack([x, y], -1).reshape(-1, 2), k=2)
    return (distance * np.sqrt(count)).reshape(N, N, 2).transpose(2, 0, 1)


def weave(threads):
    """Plain weave. Each thread has its own thickness, and swells and thins along its length."""
    u, v = x * threads, y * threads
    column, row = np.int32(u) % threads, np.int32(v) % threads
    slub = 0.75 + 0.14 * noise(1, 10)
    warp = np.sin(np.pi * (u % 1)) ** 0.7 * rng.uniform(0.7, 1.1, threads)[column] * slub
    weft = np.sin(np.pi * (v % 1)) ** 0.7 * rng.uniform(0.7, 1.1, threads)[row] * slub[::-1]
    over = (column + row) % 2 == 0
    along = np.where(over, np.sin(np.pi * (v % 1)), np.sin(np.pi * (u % 1)))
    return np.where(over, warp, weft) * (0.55 + 0.45 * along) + noise(100, 220) * 0.03


def leather(count, crease):
    near, second = cells(count)
    return np.clip((second - near) * 2.2, 0, 1) ** 0.6 * crease + noise(3, 14) * 0.05


def boucle():
    """Curls of yarn heaped over each other: domes of three sizes, roughened by the twist of the yarn."""
    pile = np.zeros((N, N))
    for count, tall in ((380, 1.0), (900, 0.8), (1900, 0.55)):
        near, _ = cells(count)
        pile = np.maximum(pile, tall * np.sqrt(np.clip(1 - (near * 1.25) ** 2, 0, 1)))
    return pile + noise(45, 110) * 0.07


def chenille():
    """Fine, tufted ribs that never run quite straight."""
    ribs = np.abs(np.sin(np.pi * (x * 26 + noise(2, 9) * 0.1))) ** 0.6
    near, _ = cells(5200)
    return ribs * 0.45 + np.sqrt(np.clip(1 - near**2, 0, 1)) * 0.5 + noise(60, 150) * 0.1


SURFACES = {  # height, strength
    "velvet": (noise(60, 200) * 0.5 + noise(8, 30) * 0.2, 0.35),
    "chenille": (chenille(), 1.3),
    "boucle": (boucle(), 2.6),
    "linen": (weave(52), 1.5),
    "leather": (leather(1500, 1.0), 1.5),
    "leatherette": (leather(4200, 0.8), 0.8),
    "suede": (noise(40, 160) * 0.5 + noise(6, 20) * 0.3, 0.6),
}

OUT.mkdir(parents=True, exist_ok=True)
for name, (height, strength) in SURFACES.items():
    scale = strength * 6 / 256 * N / 2 / 2
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * scale
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * scale
    normal = np.dstack([-dx, dy, np.ones_like(dx)])
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    Image.fromarray(np.uint8((normal * 0.5 + 0.5) * 255)).save(OUT / f"{name}.webp", quality=82, method=6)

# How brushed pile varies in tone. Shared by velvet and suede.
nap = np.clip(228 + 9 * (noise(1, 4) * 0.8 + noise(4, 9) * 0.35), 180, 255)
Image.fromarray(np.uint8(nap)).convert("RGB").save(OUT / "nap.webp", quality=75, method=6)
print("ok", sorted((p.name, p.stat().st_size // 1024) for p in OUT.iterdir()))
