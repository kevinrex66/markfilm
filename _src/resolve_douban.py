#!/usr/bin/env python3
"""Resolve the five curated lists to Douban subject ids and enrich movie data.

Sources
  _src/lists_awards.json       cannes/oscar/venice winners from Douban award pages (sids known)
  _src/lists_ss2022_full.json  BFI Sight & Sound 2022 critics poll (use rank <= 100)
  _src/lists_letterboxd.json   Letterboxd official Top 500 (2026-11-23 snapshot)
  _src/doulist_raw.json + extra*.json  existing 990-film TSPDT library (reused sids)

Resolution per title:
  1. existing library by (english title, year)
  2. m.douban rexxar search/movie (no anti-bot on mobile; returns id/year/rating.count)
     - year-known titles: prefer candidates within +/-1 year, then rating count
     - year-unknown (Letterboxd): prefer highest rating count
  3. fallback: Wikidata en search -> zh label + film year -> rexxar search again

Caches (resumable): _src/msearch_cache.json, _src/wikidata_cache.json, _src/subject_cache/<sid>.json
Outputs: _src/lists_resolved.json, _src/lists_movies.json, _src/lists_report.json
"""
import json
import os
import random
import re
import sys
import time
import unicodedata

import requests

BASE = os.path.dirname(os.path.abspath(__file__))
MSEARCH_CACHE = os.path.join(BASE, 'msearch_cache.json')
WD_CACHE = os.path.join(BASE, 'wikidata_cache.json')
SUBJECT_CACHE = os.path.join(BASE, 'subject_cache')
os.makedirs(SUBJECT_CACHE, exist_ok=True)

UA_MOBILE = {'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) '
                           'AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
             'Referer': 'https://m.douban.com/'}
UA_WD = {'User-Agent': 'tspdt-watchlist/1.0 (personal project)'}
FILM_QID = 'Q11424'


