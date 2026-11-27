#!/usr/bin/env python3
"""Generate D1 seed SQL for the full movie library."""
import json, os, time, re

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
movies = json.load(open(os.path.join(ROOT, 'movies.json'), encoding='utf-8'))
now = int(time.time())

def q(v):
    if v is None:
        return 'NULL'
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"

def split_dirs(s):
    return [x.strip() for x in re.split(r'\s*/\s*', s or '') if x.strip()]

catalog = json.load(open(os.path.join(BASE, 'catalog.json'), encoding='utf-8'))

out_movies = []
out_movies.append('DELETE FROM catalog_items;')
out_movies.append('DELETE FROM catalogs;')
out_movies.append('DELETE FROM movie_genres;')
out_movies.append('DELETE FROM movie_countries;')
out_movies.append('DELETE FROM movie_credits;')
out_movies.append('DELETE FROM list_items;')
out_movies.append('DELETE FROM reviews;')
out_movies.append('DELETE FROM marks;')
out_movies.append('DELETE FROM movies;')
out_movies.append('DELETE FROM genres;')
out_movies.append('DELETE FROM countries;')
out_movies.append('DELETE FROM people;')

genre_names = set()
country_names = set()
director_names = set()
for m in movies:
    for g in m['genres']:
        genre_names.add(g)
    for c in m['countries']:
        country_names.add(c)
    for d in split_dirs(m['director']):
        director_names.add(d)
    out_movies.append(
        "INSERT INTO movies (douban_id,title,year,douban_rating,douban_votes,poster_path,genres_json,countries_json,director_text,cast_text,douban_url,created_at,updated_at) VALUES ("
        + ",".join([
            q(m['sid']), q(m['title']), q(m['year']),
            q(m['rating']), q(m['votes'] or 0), q(m['local']),
            q(json.dumps(m['genres'], ensure_ascii=False)), q(json.dumps(m['countries'], ensure_ascii=False)),
            q(m['director']), q(m['cast']), q(m['url']), str(now), str(now),
        ]) + ");"
    )
for g in sorted(genre_names):
    out_movies.append(f'INSERT OR IGNORE INTO genres (name) VALUES ({q(g)});')
for c in sorted(country_names):
    out_movies.append(f'INSERT OR IGNORE INTO countries (name) VALUES ({q(c)});')
for d in sorted(director_names):
    out_movies.append(f'INSERT OR IGNORE INTO people (name) VALUES ({q(d)});')
for m in movies:
    for g in m['genres']:
        out_movies.append(
            f"INSERT OR IGNORE INTO movie_genres (movie_id, genre_id) VALUES ((SELECT id FROM movies WHERE douban_id={q(m['sid'])}),(SELECT id FROM genres WHERE name={q(g)}));")
    for c in m['countries']:
        out_movies.append(
            f"INSERT OR IGNORE INTO movie_countries (movie_id, country_id) VALUES ((SELECT id FROM movies WHERE douban_id={q(m['sid'])}),(SELECT id FROM countries WHERE name={q(c)}));")
    for i, d in enumerate(split_dirs(m['director'])):
        out_movies.append(
            f"INSERT OR IGNORE INTO movie_credits (movie_id, person_id, role, billing) VALUES ((SELECT id FROM movies WHERE douban_id={q(m['sid'])}),(SELECT id FROM people WHERE name={q(d)}),'director',{i});")
out_movies.append(
    "INSERT INTO catalogs (slug,title,description,source,source_id,item_count,is_public,created_at,updated_at) VALUES ("
    + ",".join([q(catalog['slug']), q(catalog['title']), q(catalog.get('description')), q(catalog.get('source','douban_doulist')),
                q(catalog.get('source_id')), str(len(movies)), '1', str(now), str(now)]) + ");")
for m in movies:
    out_movies.append(
        "INSERT INTO catalog_items (catalog_id, movie_id, rank, added_at) VALUES ((SELECT id FROM catalogs WHERE slug="
        + q(catalog['slug']) + "),(SELECT id FROM movies WHERE douban_id=" + q(m['sid']) + ")," + q(m['rank'] or None) + "," + str(now) + ");")


path = os.path.join(BASE, 'seed_movies.sql')
open(path, 'w', encoding='utf-8').write('\n'.join(out_movies))
print(f'wrote {path}: {len(movies)} movies, {len(genre_names)} genres, {len(country_names)} countries, {len(director_names)} directors, {os.path.getsize(path)/1048576:.2f} MiB')