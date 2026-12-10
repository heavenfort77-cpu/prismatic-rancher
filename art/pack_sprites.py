"""Packs the approved 8-direction sprites into the game's one sprite sheet (1024 x 1024) and writes src/atlas.js.
The unicorn's three felt tones become key colours (red 255, green 0, blue 0/80/160, and 240 for the outline of land props) the game repaints per rarity colour.
Run: python3 -I pack_sprites.py   (needs the atlases from grim_cast.py, elder.py --8dir and the approved out/ folders)
"""
import os, io, json, base64, importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("style", os.path.join(HERE, "style.py"))
style = importlib.util.module_from_spec(spec); spec.loader.exec_module(style)
SIZE = 1024
FELT = ["#CFABCC", "#B481AF", "#8A568B"]
# big unicorns are drawn again at this scale, never stretched (src/config.js unicorn.bigScale)
BIG = 1.6
os.makedirs(os.path.join(HERE, "sheet_out"), exist_ok=True)
sheet = np.zeros((SIZE, SIZE, 4), np.uint8)
used = np.zeros((SIZE, SIZE), bool)
frames = {}

def key(a):
    for k, h in enumerate(FELT):
        c = [int(h[i:i + 2], 16) for i in (1, 3, 5)]
        a[(a[..., :3] == c).all(-1) & (a[..., 3] > 0)] = [255, 0, k * 80, 255]
    return a


