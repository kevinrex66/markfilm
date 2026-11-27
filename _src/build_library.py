#!/usr/bin/env python3
"""Build the full 1000-film library (multi-user version)."""
import json, re, os, html
from collections import Counter

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)

raw = json.load(open(os.path.join(BASE, 'doulist_raw.json'), encoding='utf-8'))
extra = []
hidden_sids = set()
for name in ('extra6.json', 'extra_watched.json'):
    path = os.path.join(BASE, name)
    if os.path.exists(path):
        items = json.load(open(path, encoding='utf-8'))
        extra.extend(items)
        hidden_sids.update(str(m['sid']) for m in items)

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
    title = m.get('title') or ''
    rating = m.get('rating')
    if isinstance(rating, str):
        rating = float(rating) if rating.strip() else None
    votes = m.get('votes')
    if isinstance(votes, str):
        votes = int(re.sub(r'\D', '', votes) or 0)
    return {
        'sid': m['sid'],
        'rank': rank_of(m) or 0,
        'title': title,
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

movies = {}
for m in raw:
    movies[m['sid']] = normalize(m)
for m in extra:
    if m['sid'] not in movies:
        movies[m['sid']] = normalize(m)

movies = sorted(movies.values(), key=lambda x: (x['rank'] or 10**9, x['year'] or 0))
n = len(movies)

rated = [m for m in movies if m['rating']]
avg = round(sum(m['rating'] for m in rated) / len(rated), 2) if rated else 0
years = [m['year'] for m in movies if m['year']]
y0, y1 = min(years), max(years)

genre_c = Counter(g for m in movies for g in set(m['genres']))
country_c = Counter(c for m in movies for c in set(m['countries']))
director_c = Counter(d for m in movies for d in set(split_list(m['director'])))
decade_c = Counter(m['year'] // 10 * 10 for m in movies if m['year'])

dirs_n = len(director_c)
single_dir = sum(1 for _, c in director_c.items() if c == 1)
dir_top = director_c.most_common(3)
country_top = country_c.most_common(3)
genre_top = genre_c.most_common(3)
peak_dec, peak_dec_n = decade_c.most_common(1)[0]
mid = sum(decade_c.get(d, 0) for d in (1950, 1960, 1970))

top100 = [m for m in rated if m['rank'] and m['rank'] <= 100]
tail = [m for m in rated if m['rank'] > 500]
top100_avg = round(sum(m['rating'] for m in top100) / len(top100), 2) if top100 else 0
tail_avg = round(sum(m['rating'] for m in tail) / len(tail), 2) if tail else 0
best = sorted([m for m in rated if m['votes'] >= 2000] or rated,
              key=lambda m: (-m['rating'], -(m['votes'] or 0)))[:3]

def pct(a, b):
    return round(a * 100 / b) if b else 0

g1, g2, g3 = genre_top
c1, c2, c3 = country_top
d1, d2, d3 = dir_top

insights = [
    ('类型格局',
     f'<b>剧情 {genre_c[g1[0]]} 部（{pct(genre_c[g1[0]], n)}%）</b>，其次是爱情 {genre_c[g2[0]]} 部、'
     f'喜剧 {genre_c[g3[0]]} 部。黑色电影、西部、歌舞等类型各自保留一条支线，共 {len(genre_c)} 类标签。'),
    ('年代剖面',
     f'<b>{peak_dec}s 最多，{peak_dec_n} 部</b>；1950–70 年代合计 {mid} 部，占 {pct(mid, n)}%。'
     f'库中最早 {y0} 年、最晚 {y1} 年，越靠近当代入榜越稀疏。'),
    ('导演版图',
     f'<b>{html.escape(d1[0])} {d1[1]} 部</b>、{html.escape(d2[0])} {d2[1]} 部、{html.escape(d3[0])} {d3[1]} 部。'
     f'共 {dirs_n} 位导演，其中 {single_dir} 位只出现一次——典型的榜单长尾。'),
    ('国家/地区',
     f'<b>美国 {c1[1]} 部（{pct(c1[1], n)}%）</b>、法国 {c2[1]} 部、意大利 {c3[1]} 部，'
     f'共覆盖 {len(country_c)} 个国家/地区。'),
    ('评分最高',
     '、'.join(f'《{html.escape(m["title"].split(" ")[0])}》{m["rating"]} 分' for m in best) +
     f'——豆瓣评分最高的三部，适合作为入门路线。'),
    ('榜单结构',
     f'前 100 名平均 <b>{top100_avg} 分</b>，501–1000 名平均 {tail_avg} 分；'
     f'名次与口碑大体同向，但后半程仍藏着不少高分作者电影。'),
]
insights_html = ''.join(
    f'<div class="insight"><div class="insight-h">{h}</div><div class="insight-b">{b}</div></div>'
    for h, b in insights)

stats = [
    (f'{n}', '部影片'),
    (f'{avg}', '平均豆瓣分'),
    (f'{y0}–{y1}', '年份跨度'),
    (f'{dirs_n}', '位导演'),
    (f'{len(country_c)}', '个国家/地区'),
    (f'{len(genre_c)}', '个类型标签'),
]
stats_html = ''.join(f'<div class="stat"><div class="stat-n">{a}</div><div class="stat-l">{b}</div></div>'
                     for a, b in stats)

catalog_cfg = json.load(open(os.path.join(BASE, 'catalog.json'), encoding='utf-8'))
catalog = {
    'slug': catalog_cfg['slug'],
    'title': catalog_cfg['title'],
    'subtitle': catalog_cfg.get('subtitle', ''),
    'count': n,
}

payload = {
    'movies': movies,
    'catalog': catalog,
    'catalogs': [catalog],
    'hiddenSids': sorted(hidden_sids),
    'order': {
        'genre': [g for g, _ in genre_c.most_common()],
        'country': [c for c, _ in country_c.most_common()],
        'director': [d for d, _ in director_c.most_common()],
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
          .replace('__TOTAL__', str(n)))
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(out)
json.dump(movies, open(os.path.join(ROOT, 'movies.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'built {n} movies, avg {avg}, span {y0}-{y1}; index.html {len(out)} bytes')