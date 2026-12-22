#!/usr/bin/env python3
"""
Check the influencer, grocery and solar data files, and that the five businesses stay separate.

- every /assets/... path exists; ids, skus and themes are unique; 6 themes with one dark option
- both views, offers with detail, eligibility and terms; every WhatsApp / DM template used exists
- no commerce keys (price tags, cart, checkout) in the grocery and solar stores
- ready lists, shelves, example reels and calculator inputs point at things that exist
- no business imports code, data or styles from another business
Exit code 1 on any error.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
errors, warnings = [], []


def load(name):
    return json.loads((ROOT / 'src/data' / name).read_text(encoding='utf-8'))


def walk(o, path=''):
    if isinstance(o, dict):
        for k, v in o.items():
            yield f'{path}.{k}', k, v
            yield from walk(v, f'{path}.{k}')
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield f'{path}[{i}]', None, v
            yield from walk(v, f'{path}[{i}]')


def unique(label, values):
    seen = set()
    for v in values:
        if v in seen:
            errors.append(f'{label}: duplicate {v}')
        seen.add(v)
    return seen


STORES = {v: load(f'{v}Data.json') for v in ('influencer', 'grocery', 'solar')}
for name, d in STORES.items():
    err = lambda m: errors.append(f'{name}: {m}')
    if d['vertical'] != name:
        err('vertical id does not match the file')
    for p, k, v in walk(d):
        if isinstance(v, str) and v.startswith('/assets/') and not (ROOT / 'public' / v.lstrip('/')).exists():
            err(f'{p} missing file {v}')
        if name != 'influencer' and k in {'price', 'mrp', 'salePrice', 'cart', 'checkout'}:
            err(f'{p} forbidden key')
    themes = unique(f'{name} themes', [t['id'] for t in d['themes']])
    if len(themes) != 6 or d['defaultTheme'] not in themes:
        err('needs 6 themes and a valid defaultTheme')
    if not any(t['tone'] == 'dark' for t in d['themes']):
        err('needs a dark theme')
    if d['modeConfig']['defaultMode'] not in ('spotlight', 'store'):
        err('defaultMode must be spotlight or store')
    cats = unique(f'{name} categories', [c['id'] for c in d['categories']])
    skus = unique(f'{name} catalogue', [c['sku'] for c in d['catalogue']])
    for c in d['catalogue']:
        if c['category'] not in cats:
            err(f'{c["sku"]} has unknown category {c["category"]}')
    for c in cats - {c['category'] for c in d['catalogue']}:
        err(f'category {c} is empty')
    unique(f'{name} offers', [o['id'] for o in d['activeOffers']])
    for o in d['activeOffers']:
        if o['primary']['template'] not in d['messageTemplates']:
            err(f'offer {o["id"]} uses unknown template')
        if not (o['detail']['points'] and o['detail']['eligibility'] and o['detail']['terms']):
            err(f'offer {o["id"]} needs points, eligibility and terms')
        if o.get('example') and o['example'] not in skus:
            err(f'offer {o["id"]} example reel not found')
    if not any(o['stage'] == 'both' for o in d['activeOffers']):
        err('spotlight would show no offers')
    for r in d.get('openingRewards', {}).get('prizes', []):
        if not (r['weight'] > 0 and r['title'] and r['detail']):
            err(f'reward {r["id"]} incomplete')
    warnings.extend(f'{name}: placeholder to replace before launch: {f}' for f in d['placeholderFields'])

g = STORES['grocery']
steps = {p['sku']: p['steps'] for p in g['catalogue']}
for p in g['catalogue']:
    if not 0 <= p['default'] < len(p['steps']):
        errors.append(f'grocery: {p["sku"]} default step out of range')
    if not (ROOT / 'public' / p['image'].lstrip('/').replace('/grocery/', '/grocery/cut/')).exists():
        errors.append(f'grocery: {p["sku"]} has no cut-out')
for s in g['hero']['shelf']:
    if s not in steps:
        errors.append(f'grocery: shelf sku {s} not found')
for lst in g['readyLists']:
    for s, q in lst['items'].items():
        if q not in steps.get(s, []):
            errors.append(f'grocery: ready list {lst["id"]} asks {q} of {s}')

s = STORES['solar']
slabs = s['calculator']['tariff']['slabs']
if slabs[-1]['upTo'] is not None or any(a['rate'] >= b['rate'] for a, b in zip(slabs, slabs[1:])):
    errors.append('solar: tariff slabs must rise and end open')
if s['subsidy']['status'] not in ('open', 'paused') or len(s['months']['values']) != 12:
    errors.append('solar: subsidy.status or months.values wrong')

med = load('medicalStoreData.json')
for p in med['catalogue'] + med['categories']:
    if p.get('image') and not (ROOT / 'public' / p['image'].lstrip('/').replace('/medical/p-', '/medical/cut/p-')).exists():
        errors.append(f'medical: {p.get("sku", p.get("id"))} has no cut-out')

# ---- gift games: every shop offers all four, each prize has a picture and a word that fits the Jackpot sign
GAMES = {'box', 'wheel', 'slot', 'scratch'}
PARTS = ['box-back', 'box-front', 'box-lid', 'slot', 'lever', 'rim', 'hub', 'pointer', 't-box', 't-wheel', 't-slot', 't-scratch']
jewel = load('storeData.json')
looks = json.loads((ROOT / 'src/shared/games/looks.json').read_text(encoding='utf-8'))
for name, d, games in [('jewellery', jewel, jewel['drawTemplates']['options']), ('medical', med, med['openingRewards']['games']), *((n, x, x['openingRewards']['games']) for n, x in STORES.items())]:
    r = d['openingRewards']
    ids = {p['id'] for p in r['prizes']}
    if set(games) != GAMES:
        errors.append(f'{name}: gift games are {games}, expected all four')
    for w in r.get('wheel', []):
        if w not in ids:
            errors.append(f'{name}: wheel names unknown prize {w}')
    for p in r['prizes']:
        if not p.get('art') or not (ROOT / 'public' / p['art'].lstrip('/')).exists():
            errors.append(f'{name}: prize {p["id"]} has no picture')
        if not 0 < len(p.get('sign', '')) <= 11:
            errors.append(f'{name}: prize {p["id"]} needs a sign word of 1 to 11 characters')
    for look in ([t['id'] for t in d['themes']] if name == 'jewellery' else [name]):
        if look not in looks:
            errors.append(f'{name}: no game colours for {look}')
        errors.extend(f'{name}: missing public/assets/games/{look}/{x}.webp' for x in PARTS if not (ROOT / f'public/assets/games/{look}/{x}.webp').exists())

# ---- separation: a business may use its own folder, the shared kit and neutral helpers only
OWN = {'influencer', 'grocery', 'solar', 'medical', 'home'}
DATA = {'influencerData': 'influencer', 'groceryData': 'grocery', 'solarData': 'solar', 'medicalStoreData': 'medical', 'storeData': 'jewellery'}
for f in (ROOT / 'src').rglob('*.jsx'):
    owner = f.relative_to(ROOT / 'src').parts[0]
    owner = owner if owner in OWN or owner == 'shared' else 'jewellery'
    for imp in re.findall(r"from '(\.[^']+)'|import '(\.[^']+)'", f.read_text(encoding='utf-8')):
        target = (f.parent / (imp[0] or imp[1])).resolve()
        try:
            part = target.relative_to(ROOT / 'src').parts
        except ValueError:
            continue
        other = DATA.get(target.stem) if part[0] == 'data' else part[0] if part[0] in OWN else None
        if other and other != owner and f.name != 'App.jsx':
            errors.append(f'{f.relative_to(ROOT)} reaches into {other}: {"/".join(part)}')

for name, d in STORES.items():
    print(f'{name.capitalize()}: {len(d["catalogue"])} items, {len(d["activeOffers"])} offers, {len(d["themes"])} themes.')
for w in warnings:
    print('  warn ', w)
for e in errors:
    print('  ERROR', e)
print('FAIL' if errors else 'PASS')
sys.exit(1 if errors else 0)
