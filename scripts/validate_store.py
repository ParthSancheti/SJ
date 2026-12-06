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
for o in DATA['activeOffers']:
    for f in o['visual']:
        if f not in ids:
            errors.append(f'activeOffers.{o["id"]}.visual: unknown piece {f}')
    if o['type'] == 'luckyDraw' and o['cta']['action'] != 'modal:luckyBox':
        errors.append(f'activeOffers.{o["id"]}: luckyDraw must open modal:luckyBox')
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
