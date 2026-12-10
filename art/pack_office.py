"""Adds the race office (R1, yard/yard.py) to sheet two of src/atlas.js in free space; every other sprite's pixels stay as they are.
For when the other art's out/ folders are not here; a full pack_sprites.py run takes the office in by itself.
Run: python3 -I pack_office.py
"""
import os, re, io, json, base64, importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("yard", os.path.join(HERE, "yard/yard.py"))
yard = importlib.util.module_from_spec(spec); spec.loader.exec_module(yard)
SIZE, AT = 1024, (0, 302)
path = os.path.join(HERE, "../src/atlas.js")
src = open(path).read()
frames_re = r"FRAMES = Object\.freeze\((\{.*?\})\);"
sheet_re = r"ATLAS2_PNG = 'data:image/png;base64,([^']+)'"
frames = json.loads(re.search(frames_re, src).group(1))
sheet = np.array(Image.open(io.BytesIO(base64.b64decode(re.search(sheet_re, src).group(1)))).convert("RGBA"))
img, ax, ay = yard.piece(yard.office)
h, w = img.shape[:2]
old = frames.pop("office", None)
if old: sheet[old["y"]:old["y"] + old["h"], old["x"] - SIZE:old["x"] - SIZE + old["w"]] = 0
before = sheet.copy()
x, y = AT
if sheet[y:y + h, x:x + w, 3].any(): raise SystemExit("not free space")
sheet[y:y + h, x:x + w] = img
frames["office"] = dict(x=x + SIZE, y=y, w=w, h=h, ncol=1, ax=int(ax), ay=int(ay))
rest = sheet.copy(); rest[y:y + h, x:x + w] = 0
assert (rest == before).all()
buf = io.BytesIO(); Image.fromarray(sheet).save(buf, "PNG", optimize=True)
src = src.replace(re.search(frames_re, src).group(1), json.dumps(frames), 1)
src = re.sub(sheet_re, lambda m: "ATLAS2_PNG = 'data:image/png;base64,%s'" % base64.b64encode(buf.getvalue()).decode(), src)
open(path, "w").write(src)
print("office", (w, h), "PNG", len(buf.getvalue()) // 1024, "KB")
