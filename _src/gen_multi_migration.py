#!/usr/bin/env python3
"""Generate incremental D1 migration: 5 new catalogs + new movies + catalog_items.

Reads the built index.html (DATA) so DB and frontend cannot diverge.
Only INSERT / INSERT OR IGNORE statements - never DELETEs; existing marks are untouched.
"""
import json
import os
import re
import time

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
NOW = int(time.time())


def q(v):
    if v is None:
        return 'NULL'
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def main():
    html_text = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    data = json.loads(re.search(r'const DATA = (\{.*?\});\n', html_text, re.S).group(1))
    catalogs = data['catalogs']

    out = ['-- incremental multi-list migration (safe: no DELETEs, marks untouched)']
    new_movies = [m for m in data['movies'] if not m['rank']]
    for m in new_movies:
        out.append(
            'INSERT OR IGNORE INTO movies (douban_id,title,year,douban_rating,douban_votes,'
            'poster_path,genres_json,countries_json,director_text,cast_text,douban_url,created_at,updated_at) VALUES ('
            + ','.join([
                q(m['sid']), q(m['title']), q(m['year']), q(m['rating']), q(m['votes'] or 0),
                q(m['local']), q(json.dumps(m['genres'], ensure_ascii=False)),
                q(json.dumps(m['countries'], ensure_ascii=False)),
                q(m['director']), q(m['cast']), q(m['url']), str(NOW), str(NOW),
            ]) + ');')

    for cat in catalogs[1:]:
        out.append(
            'INSERT INTO catalogs (slug,title,description,source,source_id,item_count,is_public,created_at,updated_at) VALUES ('
            + ','.join([q(cat['slug']), q(cat['title']), q(cat['desc']), q('douban_lists'),
                        q(cat['subtitle']), str(len(cat['sids'])), '1', str(NOW), str(NOW)]) +
            ') ON CONFLICT(slug) DO UPDATE SET title=excluded.title, description=excluded.description, '
            'source_id=excluded.source_id, item_count=excluded.item_count, updated_at=excluded.updated_at;')
        pairs = [[sid, cat['ranks'][sid]] for sid in cat['sids']]
        payload = json.dumps(pairs, ensure_ascii=False, separators=(',', ':'))
        out.append(
            'INSERT OR IGNORE INTO catalog_items (catalog_id,movie_id,rank,added_at) '
            'SELECT c.id, m.id, CAST(json_extract(j.value,\'$[1]\') AS INTEGER), ' + str(NOW) +
            ' FROM json_each(' + q(payload) + ') j'
            ' JOIN catalogs c ON c.slug=' + q(cat['slug']) +
            ' JOIN movies m ON m.douban_id = json_extract(j.value,\'$[0]\');')
        for sid, rank in pairs:
            out.append(
                'UPDATE catalog_items SET rank=' + str(int(rank)) +
                ' WHERE catalog_id=(SELECT id FROM catalogs WHERE slug=' + q(cat['slug']) + ')' +
                ' AND movie_id=(SELECT id FROM movies WHERE douban_id=' + q(sid) + ');')

    path = os.path.join(BASE, 'migrate_multi_lists.sql')
    open(path, 'w', encoding='utf-8').write('\n'.join(out))
    print(f'wrote {path}: {len(new_movies)} new movies, {len(catalogs) - 1} catalogs, '
          f'{sum(len(c["sids"]) for c in catalogs[1:])} catalog_items, {os.path.getsize(path)} bytes')


if __name__ == '__main__':
    main()
