#!/usr/bin/env python3
"""Download posters for newly resolved list films (posters/ is the original 1000-only set).

Reads _src/lists_movies.json (sid -> {poster: url}) and writes ROOT/posters/<sid>.webp
(420px wide WebP, same as the existing download_posters.py pipeline). The image CDN is a
different host from the Douban JSON APIs, so this may run while other Douban work continues.
"""
import io
import json
import os
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

from PIL import Image

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
HEADERS = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) '
                         'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
           'Referer': 'https://movie.douban.com/'}


def load_movies():
    movies = json.load(open(os.path.join(ROOT, 'movies.json'), encoding='utf-8'))
    urls = {}
    lp = os.path.join(BASE, 'lists_movies.json')
    if os.path.exists(lp):
        for rec in json.load(open(lp, encoding='utf-8')).values():
            if rec.get('poster'):
                urls[str(rec['sid'])] = rec['poster']
    for sid in {str(m['sid']) for m in movies}:
        p = os.path.join(BASE, 'subject_cache', sid + '.json')
        if sid not in urls and os.path.exists(p):
            try:
                rec = json.load(open(p, encoding='utf-8'))
                if rec.get('poster'):
                    urls[sid] = rec['poster']
            except Exception:
                pass
    return {str(m['sid']): {'sid': str(m['sid']), 'poster': urls.get(str(m['sid']), '')}
            for m in movies}


def fetch(m):
    sid, url = m['sid'], (m.get('poster') or '')
    out = os.path.join(ROOT, 'posters', sid + '.webp')
    if os.path.exists(out) and os.path.getsize(out) > 3000:
        return sid, 'skip'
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
    return sid, 'FAIL'


def main():
    movies = list(load_movies().values())
    todo = [m for m in movies
            if not (os.path.exists(os.path.join(ROOT, 'posters', m['sid'] + '.webp'))
                    and os.path.getsize(os.path.join(ROOT, 'posters', m['sid'] + '.webp')) > 3000)]
    print(f'movies {len(movies)}; missing posters {len(todo)}', flush=True)
    fails, done = [], 0
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(fetch, m) for m in todo]
        for i, f in enumerate(as_completed(futs), 1):
            sid, res = f.result()
            if isinstance(res, str) and (res.startswith('FAIL') or res == 'no-url'):
                fails.append((sid, res))
            elif res != 'skip':
                done += 1
            if i % 50 == 0:
                print(f'{i}/{len(todo)} downloaded={done} fails={len(fails)}', flush=True)
    have = sum(1 for m in movies
               if os.path.exists(os.path.join(ROOT, 'posters', m['sid'] + '.webp'))
               and os.path.getsize(os.path.join(ROOT, 'posters', m['sid'] + '.webp')) > 3000)
    print(f'done: downloaded {done}; have {have}/{len(movies)}; failures {len(fails)}', flush=True)
    for sid, r in fails[:30]:
        print('  ', sid, r)


if __name__ == '__main__':
    sys.exit(main())
