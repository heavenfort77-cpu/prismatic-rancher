"""Packs the walks (W1), the worn trait marks (W2) and the seven trait icons into sheets three and four and writes src/atlas_walk.js.
Sheets one and two, with every approved standing sprite, are not touched. Felt tones become key colours as in pack_sprites.py.
Run: python3 -I pack_walk.py   (after walk/walk_unicorn.py, walk_unicorn.py big, walk_cast.py, marks_unicorn.py and marks_unicorn.py big)
"""
import os, io, json, base64
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SIZE, FIRST = 1024, 2
FELT = ["#CFABCC", "#B481AF", "#8A568B"]
TRAITS = ["fizz", "heat", "spike", "swirl", "puff", "hush", "glow"]
rgb = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]

def load(p): return np.array(Image.open(os.path.join(HERE, "walk/out", p)).convert("RGBA"))

def key(a):
    a = a.copy()
    for k, h in enumerate(FELT):
        a[(a[..., :3] == rgb(h)).all(-1) & (a[..., 3] > 0)] = [255, 0, k * 80, 255]
    return a

def crop(a, size, ground):
    """Every cell cut to the one box that holds them all: (picture, cell w, cell h, anchor x, anchor y)."""
    n, rows = a.shape[1] // size, a.shape[0] // size
    cells = [[a[r * size:(r + 1) * size, c * size:(c + 1) * size] for c in range(n)] for r in range(rows)]
    on = np.any([[c[..., 3] > 0 for c in r] for r in cells], axis=(0, 1))
    ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]
    t, b, l, r_ = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    pic = np.concatenate([np.concatenate([c[t:b, l:r_] for c in r], 1) for r in cells], 0)
    return pic, int(r_ - l), int(b - t), int(size // 2 - l), int(ground - t)

# ---- the seven icons, one per mark; o is the outline
ICON = {
"fizz": ("""
....ooo....
...oWBBo...
.o.oBBBo...
oWoobBBo...
oBo.ooo....
.o.....ooo.
..oo..oWBBo
.oWBo.oBBBo
.oBBo.oBBbo
..oo...ooo.
...........""", dict(W="#FFFFFF", B="#A6F0E4", b="#5FCB86")),
"heat": ("""
.....o.....
....oFo....
....oFFo.o.
.o.oFFFooFo
oFooFFFFFFo
oFFFFEEFFFo
oFFFEEEEFFo
oFFEEYYEFFo
.oFEYYYEFo.
..oFYYYFo..
...ooooo...""", dict(F="#FF7A2B", E="#F2C641", Y="#FFE58A")),
"spike": ("""
.....o.....
.....oo....
....oWo....
....oGWo...
.o..oWGo.o.
.oo.oWWo.oo
oWo.oGWooWo
oGWooWGooGo
oWGooWWoGWo
oWWooGWoWWo
.ooooooooo.""", dict(W="#FFFFFF", G="#E2B850")),
"swirl": ("""
...ooooo...
..oCCCCCo..
.oCMMMMCCo.
oCMCCCCMCCo
oMCCMMCCMCo
oMCMCCMCMCo
oMCMCMMCMCo
oCMCCCCMCCo
.oCMMMMCCo.
..oCCCCCo..
...ooooo...""", dict(C="#FFF3E6", M="#DE4FAE")),
"puff": ("""
...........
...ooo.oo..
..oWWWoWWo.
.oWWWWWWWPo
oWWWWPWWWPo
oWWPWWWWPPo
oPWWWWPWWPo
.oPPWWWWPo.
..oQPPPQo..
...ooooo...
...........""", dict(W="#FFFFFF", P="#FFE0F0", Q="#F48CCF")),
"hush": ("""
...oooo....
..oBBBBoo..
.oBBBBBBBo.
oLBBBBDBBBo
oLBBBDooDBo
oLBBBDo.oo.
oLBBBBDooo.
oWWWWWWWWo.
oWWWWWWoWWo
.ooooooVWWo
.......ooo.""", dict(B="#5C9BEB", L="#9CCBFF", D="#3E6FBF", W="#FFFFFF", V="#C2B4CA")),
"glow": ("""
.....o.....
....oYo....
....oYo....
...oYWYo...
.oooYWYooo.
oYYYWWWYYYo
.oooYWYooo.
...oYWYo...
....oYo....
....oYo....
.....o.....""", dict(Y="#F2C641", W="#FFFFFF")),
}

def icons():
    out = np.zeros((11, 11 * 7, 4), np.uint8)
    for k, t in enumerate(TRAITS):
        art, pal = ICON[t]; rows = art.strip("\n").split("\n"); pal = dict(pal, o="#5E3463")
        if len(rows) != 11 or any(len(r) != 11 for r in rows): raise SystemExit(f"icon {t}: not 11 x 11 {[len(r) for r in rows]}")
        for y, r in enumerate(rows):
            for x, c in enumerate(r):
                if c != ".": out[y, k * 11 + x] = rgb(pal[c]) + [255]
    return out

todo = {}
for n, f, size, ground, keyed in (("unicornWalk", "unicorn_walk.png", 64, 55, 1), ("bigWalk", "big_walk.png", 112, 98, 1), ("rancherWalk", "rancher_walk.png", 64, 55, 0),
        *((f"goblin{k}Walk", f"goblin{k}_walk.png", 64, 55, 0) for k in (1, 2, 3, 4)), ("trollWalk", "troll_walk.png", 80, 68, 0), ("orcWalk", "orc_walk.png", 80, 68, 0),
        *((f"mark{k}", f"mark_{t}.png", 64, 55, 1) for k, t in enumerate(TRAITS)), *((f"bigMark{k}", f"big_mark_{t}.png", 112, 98, 1) for k, t in enumerate(TRAITS))):
    a = load(f)
    todo[n] = crop(key(a) if keyed else a, size, ground) + (8,)
todo["trait"] = (icons(), 11, 11, 0, 0, 7)
print("area", sum(p[0].shape[0] * p[0].shape[1] for p in todo.values()) / SIZE ** 2, "sheets")

# each piece at the first free spot, top to bottom, tallest first
sheets, used, frames = [], [], {}
for n, (pic, w, h, ax, ay, ncol) in sorted(todo.items(), key=lambda t: (-t[1][0].shape[0], -t[1][0].shape[1])):
    H, W = pic.shape[:2]; spot = None
    for k in range(len(sheets) + 1):
        if k == len(sheets): sheets.append(np.zeros((SIZE, SIZE, 4), np.uint8)); used.append(np.zeros((SIZE, SIZE), bool))
        s = np.pad(np.cumsum(np.cumsum(used[k], 0), 1), ((1, 0), (1, 0)))
        free = s[H:, W:] - s[:-H, W:] - s[H:, :-W] + s[:-H, :-W] == 0
        if free.any(): y, x = np.argwhere(free)[0]; spot = k, int(y), int(x); break
    k, y, x = spot
    used[k][y:y + H, x:x + W] = True; sheets[k][y:y + H, x:x + W] = pic
    frames[n] = dict(x=x + SIZE * (FIRST + k), y=y, w=w, h=h, ncol=ncol, ax=ax, ay=ay)
js = "// ===== ATLAS, WALKS AND MARKS =====\n// Written by art/pack_walk.py; do not edit. Sheets three on: the walks, the worn trait marks and the trait icons.\n"
js += "export const WALK_FRAMES = Object.freeze(%s);\n" % json.dumps(frames)
urls = []
for k, s in enumerate(sheets):
    im = Image.fromarray(s); im.save(os.path.join(HERE, f"sheet_out/atlas{FIRST + 1 + k}.png"))
    p = im.quantize(256, dither=0) if len(np.unique(s.reshape(-1, 4), axis=0)) <= 256 else im
    if not (np.array(p.convert("RGBA"))[s[..., 3] > 0] == s[s[..., 3] > 0]).all(): p = im
    buf = io.BytesIO(); p.save(buf, "PNG", optimize=True); urls.append(base64.b64encode(buf.getvalue()).decode())
    print("sheet", FIRST + 1 + k, "colours", len(np.unique(s[s[..., 3] > 0], axis=0)), "full", round(float(used[k].mean()), 2), len(buf.getvalue()) // 1024, "KB")
js += "export const WALK_SHEETS = Object.freeze([%s]);\n" % ", ".join(f"'data:image/png;base64,{u}'" for u in urls)
open(os.path.join(HERE, "../src/atlas_walk.js"), "w").write(js)
# the rule: a unicorn with any three marks stays within 32 colours
st = np.array(Image.open(os.path.join(HERE, "felt-plush-chibi/out/atlas_baked.png")).convert("RGBA")); M = [load(f"mark_{t}.png") for t in TRAITS]
from itertools import combinations
worst = 0
for c in combinations(range(7), 3):
    for d in range(8):
        a = st[:, d * 64:d * 64 + 64].copy()
        for k in c:
            m = M[k][:, d * 64:d * 64 + 64]; a[m[..., 3] > 0] = m[m[..., 3] > 0]
        worst = max(worst, len(np.unique(a[a[..., 3] > 0][:, :3], axis=0)))
print("most colours on a unicorn with three marks:", worst, "PASS" if worst <= 32 else "FAIL")
for n in todo: print(n, todo[n][1:5], end="; ")
