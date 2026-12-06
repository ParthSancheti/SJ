#!/usr/bin/env python3
"""
Retobiz × Shubham Jewellers — asset pipeline.

Reads your ChatGPT / Google Flow downloads from  raw_assets/
Writes web-ready files to                       public/assets/
using the exact paths wired into                src/data/storeData.json

What it handles
  single   one image  -> crop to aspect -> {name}-720.webp + {name}-1440.webp
  hero     one image  -> 16:9 desktop (-1440) + 3:4 mobile crop (-720)
  grid     a 2x2 grid -> finds the gutters, trims them, 4 separate products
  cutout   flat #FFFFFF or #000000 background -> transparent, feathered edges
  og       hero v1 poster -> 1200x630 share image
  video    (with --video) ffmpeg -> muted MP4 + WebM, size-checked

Setup and run (from the project root):
  pip install pillow numpy
  python scripts/slice_assets.py            # images
  python scripts/slice_assets.py --video    # images + videos (needs ffmpeg)

Other flags
  --list           show every expected raw file and whether it is found
  --only hero,grid only run these job types or groups
  --force          rebuild even if outputs are newer than the raw file
  --dry-run        print what would happen, write nothing

Raw files may be .png, .jpg, .jpeg or .webp (videos: .mp4, .mov, .webm).
A missing raw file is skipped, and the site shows a shimmer placeholder for it.
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from collections import deque
from dataclasses import dataclass, field
from pathlib import Path

try:
    import numpy as np
    from PIL import Image, ImageFilter, ImageOps
except ImportError:  # pragma: no cover
    sys.exit("Missing packages. Run:  pip install pillow numpy")

# --------------------------------------------------------------------------- #
# Paths and settings
# --------------------------------------------------------------------------- #

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw_assets"
OUT = ROOT / "public" / "assets"

IMG_EXTS = (".png", ".jpg", ".jpeg", ".webp")
VID_EXTS = (".mp4", ".mov", ".webm")

WIDTHS = (720, 1440)
QUALITY_PHOTO = 82        # WebP quality for photos
QUALITY_ALPHA = 88        # WebP quality for cutouts (alpha edges need more)
VIDEO_MAX_BYTES = int(2.5 * 1024 * 1024)

ASPECTS = {
    "1:1": (1, 1), "4:5": (4, 5), "3:4": (3, 4), "2:3": (2, 3),
    "9:16": (9, 16), "16:9": (16, 9), "21:9": (21, 9), "og": (1200, 630),
}

# --------------------------------------------------------------------------- #
# Manifest — every raw file mapped 1:1 to its outputs.
# Keep in sync with ASSET_PROMPTS.md and src/data/storeData.json.
# focal = (x, y) from 0..1, where the important part of the picture is.
# --------------------------------------------------------------------------- #


@dataclass
class Job:
    kind: str                       # single | hero | grid | cutout | og | video
    raw: str                        # raw_assets stem (no extension)
    out: list[str]                  # output names relative to public/assets (no size/ext)
    aspect: str = "4:5"
    focal: tuple[float, float] = (0.5, 0.5)
    key: str = "white"              # cutout background: white | black
    video: str = ""                 # hero | reel
    group: str = ""

    def __post_init__(self) -> None:
        if not self.group:
            self.group = self.raw.split("__", 1)[0]


MANIFEST: list[Job] = [
    # ---- Hero posters (5) — 16:9 desktop + 3:4 mobile ------------------- #
    Job("hero", "hero__v1-poster", ["hero/v1-poster"], focal=(0.68, 0.5)),
    Job("hero", "hero__v2-poster", ["hero/v2-poster"], focal=(0.66, 0.5)),
    Job("hero", "hero__v3-poster", ["hero/v3-poster"], focal=(0.50, 0.5)),
    Job("hero", "hero__v4-poster", ["hero/v4-poster"], focal=(0.55, 0.5)),
    Job("hero", "hero__v5-poster", ["hero/v5-poster"], focal=(0.50, 0.5)),
    Job("og", "hero__v1-poster", ["og/share-1200x630"], aspect="og", focal=(0.6, 0.5), group="og"),

    # ---- Editorial portraits (3) — also reel posters + lookbook --------- #
    Job("single", "editorial__ed-01", ["editorial/ed-01"], aspect="9:16", focal=(0.5, 0.45)),
    Job("single", "editorial__ed-02", ["editorial/ed-02"], aspect="9:16", focal=(0.5, 0.45)),
    Job("single", "editorial__ed-03", ["editorial/ed-03"], aspect="9:16", focal=(0.5, 0.5)),

    # ---- Featured products, single prompts (5 + 3 second angles) ------- #
    Job("single", "catalogue__SJ-DIA-001_1", ["catalogue/SJ-DIA-001_1"]),
    Job("single", "catalogue__SJ-DIA-001_2", ["catalogue/SJ-DIA-001_2"]),
    Job("single", "catalogue__SJ-DIA-002_1", ["catalogue/SJ-DIA-002_1"]),
    Job("single", "catalogue__SJ-DIA-002_2", ["catalogue/SJ-DIA-002_2"]),
    Job("single", "catalogue__SJ-DIA-003_1", ["catalogue/SJ-DIA-003_1"]),
    Job("single", "catalogue__SJ-DIA-003_2", ["catalogue/SJ-DIA-003_2"]),
    Job("single", "catalogue__SJ-DIA-004_1", ["catalogue/SJ-DIA-004_1"]),
    Job("single", "catalogue__SJ-GLD-001_1", ["catalogue/SJ-GLD-001_1"]),

    # ---- 2x2 grids (order: top-left, top-right, bottom-left, bottom-right)
    Job("grid", "grid__diamond", [
        "catalogue/SJ-DIA-005_1", "catalogue/SJ-DIA-006_1",
        "editorial/loose-diamond", "lucky/velvet-box",
    ]),
    Job("grid", "grid__gold", [
        "catalogue/SJ-GLD-002_1", "catalogue/SJ-GLD-003_1",
        "catalogue/SJ-GLD-004_1", "catalogue/SJ-GLD-005_1",
    ]),
    Job("grid", "grid__silver", [
        "catalogue/SJ-SLV-001_1", "catalogue/SJ-SLV-002_1",
        "catalogue/SJ-SLV-003_1", "catalogue/SJ-SLV-004_1",
    ]),

    # ---- Scrapbook cutouts (4) ----------------------------------------- #
    Job("cutout", "cutouts__cut-01", ["cutouts/cut-01"], aspect="1:1", key="white"),  # rose gold bracelet
    Job("cutout", "cutouts__cut-02", ["cutouts/cut-02"], aspect="1:1", key="white"),  # 22K jhumka
    Job("cutout", "cutouts__cut-03", ["cutouts/cut-03"], aspect="1:1", key="black"),  # silver payal
    Job("cutout", "cutouts__cut-04", ["cutouts/cut-04"], aspect="1:1", key="black"),  # white gold solitaire

    # ---- Videos (with --video) ----------------------------------------- #
    Job("video", "video__hero", ["hero/loop-1280", "hero/loop-720x960"], video="hero"),
    Job("video", "video__reel-01", ["reels/reel-01"], video="reel"),
    Job("video", "video__reel-02", ["reels/reel-02"], video="reel"),
    Job("video", "video__reel-03", ["reels/reel-03"], video="reel"),
]


# --------------------------------------------------------------------------- #
# Small helpers
# --------------------------------------------------------------------------- #

class Report:
    def __init__(self) -> None:
        self.done: list[str] = []
        self.missing: list[str] = []
        self.warnings: list[str] = []
        self.skipped: list[str] = []

    def summary(self) -> None:
        print("\n" + "-" * 64)
        print(f"Written : {len(self.done)} files")
        print(f"Up to date (skipped): {len(self.skipped)} raw files")
        if self.missing:
            print(f"Missing raw files ({len(self.missing)}). The site shows placeholders for these:")
            for m in self.missing:
                print(f"   - raw_assets/{m}.*")
        if self.warnings:
            print(f"Warnings ({len(self.warnings)}):")
            for w in self.warnings:
                print(f"   ! {w}")
        print("-" * 64)


def find_raw(stem: str, exts: tuple[str, ...]) -> Path | None:
    if not RAW.exists():
        return None
    wanted = {stem.lower() + e for e in exts}
    for p in RAW.iterdir():
        if p.is_file() and p.name.lower() in wanted:
            return p
    return None


def load_rgb(path: Path) -> Image.Image:
    img = Image.open(path)
    img = ImageOps.exif_transpose(img)
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        # Flatten any accidental alpha onto white so crops behave predictably
        bg = Image.new("RGB", img.size, (255, 255, 255))
        bg.paste(img.convert("RGBA"), mask=img.convert("RGBA").split()[-1])
        return bg
    return img.convert("RGB")


def crop_to_aspect(img: Image.Image, aspect: str, focal=(0.5, 0.5)) -> Image.Image:
    aw, ah = ASPECTS[aspect]
    target = aw / ah
    w, h = img.size
    if abs(w / h - target) < 1e-3:
        return img
    if w / h > target:                        # too wide -> cut sides
        nw, nh = round(h * target), h
    else:                                     # too tall -> cut top/bottom
        nw, nh = w, round(w / target)
    cx, cy = focal[0] * w, focal[1] * h
    left = int(min(max(cx - nw / 2, 0), w - nw))
    top = int(min(max(cy - nh / 2, 0), h - nh))
    return img.crop((left, top, left + nw, top + nh))


def is_fresh(raw: Path, outputs: list[Path]) -> bool:
    if not outputs or not all(o.exists() for o in outputs):
        return False
    rt = raw.stat().st_mtime
    return all(o.stat().st_mtime >= rt for o in outputs)


def save_webp(img: Image.Image, dest: Path, width: int, quality: int,
              rep: Report, dry: bool, label: str) -> None:
    src_w = img.width
    if width > src_w:
        base = label.split(" tile ")[0]
        msg = (f"{base}: source narrower than {width}px, saved at source width (no upscaling). "
               f"Fine for cards; for sharper output, generate this one as a single image.")
        if width < 1440 and msg not in rep.warnings:
            rep.warnings.append(msg)
        out = img
    else:
        h = round(img.height * width / img.width)
        out = img.resize((width, h), Image.LANCZOS)
    if dry:
        print(f"   [dry] {dest.relative_to(ROOT)}  {out.width}x{out.height}")
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    params = dict(quality=quality, method=6)
    if out.mode == "RGBA":
        params["exact"] = False
    out.save(dest, "WEBP", **params)
    rep.done.append(str(dest.relative_to(ROOT)))
    print(f"   -> {dest.relative_to(ROOT)}  {out.width}x{out.height}")


def out_paths(name: str, widths=WIDTHS) -> list[Path]:
    return [OUT / f"{name}-{w}.webp" for w in widths]


# --------------------------------------------------------------------------- #
# 2x2 grid slicing
# --------------------------------------------------------------------------- #

def _find_gutter(gray: np.ndarray, axis: int) -> tuple[int, int, float | None]:
    """
    Find the dividing strip between two panels along one axis.
    axis=1 -> vertical gutter (scan columns), axis=0 -> horizontal gutter (scan rows).
    Returns (start, end, gutter_brightness). If no clean gutter exists, it returns
    the exact middle with brightness None (panels butt against each other).
    """
    lines = gray.T if axis == 1 else gray          # each row of `lines` is one scan line
    n = lines.shape[0]
    lo, hi = int(n * 0.35), int(n * 0.65)
    std = lines[lo:hi].std(axis=1)
    mean = lines[lo:hi].mean(axis=1)
    uniform = std < 6.0

    runs, start = [], None
    for i, u in enumerate(uniform):
        if u and start is None:
            start = i
        if (not u or i == len(uniform) - 1) and start is not None:
            end = i if not u else i + 1
            if end - start >= 2:
                runs.append((start + lo, end + lo))
            start = None

    mid = n / 2
    if not runs:
        m = n // 2
        return m, m, None
    s, e = min(runs, key=lambda r: abs((r[0] + r[1]) / 2 - mid))
    if abs((s + e) / 2 - mid) > n * 0.08:          # too far from centre: not a gutter
        m = n // 2
        return m, m, None
    return s, e, float(mean[s - lo:e - lo].mean())


def _trim_gutter_edges(tile: Image.Image, gutter: float | None, max_frac=0.08) -> Image.Image:
    """Remove leftover gutter / outer-margin strips at the tile edges."""
    arr = np.asarray(tile.convert("L"), dtype=np.float32)
    h, w = arr.shape
    if gutter is None:
        inset = max(1, round(min(w, h) * 0.004))
        return tile.crop((inset, inset, w - inset, h - inset))

    def is_gutter(line: np.ndarray) -> bool:
        return line.std() < 6.0 and abs(line.mean() - gutter) < 12.0

    top, bottom, left, right = 0, h, 0, w
    lim_y, lim_x = int(h * max_frac), int(w * max_frac)
    while top < lim_y and is_gutter(arr[top, left:right]):
        top += 1
    while h - bottom < lim_y and is_gutter(arr[bottom - 1, left:right]):
        bottom -= 1
    while left < lim_x and is_gutter(arr[top:bottom, left]):
        left += 1
    while w - right < lim_x and is_gutter(arr[top:bottom, right - 1]):
        right -= 1
    # small safety inset to drop anti-aliased gutter edge pixels
    inset = max(1, round(min(w, h) * 0.006))
    return tile.crop((left + inset, top + inset, right - inset, bottom - inset))


def slice_grid(img: Image.Image) -> list[Image.Image]:
    gray = np.asarray(img.convert("L"), dtype=np.float32)
    xs, xe, gx = _find_gutter(gray, axis=1)
    ys, ye, gy = _find_gutter(gray, axis=0)
    g = gx if gx is not None else gy
    W, H = img.size
    boxes = [
        (0, 0, xs, ys), (xe, 0, W, ys),
        (0, ye, xs, H), (xe, ye, W, H),
    ]
    return [_trim_gutter_edges(img.crop(b), g) for b in boxes]


# --------------------------------------------------------------------------- #
# Cutouts: flat key colour -> transparent with feathered edges
# --------------------------------------------------------------------------- #

def _components(mask: np.ndarray) -> list[tuple[np.ndarray, bool]]:
    """4-connected components of a small boolean mask. Returns (pixel_index_array, touches_border)."""
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    flat = mask.ravel()
    seen_f = seen.ravel()
    comps = []
    for start in np.flatnonzero(flat):
        if seen_f[start]:
            continue
        q = deque([start])
        seen_f[start] = True
        pix, border = [], False
        while q:
            p = q.popleft()
            pix.append(p)
            y, x = divmod(p, w)
            if y == 0 or x == 0 or y == h - 1 or x == w - 1:
                border = True
            for nb in (p - w if y > 0 else -1, p + w if y < h - 1 else -1,
                       p - 1 if x > 0 else -1, p + 1 if x < w - 1 else -1):
                if nb >= 0 and flat[nb] and not seen_f[nb]:
                    seen_f[nb] = True
                    q.append(nb)
        comps.append((np.array(pix), border))
    return comps


def _dilate(mask: np.ndarray, size: int) -> np.ndarray:
    im = Image.fromarray(mask.astype(np.uint8) * 255, "L").filter(ImageFilter.MaxFilter(size))
    return np.asarray(im) > 127


def make_cutout(img: Image.Image, key: str, lo: float = 10.0, hi: float = 42.0,
                hole_min: float = 0.004) -> Image.Image:
    """
    key='white' for #FFFFFF backgrounds (gold, rose gold),
    key='black' for #000000 backgrounds (silver, white gold, diamonds).

    1. distance of every pixel from the key colour (max channel difference)
    2. background = near-key regions touching the border, plus enclosed near-key
       holes bigger than `hole_min` of the image (e.g. the inside of a ring).
       Small near-key specks inside the piece (diamond highlights) are kept.
    3. edge band gets a soft alpha ramp (lo..hi) and the key colour is
       un-mixed from edge pixels so there's no white or black halo.
    """
    rgb = np.asarray(img.convert("RGB"), dtype=np.float32)
    kv = 255.0 if key == "white" else 0.0
    dist = np.abs(rgb - kv).max(axis=2)
    cand = dist < hi
    H, W = cand.shape

    # Connected components on a small copy (fast in pure Python)
    f = max(1, int(np.ceil(max(H, W) / 420)))
    hs, ws = H // f, W // f
    small = cand[:hs * f, :ws * f].reshape(hs, f, ws, f).all(axis=(1, 3))
    bg_small = np.zeros_like(small)
    min_area = hole_min * hs * ws
    for pix, border in _components(small):
        if border or len(pix) >= min_area:
            bg_small.ravel()[pix] = True

    bg = np.zeros((H, W), dtype=bool)
    bg[:hs * f, :ws * f] = np.repeat(np.repeat(bg_small, f, axis=0), f, axis=1)
    # Right/bottom remainder strips (when size isn't divisible by f)
    if hs * f < H:
        bg[hs * f:, :] = cand[hs * f:, :]
    if ws * f < W:
        bg[:, ws * f:] = cand[:, ws * f:]

    # Grow the coarse mask into the real edges at full resolution
    for _ in range(f + 3):
        grown = _dilate(bg, 3) & cand
        if (grown == bg).all():
            break
        bg = grown

    band = _dilate(bg, 7) & ~bg
    ramp = np.clip((dist - lo) / (hi - lo), 0.0, 1.0)
    alpha = np.where(bg, 0.0, 1.0)
    alpha = np.where(band, np.maximum(ramp, 0.0), alpha)

    # Un-mix key colour on semi-transparent edge pixels
    a3 = alpha[..., None]
    safe = np.clip(a3, 1e-3, 1.0)
    unmixed = np.clip((rgb - kv * (1.0 - a3)) / safe, 0, 255)
    rgb_out = np.where(band[..., None], unmixed, rgb)

    out = np.dstack([rgb_out, alpha * 255.0]).astype(np.uint8)
    result = Image.fromarray(out, "RGBA")
    a = result.split()[-1].filter(ImageFilter.GaussianBlur(0.6))
    result.putalpha(a)
    return result


def pad_cutout_square(img: Image.Image, pad_frac: float = 0.06) -> Image.Image:
    bbox = img.split()[-1].point(lambda v: 255 if v > 8 else 0).getbbox()
    if bbox:
        img = img.crop(bbox)
    side = round(max(img.size) * (1 + 2 * pad_frac))
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(img, ((side - img.width) // 2, (side - img.height) // 2), img)
    return canvas


# --------------------------------------------------------------------------- #
# Video (ffmpeg)
# --------------------------------------------------------------------------- #

def _ffmpeg(args: list[str], dry: bool) -> bool:
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"] + args
    if dry:
        print("   [dry] " + " ".join(cmd))
        return True
    r = subprocess.run(cmd)
    return r.returncode == 0


def encode_video(src: Path, dest_stem: Path, vf: str, rep: Report, dry: bool) -> None:
    dest_stem.parent.mkdir(parents=True, exist_ok=True)
    for ext, codec in ((".mp4", "h264"), (".webm", "vp9")):
        dest = dest_stem.with_suffix(ext)
        crf = 26 if codec == "h264" else 38
        for attempt in range(3):
            if codec == "h264":
                enc = ["-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf),
                       "-pix_fmt", "yuv420p", "-movflags", "+faststart"]
            else:
                enc = ["-c:v", "libvpx-vp9", "-crf", str(crf), "-b:v", "0",
                       "-row-mt", "1", "-deadline", "good", "-cpu-used", "5"]
            ok = _ffmpeg(["-i", str(src), "-an", "-vf", vf, "-r", "30"] + enc + [str(dest)], dry)
            if not ok:
                rep.warnings.append(f"ffmpeg failed on {src.name} -> {dest.name}")
                break
            if dry:
                break
            size = dest.stat().st_size
            if size <= VIDEO_MAX_BYTES:
                print(f"   -> {dest.relative_to(ROOT)}  {size / 1048576:.2f} MB (crf {crf})")
                rep.done.append(str(dest.relative_to(ROOT)))
                break
            crf += 3
            if attempt == 2:
                rep.warnings.append(f"{dest.name} is {size / 1048576:.2f} MB, over the 2.5 MB budget")
                rep.done.append(str(dest.relative_to(ROOT)))


def run_video(job: Job, src: Path, rep: Report, dry: bool) -> None:
    if job.video == "hero":
        desk = "crop='min(iw,ih*16/9)':'min(ih,iw*9/16)',scale=1280:-2"
        mob = "crop='min(iw,ih*3/4)':'min(ih,iw*4/3)',scale=720:960"
        encode_video(src, OUT / job.out[0], desk, rep, dry)
        encode_video(src, OUT / job.out[1], mob, rep, dry)
    else:
        reel = "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)',scale=720:1280"
        encode_video(src, OUT / job.out[0], reel, rep, dry)


# --------------------------------------------------------------------------- #
# Job runner
# --------------------------------------------------------------------------- #

def expected_outputs(job: Job) -> list[Path]:
    if job.kind == "og":
        return [OUT / f"{job.out[0]}.webp"]
    if job.kind == "video":
        exts = (".mp4", ".webm")
        return [OUT / f"{o}{e}" for o in job.out for e in exts]
    return [p for o in job.out for p in out_paths(o)]


def run_job(job: Job, rep: Report, args) -> None:
    exts = VID_EXTS if job.kind == "video" else IMG_EXTS
    src = find_raw(job.raw, exts)
    if src is None:
        if job.raw not in rep.missing:
            rep.missing.append(job.raw)
        return
    if not args.force and is_fresh(src, expected_outputs(job)):
        rep.skipped.append(job.raw)
        return

    print(f"\n[{job.kind}] {src.name}")
    label = src.name

    if job.kind == "video":
        if shutil.which("ffmpeg") is None:
            rep.warnings.append("ffmpeg not found on PATH, videos skipped (see ASSET_PROMPTS.md)")
            return
        run_video(job, src, rep, args.dry_run)
        return

    img = load_rgb(src)

    if job.kind == "single":
        im = crop_to_aspect(img, job.aspect, job.focal)
        for w, p in zip(WIDTHS, out_paths(job.out[0])):
            save_webp(im, p, w, QUALITY_PHOTO, rep, args.dry_run, label)

    elif job.kind == "hero":
        desk = crop_to_aspect(img, "16:9", job.focal)
        mob = crop_to_aspect(img, "3:4", job.focal)
        p720, p1440 = out_paths(job.out[0])
        save_webp(mob, p720, 720, QUALITY_PHOTO, rep, args.dry_run, label)
        save_webp(desk, p1440, 1440, QUALITY_PHOTO, rep, args.dry_run, label)

    elif job.kind == "og":
        im = crop_to_aspect(img, "og", job.focal)
        if im.width >= 1200:
            im = im.resize((1200, 630), Image.LANCZOS)
        else:
            rep.warnings.append(f"{label}: og image smaller than 1200px")
        dest = OUT / f"{job.out[0]}.webp"
        if args.dry_run:
            print(f"   [dry] {dest.relative_to(ROOT)}")
        else:
            dest.parent.mkdir(parents=True, exist_ok=True)
            im.save(dest, "WEBP", quality=QUALITY_PHOTO, method=6)
            rep.done.append(str(dest.relative_to(ROOT)))
            print(f"   -> {dest.relative_to(ROOT)}  {im.width}x{im.height}")

    elif job.kind == "grid":
        tiles = slice_grid(img)
        for i, (tile, name) in enumerate(zip(tiles, job.out)):
            tile = crop_to_aspect(tile, job.aspect, (0.5, 0.5))
            for w, p in zip(WIDTHS, out_paths(name)):
                save_webp(tile, p, w, QUALITY_PHOTO, rep, args.dry_run, f"{label} tile {i + 1}")

    elif job.kind == "cutout":
        cut = make_cutout(img, job.key, hole_min=args.hole_min)
        cut = pad_cutout_square(cut)
        for w, p in zip(WIDTHS, out_paths(job.out[0])):
            save_webp(cut, p, w, QUALITY_ALPHA, rep, args.dry_run, label)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--video", action="store_true", help="also compress videos with ffmpeg")
    ap.add_argument("--only", default="", help="comma list of kinds or groups (hero,grid,cutout,catalogue,...)")
    ap.add_argument("--force", action="store_true", help="rebuild everything")
    ap.add_argument("--dry-run", action="store_true", help="print actions, write nothing")
    ap.add_argument("--list", action="store_true", help="list expected raw files and status")
    ap.add_argument("--hole-min", type=float, default=0.004,
                    help="cutouts: min size (fraction of image) of an enclosed hole to clear, default 0.004")
    args = ap.parse_args()

    only = {s.strip() for s in args.only.split(",") if s.strip()}
    jobs = [j for j in MANIFEST
            if (not only or j.kind in only or j.group in only)
            and (j.kind != "video" or args.video or args.list or "video" in only)]

    if args.list:
        seen = set()
        print(f"Expected in {RAW.relative_to(ROOT)}/\n")
        for j in MANIFEST:
            if j.raw in seen:
                continue
            seen.add(j.raw)
            exts = VID_EXTS if j.kind == "video" else IMG_EXTS
            f = find_raw(j.raw, exts)
            mark = "found  " if f else "MISSING"
            print(f"  [{mark}] {j.raw:28} {j.kind:7} -> {', '.join(j.out)}")
        return

    if not RAW.exists():
        RAW.mkdir(parents=True)
        print(f"Created {RAW.relative_to(ROOT)}/. Put your downloads there and run again.")

    rep = Report()
    for job in jobs:
        try:
            run_job(job, rep, args)
        except Exception as e:  # keep going; one bad file shouldn't stop the batch
            rep.warnings.append(f"{job.raw}: {type(e).__name__}: {e}")
    rep.summary()


if __name__ == "__main__":
    main()
