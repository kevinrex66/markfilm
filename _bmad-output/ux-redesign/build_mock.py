#!/usr/bin/env python3
"""Assemble mock.html from src/ parts and inject real DATA from index.html."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = Path(__file__).resolve().parent / 'src'

html = (ROOT / 'index.html').read_text(encoding='utf-8')
m = re.search(r'const DATA = (\{.*?\});\nconst ALL_MOVIES', html, re.S)
data = json.loads(m.group(1))
slim = {'movies': data['movies'], 'catalogs': data['catalogs'], 'hiddenSids': data.get('hiddenSids', [])}
data_json = json.dumps(slim, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')

head = (SRC / 'mock.head.html').read_text(encoding='utf-8')
body = (SRC / 'mock.body.html').read_text(encoding='utf-8')
script = (SRC / 'mock.script.html').read_text(encoding='utf-8')

out = head.replace('<!--BODY-->', body).replace('<!--SCRIPT-->', script).replace('__DATA_JSON__', data_json)
target = Path(__file__).resolve().parent / 'mock.html'
target.write_text(out, encoding='utf-8')
print('written', target, len(out), 'bytes')
