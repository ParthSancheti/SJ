"""Turn ChatGPT images into web assets for the site.

Put originals in raw_assets/ named:
  cut-<SKU or id>.png   e.g. cut-SJ-DIA-001.png, cut-gift-box.png  (flat white or black background)
  hero-<name>.png       shaadi | noir | emerald | gulabi | chandi
Then:  pip install pillow numpy  &&  python scripts/build_assets.py   (or list names to redo just those)

cut-*.png  -> transparent cut-out, trimmed, square-padded, 800 + 400 WebP
hero-*.png -> 1536 desktop WebP + 900x1200 (3:4) mobile crop focused on the subject
"""
import importlib.util, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('sa', ROOT / 'scripts' / 'slice_assets.py')
sa = importlib.util.module_from_spec(spec); sys.modules['sa'] = sa; spec.loader.exec_module(sa)

RAW = ROOT / 'raw_assets'
OUT = ROOT / 'public' / 'assets'
BLACK_KEY = {'SJ-DIA-001', 'SJ-DIA-005', 'SJ-SLV-001', 'SJ-SLV-002', 'SJ-SLV-004', 'loose-diamond'}
HERO_FOCAL = {'shaadi': 0.72, 'noir': 0.72, 'emerald': 0.74, 'gulabi': 0.72, 'chandi': 0.74}

def cutout(p: Path):
    name = p.stem[4:]
    key = 'black' if name in BLACK_KEY else 'white'
    img = Image.open(p).convert('RGB')
    # silver/white-gold on black: lower thresholds keep soft grey edges
    lo, hi = (8, 34) if key == 'black' else (10, 40)
    cut = sa.make_cutout(img, key, lo=lo, hi=hi)
    cut = sa.pad_cutout_square(cut, pad_frac=0.04)
    d = OUT / 'cutouts'; d.mkdir(parents=True, exist_ok=True)
    for w in (800, 400):
        cut.resize((w, w), Image.LANCZOS).save(d / f'{name}-{w}.webp', 'WEBP', quality=88, method=6)
    print('cutout', name, key)

def hero(p: Path):
    name = p.stem[5:]
    img = Image.open(p).convert('RGB')
    d = OUT / 'hero'; d.mkdir(parents=True, exist_ok=True)
    img.save(d / f'{name}-1536.webp', 'WEBP', quality=84, method=6)
    img.resize((1024, 683), Image.LANCZOS).save(d / f'{name}-1024.webp', 'WEBP', quality=84, method=6)
    mob = sa.crop_to_aspect(img, '3:4', (HERO_FOCAL.get(name, 0.7), 0.4))
    mob.resize((768, 1024), Image.LANCZOS).save(d / f'{name}-mobile.webp', 'WEBP', quality=84, method=6)
    print('hero', name)

for p in sorted(RAW.glob('*.png')):
    if len(sys.argv) > 1 and p.stem not in sys.argv[1:]:
        continue
    (cutout if p.stem.startswith('cut-') else hero)(p)
