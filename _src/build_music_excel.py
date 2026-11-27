#!/usr/bin/env python3
"""Build the Douban music short-comment Excel from scraped rows.json."""
import json, os, re
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
SRC = os.path.join(BASE, 'music_rows.json')
OUT = os.path.join(ROOT, 'W.L.N豆瓣音乐短评.xlsx')

rows = json.load(open(SRC, encoding='utf-8'))
seen = set()
data = []
for r in rows:
    if r['cid'] in seen:
        continue
    seen.add(r['cid'])
    data.append(r)

def split_intro(intro):
    parts = [p.strip() for p in re.split(r'\s+/\s+', intro or '') if p.strip()]
    artist, year, rest = '', '', []
    if parts:
        artist = parts[0]
    if len(parts) > 1 and re.fullmatch(r'\d{4}(-\d{1,2}(-\d{1,2})?)?', parts[1]):
        year = parts[1]
        rest = parts[2:]
        if rest and rest[0] == '专辑':
            rest = rest[1:]
    elif len(parts) > 1:
        m = re.search(r'((19|20)\d{2})年?', parts[1]) or re.search(r'\b((19|20)\d{2})\b', parts[1])
        if m:
            year = m.group(1)
            pure_date = (
                re.fullmatch(r'\d{4}年(\d{1,2}月(\d{1,2}日)?)?', parts[1])
                or re.fullmatch(r'\d{1,2}\s+[A-Za-z]+,?\s*\d{4}', parts[1])
                or re.fullmatch(r'\d{4}[-/](X{1,2}|\d{1,2})[-/](X{1,2}|\d{1,2})', parts[1])
            )
            rest = parts[2:] if pure_date else parts[1:]
            if pure_date and rest and rest[0] == '专辑':
                rest = rest[1:]
        else:
            rest = parts[1:]
    else:
        rest = parts[1:]
    return artist, year, ' / '.join(rest)

def stars(cls):
    m = re.search(r'rating(\d)', cls or '')
    return int(m.group(1)) if m else None

def clean_comment(s):
    s = re.sub(r'\s*\d+\s*(有用|回应)\s*$', '', s or '').strip()
    return s

wb = Workbook()
ws = wb.active
ws.title = '豆瓣音乐短评'
headers = ['序号', '专辑名', '艺人', '年份', '专辑版本/流派', '我的评分(星)', '短评', '标记日期', '专辑链接']
ws.append(headers)
header_fill = PatternFill('solid', fgColor='1F4E79')
for c in ws[1]:
    c.font = Font(bold=True, color='FFFFFF')
    c.fill = header_fill
    c.alignment = Alignment(horizontal='center', vertical='center')

for i, r in enumerate(data, 1):
    artist, year, extra = split_intro(r.get('intro', ''))
    ws.append([
        i,
        r.get('title', ''),
        artist,
        year,
        extra,
        stars(r.get('rating', '')),
        clean_comment(r.get('comment', '')),
        r.get('date', ''),
        r.get('url', ''),
    ])

widths = [6, 34, 22, 10, 24, 11, 95, 12, 42]
for idx, w in enumerate(widths, 1):
    ws.column_dimensions[get_column_letter(idx)].width = w

for row in ws.iter_rows(min_row=2):
    row[6].alignment = Alignment(wrap_text=True, vertical='top')
    for c in row:
        if c.column in (1, 4, 6, 8):
            c.alignment = Alignment(horizontal='center', vertical='top', wrap_text=(c.column == 6))
        elif c.column not in (7,):
            c.alignment = Alignment(vertical='top')

ws.freeze_panes = 'A2'
ws.auto_filter.ref = f'A1:I{ws.max_row}'
wb.save(OUT)
print(f'saved {OUT}, rows={ws.max_row - 1}, deduped={len(rows) - len(data)}')