#!/usr/bin/env python3
"""Fill an awards list from a Douban doulist via the mobile API (web pages are IP-blocked).

Usage: python3 _src/harvest_doulist.py <fest> <doulist_id>
  fest in {oscar, venice, cannes}

Item shape (mobile API): {target_id, title, subtitle, comment, rating, cover_url, url}
  subtitle = "2025 / 美国 / 剧情 ... / 导演 / 演员..."
  comment  = "98th <2025>" (newer) or "〈走出非洲〉-1985-" (older)
Writes/merges _src/lists_awards.json; edition = chronological ordinal after sort by year.
"""
import json
import os
import re
import sys
import time

import requests

BASE = os.path.dirname(os.path.abspath(__file__))
UA = {'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) '
                    'AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
      'Referer': 'https://m.douban.com/'}


def fetch_items(doulist_id):
    items, start = [], 0
    while True:
        r = requests.get(f'https://m.douban.com/rexxar/api/v2/doulist/{doulist_id}/items',
                         params={'start': start, 'count': 50, 'for_mobile': 1},
                         headers=UA, timeout=25)
        if r.status_code != 200:
            raise SystemExit(f'doulist {doulist_id} HTTP {r.status_code}: {r.text[:120]}')
        d = r.json()
        batch = d.get('items', [])
        items += batch
        start += len(batch)
        if not batch or start >= (d.get('total') or 0):
            break
        time.sleep(1.0)
    return items


def to_entry(x):
    sid = str(x.get('target_id') or '')
    if not sid:
        return None
    sub = x.get('subtitle') or ''
    m = re.match(r'\s*(\d{4})', sub)
    year = int(m.group(1)) if m else None
    return {'sid': sid, 'title': (x.get('title') or '').strip(), 'year': year,
            'comment': x.get('comment') or ''}


def main():
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    fest, doulist_ids = sys.argv[1], sys.argv[2:]
    entries = []
    for doulist_id in doulist_ids:
        entries += [e for e in (to_entry(x) for x in fetch_items(doulist_id)) if e]

    seen, uniq = set(), []
    for e in entries:
        if e['sid'] in seen:
            continue
        seen.add(e['sid'])
        uniq.append(e)
    uniq.sort(key=lambda e: (e['year'] or 9999, e['title']))

    out = []
    for i, e in enumerate(uniq):
        out.append({'edition': i + 1, 'year': e['year'], 'sid': e['sid'],
                    'title': e['title'], 'category': 'doulist:' + ','.join(doulist_ids),
                    'note': e['comment']})

    path = os.path.join(BASE, 'lists_awards.json')
    data = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {}
    data[fest] = out
    json.dump(data, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    ys = [e['year'] for e in out if e['year']]
    print(f'{fest}: {len(uniq)} films from doulist {doulist_ids}; '
          f'{len(entries) - len(uniq)} duplicates dropped; years {min(ys)}-{max(ys)}')


if __name__ == '__main__':
    sys.exit(main())
