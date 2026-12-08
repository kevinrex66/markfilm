#!/usr/bin/env python3
"""Build the multi-catalog library: TSPDT 1000 + 5 curated lists.

静态构建只产出数据（movies / catalogs / hiddenSids）；台账与注记由页面
对「当前片单成员」运行时生成，见 `docs/DESIGN.md` §4.4。
"""
import json
import os
import re

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)

LISTS = [
    ('palme', 'palme-dor', '戛纳金棕榈', '奖项', '金棕榈', '1949–2026',
     '戛纳电影节最高奖“金棕榈”历届获奖影片（1949–2026，含并列）。'),
    ('oscar', 'oscar-best-picture', '奥斯卡最佳影片', '奖项', '奥斯卡最佳影片', '1929–2025',
     '奥斯卡金像奖最佳影片历届得主（1929–2025；含 1929 年《日出》）。'),
    ('venice', 'venice-golden-lion', '威尼斯金狮', '奖项', '威尼斯金狮', '1949–2025',
     '威尼斯电影节最高奖“金狮奖”历届获奖影片（1949–2025）。'),
    ('sight_sound', 'sight-sound-2022', 'Sight & Sound 2022', '正典', '视与听 2022', '影评人百佳',
     '《视与听》2022 年影评人投票影史百佳。'),
    ('letterboxd', 'letterboxd-500', 'Letterboxd Top 500', '观众', 'Letterboxd Top 500', '2026 年 8 月版',
     'Letterboxd 官方 Top 500。'),
]


def split_list(s):
    return [x.strip() for x in re.split(r'\s*/\s*', s or '') if x.strip()]


def to_int(v):
    if v is None:
        return None
    m = re.match(r'(\d+)', str(v))
    return int(m.group(1)) if m else None


def rank_of(m):
    r = m.get('rank')
    if r is None:
        r = m.get('comment')
    return to_int(r)


def normalize(m):
    rating = m.get('rating')
    if isinstance(rating, str):
        rating = float(rating) if rating.strip() else None
    votes = m.get('votes')
    if isinstance(votes, str):
        votes = int(re.sub(r'\D', '', votes) or 0)
    return {
        'sid': str(m['sid']),
        'rank': rank_of(m) or 0,
        'title': m.get('title') or '',
        'year': to_int(m.get('year')),
        'rating': rating,
        'votes': votes or 0,
        'director': m.get('director') or '',
        'cast': m.get('cast') or '',
        'genres': split_list(m.get('genres')),
        'countries': split_list(m.get('country')),
        'local': f'posters/{m["sid"]}.webp',
        'url': f'https://movie.douban.com/subject/{m["sid"]}/',
    }


def load_library_movies():
    raw = json.load(open(os.path.join(BASE, 'doulist_raw.json'), encoding='utf-8'))
    extra, hidden = [], set()
    for name in ('extra6.json', 'extra_watched.json'):
        path = os.path.join(BASE, name)
        if os.path.exists(path):
            items = json.load(open(path, encoding='utf-8'))
            extra.extend(items)
            hidden.update(str(m['sid']) for m in items)
    movies = {}
    for m in raw:
        movies[str(m['sid'])] = normalize(m)
    for m in extra:
        if str(m['sid']) not in movies:
            movies[str(m['sid'])] = normalize(m)
    return movies, hidden


def add_list_movies(movies, keep):
    path = os.path.join(BASE, 'lists_movies.json')
    if not os.path.exists(path):
        return 0
    added = 0
    for rec in json.load(open(path, encoding='utf-8')).values():
        sid = str(rec['sid'])
        if sid in movies or sid not in keep:
            continue
        movies[sid] = {
            'sid': sid, 'rank': 0, 'title': rec.get('title') or '',
            'year': to_int(rec.get('year')),
            'rating': rec.get('rating'),
            'votes': rec.get('votes') or 0,
            'director': rec.get('director') or '',
            'cast': rec.get('cast') or '',
            'genres': rec.get('genres') or [],
            'countries': rec.get('countries') or [],
            'local': f'posters/{sid}.webp',
            'url': f'https://movie.douban.com/subject/{sid}/',
        }
        added += 1
    return added


def build_catalogs(movies):
    resolved = json.load(open(os.path.join(BASE, 'lists_resolved.json'), encoding='utf-8'))
    tsids = [m['sid'] for m in sorted(movies.values(), key=lambda x: (x['rank'] or 10**9, x['year'] or 0))
             if m['rank']]
    catalogs = [{
        'slug': 'tspdt-1000', 'title': 'TSPDT 1000', 'subtitle': '2025 年 1 月版',
        'group': '正典', 'hero': 'TSPDT',
        'desc': 'TSPDT 1000 Greatest Films（2025 年 1 月版）完整片库。',
        'ranked': True, 'sids': tsids,
    }]
    for key, slug, title, group, hero, subtitle, desc in LISTS:
        sids, ranks, seen = [], {}, set()
        for e in resolved.get(key, []):
            sid = str(e.get('sid') or '')
            if not sid or sid in seen or sid not in movies:
                continue
            seen.add(sid)
            sids.append(sid)
            ranks[sid] = len(sids)
        catalogs.append({
            'slug': slug, 'title': title, 'subtitle': subtitle, 'group': group,
            'hero': hero, 'desc': desc,
            'ranked': True, 'sids': sids, 'ranks': ranks,
        })
    return catalogs


def main():
    movies, hidden = load_library_movies()
    tspdt_count = len(movies)
    resolved_all = json.load(open(os.path.join(BASE, 'lists_resolved.json'), encoding='utf-8'))
    keep = {str(e['sid']) for items in resolved_all.values() for e in items if e.get('sid')}
    master_extra_path = os.path.join(BASE, 'master_extra_sids.json')
    if os.path.exists(master_extra_path):
        master_extra = json.load(open(master_extra_path, encoding='utf-8'))
        keep |= {str(s) for s in master_extra.get('sids', [])}
    added = add_list_movies(movies, keep)
    all_movies = sorted(movies.values(), key=lambda x: (x['rank'] or 10**9, x['year'] or 0))
    n = len(all_movies)

    catalogs = build_catalogs({str(m['sid']): m for m in all_movies})
    catalog = catalogs[0]

    payload = {
        'movies': all_movies,
        'catalog': catalog,
        'catalogs': catalogs,
        'hiddenSids': sorted(hidden),
    }
    data_json = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')

    tpl = open(os.path.join(BASE, 'template.html'), encoding='utf-8').read()
    out = tpl.replace('__DATA__', data_json)
    open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(out)
    json.dump(all_movies, open(os.path.join(ROOT, 'movies.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)

    print(f'built {n} movies ({tspdt_count} TSPDT + {added} non-TSPDT); '
          f'{len(catalogs)} catalogs: ' +
          ', '.join(f'{c["slug"]}={len(c["sids"])}' for c in catalogs) +
          f'; index.html {len(out)} bytes; movies.json {n}')


if __name__ == '__main__':
    main()
