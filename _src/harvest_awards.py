#!/usr/bin/env python3
"""Harvest festival top-prize winners from Douban's official awards pages.

Caches raw HTML under _src/awards_cache/ so re-runs are resumable and cheap.
Output: _src/lists_awards.json
  {festival: [{edition, year, sid, title, category}, ...]}
Scope per festival (documented for the report):
  cannes: categories named 金棕榈 (Palme d'Or era, 1955+)
  venice: categories named 金狮 / 最佳影片 / 最佳电影
  oscar : categories named 最佳影片 / 最佳作品奖 (Best Picture, Production)
          (excludes 1929's discontinued '杰出艺术作品奖 Unique and Artistic')
"""
import json
import os
import re
import sys
import time

import requests

BASE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(BASE, 'awards_cache')
os.makedirs(CACHE, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) '
                    'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'}

EDITIONS = {'cannes': range(1, 80), 'venice': range(1, 84), 'oscar': range(1, 99)}


def is_short(cat):
    return any(k in cat for k in ('短片', 'Short Film', 'court', 'Court'))


def is_top_prize(fest, cat):
    """Award pages order categories by prestige; take the first match per edition."""
    if is_short(cat):
        return False
    if fest == 'cannes':
        return '金棕榈' in cat
    if fest == 'venice':
        low = cat.lower()
        if '金狮' in cat:
            return True
        if '最佳影片' in cat:
            return True
        if ('最佳电影' in cat or '最佳剧情片' in cat) and \
                not any(k in low for k in ('international', 'technical', '技术')):
            return True
        return False
    if fest == 'oscar':
        return '最佳影片' in cat or '最佳作品奖' in cat
    return False


def fetch(fest, ed, cached_only=False):
    path = os.path.join(CACHE, f'{fest}_{ed}.html')
    if os.path.exists(path) and os.path.getsize(path) > 20000:
        return open(path, encoding='utf-8').read()
    if cached_only:
        return None
    url = f'https://movie.douban.com/awards/{fest}/{ed}/nominees/'
    for rnd in range(6):
        try:
            r = requests.get(url, headers=UA, timeout=25, allow_redirects=True)
            if r.status_code == 404:
                return None
            if 'sec.douban.com' in r.url or r.status_code == 403:
                print(f'BLOCKED at {fest}/{ed}; cooling down 240s (round {rnd + 1}/6)', flush=True)
                time.sleep(240)
                continue
            if r.status_code == 200 and len(r.text) > 20000:
                open(path, 'w', encoding='utf-8').write(r.text)
                return r.text
        except Exception:
            pass
        time.sleep(6)
    return 'FAIL'


def page_year(html):
    m = re.search(r'\((\d{4})\)', re.search(r'<title>(.*?)</title>', html, re.S).group(1))
    return int(m.group(1)) if m else None


def parse(html):
    """Yield (category, [(sid, title), ...]) for winner entries per category block."""
    hdrs = list(re.finditer(r'<h([34])[^>]*>(.*?)</h\1>', html, re.S))
    for k, m in enumerate(hdrs):
        start = m.end()
        end = hdrs[k + 1].start() if k + 1 < len(hdrs) else len(html)
        cat = re.sub(r'<[^>]+>', '', m.group(2)).strip()
        wins = []
        for li in re.split(r'<li>', html[start:end])[1:]:
            if 'class="won"' not in li:
                continue
            sm = re.search(r'subject/(\d+)', li)
            tm = re.search(r'subject/\d+/?[^>]*>\s*([^<]+?)\s*</a>', li)
            if sm:
                wins.append((sm.group(1), re.sub(r'\s+', ' ', tm.group(1)) if tm else ''))
        yield cat, wins


def main():
    cached_only = '--cached-only' in sys.argv
    out = {f: [] for f in EDITIONS}
    for fest, eds in EDITIONS.items():
        fails = []
        for ed in eds:
            html = fetch(fest, ed, cached_only=cached_only)
            if html == 'FAIL':
                fails.append(ed)
                print(f'{fest}/{ed} FAIL', flush=True)
                continue
            if html is None:
                continue
            year = page_year(html)
            for cat, wins in parse(html):
                if not wins or not is_top_prize(fest, cat):
                    continue
                for sid, title in wins:
                    out[fest].append({'edition': ed, 'year': year, 'sid': sid,
                                      'title': title, 'category': cat})
                break
            if not cached_only:
                time.sleep(2.5)
        sids = {x['sid'] for x in out[fest]}
        print(f'{fest}: {len(out[fest])} entries, {len(sids)} unique sids, fails={fails}', flush=True)
    path = os.path.join(BASE, 'lists_awards.json')
    json.dump(out, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('wrote', path, flush=True)


if __name__ == '__main__':
    sys.exit(main())
