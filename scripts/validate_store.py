#!/usr/bin/env python3
"""
Check src/data/storeData.json before a build.

  python scripts/validate_store.py

- no forbidden keys (price, cart, ...) anywhere
- every SKU / cut-out id used by themes, offers and browse tiles exists
- every /assets/... path exists under public/ (the optional hero video is a warning)
- luckyDraw offers (if any) open the Lucky Box modal
- lists placeholder fields to replace before launch
Exit code 1 on any error.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / 'src' / 'data' / 'storeData.json').read_text(encoding='utf-8'))
SCHEMA = json.loads((ROOT / 'storeData.schema.json').read_text(encoding='utf-8'))
errors, warnings = [], []


def walk(o, path=''):
    if isinstance(o, dict):
        for k, v in o.items():
            p = f'{path}.{k}' if path else k
            yield p, k, v
            yield from walk(v, p)
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, f'{path}[{i}]')


forbidden = set(SCHEMA['$contract']['forbiddenKeys'])
for p, k, _ in walk(DATA):
    if k in forbidden:
        errors.append(f'{p}: forbidden key "{k}"')

skus = {p['sku'] for p in DATA['catalogue']}
ids = skus | set(DATA['floatingImages'])
for t in DATA['themes']:
    for f in t['hero']['floating']:
        if f not in ids:
            errors.append(f'themes.{t["id"]}.hero.floating: unknown piece {f}')

seen_offer_ids = set()
accepted_draw_types = {'box', 'wheel', 'slot', 'scratch'}
for o in DATA['activeOffers']:
    oid = o.get('id', '')
    if not oid:
        errors.append('activeOffers: offer missing id')
    elif oid in seen_offer_ids:
        errors.append(f'activeOffers: duplicate offer id "{oid}"')
    else:
        seen_offer_ids.add(oid)
    for f in o.get('visual', []):
        if f not in ids:
            errors.append(f'activeOffers.{oid}.visual: unknown piece {f}')
    detail = o.get('detail') or {}
    for g in detail.get('gallery', []):
        if isinstance(g, str) and g.startswith('/assets/'):
            if not (ROOT / 'public' / g.lstrip('/')).exists():
                errors.append(f'activeOffers.{oid}.detail.gallery: missing file public{g}')
    if o.get('type') == 'luckyDraw':
        if not oid:
            errors.append('activeOffers: luckyDraw offer must have a resolvable id')
        if not (o.get('cta') or {}).get('action'):
            errors.append(f'activeOffers.{oid}: luckyDraw offer missing cta.action')

special = DATA.get('specialEdition') or {}
for sku in special.get('signatureSkus', []):
    if sku not in skus:
        errors.append(f'specialEdition.signatureSkus: unknown SKU {sku}')
for key in ('wide', 'portrait', 'craft', 'profile', 'box', 'loop', 'soundInvite', 'inviteDownload'):
    val = special.get(key)
    if isinstance(val, str) and val:
        rel = val.lstrip('/') if val.startswith('/assets/') else f'assets/special/{val}'
        if not (ROOT / 'public' / rel).exists():
            warnings.append(f'specialEdition.{key}: optional file not yet present public/{rel}')
frames = special.get('frames')
if isinstance(frames, dict) and frames.get('pattern') and frames.get('count'):
    first_frame = frames['pattern'] % 1 if '%0' in frames['pattern'] else frames['pattern']
    rel = first_frame.lstrip('/') if first_frame.startswith('/assets/') else f'assets/special/{first_frame}'
    if not (ROOT / 'public' / rel).exists():
        warnings.append(f'specialEdition.frames: optional frame sequence not yet present public/{rel}')

for r in DATA.get('reels', []):
    poster_sku = r.get('posterSku')
    if poster_sku not in skus:
        errors.append(f'reels.{r.get("id", "?")}.posterSku: unknown SKU {poster_sku}')
    r_video = r.get('video')
    if isinstance(r_video, str) and r_video:
        rel = r_video.lstrip('/') if r_video.startswith('/assets/') else f'assets/special/{r_video}'
        if not (ROOT / 'public' / rel).exists():
            warnings.append(f'reels.{r.get("id", "?")}.video: optional file not yet present public/{rel}')

draw = DATA.get('drawTemplates')
if draw:
    selected = draw.get('selected')
    options = draw.get('options', [])
    if selected not in accepted_draw_types:
        errors.append(f'drawTemplates.selected: invalid draw type "{selected}"')
    for opt in options:
        if opt not in accepted_draw_types:
            errors.append(f'drawTemplates.options: invalid draw type "{opt}"')
    if options and selected not in options:
        errors.append(f'drawTemplates.selected: "{selected}" not in options {options}')

for b in DATA['browseTiles']:
    if b['image'] not in ids:
        errors.append(f'browseTiles.{b["id"]}: unknown piece {b["image"]}')

for p, _, v in walk(DATA):
    if isinstance(v, str) and v.startswith('/assets/'):
        if not (ROOT / 'public' / v.lstrip('/')).exists():
            (warnings if v.endswith('.mp4') else errors).append(f'{p}: missing file public{v}')

for f in DATA.get('placeholderFields', []):
    warnings.append(f'placeholder to replace before launch: {f}')

print(f'Checked {len(skus)} SKUs, {len(DATA["themes"])} themes.')
for w in warnings:
    print('  warn ', w)
for e in errors:
    print('  ERROR', e)
print('PASS' if not errors else f'FAIL ({len(errors)} errors)')
sys.exit(1 if errors else 0)
