"""Rainbow Rancher: the hired hands' later tiers (troll 2 to 4, orc 2 to 4), standing and walking, eight directions.
The walk is walk_cast.py's; what a tier carries (a crook, a ball, cuffs) goes with the body or the hand that holds it.
Run: python3 -I walk_tiers.py troll2 [troll3 ...]   writes out/<name>_stand.png (8 across) and out/<name>_walk.png (8 x 4)
"""
import os, sys, importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
def mod(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, path))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
wc = mod("wc", "walk_cast.py")
KIND = wc.kind

def kind(p):
    z = abs(p[1][2])
    # a held thing well clear of the body is no limb
    if z > 17.5: return None
    # a cuff goes with its hand
    if p[-1] == "iron" and p[0] == "ell" and z > 13 and 10 < p[1][1] < 13: return "hand"
    return KIND(p)
wc.kind = kind

ORC = wc.orc_pose
def orc_pose(parts, f, swing, dip):
    """The orc's walk, with what it holds (hooks, the snare) and its cuffs swung with the hand, and no separate soles."""
    def held(p):
        z = abs(p[1][2]); y = p[1][1]
        return (z >= 12 and y < 31 and p[-1] in ("horn", "band", "rope")) or (p[-1] == "rope" and 9 < z < 11.6 and 15 < y < 19)
    out = ORC([p for p in parts if not held(p)], f, swing, dip)
    out = [p[:-1] + ("shoe",) if p[-1] == "sole" else p for p in out]
    for p in parts:
        if not held(p): continue
        s = 0 if p[1][2] > 0 else 1
        dx = (-swing if f[s][0] > 0 else swing) if abs(f[s][0]) > 1.5 else 0
        out.append(wc.moved(p, (dx, 0), (dx, 0)))
    return out
wc.orc_pose = orc_pose

def make(name):
    who, tier = name[:-1], int(name[-1]) - 1
    tiers = mod("tiers", f"../grim/{who}_tiers.py")
    return getattr(tiers, who)(tier), who

def main(names):
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    for name in names:
        pu, who = make(name); wc.cast_pu = pu; pu.EYE = None
        stand, bad = list(pu.PARTS), 0
        def row(step, dip):
            nonlocal bad
            out = []
            for d in pu.DIR_NAMES:
                img = np.roll(pu.render_dir(wc.cast.yaw_of(pu, d))["img"], dip, 0)
                fails = [f"{c}={v}" for c, v, ok in pu.checks(img) if not ok and not c.startswith("height")]
                ok = wc.cast.style.check(f"{name} {step} {d}", img, "grim")
                if fails or not ok: bad += 1; print("FAIL", name, step, d, fails, ok)
                out.append(img)
            return np.concatenate(out, 1)
        Image.fromarray(row("stand", 0)).save(os.path.join(HERE, f"out/{name}_stand.png"))
        rows = []
        for step in range(wc.STEPS):
            pu.PARTS, dip = wc.pose(who, stand, step)
            rows.append(row(step, dip))
        Image.fromarray(np.concatenate(rows, 0)).save(os.path.join(HERE, f"out/{name}_walk.png"))
        print(name, 40 - bad, "of 40 pass", flush=True)

if __name__ == "__main__":
    main(sys.argv[1:])
