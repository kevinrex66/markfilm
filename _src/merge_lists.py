#!/usr/bin/env python3
"""Merge exact official resolution (lists_official.json) over the mirror-based pass.

- sight_sound / letterboxd: official sid wins; mirror entry fills any rank official could not resolve
- palme / oscar / venice: unchanged from lists_resolved.json
Rewrites lists_resolved.json / lists_movies.json / lists_report.json and reports new sids.
"""
import importlib.util
import json
import os
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('rd', os.path.join(BASE, 'resolve_douban.py'))
rd = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rd)


def main():
    resolved = rd.load_json(os.path.join(BASE, 'lists_resolved.json'), {})
    official = rd.load_json(os.path.join(BASE, 'lists_official.json'), {})
    lib = rd.build_library_index()
    lib_by_sid = {m['sid']: m['rec'] for m in lib}
    enr = rd.Enrich()

    for name in ('sight_sound', 'letterboxd'):
        if not official.get(name):
            continue
        mirror = {e['rank']: e for e in resolved.get(name, [])}
        out, fallback = [], 0
        for o in sorted(official[name], key=lambda e: e['rank']):
            e = {'list': name, 'rank': o['rank'], 'title': o['title'], 'year': o['year'],
                 'sid': o['sid'], 'source': 'official', 'confidence': o['confidence'] or '',
                 'note': o['note'] or ''}
            if not e['sid'] and mirror.get(o['rank']):
                m = mirror[o['rank']]
                e.update(sid=m['sid'], source='mirror-fallback', confidence='mid',
                         title=m['title'], year=m['year'],
                         note='mirror fallback; official search failed')
                fallback += 1
            out.append(e)
        resolved[name] = out
        print(f'{name}: {len(out)} entries; mirror fallback {fallback}; '
              f'unresolved {sum(1 for e in out if not e["sid"])}', flush=True)

    rd.save_json(os.path.join(BASE, 'lists_resolved.json'), resolved)

    sids = {str(e['sid']) for items in resolved.values() for e in items if e['sid']}
    movies = {}
    for sid in sids:
        if sid in lib_by_sid:
            movies[sid] = lib_by_sid[sid]
        else:
            rec = enr.get(sid)
            if rec:
                movies[sid] = rec
    rd.save_json(os.path.join(BASE, 'lists_movies.json'), movies)

    report = {}
    for name, items in resolved.items():
        report[name] = {
            'entries': len(items),
            'resolved': sum(1 for e in items if e['sid']),
            'unique_sids': len({str(e['sid']) for e in items if e['sid']}),
            'by_source': {},
            'review': [e for e in items if e['sid'] and e.get('confidence') != 'high'],
            'unresolved': [e for e in items if not e['sid']],
        }
        for e in items:
            report[name]['by_source'][e.get('source', '')] = \
                report[name]['by_source'].get(e.get('source', ''), 0) + 1
    report['_totals'] = {'unique_sids': len(movies),
                         'new_to_existing_library': len(set(movies) - set(lib_by_sid)),
                         'enrich_fails': enr.fails}
    rd.save_json(os.path.join(BASE, 'lists_report.json'), report)
    print(json.dumps({'totals': report['_totals']}, ensure_ascii=False), flush=True)
    for name in report:
        if name == '_totals':
            continue
        r = report[name]
        print(f"{name}: entries={r['entries']} resolved={r['resolved']} "
              f"unique={r['unique_sids']} review={len(r['review'])} "
              f"unresolved={len(r['unresolved'])}", flush=True)


if __name__ == '__main__':
    sys.exit(main())
