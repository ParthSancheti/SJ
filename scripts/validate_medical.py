#!/usr/bin/env python3
"""
Check src/data/medicalStoreData.json before a build.

- no forbidden commerce keys (price, cart, checkout ...)
- 6 themes, 2 modes, unique ids; every offer has detail, eligibility, terms
- every /assets/... path exists under public/
- every catalogue item points at a real category; every WhatsApp template used exists
- compliance guard: no prescription-drug words in offers, catalogue or rewards;
  every reward prize is a service/device/OTC benefit
- lists placeholder fields to replace before launch
Exit code 1 on any error.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = json.loads((ROOT / 'src' / 'data' / 'medicalStoreData.json').read_text(encoding='utf-8'))
errors, warnings = [], []

FORBIDDEN = {'price', 'mrp', 'discountPercent', 'salePrice', 'cart', 'checkout'}
# words that would turn an offer into prescription-drug advertising
RX_WORDS = re.compile(r'\b(tablet|capsule|syrup|injection|insulin pen offer|antibiotic|metformin|amlodipine|schedule h drug|% off on medicines)\b', re.I)


def walk(o, path=''):
    if isinstance(o, dict):
        for k, v in o.items():
            p = f'{path}.{k}' if path else k
            yield p, k, v
            yield from walk(v, p)
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, f'{path}[{i}]')


for p, k, v in walk(D):
    if k in FORBIDDEN:
        errors.append(f'{p}: forbidden key "{k}"')
    if isinstance(v, str) and v.startswith('/assets/') and not (ROOT / 'public' / v.lstrip('/')).exists():
        errors.append(f'{p}: missing file public{v}')

themes = [t['id'] for t in D['themes']]
if len(themes) != 6 or len(set(themes)) != 6:
    errors.append(f'themes: need 6 unique themes, got {themes}')
if D['defaultTheme'] not in themes:
    errors.append('defaultTheme not in themes')
if not any(t.get('tone') == 'dark' for t in D['themes']):
    errors.append('themes: need at least one dark theme')
if D['modeConfig']['defaultMode'] not in ('spotlight', 'store'):
    errors.append('modeConfig.defaultMode must be spotlight or store')

cats = {c['id'] for c in D['categories']}
skus = set()
for p in D['catalogue']:
    if p['sku'] in skus:
        errors.append(f'catalogue: duplicate sku {p["sku"]}')
    skus.add(p['sku'])
    if p['category'] not in cats:
        errors.append(f'catalogue.{p["sku"]}: unknown category {p["category"]}')
    if not p.get('image') and not p.get('icon'):
        errors.append(f'catalogue.{p["sku"]}: needs image or icon')
    if RX_WORDS.search(f'{p["name"]} {p.get("spec", "")}'):
        errors.append(f'catalogue.{p["sku"]}: looks like a prescription drug listing')

tpl = set(D['whatsappTemplates'])
ids = set()
for o in D['activeOffers']:
    oid = o['id']
    if oid in ids:
        errors.append(f'activeOffers: duplicate id {oid}')
    ids.add(oid)
    for key in ('badge', 'title', 'summary', 'image', 'primary', 'secondary', 'detail'):
        if not o.get(key):
            errors.append(f'activeOffers.{oid}: missing {key}')
    d = o.get('detail') or {}
    for key in ('lead', 'points', 'eligibility', 'terms'):
        if not d.get(key):
            errors.append(f'activeOffers.{oid}.detail: missing {key}')
    t = (o.get('primary') or {}).get('template')
    if t and t not in tpl:
        errors.append(f'activeOffers.{oid}: unknown WhatsApp template {t}')
    text = ' '.join([o.get('title', ''), o.get('summary', ''), d.get('lead', '')] + d.get('points', []))
    if RX_WORDS.search(text):
        errors.append(f'activeOffers.{oid}: mentions prescription drugs')

for q in D['quickActions']:
    if q['action'] == 'whatsapp' and q.get('template') not in tpl:
        errors.append(f'quickActions.{q["id"]}: unknown template {q.get("template")}')

r = D['openingRewards']
pids = {x['id'] for x in r['prizes']}
for w in r.get('wheel', []):
    if w not in pids:
        errors.append(f'openingRewards.wheel: unknown prize {w}')
for x in r['prizes']:
    if RX_WORDS.search(f'{x["title"]} {x["detail"]}'):
        errors.append(f'openingRewards.{x["id"]}: reward involves prescription drugs')
for g in r['games']:
    if g not in ('box', 'wheel', 'slot', 'scratch'):
        errors.append(f'openingRewards.games: invalid game {g}')
if 'Schedule H' not in r['terms']:
    errors.append('openingRewards.terms: must say not valid on Schedule H/H1/X medicines')
if 'Schedule H' not in D['offerDisclaimer']:
    errors.append('offerDisclaimer: must exclude Schedule H/H1/X medicines')

for rv in D['reviews']['items']:
    if rv.get('placeholder'):
        warnings.append(f'reviews.{rv["id"]}: sample review, replace with a real one before launch')
for f in D.get('placeholderFields', []):
    warnings.append(f'placeholder to replace before launch: {f}')

print(f'Medical: {len(skus)} items, {len(ids)} offers, {len(themes)} themes.')
for w in warnings:
    print('  warn ', w)
for e in errors:
    print('  ERROR', e)
print('PASS' if not errors else f'FAIL ({len(errors)} errors)')
sys.exit(1 if errors else 0)
