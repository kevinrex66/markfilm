#!/usr/bin/env python3
"""Merge official resolution results into the list data, then refresh movie records.

- sight_sound / letterboxd: official sid+rank wins; gaps at a rank fall back to the
  previously built mirror entry when available.
- Rebuilds _src/lists_movies.json from _src/subject_cache for non-library sids.
Run before build_library.py when the slow resolution finishes.
"""
import json
import os

BASE = os.path.dirname(os.path.abspath(__file__))
SUBJECT_CACHE = os.path.join(BASE, 'subject_cache')


def load(p, default):
    try:
        return json.load(open(p, encoding='utf-8'))
    except FileNotFoundError:
        return default


def save(p, o):
    json.dump(o, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


def main():
    official = load(os.path.join(BASE, 'official_resolved.json'), {})
    resolved = load(os.path.join(BASE, 'lists_resolved.json'), {})
    mirror = load(os.path.join(BASE, 'lists_mirror.json'), {})

    for name in ('sight_sound', 'letterboxd'):
        off = []
        for k, e in (official.get(name) or {}).items():
            if not e.get('sid'):
                continue
            try:
                rank = int(str(k).split('|')[0])
            except Exception:
                rank = e.get('rank')
            e = dict(e)
            e['rank'] = rank
            off.append(e)
        off.sort(key=lambda e: (e.get('rank') or 9999, e.get('title') or ''))
        seen, out = set(), []
        for e in off:
            sid = str(e['sid'])
            if sid in seen:
                continue
            seen.add(sid)
            out.append({'list': name, 'rank': e.get('rank'), 'title': e.get('title') or '',
                        'year': e.get('year'), 'sid': sid, 'source': 'official',
                        'confidence': e.get('conf') or 'high', 'note': e.get('note') or ''})
        # fill rank gaps from the previously built data
        if name == 'letterboxd':
            have_ranks = {e['rank'] for e in out}
            for m in mirror.get(name, []):
                if m.get('rank') in have_ranks:
                    continue
                sid = str(m['sid'])
                if sid in seen:
                    continue
                seen.add(sid)
                out.append({'list': name, 'rank': m['rank'], 'title': m['title'],
                            'year': m.get('year'), 'sid': sid, 'source': 'fallback',
                            'confidence': 'mid', 'note': 'rank gap filled from previous data'})
            out.sort(key=lambda e: (e['rank'] or 9999))
        resolved[name] = out
        print(f'{name}: {len(out)} entries, unique sids {len({e["sid"] for e in out})}', flush=True)

    save(os.path.join(BASE, 'lists_resolved.json'), resolved)

    # refresh movie records for every sid we now reference
    movies = load(os.path.join(BASE, 'lists_movies.json'), {})
    sids = {str(e['sid']) for items in resolved.values() for e in items if e.get('sid')}
    added = 0
    for sid in sids:
        path = os.path.join(SUBJECT_CACHE, f'{sid}.json')
        if os.path.exists(path):
            try:
                rec = json.load(open(path, encoding='utf-8'))
            except Exception:
                continue
            if sid not in movies:
                added += 1
            movies[sid] = rec
    save(os.path.join(BASE, 'lists_movies.json'), movies)
    print(f'movies: {len(movies)} records ({added} new from cache); referenced sids {len(sids)}')


if __name__ == '__main__':
    main()
