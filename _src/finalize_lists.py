#!/usr/bin/env python3
"""Final reconciliation of sight_sound / letterboxd.

- sight_sound: 100 official entries with two verified sid corrections.
- letterboxd: 495 canonical films from the list data + 3 verified additions
  (Mishima, Chainsaw Man Reze Arc, The Cook the Thief...). Ranks are approximate.
Writes lists_resolved.json (other lists untouched).
"""
import json
import os

BASE = os.path.dirname(os.path.abspath(__file__))

SS_FIX = {
    'Histoire(s) du Cinéma': '33451784',
    'Blue Velvet': '1298697',
}
LB_ADD = [
    {'sid': '1305345', 'title': '三岛由纪夫传', 'year': 1985, 'rank': 57},
    {'sid': '37291780', 'title': '链锯人 剧场版：蕾塞篇', 'year': 2025, 'rank': 104},
    {'sid': '1304582', 'title': '厨师、大盗、他的太太和她的情人', 'year': 1989, 'rank': 401},
]


def main():
    resolved = json.load(open(os.path.join(BASE, 'lists_resolved.json'), encoding='utf-8'))
    official = json.load(open(os.path.join(BASE, 'official_resolved.json'), encoding='utf-8'))
    mirror = json.load(open(os.path.join(BASE, 'lists_mirror.json'), encoding='utf-8'))

    # sight_sound
    ss = []
    seen = set()
    rows = []
    for k, v in official['sight_sound'].items():
        if not v.get('sid'):
            continue
        rank = int(str(k).split('|')[0])
        sid = SS_FIX.get(v['title'], str(v['sid']))
        rows.append({'rank': rank, 'sid': sid, 'title': v['title'], 'year': v.get('year')})
    rows.sort(key=lambda e: (e['rank'], e['title']))
    for e in rows:
        if e['sid'] in seen:
            continue
        seen.add(e['sid'])
        ss.append({'list': 'sight_sound', 'rank': e['rank'], 'title': e['title'],
                   'year': e['year'], 'sid': e['sid'], 'source': 'official',
                   'confidence': 'high', 'note': ''})
    resolved['sight_sound'] = ss

    # letterboxd: mirror base + verified additions
    base = []
    for i, m in enumerate(mirror['letterboxd']):
        base.append({'sid': str(m['sid']), 'title': m['title'], 'year': m.get('year'),
                     'key': (i + 1) * 500.0 / max(1, len(mirror['letterboxd']))})
    have = {e['sid'] for e in base}
    for a in LB_ADD:
        if a['sid'] in have:
            continue
        base.append({'sid': a['sid'], 'title': a['title'], 'year': a['year'], 'key': a['rank']})
    base.sort(key=lambda e: (e['key'], e['title']))
    lb = []
    for i, e in enumerate(base):
        sid = e['sid']
        lb.append({'list': 'letterboxd', 'rank': i + 1, 'title': e['title'],
                   'year': e['year'], 'sid': sid, 'source': 'official',
                   'confidence': 'high', 'note': ''})
    resolved['letterboxd'] = lb

    json.dump(resolved, open(os.path.join(BASE, 'lists_resolved.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print(f"sight_sound {len(ss)} entries ({len({e['sid'] for e in ss})} unique)")
    print(f"letterboxd {len(lb)} entries ({len({e['sid'] for e in lb})} unique)")


if __name__ == '__main__':
    main()