def norm(s):
    s = unicodedata.normalize('NFKD', s or '')
    s = s.lower().replace('&', 'and')
    s = re.sub(r"['\u2019\u2018`]", '', s)
    s = re.sub(r'[^0-9a-z\u4e00-\u9fff]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def load_json(path, default):
    try:
        return json.load(open(path, encoding='utf-8'))
    except FileNotFoundError:
        return default


def save_json(path, obj):
    tmp = path + '.tmp'
    json.dump(obj, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def build_library_index():
    idx, seen = [], set()
    for name in ('doulist_raw.json', 'extra6.json', 'extra_watched.json'):
        path = os.path.join(BASE, name)
        if not os.path.exists(path):
            continue
        for m in json.load(open(path, encoding='utf-8')):
            sid = str(m['sid'])
            if sid in seen:
                continue
            seen.add(sid)
            y = re.match(r'\d{4}', str(m.get('year') or ''))
            idx.append({'sid': sid, 'ntitle': norm(m.get('title') or ''),
                        'year': int(y.group(0)) if y else None,
                        'rec': {
                            'sid': sid, 'title': m.get('title') or '',
                            'year': str(m.get('year') or ''),
                            'rating': m.get('rating'),
                            'votes': int(re.sub(r'\D', '', str(m.get('votes') or '0')) or 0),
                            'director': m.get('director') or '',
                            'cast': m.get('cast') or '',
                            'genres': [x.strip() for x in re.split(r'\s*/\s*', m.get('genres') or '') if x.strip()],
                            'countries': [x.strip() for x in re.split(r'\s*/\s*', m.get('country') or '') if x.strip()],
                            'poster': m.get('poster') or '',
                        }})
    return idx


def match_library(lib, title, year):
    nt = norm(title)
    if not nt:
        return None
    for m in lib:
        if nt not in m['ntitle']:
            continue
        if year is None or m['year'] is None or abs(m['year'] - year) <= 1:
            return m['sid']
    return None


class Search:
    """m.douban rexxar search/movie - anonymous, returns id/year/votes."""

    def __init__(self):
        self.cache = load_json(MSEARCH_CACHE, {})
        self.dirty = 0
        self.blocked_until = 0.0

    def query(self, title):
        key = norm(title)
        if key in self.cache:
            return self.cache[key]
        rounds = 0
        while rounds < 8:
            wait = self.blocked_until - time.time()
            if wait > 0:
                time.sleep(min(wait, 30))
                continue
            try:
                r = requests.get('https://m.douban.com/rexxar/api/v2/search/movie',
                                 params={'q': title, 'start': 0, 'count': 10, 'for_mobile': 1},
                                 headers=UA_MOBILE, timeout=20)
                body = r.text or ''
                if (r.status_code in (403, 429) or 'sec.douban.com' in r.url
                        or 'need_login' in body):
                    rounds += 1
                    self.blocked_until = time.time() + 90
                    print(f'SEARCH BLOCKED ({r.status_code}); cooldown 90s', flush=True)
                    continue
                if r.status_code == 200:
                    items = []
                    for it in r.json().get('items', []):
                        t = it.get('target') or {}
                        if not t.get('id'):
                            continue
                        items.append({'id': str(t['id']), 'title': t.get('title') or '',
                                      'year': t.get('year'),
                                      'votes': (t.get('rating') or {}).get('count') or 0})
                    self.cache[key] = items
                    self.dirty += 1
                    if self.dirty % 30 == 0:
                        save_json(MSEARCH_CACHE, self.cache)
                    return items
            except Exception:
                pass
            time.sleep(3)
        print(f'SEARCH GIVEUP: {title}', flush=True)
        return []

    def pick(self, title, year):
        cands = self.query(title)
        if not cands:
            return None, 'none', 0
        nt = norm(title)

        def votes(c):
            return c['votes'] or 0

        if year:
            close = [c for c in cands if c.get('year') and
                     re.match(r'\d{4}', str(c['year'])) and abs(int(re.match(r'\d{4}', str(c['year'])).group(0)) - year) <= 1]
            if close:
                best = max(close, key=lambda c: (norm(c['title']) == nt, votes(c)))
                return best['id'], 'high', votes(best)
            best = max(cands, key=votes)
            return best['id'], ('mid' if votes(best) >= 2000 else 'low'), votes(best)
        best = max(cands, key=lambda c: (norm(c['title']) == nt, votes(c)))
        return best['id'], ('high' if votes(best) >= 10000 else 'mid'), votes(best)

    def flush(self):
        save_json(MSEARCH_CACHE, self.cache)


class Wiki:
    def __init__(self):
        self.cache = load_json(WD_CACHE, {})

    def _get(self, params):
        for attempt in range(3):
            try:
                r = requests.get('https://www.wikidata.org/w/api.php', params=params,
                                 headers=UA_WD, timeout=20)
                if r.status_code == 200:
                    return r.json()
            except Exception:
                pass
            time.sleep(3 * (attempt + 1))
        return None

    def entity(self, qid):
        if qid in self.cache:
            return self.cache[qid]
        d = self._get({'action': 'wbgetentities', 'ids': qid,
                       'props': 'labels|claims|sitelinks',
                       'languages': 'zh|zh-hans|zh-cn|zh-tw|en', 'format': 'json'})
        ent = (d or {}).get('entities', {}).get(qid, {})
        if not ent:
            return None
        labels = {k: v['value'] for k, v in (ent.get('labels') or {}).items()}
        types = [c.get('mainsnak', {}).get('datavalue', {}).get('value', {}).get('id')
                 for c in (ent.get('claims', {}).get('P31') or [])]
        years = []
        for c in (ent.get('claims', {}).get('P577') or []):
            t = c.get('mainsnak', {}).get('datavalue', {}).get('value', {}).get('time')
            m = re.match(r'[+-](\d{4})', t or '')
            if m:
                years.append(int(m.group(1)))
        rec = {'qid': qid, 'labels': labels,
               'is_film': FILM_QID in types,
               'year': min(years) if years else None,
               'sitelinks': len(ent.get('sitelinks') or {})}
        self.cache[qid] = rec
        return rec

    def resolve(self, title, year):
        key = 'search:' + norm(title)
        if key in self.cache:
            ids = self.cache[key]
        else:
            d = self._get({'action': 'wbsearchentities', 'search': title,
                           'language': 'en', 'uselang': 'en', 'type': 'item',
                           'limit': 10, 'format': 'json'})
            ids = [x['id'] for x in (d or {}).get('search', [])]
            self.cache[key] = ids
        best = None
        for qid in ids:
            e = self.entity(qid)
            if not e or not e['is_film']:
                continue
            zh = e['labels'].get('zh') or e['labels'].get('zh-hans') \
                or e['labels'].get('zh-cn') or e['labels'].get('zh-tw')
            if not zh:
                continue
            y_ok = bool(year and e['year'] and abs(e['year'] - year) <= 1)
            score = (2 if y_ok else 0) * 10 + e['sitelinks']
            if best is None or score > best[0]:
                best = (score, zh, e['year'], qid, y_ok)
        if not best:
            return None
        return {'zh': best[1], 'year': best[2], 'qid': best[3],
                'year_ok': bool(best[4] or not year)}

    def flush(self):
        save_json(WD_CACHE, self.cache)


class Enrich:
    def __init__(self):
        self.fails = []

    def get(self, sid):
        path = os.path.join(SUBJECT_CACHE, f'{sid}.json')
        if os.path.exists(path):
            try:
                return json.load(open(path, encoding='utf-8'))
            except Exception:
                pass
        for attempt in range(4):
            try:
                r = requests.get(f'https://m.douban.com/rexxar/api/v2/subject/{sid}',
                                 params={'for_mobile': 1},
                                 headers=UA_MOBILE, timeout=20)
                if r.status_code == 200:
                    d = r.json()
                    rec = {
                        'sid': str(sid),
                        'title': ' '.join(x for x in (d.get('title'), d.get('original_title')) if x),
                        'year': d.get('year'),
                        'rating': (d.get('rating') or {}).get('value'),
                        'votes': (d.get('rating') or {}).get('count') or 0,
                        'director': ' / '.join(x.get('name', '') for x in (d.get('directors') or [])),
                        'cast': ' / '.join(x.get('name', '') for x in (d.get('actors') or [])[:6]),
                        'genres': d.get('genres') or [],
                        'countries': d.get('countries') or [],
                        'poster': ((d.get('pic') or {}).get('normal') or '')
                                  .replace('/s_ratio_poster/', '/m/'),
                    }
                    save_json(path, rec)
                    return rec
            except Exception:
                pass
            time.sleep(8 * (attempt + 1))
        self.fails.append(str(sid))
        return None


def resolve_one(it, lib, search, wiki):
    title, year = it['title'], it['year']
    sid = match_library(lib, title, year)
    if sid:
        it.update(sid=sid, source='library', confidence='high')
        return
    sid, conf, votes = search.pick(title, year)
    if sid and conf == 'high':
        it.update(sid=sid, source='search', confidence='high', note=f'votes={votes}')
        return
    wd = wiki.resolve(title, year)
    if wd:
        sid2, conf2, votes2 = search.pick(wd['zh'], wd['year'] or year)
        if sid2 and conf2 in ('high', 'mid'):
            conf = 'high' if (conf2 == 'high' and wd['year_ok']) else 'mid'
            it.update(sid=sid2, source='wikidata+zh', confidence=conf,
                      year=it['year'] or wd['year'],
                      note=f"zh={wd['zh']} qid={wd['qid']} votes={votes2}")
            return
    if sid:
        it.update(sid=sid, source='search', confidence=conf, note=f'votes={votes}')
    elif wd:
        it.update(note=f"zh={wd['zh']} qid={wd['qid']} (search zh failed)")


def main():
    awards = load_json(os.path.join(BASE, 'lists_awards.json'), {})
    ss = load_json(os.path.join(BASE, 'lists_ss2022_full.json'), [])
    lb = load_json(os.path.join(BASE, 'lists_letterboxd.json'), [])
    lib = build_library_index()
    lib_by_sid = {m['sid']: m['rec'] for m in lib}
    search, wiki, enr = Search(), Wiki(), Enrich()

    def entry(list_name, rank, title, year=None, sid=None):
        return {'list': list_name, 'rank': rank, 'title': title, 'year': year,
                'sid': sid, 'source': 'award' if sid else '',
                'confidence': 'high' if sid else '', 'note': ''}

    jobs = {'palme': [], 'oscar': [], 'venice': [], 'sight_sound': [], 'letterboxd': []}
    for x in awards.get('cannes', []):
        jobs['palme'].append(entry('palme', x['edition'], x['title'], x['year'], x['sid']))
    for x in awards.get('oscar', []):
        jobs['oscar'].append(entry('oscar', x['edition'], x['title'], x['year'], x['sid']))
    for x in awards.get('venice', []):
        jobs['venice'].append(entry('venice', x['edition'], x['title'], x['year'], x['sid']))
    mirror = load_json(os.path.join(BASE, 'lists_mirror.json'), {})
    if mirror.get('sight_sound'):
        for x in mirror['sight_sound']:
            y = int(x['year']) if str(x.get('year', '')).isdigit() else None
            e = entry('sight_sound', x['rank'], x['title'], y, x['sid'])
            e.update(source='mirror', note='mirror:163915799')
            jobs['sight_sound'].append(e)
    else:
        for x in ss:
            if x['rank'] <= 100:
                m = re.search(r'\((\d{4})\)\s*$', x['title'])
                jobs['sight_sound'].append(entry(
                    'sight_sound', x['rank'], re.sub(r'\s*\(\d{4}\)\s*$', '', x['title']),
                    int(m.group(1)) if m else None))
    if mirror.get('letterboxd'):
        for x in mirror['letterboxd']:
            y = int(x['year']) if str(x.get('year', '')).isdigit() else None
            e = entry('letterboxd', x['rank'], x['title'], y, x['sid'])
            e.update(source='mirror', confidence='mid',
                     note='mirror:163582467; rank approximate until search recovers')
            jobs['letterboxd'].append(e)
    else:
        for x in lb:
            jobs['letterboxd'].append(entry('letterboxd', x['rank'], x['title']))

    total = sum(len(v) for v in jobs.values())
    done = 0
    for name, items in jobs.items():
        for it in items:
            done += 1
            if not it['sid']:
                resolve_one(it, lib, search, wiki)
            if it['sid'] and str(it['sid']) not in lib_by_sid:
                enr.get(str(it['sid']))
            if done % 40 == 0:
                got = sum(1 for v in jobs.values() for i in v if i['sid'])
                print(f'{done}/{total} resolved={got}', flush=True)
            time.sleep(random.uniform(0.5, 0.9))
        search.flush()
        wiki.flush()
    search.flush()
    wiki.flush()

    save_json(os.path.join(BASE, 'lists_resolved.json'), jobs)
    sids = {str(it['sid']) for v in jobs.values() for it in v if it['sid']}
    movies = {}
    for sid in sids:
        if sid in lib_by_sid:
            movies[sid] = lib_by_sid[sid]
            continue
        rec = enr.get(sid)
        if rec:
            movies[sid] = rec
    save_json(os.path.join(BASE, 'lists_movies.json'), movies)

    lib_sids = {m['sid'] for m in lib}
    report = {}
    for name, items in jobs.items():
        report[name] = {
            'entries': len(items),
            'resolved': sum(1 for i in items if i['sid']),
            'unique_sids': len({str(i['sid']) for i in items if i['sid']}),
            'by_source': {s: sum(1 for i in items if i['source'] == s)
                          for s in ('award', 'library', 'search', 'wikidata+zh', 'mirror')},
            'unresolved': [{'rank': i['rank'], 'title': i['title'], 'year': i['year']}
                           for i in items if not i['sid']],
            'review': [{'rank': i['rank'], 'title': i['title'], 'year': i['year'],
                        'sid': i['sid'], 'conf': i['confidence'], 'note': i['note']}
                       for i in items if i['sid'] and i['confidence'] != 'high'],
        }
    report['_totals'] = {
        'unique_sids': len(movies),
        'new_to_existing_library': len(set(movies) - lib_sids),
        'enrich_fails': enr.fails,
    }
    save_json(os.path.join(BASE, 'lists_report.json'), report)
    summary = {k: {kk: vv for kk, vv in v.items() if kk not in ('unresolved', 'review')}
               for k, v in report.items()}
    print(json.dumps(summary, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    sys.exit(main())
