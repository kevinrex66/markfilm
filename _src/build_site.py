#!/usr/bin/env python3
"""Build the TSPDT unwatched-film dashboard (single-file HTML + local posters)."""
import json, re, html, os
from collections import Counter

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
SRC = os.path.join(BASE, 'doulist_raw.json')
UNWATCHED = os.path.join(BASE, 'unwatched_748.txt')
RANKMAP = os.path.join(BASE, 'rankmap.json')
EXTRA = os.path.join(BASE, 'extra6.json')

raw = json.load(open(SRC, encoding='utf-8'))
by_sid = {m['sid']: m for m in raw}
unwatched_sids = [s.strip() for s in open(UNWATCHED).read().split(',') if s.strip()]

rankmap = {}
try:
    rankmap = json.load(open(RANKMAP, encoding='utf-8'))
except FileNotFoundError:
    pass
extra = []
try:
    extra = json.load(open(EXTRA, encoding='utf-8'))
except FileNotFoundError:
    pass
extra_by_sid = {e['sid']: e for e in extra}

def split_list(s):
    return [x.strip() for x in re.split(r'\s*/\s*', s or '') if x.strip()]

def to_int(v):
    if v is None:
        return None
    m = re.match(r'(\d+)', str(v))
    return int(m.group(1)) if m else None

def norm_rank(m):
    r = None
    rm = rankmap.get(m['sid'])
    if rm and re.match(r'\d', str(rm.get('rank', ''))):
        r = to_int(rm['rank'])
    if r is None:
        r = to_int(m.get('rank', ''))
    if r is None:
        r = to_int(m.get('comment', ''))
    return r

movies = []
missing = []
for sid in unwatched_sids:
    m = by_sid.get(sid) or extra_by_sid.get(sid)
    if not m:
        missing.append(sid)
        continue
    e = extra_by_sid.get(sid, {})
    title = m.get('title') or e.get('title') or ''
    year = to_int(m.get('year') or e.get('year'))
    rating = m.get('rating')
    if rating in ('', None) and e.get('rating'):
        rating = float(e['rating'])
    votes = m.get('votes')
    if votes is None and e.get('votes'):
        votes = int(re.sub(r'\D', '', e['votes']) or 0)
    director = m.get('director') or e.get('director') or ''
    cast = m.get('cast') or e.get('cast') or ''
    genres = split_list(m.get('genres') or e.get('genres'))
    countries = split_list(m.get('country') or e.get('country'))
    poster = e.get('poster') or m.get('poster') or ''
    movies.append({
        'sid': sid,
        'rank': norm_rank(m) or 0,
        'title': title,
        'year': year,
        'rating': rating,
        'votes': votes or 0,
        'director': director,
        'cast': cast,
        'genres': genres,
        'countries': countries,
        'poster': poster,
        'url': f'https://movie.douban.com/subject/{sid}/',
        'local': f'posters/{sid}.webp',
    })

movies.sort(key=lambda x: (x['rank'] or 10**9, x['year'] or 0))
print(f'movies: {len(movies)} (missing {len(missing)}: {missing})')

n = len(movies)
rated = [m for m in movies if m['rating']]
avg_rating = round(sum(m['rating'] for m in rated) / len(rated), 2) if rated else 0
years = [m['year'] for m in movies if m['year']]
y0, y1 = min(years), max(years)

