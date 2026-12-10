"""Prismatic Rancher W2: the seven trait marks, worn on the plush unicorn. Each is a few more parts in the approved unicorn's parts list, so light, outline and pixel size match.
A mark's overlay is only the pixels it changes; its felt pixels keep the rarity key colours.
Run: python3 -I marks_unicorn.py   writes out/mark_<trait>.png (8 directions)
"""
import os, sys, importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("walk", os.path.join(HERE, "walk_unicorn.py"))
walk = importlib.util.module_from_spec(spec); spec.loader.exec_module(walk)

# ---------------- CONFIG ----------------
# trait bit order (src/genes.js)
TRAITS = ["fizz", "heat", "spike", "swirl", "puff", "hush", "glow"]
# marks on the head: they take the head's extra nod
ON_HEAD = {"hush", "glow"}
# four tones each: light, base, shadow, outline. Nearly all are the unicorn's own yarn, horn and muzzle tones, so a unicorn with any three marks stays within 32 colours
DARK = "#5E3463"
RAMPS = {
    "bubble":  ["#FFFFFF", "#A6F0E4", "#5FCB86", DARK],
    "flame":   ["#F2C641", "#FF7A2B", "#D9421F", DARK],
    "ember":   ["#FFE58A", "#F2C641", "#C99A2A", DARK],
    "candy":   ["#FFFFFF", "#FFF3E6", "#DDBCAF", DARK],
    "swirl":   ["#DE4FAE", "#DE4FAE", "#AE2F84", DARK],
    "cotton":  ["#FFFFFF", "#FFE0F0", "#F48CCF", DARK],
    "cap":     ["#9CCBFF", "#5C9BEB", "#3E6FBF", DARK],
    "trim":    ["#FFFFFF", "#ECE4EE", "#C2B4CA", DARK],
    "star":    ["#FFFFFF", "#FFE58A", "#F2C641", DARK],
}
# ---------------- end CONFIG ----------------

def swirl_disc(pu, c, axis, r=5.4):
    """A lollipop swirl sewn on: a thin disc facing +-axis (0 x, 2 z) with a spiral on top."""
    c = np.array(c, float); sign = 1 if c[axis] > 0 else -1
    rad = np.array([r, r, r]); rad[axis] = 1.5
    out = [pu.E(c, rad, "candy")]
    up, side = 1, 2 - axis
    pts = []
    for k in range(13):
        a = 0.6 + k / 12 * 2 * np.pi * 1.35; q = 0.3 + k / 12 * (r - 1.2)
        p = c.copy(); p[side] += q * np.cos(a); p[up] += q * np.sin(a); p[axis] += sign * 1.0
        pts.append(p)
    return out + [pu.C(a, b, 1.05, 1.05, "swirl") for a, b in zip(pts, pts[1:])]

