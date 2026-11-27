#!/usr/bin/env python3
import json, os, io, time, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
HEADERS = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
           'Referer': 'https://movie.douban.com/'}

urls = {}
for name in ('doulist_raw.json', 'extra6.json', 'extra_watched.json'):
    path = os.path.join(BASE, name)
    if not os.path.exists(path):
        continue
    for m in json.load(open(path, encoding='utf-8')):
        if m.get('poster'):
            urls[m['sid']] = m['poster']

movies = json.load(open(os.path.join(ROOT, 'movies.json'), encoding='utf-8'))

def fetch(m):
    sid = m['sid']
    out = os.path.join(ROOT, 'posters', sid + '.webp')
    if os.path.exists(out) and os.path.getsize(out) > 3000:
        return sid, 'skip'
    url = urls.get(sid)
    if not url:
        return sid, 'no-url'
    url = url.replace('/s_ratio_poster/', '/m/')
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=30) as r:
                data = r.read()
            im = Image.open(io.BytesIO(data)).convert('RGB')
            w, h = im.size
            if w > 420:
                im = im.resize((420, max(1, round(h * 420 / w))), Image.LANCZOS)
            im.save(out, 'WEBP', quality=72, method=6)
            return sid, os.path.getsize(out)
        except Exception as e:
            if attempt == 2:
                return sid, 'FAIL ' + type(e).__name__
            time.sleep(1 + attempt)

fails = []
done = 0
with ThreadPoolExecutor(max_workers=6) as ex:
    for f in as_completed([ex.submit(fetch, m) for m in movies]):
        sid, res = f.result()
        if isinstance(res, str) and (res.startswith('FAIL') or res == 'no-url'):
            fails.append((sid, res))
        elif res != 'skip':
            done += 1
have = sum(1 for m in movies if os.path.exists(os.path.join(ROOT, 'posters', m['sid'] + '.webp')))
print(f'downloaded {done}; have {have}/{len(movies)}; failures {len(fails)}')
for sid, r in fails[:20]:
    print(' ', sid, r)
