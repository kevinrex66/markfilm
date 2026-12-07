#!/usr/bin/env python3
"""Match official Sight & Sound / Letterboxd lists to the Douban mirror by Chinese titles.

Uses Wikidata (en search -> zh label + film year) to bridge English titles to the
Chinese titles used by the Douban mirror doulists. Produces an exact rank -> sid map
for matched entries and lists the official entries the mirror is missing.

Output: _src/official_matches.json
  {sight_sound: [{rank,title,year,wd_zh,matched_sid,mirror_rank,conf}], letterboxd: [...]}
Caches: _src/wikidata_cache.json (shared with resolve_douban.py)
"""
import difflib
import json
import os
import re
import sys
import time
import unicodedata

import requests

BASE = os.path.dirname(os.path.abspath(__file__))
WD_CACHE = os.path.join(BASE, 'wikidata_cache.json')
UA = {'User-Agent': 'tspdt-watchlist/1.0 (personal project)'}
FILM_QID = 'Q11424'


def norm(s):
    s = unicodedata.normalize('NFKD', s or '')
    s = s.lower().replace('&', 'and')
    s = re.sub(r"['\u2019\u2018`]", '', s)
    s = re.sub(r'[^0-9a-z\u4e00-\u9fff]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


class WD:
    def __init__(self):
        self.cache = json.load(open(WD_CACHE, encoding='utf-8')) if os.path.exists(WD_CACHE) else {}

    def _get(self, params, retries=4):
        for i in range(retries):
            try:
                r = requests.get('https://www.wikidata.org/w/api.php', params=params,
                                 headers=UA, timeout=25)
                if r.status_code == 200:
                    return r.json()
            except Exception:
                pass
            time.sleep(3 * (i + 1))
        return None

    def search(self, title):
        key = 'search:' + norm(title)
        if key in self.cache:
            return self.cache[key]
        d = self._get({'action': 'wbsearchentities', 'search': title, 'language': 'en',
                       'uselang': 'en', 'type': 'item', 'limit': 10, 'format': 'json'})
        ids = [x['id'] for x in (d or {}).get('search', [])]
        self.cache[key] = ids
        return ids

    def entities(self, qids):
        todo = [q for q in qids if q not in self.cache]
        for i in range(0, len(todo), 50):
            chunk = todo[i:i + 50]
            d = self._get({'action': 'wbgetentities', 'ids': '|'.join(chunk),
                           'props': 'labels|claims|sitelinks',
                           'languages': 'zh|zh-hans|zh-cn|zh-tw|en', 'format': 'json'})
            for qid, ent in ((d or {}).get('entities', {}) or {}).items():
                labels = {k: v['value'] for k, v in (ent.get('labels') or {}).items()}
                types = [c.get('mainsnak', {}).get('datavalue', {}).get('value', {}).get('id')
                         for c in (ent.get('claims', {}).get('P31') or [])]
                years = []
                for c in (ent.get('claims', {}).get('P577') or []):
                    t = c.get('mainsnak', {}).get('datavalue', {}).get('value', {}).get('time')
                    m = re.match(r'[+-](\d{4})', t or '')
                    if m:
                        years.append(int(m.group(1)))
                self.cache[qid] = {'qid': qid, 'labels': labels, 'is_film': FILM_QID in types,
                                   'year': min(years) if years else None,
                                   'sitelinks': len(ent.get('sitelinks') or {})}
            time.sleep(0.3)

    def zh_film(self, title, year):
        qids = self.search(title)
        self.entities(qids)
        best = None
        for qid in qids:
            e = self.cache.get(qid)
            if not e or not e.get('is_film'):
                continue
            zh = e['labels'].get('zh') or e['labels'].get('zh-hans') \
                or e['labels'].get('zh-cn') or e['labels'].get('zh-tw')
            if not zh:
                continue
            y_ok = bool(year and e['year'] and abs(e['year'] - year) <= 1)
            score = (2 if y_ok else 0) * 100 + e['sitelinks']
            if best is None or score > best[0]:
                best = (score, zh, e['year'], qid, y_ok)
        if not best:
            return None
        return {'zh': best[1], 'year': best[2], 'qid': best[3], 'year_ok': bool(best[4] or not year)}

    def flush(self):
        json.dump(self.cache, open(WD_CACHE, 'w', encoding='utf-8'), ensure_ascii=False)


def build_mirror_index():
    m = json.load(open(os.path.join(BASE, 'lists_mirror.json'), encoding='utf-8'))
    idx = {}
    for name in ('sight_sound', 'letterboxd'):
        rows = []
        for e in m.get(name, []):
            y = e.get('year')
            rows.append({'sid': e['sid'], 'title': e['title'], 'ntitle': norm(e['title']),
                         'year': int(y) if str(y).isdigit() else None, 'rank': e['rank']})
        idx[name] = rows
    return idx


def match(idx_rows, zh, year):
    nt = norm(zh)
    exact = [r for r in idx_rows if r['ntitle'] == nt]
    if year:
        near = [r for r in exact if r['year'] and abs(r['year'] - year) <= 1]
        if near:
            return near[0], 'exact+year'
    if len(exact) == 1:
        return exact[0], 'exact'
    if exact:
        return exact[0], 'exact-ambiguous'
    best, score = None, 0.0
    for r in idx_rows:
        if year and r['year'] and abs(r['year'] - year) > 2:
            continue
        s = difflib.SequenceMatcher(None, nt, r['ntitle']).ratio()
        if s > score:
            best, score = r, s
    if best and score >= 0.86:
        return best, f'fuzzy {score:.2f}'
    return None, 'none'


def main():
    ss = json.load(open(os.path.join(BASE, 'lists_ss2022_full.json'), encoding='utf-8'))
    lb = json.load(open(os.path.join(BASE, 'lists_letterboxd.json'), encoding='utf-8'))
    idx = build_mirror_index()
    wd = WD()
    out = {'sight_sound': [], 'letterboxd': []}

    def run(name, rows):
        for i, (rank, title, year) in enumerate(rows, 1):
            w = wd.zh_film(title, year)
            rec = {'rank': rank, 'title': title, 'year': year, 'wd_zh': None,
                   'qid': None, 'matched_sid': None, 'mirror_rank': None, 'conf': 'none'}
            if w:
                rec.update(wd_zh=w['zh'], qid=w['qid'])
                hit, conf = match(idx[name], w['zh'], w['year'] or year)
                rec['conf'] = conf
                if hit:
                    rec.update(matched_sid=hit['sid'], mirror_rank=hit['rank'])
            out[name].append(rec)
            if i % 50 == 0:
                got = sum(1 for r in out[name] if r['matched_sid'])
                print(f'{name} {i}/{len(rows)} matched={got}', flush=True)
            time.sleep(0.12)
        wd.flush()
        got = sum(1 for r in out[name] if r['matched_sid'])
        miss = [r for r in out[name] if not r['matched_sid']]
        print(f'{name}: matched {got}/{len(rows)}; missing {len(miss)}', flush=True)
        for r in miss:
            print('   MISS', r['rank'], r['title'], '| wd_zh=', r['wd_zh'], '|', r['conf'], flush=True)

    run('sight_sound', [(x['rank'], re.sub(r'\s*\(\d{4}\)\s*$', '', x['title']),
                         int(re.search(r'\((\d{4})\)\s*$', x['title']).group(1)))
                        for x in ss if x['rank'] <= 100])
    run('letterboxd', [(x['rank'], x['title'], None) for x in lb])

    json.dump(out, open(os.path.join(BASE, 'official_matches.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print('wrote official_matches.json')


if __name__ == '__main__':
    sys.exit(main())
