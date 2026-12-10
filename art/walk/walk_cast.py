"""Prismatic Rancher W1: the walk of everyone on two legs (rancher, four goblins, troll, orc), from the approved grim models.
Four steps as the unicorn's: 0 contact, 1 pass, 2 contact swapped, 3 pass swapped. The body is the standing sprite; legs and free arms move and the figure dips.
Run: python3 -I walk_cast.py [name ...]   writes out/<name>_walk.png (8 directions across, 4 steps down)
"""
import os, sys, importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("cast", os.path.join(HERE, "../grim/grim_cast.py"))
cast = importlib.util.module_from_spec(spec); spec.loader.exec_module(cast)

# ---------------- CONFIG ----------------
# foot reach ahead of and behind the hip, foot lift, arm swing; art pixels
GAIT = {"rancher": (3.4, 2.6, 3.0), "goblin": (3.2, 2.4, 2.6), "troll": (4.6, 2.8, 2.6), "orc": (4.4, 3.4, 3.4)}
# whole pixels the figure dips when the feet are apart
DIP = 1
# ---------------- end CONFIG ----------------
STEPS = 4

def feet(step, reach, lift):
    """(ahead, up) of the left (z > 0) and right foot."""
    if step == 0: return (reach, 0), (-reach, 0)
    if step == 1: return (0, 0), (1.0, lift)
    if step == 2: return (-reach, 0), (reach, 0)
    return (1.0, lift), (0, 0)

def moved(p, a=(0, 0), b=(0, 0)):
    """The part with its start (or centre) moved by a and, for a cone, its end by b; each (x, y)."""
    q = list(p); q[1] = p[1] + np.array([a[0], a[1], 0.0])
    if p[0] == "cone": q[2] = p[2] + np.array([b[0], b[1], 0.0])
    return tuple(q)

def kind(p):
    """leg, foot, arm, hand or None, by where the part sits."""
    z = abs(p[1][2])
    if p[0] == "cone":
        if p[1][1] <= 14 and p[2][1] <= 6 and z > 1: return "leg"
        if 16 <= p[1][1] <= 32 and z >= 5 and p[2][1] < p[1][1] - 5 and p[-1] in ("skin", "hoodie"): return "arm"
    elif p[1][1] <= 3 and 1 < z < 8 and p[-1] != "tool": return "foot"
    elif z >= 6.8 and 6 <= p[1][1] <= 16 and p[-1] in ("skin", "glove"): return "hand"
    return None

def orc_pose(parts, f, swing, dip):
    """The orc stands mid-stride, so its legs are built again from the hip."""
    import math
    out = []
    for p in parts:
        mat, z, y = p[-1], p[1][2], p[1][1]
        if y < 14 and mat in ("shorts", "skin", "shoe", "sole") and abs(z) < 5 and not (mat == "shorts" and y > 13.8): continue
        s = 0 if z > 0 else 1
        free = abs(z) >= 8 and 13 <= y <= 27 and mat in ("skin", "band")
        if free:
            dx = -swing * (f[s][0] > 0) + swing * (f[s][0] < 0) if abs(f[s][0]) > 1.5 else 0
            t = lambda yy: max(0.0, min(1.0, (26.5 - yy) / 12.0))
            p = moved(p, (dx * t(p[1][1]), 0), (dx * t(p[2][1]), 0) if p[0] == "cone" else (0, 0))
        out.append(p)
    E, C = cast_pu.E, cast_pu.C
    for s, z in ((0, 1), (1, -1)):
        dx, up = f[s]; up += dip
        knee = (0.9 + dx * 0.55 + (1.6 if up > dip else 0), 9.6 + up * 0.5, 3.4 * z)
        ankle = (-0.6 + dx, 4.0 + up, 3.6 * z)
        out += [C((0.6, 13.4, 3.0 * z), knee, 3.1, 2.7, "shorts"), C(knee, ankle, 2.2, 1.8, "skin"), E((1.0 + dx, 2.6 + up, 3.7 * z), (4.6, 2.2, 2.6), "shoe"), E((1.0 + dx, 0.9 + up, 3.7 * z), (4.9, 0.9, 2.8), "sole")]
    return out

cast_pu = None

def pose(name, stand, step):
    reach, lift, swing = GAIT[name.rstrip("1234")]
    dip = DIP if step % 2 == 0 else 0
    f = feet(step, reach, lift)
    if name == "orc": return orc_pose(stand, f, swing, dip), dip
    tool = name.startswith("goblin")
    out = []
    for p in stand:
        k, s = kind(p), 0 if p[1][2] > 0 else 1
        dx, up = f[s]; up += dip
        arm = 0.0 if abs(dx) <= 1 or (tool and s == 0) else (-swing if dx > 0 else swing)
        if k == "leg": p = moved(p, (0, 0), (dx, up))
        elif k == "foot": p = moved(p, (dx, up))
        elif k == "arm": p = moved(p, (0, 0), (arm, 0.4 if arm else 0))
        elif k == "hand": p = moved(p, (arm, 0.4 if arm else 0))
        out.append(p)
    return out, dip

def main(names):
    global cast_pu
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    for name in names:
        pu = cast.CAST[name](); cast_pu = pu; pu.EYE = None
        stand = list(pu.PARTS); n = [kind(p) for p in stand]
        if name != "orc" and (n.count("leg") != 2 or n.count("foot") != 2 or n.count("arm") != 2 or n.count("hand") != 2): raise SystemExit(f"{name}: parts not found {n}")
        rows, bad = [], 0
        for step in range(STEPS):
            pu.PARTS, dip = pose(name, stand, step)
            row = []
            for d in pu.DIR_NAMES:
                img = np.roll(pu.render_dir(cast.yaw_of(pu, d))["img"], dip, 0)
                fails = [f"{c}={v}" for c, v, ok in pu.checks(img) if not ok and not c.startswith("height")]
                ok = cast.style.check(f"{name} {step} {d}", img, "grim")
                if fails or not ok: bad += 1; print("FAIL", name, step, d, fails, ok)
                row.append(img)
            rows.append(np.concatenate(row, 1))
        Image.fromarray(np.concatenate(rows, 0)).save(os.path.join(HERE, f"out/{name}_walk.png"))
        print(name, 32 - bad, "of 32 pass", flush=True)

if __name__ == "__main__":
    main(sys.argv[1:] or list(cast.CAST))