def put(name, atlas, x, y, size, ground, box=None, ncol=8, rows=1):
    """atlas: 8 square frames in a row. box: (left, top, right, bottom) kept of each frame."""
    l, t, r, b = box or (0, 0, size, size)
    w, h = r - l, b - t
    for d in range(8):
        f = atlas[:, d * size:(d + 1) * size]
        cut = f.copy(); cut[t:b, l:r] = 0
        if cut[..., 3].any(): raise SystemExit(f"{name}: direction {d} is cropped")
        cx, cy = x + (d % ncol) * w, y + (d // ncol) * h
        if used[cy:cy + h, cx:cx + w].any(): raise SystemExit(f"{name}: overlaps another sprite")
        used[cy:cy + h, cx:cx + w] = True
        sheet[cy:cy + h, cx:cx + w] = f[t:b, l:r]
    frames.setdefault(name, dict(x=x, y=y, w=w, h=h, ncol=ncol, ax=size // 2 - l, ay=ground - t))

def load(p): return np.array(Image.open(os.path.join(HERE, p)).convert("RGBA"))

def big_unicorn():
    pu = style.load("pu", "felt-plush-chibi/plush_unicorn.py")
    pu.FRAME, pu.GROUND_ROW, pu.MODEL_SCALE = 112, 98, BIG
    got = {}
    for k in range(8):
        d = pu.render_dir(k * 45.0); got[d["label"]] = d["img"]
    return np.concatenate([got[n] for n in pu.DIR_NAMES], 1)

put("unicorn", key(load("felt-plush-chibi/out/atlas_baked.png")), 0, 0, 64, 55)
put("rancher", load("grim/out/rancher_atlas_baked.png"), 512, 0, 64, 55)
for k in range(4):
    put(f"goblin{k + 1}", load(f"grim/out/goblin{k + 1}_atlas_baked.png"), (k % 2) * 512, 64 + (k // 2) * 64, 64, 55)
for k, who in enumerate(("rancher", "death", "famine", "war", "pestilence", "headless")):
    put("rider", load(f"grim/out/rider_{who}_atlas_baked.png"), (k % 2) * 512, 192 + (k // 2) * 64, 96, 82, (16, 13, 80, 77))
frames["rider"]["ncol"] = 16
put("elder", load("elder/out/elder_atlas_baked.png"), 0, 384, 192, 180, (8, 9, 184, 189), 4)
put("troll", load("grim/out/troll_atlas_baked.png"), 704, 384, 80, 68, None, 4)
put("orc", load("grim/out/orc_atlas_baked.png"), 704, 544, 80, 68, None, 4)
put("big", key(big_unicorn()), 0, 752, 112, 98)
def horn():
    """The grown horn: one fat gold cone, in the Elder's horn colours."""
    pu = style.load("ph", "felt-plush-chibi/plush_unicorn.py")
    pu.FRAME, pu.GROUND_ROW = 32, 29
    pu.RAMPS = {"horn": ["#FFF3B0", "#F5C93F", "#CF9326", "#7E4E1A"]}; pu.MATS = ["horn"]
    pu.PARTS = [pu.C((0, 3, 0), (2.5, 24, 0), 4.6, 0.9, "horn")]
    pu.add_details = lambda img, R, vg, D: img
    pu.stitch_pass = lambda img, m, o: (img, (np.zeros(img.shape[:2], bool),) * 2)
    return pu.render_dir(0.0)["img"]

h = horn(); sheet[864:896, 0:32] = h
frames["horn"] = dict(x=0, y=864, w=32, h=32, ncol=1, ax=16, ay=29)
# land props from the approved meadow's own drawing code, upright, with the felt key for colours that change
S = style.load("scn", "scenes/scenes_round2.py")
KEYED = {"lollipop": S.LOLLY_R, "gumdrop": S.GUM}

def prop(name, x, w, h, fn, keyed=()):
    g = np.zeros((S.H, S.W, 3), np.uint8); g[:] = (1, 2, 3)
    sc = S.Scene(g); sc.shadow = lambda *a: None
    fn(sc, 160, 120); img = sc.render()
    a = (img != (1, 2, 3)).any(-1)
    out = np.dstack([img, np.where(a, 255, 0).astype(np.uint8)])
    for k, hexa in enumerate(keyed):
        c = [int(hexa[i:i + 2], 16) for i in (1, 3, 5)]
        out[(img == c).all(-1) & a] = [255, 0, k * 80, 255]
    l, t = 160 - w // 2, 120 + 3 - h
    cut = out.copy(); cut[t:t + h, l:l + w] = 0
    if cut[..., 3].any() or used[960:960 + h, x:x + w].any(): raise SystemExit(f"{name}: cropped or overlapping")
    used[960:960 + h, x:x + w] = True
    sheet[960:960 + h, x:x + w] = out[t:t + h, l:l + w]
    frames[name] = dict(x=x, y=960, w=w, h=h, ncol=1, ax=w // 2, ay=h - 3)

prop("lollipop", 0, 32, 64, lambda sc, x, y: S.lollipop_tree(sc, x, y, 13), KEYED["lollipop"])
prop("gumdrop", 32, 48, 48, lambda sc, x, y: S.gumdrop(sc, x, y, 21), KEYED["gumdrop"])
prop("stalk", 80, 32, 64, lambda sc, x, y: S.bean_stalk(sc, x, y, 46))
# the 28 crops, then a sprout
strip = load("crops/out/crops_strip_1x.png")
def sprout():
    cr = style.load("crops", "crops/crops.py"); pu = cr.pu
    pu.RAMPS = {"leaf": cr.LEAF}; pu.MATS = ["leaf"]
    pu.PARTS = cr.leaves(5, 2, 9) + [cr.stem(0, 0, 0, 7, 1.3), pu.E((-2.6, 8, 0), (3, 1.6, 2), "leaf"), pu.E((2.6, 8.6, 0), (3, 1.6, 2), "leaf")]
    return pu.render_dir(0.0)["img"]
cells = [strip[:, k * 48:(k + 1) * 48] for k in range(28)] + [sprout()]
for k, c in enumerate(cells):
    x, y = 32 + (k % 20) * 48, 864 + (k // 20) * 48
    if used[y:y + 48, x:x + 48].any(): raise SystemExit("crops overlap")
    used[y:y + 48, x:x + 48] = True
    sheet[y:y + 48, x:x + 48] = c
frames["crop"] = dict(x=32, y=864, w=48, h=48, ncol=20, ax=24, ay=42)
# ---- sheet two: the yard, the tools and the marks (yard.py), packed in rows
yard = style.load("yard", "yard/yard.py")
P = yard.all_pieces()
sheet2 = np.zeros((SIZE, SIZE, 4), np.uint8)

def strip_of(names, w, h):
    """Pieces that share one card: cells of one size side by side, feet together."""
    out = np.zeros((h, w * len(names), 4), np.uint8)
    for k, n in enumerate(names):
        img, ax, ay = P.pop(n)
        x, y = k * w + w // 2 - ax, h - 2 - ay
        if x < k * w or y < 0 or x + img.shape[1] > (k + 1) * w or y + img.shape[0] > h: raise SystemExit(f"{n}: too big for its cell {img.shape}")
        out[y:y + img.shape[0], x:x + img.shape[1]] = img
    return out

todo = {}
for name, names, w, h in (("mark", ("bang", "cork"), 14, 26), ("bin", ("bin0", "bin1", "bin2"), 40, 38), ("clamp", ("clampOpen", "clampShut"), 38, 28), ("crystal", ("crystal0", "crystal1", "crystal2"), 44, 50)):
    todo[name] = (strip_of(names, w, h), w // 2, h - 2, len(names))
for n, (img, ax, ay) in P.items(): todo[n] = (img, ax, ay, 1)
todo["cart"] = (np.concatenate(yard.cart_dirs(), 1), 24, 40, 8)
todo["keeper"] = (load("chibi-folk/cocolito_out/cocolito_atlas_baked.png")[:, 128:192], 32, 55, 1)
x = y = row = 0
for n, (img, ax, ay, cells) in sorted(todo.items(), key=lambda t: -t[1][0].shape[0]):
    h, w = img.shape[:2]
    if x + w > SIZE: x, y, row = 0, y + row + 1, 0
    if y + h > SIZE: raise SystemExit("sheet two is full")
    sheet2[y:y + h, x:x + w] = img
    frames[n] = dict(x=x + SIZE, y=y, w=w // cells, h=h, ncol=cells, ax=ax, ay=ay)
    x += w + 1; row = max(row, h)
im2 = Image.fromarray(sheet2)
im2.save(os.path.join(HERE, "sheet_out/atlas2.png"))
buf2 = io.BytesIO(); im2.save(buf2, "PNG", optimize=True)
print("sheet two used to row", y + row, "PNG", len(buf2.getvalue()) // 1024, "KB")
im = Image.fromarray(sheet)
n = len(np.unique(sheet[sheet[..., 3] > 0][:, :3], axis=0))
buf = io.BytesIO(); im.save(buf, "PNG", optimize=True)
im.save(os.path.join(HERE, "sheet_out/atlas.png"))
js = "// ===== ATLAS =====\n// Written by art/pack_sprites.py; do not edit. The sprite sheet and where each sprite sits in it, in pixels.\n"
js += "export const ATLAS_SIZE = %d;\nexport const FRAMES = Object.freeze(%s);\n" % (SIZE, json.dumps(frames))
js += "export const ATLAS2_PNG = 'data:image/png;base64,%s';\n" % base64.b64encode(buf2.getvalue()).decode()
js += "export const ATLAS_PNG = 'data:image/png;base64,%s';\n" % base64.b64encode(buf.getvalue()).decode()
open(os.path.join(HERE, "../src/atlas.js"), "w").write(js)
print(f"{len(frames)} sprites, {n} colours, PNG {len(buf.getvalue()) // 1024} KB, half-transparent pixels {int(((sheet[..., 3] > 0) & (sheet[..., 3] < 255)).sum())}")
print(json.dumps(frames))
