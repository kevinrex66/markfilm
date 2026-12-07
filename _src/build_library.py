#!/usr/bin/env python3
"""Build the multi-catalog library: TSPDT 1000 + 5 curated lists."""
import html
import json
import os
import re
from collections import Counter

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
        'count': len(tsids), 'sids': tsids,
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
            'hero': hero, 'desc': desc, 'count': len(sids),
            'sids': sids, 'ranks': ranks,
        })
    return catalogs


def main():
    movies, hidden = load_library_movies()
    tspdt_count = len(movies)
    resolved_all = json.load(open(os.path.join(BASE, 'lists_resolved.json'), encoding='utf-8'))
    keep = {str(e['sid']) for items in resolved_all.values() for e in items if e.get('sid')}
    added = add_list_movies(movies, keep)
    all_movies = sorted(movies.values(), key=lambda x: (x['rank'] or 10**9, x['year'] or 0))
    n = len(all_movies)
    tspdt_movies = [m for m in all_movies if m['rank']]

    rated = [m for m in tspdt_movies if m['rating']]
    avg = round(sum(m['rating'] for m in rated) / len(rated), 2) if rated else 0
    years = [m['year'] for m in tspdt_movies if m['year']]
    y0, y1 = min(years), max(years)

    genre_c = Counter(g for m in tspdt_movies for g in set(m['genres']))
    country_c = Counter(c for m in tspdt_movies for c in set(m['countries']))
    director_c = Counter(d for m in tspdt_movies for d in set(split_list(m['director'])))
    decade_c = Counter(m['year'] // 10 * 10 for m in tspdt_movies if m['year'])

    def ranked(counter, limit=None):
        items = sorted(counter.items(), key=lambda kv: (-kv[1], kv[0]))
        return items if limit is None else items[:limit]

    dirs_n = len(director_c)
    single_dir = sum(1 for _, c in director_c.items() if c == 1)
    d1, d2, d3 = ranked(director_c, 3)
    g1, g2, g3 = ranked(genre_c, 3)
    c1, c2, c3 = ranked(country_c, 3)
    peak_dec, peak_dec_n = ranked(decade_c, 1)[0]
    mid = sum(decade_c.get(d, 0) for d in (1950, 1960, 1970))
    top100 = [m for m in rated if m['rank'] and m['rank'] <= 100]
    tail = [m for m in rated if m['rank'] > 500]
    top100_avg = round(sum(m['rating'] for m in top100) / len(top100), 2) if top100 else 0
    tail_avg = round(sum(m['rating'] for m in tail) / len(tail), 2) if tail else 0
    best = sorted([m for m in rated if m['votes'] >= 2000] or rated,
                  key=lambda m: (-m['rating'], -(m['votes'] or 0)))[:3]

    def pct(a, b):
        return round(a * 100 / b) if b else 0

    nt = tspdt_count
    insights = [
        ('类型格局',
         f'<b>剧情 {genre_c[g1[0]]} 部（{pct(genre_c[g1[0]], nt)}%）</b>，其次是爱情 {genre_c[g2[0]]} 部、'
         f'喜剧 {genre_c[g3[0]]} 部。黑色电影、西部、歌舞等类型各自保留一条支线，共 {len(genre_c)} 类标签。'),
        ('年代剖面',
         f'<b>{peak_dec}s 最多，{peak_dec_n} 部</b>；1950–70 年代合计 {mid} 部，占 {pct(mid, nt)}%。'
         f'库中最早 {y0} 年、最晚 {y1} 年，越靠近当代入榜越稀疏。'),
        ('导演版图',
         f'<b>{html.escape(d1[0])} {d1[1]} 部</b>、{html.escape(d2[0])} {d2[1]} 部、{html.escape(d3[0])} {d3[1]} 部。'
         f'共 {dirs_n} 位导演，其中 {single_dir} 位只出现一次——典型的榜单长尾。'),
        ('国家/地区',
         f'<b>美国 {c1[1]} 部（{pct(c1[1], nt)}%）</b>、法国 {c2[1]} 部、意大利 {c3[1]} 部，'
         f'共覆盖 {len(country_c)} 个国家/地区。'),
        ('评分最高',
         '、'.join(f'《{html.escape(m["title"].split(" ")[0])}》{m["rating"]} 分' for m in best) +
         '——豆瓣评分最高的三部，适合作为入门路线。'),
        ('榜单结构',
         f'前 100 名平均 <b>{top100_avg} 分</b>，501–1000 名平均 {tail_avg} 分；'
         f'名次与口碑大体同向，但后半程仍藏着不少高分作者电影。'),
    ]
    nums = '一二三四五六'
    insights_html = ''.join(
        f'<div class="note"><div class="note-h"><span class="note-n serif">{nums[i]}</span>'
        f'<span class="note-t">{h}</span></div><div class="note-b">{b}</div></div>'
        for i, (h, b) in enumerate(insights))

    stats = [
        (f'{nt}', '部入藏'),
        (f'{avg}', '平均豆瓣分'),
        (f'{y0}–{y1}', '年份跨度'),
        (f'{dirs_n}', '位导演'),
        (f'{len(country_c)}', '国家地区'),
        (f'{len(genre_c)}', '个类型'),
    ]
    stats_html = ''.join(f'<div class="stat"><div class="stat-l">{b}</div><div class="stat-n">{a}</div></div>'
                         for a, b in stats)

    catalogs = build_catalogs({str(m['sid']): m for m in all_movies})
    catalog = catalogs[0]

    payload = {
        'movies': all_movies,
        'catalog': catalog,
        'catalogs': catalogs,
        'hiddenSids': sorted(hidden),
        'order': {
            'genre': [g for g, _ in ranked(genre_c)],
            'country': [c for c, _ in ranked(country_c)],
            'director': [d for d, _ in ranked(director_c)],
            'decade': sorted(decade_c),
            'year': sorted(set(years)),
        },
        'dimLabels': {'genre': '类型', 'decade': '年代', 'year': '年份', 'country': '国家/地区', 'director': '导演'},
    }
    data_json = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')

    tpl = open(os.path.join(BASE, 'template.html'), encoding='utf-8').read()
    out = (tpl.replace('__DATA__', data_json)
              .replace('__STATS__', stats_html)
              .replace('__INSIGHTS__', insights_html)
              .replace('__TOTAL__', str(nt)))
    open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(out)
    json.dump(all_movies, open(os.path.join(ROOT, 'movies.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)

    print(f'built {n} movies ({tspdt_count} TSPDT + {added} list-only); '
          f'{len(catalogs)} catalogs: ' +
          ', '.join(f'{c["slug"]}={c["count"]}' for c in catalogs) +
          f'; index.html {len(out)} bytes; movies.json {n}')


if __name__ == '__main__':
    main()
