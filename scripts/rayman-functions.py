"""Turn rayman3-vita's docs/PROGRESS.md into public/rayman-functions.json.

Usage: python3 scripts/rayman-functions.py ../rayman3-vita/docs/PROGRESS.md
"""
import json
import re
import sys

text = open(sys.argv[1]).read()
native, total, date = re.search(
    r"\*\*(\d+) of (\d+) game functions.*?\*\*, (\S+?)\.\s", text
).groups()
rows = re.findall(
    r"^\| `([0-9A-F]{8})` \| `([^`]+)` \| `[^`]+` \| (\d+) \| ([^|]+?) \|$", text, re.M
)
rows.sort()
assert len(rows) == int(native), (len(rows), native)

with open("public/rayman-functions.json", "w") as f:
    json.dump([[a, n, int(c), i] for a, n, c, i in rows], f, separators=(",", ":"), ensure_ascii=False)
with open("src/data/rayman.json", "w") as f:
    json.dump({"native": int(native), "total": int(total), "date": date}, f)
print(native, total, date)