genre_c = Counter(g for m in movies for g in set(m['genres']))
country_c = Counter(c for m in movies for c in set(m['countries']))
director_c = Counter(d for m in movies for d in set(split_list(m['director'])))
decade_c = Counter(m['year'] // 10 * 10 for m in movies if m['year'])

dirs_n = len(director_c)
single_dir = sum(1 for d, c in director_c.items() if c == 1)
dir_top = director_c.most_common(3)
country_top = country_c.most_common(3)
genre_top = genre_c.most_common(3)
peak_dec, peak_dec_n = decade_c.most_common(1)[0]
mid = sum(decade_c.get(d, 0) for d in (1950, 1960, 1970))
top100 = [m for m in movies if m['rank'] and m['rank'] <= 100]
best = sorted([m for m in rated if m['votes'] >= 2000] or rated,
              key=lambda m: (-m['rating'], -(m['votes'] or 0)))[:3]

def pct(a, b):
    return round(a * 100 / b) if b else 0

g1, g2, g3 = genre_top
c1, c2, c3 = country_top
d1, d2, d3 = dir_top

insights = [
    ('类型格局',
     f'<b>剧情 {genre_c[g1[0]]} 部（{pct(genre_c[g1[0]], n)}%）</b>，其次是爱情 {genre_c[g2[0]]} 部、喜剧 {genre_c[g3[0]]} 部。'
     f'黑色电影、西部、歌舞等类型各自保留一条支线，共 {len(genre_c)} 类标签。'),
    ('年代剖面',
     f'<b>{peak_dec}s 最多，{peak_dec_n} 部</b>；1950–70 年代合计 {mid} 部，占 {pct(mid, n)}%。'
     f'越靠近当代，入榜越稀疏，2020s 之后仅 {decade_c.get(2020, 0)} 部。'),
    ('导演版图',
     f'<b>{html.escape(d1[0])} {d1[1]} 部</b>、{html.escape(d2[0])} {d2[1]} 部、{html.escape(d3[0])} {d3[1]} 部。'
     f'共 {dirs_n} 位导演，其中 {single_dir} 位只出现一次——典型的榜单长尾。'),
    ('国家/地区',
     f'<b>美国 {c1[1]} 部（{pct(c1[1], n)}%）</b>、法国 {c2[1]} 部、意大利 {c3[1]} 部，'
     f'共覆盖 {len(country_c)} 个国家/地区。'),
    ('高分待补',
     '、'.join(f'《{html.escape(m["title"].split(" ")[0])}》{m["rating"]} 分' for m in best) +
     f'——豆瓣评分最高的一批，看完它们是最“值”的补课路线。'),
    ('榜单位置',
     f'TSPDT 前 100 名中还有 <b>{len(top100)} 部未看</b>'
     + (f'，排位最高的是《{html.escape(top100[0]["title"])}》（#{top100[0]["rank"]}）。' if top100 else '。')),
]
insights_html = ''.join(
    f'<div class="insight"><div class="insight-h">{h}</div><div class="insight-b">{b}</div></div>'
    for h, b in insights)

stats = [
    (f'{n}', '部待看'),
    (f'{avg_rating}', '平均豆瓣分'),
    (f'{y0}–{y1}', '年份跨度'),
    (f'{dirs_n}', '位导演'),
    (f'{len(country_c)}', '个国家/地区'),
    (f'{len(genre_c)}', '个类型标签'),
]
stats_html = ''.join(f'<div class="stat"><div class="stat-n">{a}</div><div class="stat-l">{b}</div></div>'
                     for a, b in stats)

# top-N lists keep stable order by overall frequency
genre_order = [g for g, _ in genre_c.most_common()]
country_order = [c for c, _ in country_c.most_common()]
director_order = [d for d, _ in director_c.most_common()]
decades = sorted(decade_c)
years_all = sorted(set(years))

payload = {
    'movies': [{
        'sid': m['sid'], 'rank': m['rank'], 'title': m['title'], 'year': m['year'],
        'rating': m['rating'], 'votes': m['votes'], 'director': m['director'],
        'cast': m['cast'], 'genres': m['genres'], 'countries': m['countries'],
        'local': m['local'], 'url': m['url'],
    } for m in movies],
    'order': {
        'genre': genre_order, 'country': country_order, 'director': director_order,
        'decade': decades, 'year': years_all,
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
json.dump([{k: v for k, v in m.items() if k != 'local'} for m in movies],
          open(os.path.join(ROOT, 'movies.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('wrote index.html', len(out), 'bytes;', 'avg', avg_rating, 'span', y0, y1)