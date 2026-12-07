#!/usr/bin/env python3
"""Fill oscar/venice membership from Wikidata (Douban award pages are IP-blocked).

Writes/merges _src/lists_awards.json:
  cannes  kept from Douban award pages (already harvested)
  oscar   Academy Award for Best Picture (Q102427) winners
  venice  Golden Lion (Q209459) film winners
Entries: {edition, year, sid: None, title, category}. 'edition' is chronological
ordinal (1-based) within the festival; resolve_douban.py maps titles to sids later.
"""
import json
import os
import re
import sys
import time

import requests

BASE = os.path.dirname(os.path.abspath(__file__))
UA = {'User-Agent': 'tspdt-watchlist/1.0 (personal project)'}
SPARQL = '''SELECT ?film ?filmLabel (MIN(?ry) AS ?year) WHERE {{
  ?film wdt:P166 wd:{qid} .
  FILTER EXISTS {{ ?film wdt:P31/wdt:P279* wd:Q11424 . }}
  FILTER NOT EXISTS {{ ?film wdt:P31/wdt:P279* wd:Q24862 . }}
  OPTIONAL {{ ?film wdt:P577 ?pub . BIND(YEAR(?pub) AS ?ry) }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }}
}} GROUP BY ?film ?filmLabel'''


def query(qid):
    for attempt in range(4):
        try:
            r = requests.post('https://query.wikidata.org/sparql',
                              data={'query': SPARQL.format(qid=qid), 'format': 'json'},
                              headers={**UA, 'Accept': 'application/sparql-results+json'},
                              timeout=90)
            if r.status_code == 200:
                return r.json()['results']['bindings']
        except Exception:
            pass
        time.sleep(4 * (attempt + 1))
    raise SystemExit(f'SPARQL failed for {qid}')


def main():
    path = os.path.join(BASE, 'lists_awards.json')
    data = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {}

    for fest, qid in (('oscar', 'Q102427'), ('venice', 'Q209459')):
        rows = []
        for x in query(qid):
            title = x['filmLabel']['value']
            if re.fullmatch(r'Q\d+', title):
                continue
            year = int(x['year']['value']) if 'year' in x else None
            rows.append((year, title))
        rows = sorted(set(rows), key=lambda t: (t[0] or 9999, t[1]))
        data[fest] = [{'edition': i + 1, 'year': y, 'sid': None, 'title': t,
                       'category': f'wikidata:{qid}'} for i, (y, t) in enumerate(rows)]
        print(f'{fest}: {len(rows)} winners, years {rows[0][0]}-{rows[-1][0]}', flush=True)

    json.dump(data, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('wrote', path)


if __name__ == '__main__':
    sys.exit(main())
