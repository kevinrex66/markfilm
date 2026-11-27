#!/usr/bin/env python3
"""Download posters (medium size) for the unwatched movies into posters/."""
import json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
HEADERS = {'User-Agent': UA, 'Referer': 'https://movie.douban.com/', 'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'}

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
raw = json.load(open(os.path.join(BASE, 'doulist_raw.json')))
extra = {e['sid']: e for e in json.load(open(os.path.join(BASE, 'extra6.json')))}
url_by_sid = {m['sid']: m['poster'] for m in raw if m.get('poster')}
for sid, e in extra.items():
    if e.get('poster'):
        url_by_sid[sid] = e['poster']
sids = [s.strip() for s in open(os.path.join(BASE, 'unwatched_748.txt')).read().split(',') if s.strip()]

os.makedirs(os.path.join(ROOT, 'posters'), exist_ok=True)

def target(sid):
    return os.path.join(ROOT, 'posters', f'{sid}.jpg')

def valid(path):
    try:
        with open(path, 'rb') as f:
            head = f.read(3)
            f.seek(0, os.SEEK_END)
            return head[:2] == b'\xff\xd8' and f.tell() > 3000
    except OSError:
        return False

def fetch(sid):
    path = target(sid)
    if valid(path):
        return sid, 'skip'
    url = url_by_sid.get(sid)
    if not url:
        return sid, 'no-url'
    url = url.replace('/s_ratio_poster/', '/m/')
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=20) as r:
                data = r.read()
            if len(data) < 3000 or data[:2] != b'\xff\xd8':
                raise ValueError(f'bad payload {len(data)}')
            tmp = path + '.tmp'
            open(tmp, 'wb').write(data)
            os.replace(tmp, path)
            return sid, len(data)
        except Exception as ex:
            if attempt == 2:
                return sid, f'FAIL {type(ex).__name__}: {ex}'
            time.sleep(1 + attempt)

fails = []
done = 0
with ThreadPoolExecutor(max_workers=6) as ex:
    futs = {ex.submit(fetch, sid): sid for sid in sids}
    for f in as_completed(futs):
        sid, res = f.result()
        if isinstance(res, str) and (res.startswith('FAIL') or res in ('no-url',)):
            fails.append((sid, res))
        elif res != 'skip':
            done += 1

ok = sum(1 for sid in sids if valid(target(sid)))
print(f'downloaded {done} new; valid {ok}/{len(sids)}; failures: {len(fails)}')
for sid, r in fails[:20]:
    print(' ', sid, r)