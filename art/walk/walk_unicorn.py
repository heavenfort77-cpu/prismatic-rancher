"""Prismatic Rancher W1: the plush unicorn's walk. Four drawings a direction, every one drawn again from the approved parts list (never stretched).
0 contact (near fore and far hind ahead), 1 pass (the other pair lifted), 2 contact (swapped), 3 pass (swapped).
The body is the approved standing body to the pixel: only legs, tail and head move, and the whole sprite dips.
Run: python3 -I walk_unicorn.py   writes out/unicorn_walk.png (8 directions across, 4 steps down)
"""
import os, sys, importlib.util
import numpy as np
from PIL import Image

# ---------------- CONFIG ----------------
# how far a planted foot reaches ahead of and behind its hip, in art pixels (the stride is four times this)
REACH = 5.0
# how high a passing foot lifts, art pixels
LIFT = 4.5
# how far the body dips when the feet are apart, art pixels
DIP = 1
# how far the head nods past the body on a contact, art pixels
NOD = 1.0
# tail swing to each side, art pixels
SWISH = 2.2
# height of the hip and of the ankle on the model
HIP, ANKLE = 11.5, 1.8
# ---------------- end CONFIG ----------------
HERE = os.path.dirname(os.path.abspath(__file__))
STEPS = 4

BIG = 1.6

def load_unicorn(big=False):
    spec = importlib.util.spec_from_file_location("pu", os.path.join(HERE, "../felt-plush-chibi/plush_unicorn.py"))
    pu = importlib.util.module_from_spec(spec); spec.loader.exec_module(pu)
    if big: pu.FRAME, pu.GROUND_ROW, pu.MODEL_SCALE = 112, 98, BIG
    old_sd, old_vis = pu.part_sd, pu.visible
    pu.nod = 0.0
    def part_sd(p, part):
        # a leg: an ellipsoid leaning fore and aft by an angle about its own centre
        if part[0] != "lean": return old_sd(p, part)
        c, s = np.cos(part[3]), np.sin(part[3])
        q = p - part[1]
        q = np.stack([c * q[..., 0] + s * q[..., 1], -s * q[..., 0] + c * q[..., 1], q[..., 2]], -1)
        return pu.sd_ell(q, np.zeros(3), part[2])
    def visible(R, vg, D, pt):
        # eyes and nostril go with the nodding head
        if pt[0] > 10: pt = (pt[0], pt[1] - pu.nod, pt[2])
        return old_vis(R, vg, D, pt)
    pu.part_sd, pu.visible = part_sd, visible
    pu.STAND = list(pu.PARTS)
    return pu

def leg(x, z, dx, lift, dip):
    """One leg with its foot dx ahead of the hip and lift off the ground, in the dipped body's own frame."""
    hip = np.array([x, HIP, z]); foot = np.array([x + dx, ANKLE + lift + dip, z])
    mid = (hip + foot) / 2
    lean = -np.arctan2(foot[0] - hip[0], hip[1] - foot[1])
    long = np.hypot(*(hip - foot)[:2]) / 2 + 1.65
    return [("lean", mid, np.array([3.8, long, 3.8]), -lean, "felt"), ("ell", foot, np.array([3.9, 2.0, 3.9]), "felt")]

def pose(pu, step):
    """Sets the parts for a step; returns how many whole pixels the drawing dips (the big unicorn, drawn larger, dips 2)."""
    dip = int(round(DIP * pu.MODEL_SCALE)) if step % 2 == 0 else 0
    soft = dip / pu.MODEL_SCALE
    nod = NOD * round(pu.MODEL_SCALE) / pu.MODEL_SCALE if step % 2 == 0 else 0.0
    sway = {0: 1.0, 1: 0.0, 2: -1.0, 3: 0.0}[step] * SWISH
    parts = []
    for k, p in enumerate(pu.STAND[:14]):
        c = p[1].copy()
        if k in (1, 2, 3, 4, 5, 6, 7): c[1] -= nod
        if k == 8: c[1] -= nod * 0.5
        if k in (11, 12, 13): c[2] += sway * (0.3, 0.7, 1.0)[k - 11]
        if p[0] == "cone":
            b = p[2].copy(); b[1] -= nod
            parts.append(("cone", c, b) + p[3:])
        else: parts.append(("ell", c) + p[2:])
    for x in (8.5, -8.5):
        for z in (5.5, -5.5):
            # the trot's pair: fore and hind feet on opposite sides move together
            one = (x > 0) == (z > 0)
            if step in (0, 2): dx, up = (REACH if one == (step == 0) else -REACH), 0.0
            else:
                held = one == (step == 3)
                dx, up = (1.5 if held else 0.0), (LIFT if held else 0.0)
            parts += leg(x, z, dx, up, soft)
    pu.PARTS = parts
    pu.nod = nod
    return dip

def walk_rows(pu):
    """rows[step][direction name] = RGBA frame."""
    rows = []
    for s in range(STEPS):
        dip = pose(pu, s)
        got = {}
        for k in range(8):
            d = pu.render_dir(k * 45.0)
            img = np.roll(d["img"], dip, 0)
            if img[0].any(): raise SystemExit("walk: cropped")
            got[d["label"]] = img
        rows.append([got[n] for n in pu.DIR_NAMES])
    return rows

if __name__ == "__main__":
    big = "big" in sys.argv
    pu = load_unicorn(big)
    rows = walk_rows(pu)
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    Image.fromarray(np.concatenate([np.concatenate(r, 1) for r in rows], 0)).save(os.path.join(HERE, "out/big_walk.png" if big else "out/unicorn_walk.png"))
    bad = 0
    for s, r in enumerate(rows):
        for n, img in zip(pu.DIR_NAMES, r):
            fails = [f"{c}={v}" for c, v, ok in pu.checks(img) if not ok and not (big and c.startswith("height"))]
            if fails: bad += 1; print("FAIL", s, n, fails)
    print("gates", 32 - bad, "of 32 frames pass")
