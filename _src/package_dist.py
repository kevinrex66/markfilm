#!/usr/bin/env python3
"""Assemble the publishable static output in dist/."""
import os, shutil

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
DIST = os.path.join(ROOT, 'dist')

shutil.rmtree(DIST, ignore_errors=True)
os.makedirs(os.path.join(DIST, 'icons'))

open(os.path.join(DIST, 'robots.txt'), 'w').write('User-agent: *\nDisallow: /\n')
for name in ('index.html', 'manifest.webmanifest', 'sw.js'):
    shutil.copy2(os.path.join(ROOT, name), os.path.join(DIST, name))
shutil.copy2(os.path.join(BASE, '_worker.js'), os.path.join(DIST, '_worker.js'))
for name in os.listdir(os.path.join(ROOT, 'icons')):
    if name.endswith('.png'):
        shutil.copy2(os.path.join(ROOT, 'icons', name), os.path.join(DIST, 'icons', name))

os.makedirs(os.path.join(DIST, 'posters'))
count = 0
for name in os.listdir(os.path.join(ROOT, 'posters')):
    if name.endswith('.webp'):
        shutil.copy2(os.path.join(ROOT, 'posters', name), os.path.join(DIST, 'posters', name))
        count += 1

total = 0
files = 0
for base, _, names in os.walk(DIST):
    for n in names:
        total += os.path.getsize(os.path.join(base, n))
        files += 1
print(f'dist: {count} posters, {files} files, {total/1048576:.1f} MiB')
assert total < 50 * 1048576, 'dist exceeds 50 MiB worker limit'