"""Packs the hired hands' later tiers (walk/walk_tiers.py) into sheets five and six and writes src/atlas_tiers.js. Sheets one to four are not touched.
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
def pack(order):
    """Each piece at the first free spot, lowest first; None when one does not fit."""
    spots, frees = {}, [(0, 0, SIZE, SIZE)]
    for n in order:
        H, W = todo[n][0].shape[:2]
        fit = [f for f in frees if f[2] >= W and f[3] >= H]
        if not fit: return None
        x, y, _, _ = min(fit, key=lambda f: (f[1], f[0]))
        spots[n] = (x, y)
        out = []
        for fx, fy, fw, fh in frees:
            if x >= fx + fw or x + W <= fx or y >= fy + fh or y + H <= fy: out.append((fx, fy, fw, fh)); continue
            if x > fx: out.append((fx, fy, x - fx, fh))
            if x + W < fx + fw: out.append((x + W, fy, fx + fw - x - W, fh))
            if y > fy: out.append((fx, fy, fw, y - fy))
            if y + H < fy + fh: out.append((fx, y + H, fw, fy + fh - y - H))
        frees = [f for k, f in enumerate(out) if not any(k != m and g[0] <= f[0] and g[1] <= f[1] and g[0] + g[2] >= f[0] + f[2] and g[1] + g[3] >= f[1] + f[3] and (g != f or m < k) for m, g in enumerate(out))]
    return spots

# a sheet each: the trolls, the orcs
frames, urls = {}, []
for k, who in enumerate(("troll", "orc")):
    mine = [n for n in todo if n.startswith(who)]
    spots = pack(sorted(mine, key=lambda n: (-todo[n][0].shape[0], -todo[n][0].shape[1])))
    if not spots: raise SystemExit(f"{who}: the sheet is full")
    sheet, used = np.zeros((SIZE, SIZE, 4), np.uint8), np.zeros((SIZE, SIZE), bool)
    for n, (x, y) in spots.items():
        pic, w, h, ax, ay = todo[n]
        H, W = pic.shape[:2]
        if used[y:y + H, x:x + W].any(): raise SystemExit(f"{n}: overlaps")
        used[y:y + H, x:x + W] = True; sheet[y:y + H, x:x + W] = pic
        frames[n] = dict(x=int(x) + SIZE * (NTH + k), y=int(y), w=w, h=h, ncol=8, ax=ax, ay=ay)
    im = Image.fromarray(sheet)
    p = im.quantize(256, dither=0) if len(np.unique(sheet.reshape(-1, 4), axis=0)) <= 256 else im
    if not (np.array(p.convert("RGBA"))[sheet[..., 3] > 0] == sheet[sheet[..., 3] > 0]).all(): p = im
    buf = io.BytesIO(); p.save(buf, "PNG", optimize=True); urls.append(base64.b64encode(buf.getvalue()).decode())
    print(who, mine, "full", round(float(used.mean()), 2), len(buf.getvalue()) // 1024, "KB")
js = "// ===== ATLAS, TIERS =====\n// Written by art/pack_tiers.py; do not edit. Sheets five and six: the troll's and the orc's later tiers.\n"
js += "export const TIER_FRAMES = Object.freeze(%s);\n" % json.dumps(frames)
js += "export const TIER_SHEETS = Object.freeze([%s]);\n" % ", ".join(f"'data:image/png;base64,{u}'" for u in urls)
open(os.path.join(HERE, "../src/atlas_tiers.js"), "w").write(js)
