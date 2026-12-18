"""compare files a task card spells out in fenced blocks under '## <path>' with the files on disk."""
import re, sys, pathlib
card = pathlib.Path(sys.argv[1]).read_text()
root = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else ".")
bad = 0
for m in re.finditer(r"^## (\S+)\n```[a-z]*\n(.*?)\n```", card, re.S | re.M):
    path, want = m.group(1), m.group(2) + "\n"
    if "/" not in path and "." not in path:
        continue
    f = root / path
    got = f.read_text() if f.exists() else None
    ok = got is not None and got.strip() == want.strip()
    bad += not ok
    print(("ok   " if ok else "DIFF ") + path)
sys.exit(1 if bad else 0)
