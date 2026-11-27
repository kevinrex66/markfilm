#!/usr/bin/env python3
"""Load a browser-use MCP output file (chunk of JSON rows) and append to rows parts."""
import json, sys, os

src, out = sys.argv[1], sys.argv[2]
t = open(src, encoding='utf-8').read()
rest = t.split('\n', 1)[1].strip()
rows = json.loads(json.loads(rest) if rest.startswith('"') else rest)
json.dump(rows, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
print(f'{out}: {len(rows)} rows, first={rows[0]["title"]!r}')