#!/usr/bin/env python3
"""Exact official resolution for Sight & Sound 2022 and Letterboxd Top 500.

The mirror-based first pass (lists_mirror.json) gave membership but approximate ranks
for Letterboxd and missed a few entries. Now that the Douban mobile search is reachable,
resolve the authoritative lists directly (EN title + year where known) to get exact ranks
and full membership.

Output: _src/lists_official.json
  {sight_sound: [{rank, sid, title, year, confidence, note}], letterboxd: [...]}
"""
import importlib.util
import json
import os
import random
import re
import sys
import time

BASE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('rd', os.path.join(BASE, 'resolve_douban.py'))
rd = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rd)


def main():
    ss = json.load(open(os.path.join(BASE, 'lists_ss2022_full.json'), encoding='utf-8'))
    lb = json.load(open(os.path.join(BASE, 'lists_letterboxd.json'), encoding='utf-8'))
    lib = rd.build_library_index()
    lib_by_sid = {m['sid']: m['rec'] for m in lib}
    search, wiki, enr = rd.Search(), rd.Wiki(), rd.Enrich()

    jobs = {'sight_sound': [], 'letterboxd': []}
    for x in ss:
        if x['rank'] <= 100:
            m = re.search(r'\((\d{4})\)\s*$', x['title'])
            jobs['sight_sound'].append({
                'rank': x['rank'], 'title': re.sub(r'\s*\(\d{4}\)\s*$', '', x['title']),
                'year': int(m.group(1)) if m else None, 'sid': None,
                'confidence': '', 'note': ''})
    for x in lb:
        jobs['letterboxd'].append({'rank': x['rank'], 'title': x['title'],
                                   'year': None, 'sid': None, 'confidence': '', 'note': ''})

    total = sum(len(v) for v in jobs.values())
    done = 0
    for name, items in jobs.items():
        for it in items:
            done += 1
            sid = rd.match_library(lib, it['title'], it['year'])
            if sid:
                it.update(sid=sid, confidence='high', note='library')
            else:
                sid, conf, votes = search.pick(it['title'], it['year'])
                if sid:
                    it.update(sid=sid, confidence=conf, note=f'search; votes={votes}')
                else:
                    wd = wiki.resolve(it['title'], it['year'])
                    if wd:
                        sid2, conf2, votes2 = search.pick(wd['zh'], wd['year'] or it['year'])
                        if sid2:
                            it.update(sid=sid2, confidence=conf2,
                                      note=f"zh={wd['zh']}; qid={wd['qid']}; votes={votes2}")
            if it['sid'] and str(it['sid']) not in lib_by_sid:
                enr.get(str(it['sid']))
            if done % 40 == 0:
                got = sum(1 for v in jobs.values() for i in v if i['sid'])
                print(f'{done}/{total} resolved={got}', flush=True)
            time.sleep(random.uniform(0.6, 1.0))
        search.flush()
        wiki.flush()
    search.flush()
    wiki.flush()

    json.dump(jobs, open(os.path.join(BASE, 'lists_official.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    for name, items in jobs.items():
        got = [i for i in items if i['sid']]
        review = [(i['rank'], i['title'], i['confidence']) for i in got if i['confidence'] != 'high']
        print(f'{name}: {len(got)}/{len(items)} resolved; mid/low={len(review)}', flush=True)
        for row in review[:40]:
            print('   ', row, flush=True)


if __name__ == '__main__':
    sys.exit(main())
