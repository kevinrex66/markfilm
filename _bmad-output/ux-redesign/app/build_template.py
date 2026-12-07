#!/usr/bin/env python3
"""Assemble _src/template.html: vetted mock CSS + authored body/script (real API wiring)."""
import re
from pathlib import Path

APP = Path(__file__).resolve().parent
UX = APP.parent
ROOT = UX.parents[1]
MOCK_HEAD = UX / 'src' / 'mock.head.html'

css = re.search(r'<style>(.*?)</style>', MOCK_HEAD.read_text(encoding='utf-8'), re.S).group(1)


def cut(s, a, b):
    i, j = s.find(a), s.find(b)
    if 0 <= i < j:
        return s[:i] + s[j:]
    raise SystemExit(f'cut marker missing: {a[:48]!r} / {b[:48]!r}')


# 剥离评审专用块：墨主题 / 手机框 / DEMO / 组件册
css = cut(css, '/* 墨主题 */', '''/* ============================================================
   2. Base''')
css = cut(css, 'body.view-phone .app{', '''/* ============================================================
   4. Masthead''')
css = cut(css, '''/* ============================================================
   10. DEMO 控制台''', '''/* ============================================================
   12. 容器查询''')

for line in [
    '.theme-ink .bar-row .fill{background:repeating-linear-gradient(-55deg,rgba(156,180,101,.9) 0 2.4px,rgba(156,180,101,.26) 2.4px 4.6px)}\n',
    '.theme-ink .card.watched .mount img{filter:saturate(.5) sepia(.2) brightness(.62)}\n',
    '.theme-ink .toast{box-shadow:0 16px 40px rgba(0,0,0,.55)}\n',
    'body.guide-view .frame-label{display:none}\n',
    '  .demo-pill{padding:8px 10px}\n',
    '  .toast{bottom:calc(64px + env(safe-area-inset-bottom))}\n',
]:
    css = css.replace(line, '')
if '.theme-ink' in css or '.demo-' in css or '.guide' in css:
    raise SystemExit('review-only styles leaked into template CSS')

css = css.replace('3. App shell + 桌面视口 / 手机框', '3. App shell')

body = (APP / 'template.body.html').read_text(encoding='utf-8')
script = (APP / 'template.script.html').read_text(encoding='utf-8')

head = '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>影卷 · 正典片单</title>
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#f5f5f1">
<meta name="description" content="Cinefold 影卷：TSPDT 1000、戛纳金棕榈、奥斯卡最佳影片、威尼斯金狮、Sight & Sound、Letterboxd 等片单的观影进度，可筛选、搜索并标记看过，带观影日志。">
<meta name="robots" content="noindex, nofollow">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="影卷">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" href="icons/icon-192.png">
<style>
''' + css + '''</style>
</head>
'''

out = head + body + script
if '__DATA__' not in out or '__STATS__' not in out or '__INSIGHTS__' not in out or '__TOTAL__' not in out:
    raise SystemExit('placeholders missing')

target = ROOT / '_src' / 'template.html'
target.write_text(out, encoding='utf-8')
print(f'written {target} ({len(out)} bytes)')