def mark_parts(pu, t):
    E, C = pu.E, pu.C
    if t == "fizz":
        return [E((-11, 32.5, 11.5), (3.9, 3.9, 3.9), "bubble"), E((-17, 38.5, -11), (3.3, 3.3, 3.3), "bubble"), E((-21.5, 30, 2), (2.6, 2.6, 2.6), "bubble"), E((-13, 41, 7), (2.2, 2.2, 2.2), "bubble")]
    if t == "heat":
        # the rump is on fire: five tongues fanned so some show past the head from the front
        out = [E((-15.5, 19, 0), (4.5, 5.5, 7.0), "flame")]
        for s in (1, -1):
            out += [C((-14, 19, 5 * s), (-18, 36, 14 * s), 4.0, 0.4, "flame"), C((-16, 20, 2 * s), (-22, 41, 6 * s), 3.8, 0.4, "flame"), C((-15, 16, 6.5 * s), (-24, 24, 13 * s), 3.2, 0.4, "flame"),
                    C((-17, 17, 5 * s), (-21, 29, 9.5 * s), 3.2, 0.5, "ember")]
        return out + [C((-19, 18, 0), (-24, 31, 0), 3.0, 0.5, "ember")]
    if t == "spike":
        out = []
        for s in (1, -1):
            out += [C((4, 24, 6 * s), (3, 35, 14 * s), 2.9, 0.5, "horn"), C((-4, 24, 6 * s), (-6, 36, 13.5 * s), 2.9, 0.5, "horn"), C((-11, 21, 5 * s), (-16, 32, 12 * s), 2.9, 0.5, "horn")]
        return out
    if t == "swirl":
        out = []
        for c, ax in (((1, 18, 10.0), 2), ((1, 18, -10.0), 2), ((14.2, 15.5, 0), 0), ((-13.0, 18, 6.0), 0), ((-13.0, 18, -6.0), 0)):
            out += swirl_disc(pu, c, ax, 5.4 if ax == 2 else 4.6)
        return out
    if t == "puff":
        out = []
        for k in range(10):
            a = k / 10 * 2 * np.pi
            out.append(E((9 - 3.0 * np.cos(a), 22.0 + 7.5 * np.cos(a), 10.2 * np.sin(a)), (4.0, 4.0, 4.0), "cotton"))
        return out
    if t == "hush":
        # a nightcap that flops to one side, so its bobble shows from the front
        return [E((9.5, 38.5, 0), (6.6, 2.6, 7.6), "trim"), C((8.5, 41, 0), (2, 47.5, 4), 5.8, 3.0, "cap"), C((2, 47.5, 4), (-3, 42, 10), 3.0, 1.8, "cap"), E((-4, 38.5, 11), (3.2, 3.2, 3.2), "trim")]
    if t == "glow":
        # a star on the horn's tip and one on the tail's end
        out = []
        for c, r in (((19, 43.5, 0), 5.6), ((-20, 10.5, 0), 5.0)):
            c = np.array(c, float); out.append(E(c, (2.6, 2.6, 2.6), "star"))
            for ax in range(3):
                d = np.zeros(3); d[ax] = r
                out += [C(c, c + d, 2.2, 0.4, "star"), C(c, c - d, 2.2, 0.4, "star")]
        return out
    raise KeyError(t)

class Mats(list):
    """The material list; its numbers only feed the unused material map, which has room for eight."""
    def index(self, m): return min(7, list.index(self, m))

BARE = {}

def overlay(pu, t, dirs=range(8)):
    """{direction: RGBA overlay} of one mark on the standing unicorn."""
    pu.MATS = Mats(pu.MATS)
    for n, r in RAMPS.items():
        if n not in pu.RAMPS: pu.RAMPS[n] = r; pu.MATS.append(n)
    out = {}
    for k in dirs:
        pu.PARTS = list(pu.STAND); pu.nod = 0.0
        if k not in BARE: BARE[k] = pu.render_dir(k * 45.0)
        a = BARE[k]
        pu.PARTS = list(pu.STAND) + mark_parts(pu, t)
        b = pu.render_dir(k * 45.0)
        d = (a["img"] != b["img"]).any(-1) & (b["img"][..., 3] > 0)
        o = np.where(d[..., None], b["img"], 0).astype(np.uint8)
        if o[0].any() or o[-1].any() or o[:, 0].any() or o[:, -1].any(): print("cropped:", t, a["label"])
        out[a["label"]] = o
    return out

if __name__ == "__main__":
    big = "big" in sys.argv
    pu = walk.load_unicorn(big)
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    for t in [a for a in sys.argv[1:] if a in TRAITS] or TRAITS:
        o = overlay(pu, t)
        Image.fromarray(np.concatenate([o[n] for n in pu.DIR_NAMES], 1)).save(os.path.join(HERE, f"out/{'big_' if big else ''}mark_{t}.png"))
        print(t, [int((o[n][..., 3] > 0).sum()) for n in pu.DIR_NAMES], flush=True)
