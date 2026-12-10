"""Packs the hired hands' later tiers (walk/walk_tiers.py) into sheet five and writes src/atlas_tiers.js. Sheets one to four are not touched.
Run: python3 -I pack_tiers.py
"""
import os, io, json, base64, sys, glob
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SIZE, NTH = 1024, 4
NAMES = [os.path.basename(p)[:-9] for p in sorted(glob.glob(os.path.join(HERE, "walk/out/*[234]_walk.png"))) if "goblin" not in p]
CELL, GROUND = 80, 68

def load(p): return np.array(Image.open(os.path.join(HERE, "walk/out", p)).convert("RGBA"))

def crop(a):
    n, rows = a.shape[1] // CELL, a.shape[0] // CELL
    cells = [[a[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] for c in range(n)] for r in range(rows)]
    on = np.any([[c[..., 3] > 0 for c in r] for r in cells], axis=(0, 1))
    ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]
    t, b, l, r_ = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    pic = np.concatenate([np.concatenate([c[t:b, l:r_] for c in r], 1) for r in cells], 0)
    return pic, int(r_ - l), int(b - t), int(CELL // 2 - l), int(GROUND - t)

todo = {}
for n in NAMES:
    # the standing row, then the four steps, in one piece
    todo[n] = crop(load(f"{n}_stand.png")); todo[n + "Walk"] = crop(load(f"{n}_walk.png"))
sheet, used, frames = np.zeros((SIZE, SIZE, 4), np.uint8), np.zeros((SIZE, SIZE), bool), {}
for n, (pic, w, h, ax, ay) in sorted(todo.items(), key=lambda t: (-t[1][0].shape[0], -t[1][0].shape[1])):
    # eight across does not always fit what is left: four across, twice as tall, is as good for a standing row
    ncol = 8
    H, W = pic.shape[:2]
    s = np.pad(np.cumsum(np.cumsum(used, 0), 1), ((1, 0), (1, 0)))
    free = s[H:, W:] - s[:-H, W:] - s[H:, :-W] + s[:-H, :-W] == 0
    if not free.any(): raise SystemExit(f"{n}: the sheet is full")
    y, x = np.argwhere(free)[0]
    used[y:y + H, x:x + W] = True; sheet[y:y + H, x:x + W] = pic
    frames[n] = dict(x=int(x) + SIZE * NTH, y=int(y), w=w, h=h, ncol=ncol, ax=ax, ay=ay)
im = Image.fromarray(sheet)
p = im.quantize(256, dither=0) if len(np.unique(sheet.reshape(-1, 4), axis=0)) <= 256 else im
if not (np.array(p.convert("RGBA"))[sheet[..., 3] > 0] == sheet[sheet[..., 3] > 0]).all(): p = im
buf = io.BytesIO(); p.save(buf, "PNG", optimize=True)
js = "// ===== ATLAS, TIERS =====\n// Written by art/pack_tiers.py; do not edit. Sheet five: the hired hands' later tiers.\n"
js += "export const TIER_FRAMES = Object.freeze(%s);\n" % json.dumps(frames)
js += "export const TIER_SHEETS = Object.freeze(['data:image/png;base64,%s']);\n" % base64.b64encode(buf.getvalue()).decode()
open(os.path.join(HERE, "../src/atlas_tiers.js"), "w").write(js)
print(NAMES, "full", round(float(used.mean()), 2), len(buf.getvalue()) // 1024, "KB", {k: (v["w"], v["h"]) for k, v in frames.items()})
