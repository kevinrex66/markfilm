#!/usr/bin/env python3
"""Slow, resumable resolution of the official S&S / Letterboxd lists to Douban sids.

Douban's mobile search blocks bursts (~40-100 requests), so this runs in small batches
with long pauses and stops immediately on a block. State is checkpointed, so any later
run resumes where this one stopped.

State:  _src/official_resolved.json  {sight_sound: {rank: {sid,title,year,conf,attempts}}, ...}
Caches: _src/msearch_cache.json (search results), _src/subject_cache/<sid>.json (details)
"""
import importlib.util
import json
import os
import re
import sys
import time

import requests

BASE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('rd', os.path.join(BASE, 'resolve_douban.py'))
rd = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rd)

STATE_PATH = os.path.join(BASE, 'official_resolved.json')
CACHE_PATH = os.path.join(BASE, 'msearch_cache.json')
BATCH = 35
PAUSE = 300
BLOCK_PAUSE = 600
BLOCK_PAUSE_MAX = 1800
MAX_ROUNDS = 40
MAX_ATTEMPTS = 2


def ekey(rank, title):
    return f'{rank}|{title}'


class Blocked(Exception):
    pass


cache = rd.load_json(CACHE_PATH, {})
dirty = 0


def save_cache(force=False):
    global dirty
    if force or dirty:
        rd.save_json(CACHE_PATH, cache)
        dirty = 0


def query(title):
    global dirty
    key = rd.norm(title)
    if key in cache:
        return cache[key]
    for attempt in range(2):
        try:
            r = requests.get('https://m.douban.com/rexxar/api/v2/search/movie',
                             params={'q': title, 'start': 0, 'count': 10, 'for_mobile': 1},
                             headers=rd.UA_MOBILE, timeout=20)
        except Exception:
            time.sleep(4)
            continue
        body = r.text or ''
        if (r.status_code in (403, 429) or 'need_login' in body
                or 'sec.douban.com' in r.url):
            raise Blocked()
        if r.status_code == 200:
            items = []
            for it in r.json().get('items', []):
                t = it.get('target') or {}
                if t.get('id'):
                    items.append({'id': str(t['id']), 'title': t.get('title') or '',
                                  'year': t.get('year'),
                                  'votes': (t.get('rating') or {}).get('count') or 0})
            cache[key] = items
            dirty += 1
            return items
    return []


def pick(title, year, items):
    if not items:
        return None, 'none', 0
    nt = rd.norm(title)

    def votes(c):
        return c.get('votes') or 0

    if year:
        close = [c for c in items if c.get('year')
                 and re.match(r'\d{4}', str(c['year']))
                 and abs(int(str(c['year'])[:4]) - year) <= 1]
        if close:
            best = max(close, key=lambda c: (rd.norm(c['title']) == nt, votes(c)))
            return best['id'], 'high', votes(best)
        best = max(items, key=votes)
        return best['id'], ('mid' if votes(best) >= 2000 else 'low'), votes(best)
    best = max(items, key=lambda c: (rd.norm(c['title']) == nt, votes(c)))
    return best['id'], ('high' if votes(best) >= 10000 else 'mid'), votes(best)


def build_entries():
    ss = rd.load_json(os.path.join(BASE, 'lists_ss2022_full.json'), [])
    lb = rd.load_json(os.path.join(BASE, 'lists_letterboxd.json'), [])
    entries = []
    for x in ss:
        if x['rank'] <= 100:
            m = re.search(r'\((\d{4})\)\s*$', x['title'])
            entries.append(('sight_sound', x['rank'],
                            re.sub(r'\s*\(\d{4}\)\s*$', '', x['title']),
                            int(m.group(1)) if m else None))
    for x in lb:
        entries.append(('letterboxd', x['rank'], x['title'], None))
    return entries


def main():
    state = rd.load_json(STATE_PATH, {})
    lib = rd.build_library_index()
    lib_by_sid = {m['sid']: m['rec'] for m in lib}
    enr = rd.Enrich()
    entries = build_entries()
    total = len(entries)
    print(f'total {total} entries', flush=True)

    zero_rounds = 0
    for rnd in range(1, MAX_ROUNDS + 1):
        pending = []
        for name, rank, title, year in entries:
            rec = state.get(name, {}).get(ekey(rank, title))
            if rec and rec.get('sid'):
                continue
            if rec and rec.get('attempts', 0) >= MAX_ATTEMPTS:
                continue
            pending.append((name, rank, title, year))
        if not pending:
            break
        batch, blocked = 0, False
        for name, rank, title, year in pending:
            if batch >= BATCH:
                break
            try:
                items = query(title)
            except Blocked:
                blocked = True
                print('BLOCKED; pause', BLOCK_PAUSE, flush=True)
                break
            sid, conf, votes = pick(title, year, items)
            if sid and sid not in lib_by_sid:
                enr.get(sid)
            rec = state.setdefault(name, {}).setdefault(ekey(rank, title), {})
            rec.update({'sid': sid, 'title': title, 'year': year, 'conf': conf,
                        'votes': votes, 'attempts': rec.get('attempts', 0) + 1})
            batch += 1
            if batch % 10 == 0:
                rd.save_json(STATE_PATH, state)
                save_cache()
            time.sleep(0.8)
        rd.save_json(STATE_PATH, state)
        save_cache(force=True)
        resolved = sum(1 for n, r, t, _ in entries
                       if (state.get(n, {}).get(ekey(r, t)) or {}).get('sid'))
        print(f'round {rnd}: batch={batch} resolved={resolved}/{total} blocked={blocked}',
              flush=True)
        if resolved >= total:
            break
        if blocked and batch == 0:
            zero_rounds += 1
        else:
            zero_rounds = 0
        wait = PAUSE
        if blocked:
            wait = min(BLOCK_PAUSE * (2 ** zero_rounds), BLOCK_PAUSE_MAX) if zero_rounds else BLOCK_PAUSE
        time.sleep(wait)

    resolved = sum(1 for n, r, _, _ in entries
                   if (state.get(n, {}).get(str(r)) or {}).get('sid'))
    failed = [(n, r, t) for n, r, t, _ in entries
              if not (state.get(n, {}).get(ekey(r, t)) or {}).get('sid')]
    print(f'done: resolved {resolved}/{total}; unresolved {len(failed)}', flush=True)
    for row in failed[:50]:
        print('  MISS', row, flush=True)


if __name__ == '__main__':
    sys.exit(main())
