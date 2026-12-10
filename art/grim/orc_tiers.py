"""Rainbow Rancher: the orc's four tiers (owner 2026-12-11). Tier 1 is the approved orc, untouched. Lean and fast where the
troll is big and slow: each tier is faster, sharper and better armed for catching strays. Candy only, no blood.
Sample first; not in the game until the owner says yes.   Run: python3 -I orc_tiers.py out
"""
import sys, os, math, importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("cast", os.path.join(HERE, "grim_cast.py"))
cast = importlib.util.module_from_spec(spec); spec.loader.exec_module(cast)

# ---------------- CONFIG ----------------
NAMES = ["Runner", "Tracker", "Snatcher", "Bounty Hunter"]
SCALE = [1.12, 1.16, 1.2, 1.25]
SKIN = [None, ["#86997E", "#5E745E", "#415443", "#1E2A22"], ["#7A8B72", "#536652", "#384838", "#182018"], ["#6E7A68", "#4A5648", "#313B30", "#141A14"]]
VEST = [None, ["#9A8254", "#735E38", "#524228", "#282012"], ["#6E5A48", "#4E3E32", "#362A22", "#1C1612"], ["#4E4450", "#383038", "#261F28", "#120E14"]]
IRON = ["#8A8794", "#62606E", "#42404C", "#1E1C26"]
STAIN = ["#D978A0", "#6FA6C8"]
EMBER, GLOW, GLOW_HOT = "#F08A3C", "#FF5A4A", "#E6DCC4"
# ---------------- end CONFIG ----------------

def orc(i):
    pu = cast.worker("orc")
    if i == 0: return pu
    E, C = pu.E, pu.C
    R = pu.RAMPS
    R["skin"], R["vest"] = list(SKIN[i]), list(VEST[i])
    # the shoes' white soles and stripes give way to one dull tone; bone and iron take their place
    P = [p[:-1] + ("shoe",) if p[-1] == "sole" else p for p in pu.PARTS]
    R.pop("sole"); R["shoe"] = ["#6A5642", "#544331", "#3A2E22", "#1C1610"]
    R["horn"] = ["#E6DCC4", "#BFB296", "#8C8066", "#453C30"]
    if i >= 2: R["rope"] = list(IRON)
    up = 0.6 * i
    # longer ears, longer tusks, a heavier brow
    for s in (1, -1):
        P += [C((0.5, 38.2, 11.8 * s), (-1.5 - i, 39.4 + up, (13.0 + i) * s), 0.8, 0.4, "skin"),
              C((10.6, 29.4, 3.6 * s), (12.6, 31.6 + 1.1 * i, (4.4 + 0.3 * i) * s), 1.0 + 0.1 * i, 0.4, "horn")]
    P += [E((10.2, 36.0 - 0.15 * i, 0), (2.4, 1.0 + 0.25 * i, 5.8), "skin")]
    # the topknot grows into a mohawk
    for k in range(i + 1):
        P.append(C((2.0 - 3.2 * k, 41.5 - 0.5 * k, 0), (-2.0 - 4.4 * k, 46.0 + 0.8 * i - 1.4 * k, 0), 1.9, 0.6, "hair"))
    if i == 1:
        # a coil of rope over the shoulder
        for k in range(18):
            a = k * math.tau / 18
            P.append(E((3.0 + 7.4 * math.cos(a) * 0.82, 22.6 + 8.6 * math.sin(a), 2.0 - 8.4 * math.cos(a) * 0.55), (1.3, 1.3, 1.3), "rope"))
    if i >= 2:
        # iron on the forearms and one shoulder, a chain across the chest
        for s in (1, -1): P.append(E((0.6, 17.0, 10.5 * s), (3.0, 2.6, 2.9), "rope"))
        P += [E((0.6, 28.6, -8.8), (4.4, 3.2, 4.0), "rope"), C((0.2, 30.8, -9.6), (-1.0, 36.6, -13.2), 1.4, 0.4, "horn")]
        path = [(2.0, 30.5, 6.6), (6.6, 26.4, 3.4), (7.6, 21.6, -1.2), (5.6, 16.6, -5.4)]
        for a, b in zip(path, path[1:]):
            for t in (0.0, 0.34, 0.67): P.append(E(tuple(a[k] + (b[k] - a[k]) * t for k in range(3)), (1.3, 1.3, 1.2), "rope"))
    if i == 2:
        # the snare: a pole with an iron hoop, carried low in the near hand
        P += [C((-7.0, 6.0, -13.6), (9.0, 22.0, -14.2), 1.1, 1.1, "horn")]
        for k in range(14):
            a = k * math.tau / 14
            P.append(E((13.4 + 4.6 * math.cos(a), 26.2 + 4.6 * math.sin(a), -14.4), (1.15, 1.15, 1.15), "rope"))
    if i == 3:
        # two candy-cane hooks, one in each hand, and a belt of stolen horns
        R["band"] = ["#B45A60", "#8E3A44", "#642830", "#2A1418"]
        for s, (hx, hy) in ((-1, (5.2, 14.4)), (1, (4.0, 13.6))):
            z = 11.2 * s
            pts = [(hx - 2.0, hy - 5.0), (hx + 1.4, hy + 3.0), (hx + 4.4, hy + 10.0), (hx + 7.2, hy + 12.2), (hx + 10.4, hy + 11.4), (hx + 11.6, hy + 8.2), (hx + 10.6, hy + 5.6)]
            full = []
            for a, b in zip(pts, pts[1:]):
                a, b = np.array(a), np.array(b); n = max(1, round(np.linalg.norm(b - a) / 2.2))
                full += [tuple(a + (b - a) * t / n) for t in range(n)]
            full.append(pts[-1])
            for k, (a, b) in enumerate(zip(full, full[1:])):
                P.append(C((a[0], a[1], z * 1.12), (b[0], b[1], z * 1.12), 1.35, 1.35 if k < len(full) - 2 else 0.6, "horn" if k // 2 % 2 else "band"))
        P += [E((0.4, 16.4, 0), (5.6, 1.2, 6.6), "rope")]
        for z in (-4.2, 0.0, 4.2): P.append(C((5.4, 15.8, z), (6.6, 10.6, z * 1.15), 1.2, 0.4, "horn"))
        # the sack on his back, tied at the neck, its corners poking out
        P += [E((-6.6, 19.6, 0), (5.2, 7.6, 6.4), "shoe"), C((-5.4, 25.5, 0), (-3.6, 30.0, 0), 4.0, 1.8, "shoe"), E((-3.4, 30.4, 0), (2.2, 1.1, 2.4), "rope"), E((-3.0, 32.2, 0), (2.0, 1.6, 2.6), "shoe"),
              C((-9.0, 21.0, 2.6), (-13.4, 24.4, 3.4), 1.6, 0.5, "horn"), E((-9.6, 15.6, -2.8), (2.2, 2.2, 2.2), "shoe")]
    for k in R: R[k] = list(R[k][:3]) + [R["vest"][3]]
    R["hair"][0] = R["hair"][1]; R["shoe"][0] = R["shoe"][1]
    pu.PARTS, pu.MATS, pu.MODEL_SCALE = P, list(R), SCALE[i]
    base = pu.add_details
    def det(img, RR, vg, D):
        pu.RAMPS.setdefault("sole", R["shoe"])
        img = base(img, RR, vg, D)
        at = lambda p: pu.visible(RR, vg, D, p)
        for s in (1, -1):
            e = at((11.0, 34.8, 3.0 * s)) or at((11.6, 34.4, 3.0 * s))
            if not e: continue
            x, y = e
            for dx in (0, 1):
                for dy in (-1, 0, 1): cast.put(pu, img, x + dx, y + dy, R["skin"][3 if dy < 1 else 2])
            if i == 1: cast.put(pu, img, x, y, "#E6DCC4")
            elif i == 2:
                for dx in (0, 1): cast.put(pu, img, x + dx, y, EMBER)
            else:
                for dx in (0, 1): cast.put(pu, img, x + dx, y, GLOW); cast.put(pu, img, x + dx, y - 1, GLOW)
                cast.put(pu, img, x, y - 1, GLOW_HOT)
        for k in range(-i, i + 1):
            m = at((12.9, 30.2, k * 1.1))
            if m: cast.put(pu, img, m[0], m[1], R["horn"][0])
        rng = np.random.default_rng(6)
        for k in range(4 * i):
            q = at((6.6 + rng.uniform(-1, 1), 17.0 + rng.uniform(0, 10), rng.uniform(-6, 6)))
            if q: cast.put(pu, img, q[0], q[1], STAIN[k % 3 == 2]); cast.put(pu, img, q[0], q[1] + 1, STAIN[k % 3 == 2])
        cast.heart(pu, img, at((6.6, 26.6, 0.6)) or at((7.6, 25.6, 1.6)))
        return img
    pu.add_details = det
    return pu

def main(out):
    os.makedirs(out, exist_ok=True)
    ims, res = [], []
    for i in range(4):
        pu = orc(i); pu.EYE = None
        d = pu.render_dir(cast.yaw_of(pu, "SE"))
        Image.fromarray(d["img"]).save(f"{out}/orc{i + 1}_SE_1x.png")
        ims.append(d["img"])
        res.append(cast.style.check(f"orc {i + 1}", d["img"], "grim"))
        rows = np.where(d["img"][..., 3].any(1))[0]
        print(NAMES[i], "height", rows.max() - rows.min() + 1, "colours", len({tuple(c) for c in d["img"][d["img"][..., 3] > 0][:, :3]}))
        for c, v, ok in pu.checks(d["img"]):
            if c.startswith("height"): continue
            res.append(ok)
            if not ok: print("FAIL", NAMES[i], c, v)
    print(f"{sum(res)} of {len(res)} pass")
    S = 5
    sh = Image.new("RGBA", (4 * 80 * S, 80 * S), (236, 216, 176, 255))
    for i, a in enumerate(ims): sh.alpha_composite(Image.fromarray(a).resize((80 * S, 80 * S), Image.NEAREST), (i * 80 * S, 0))
    sh.save(f"{out}/orc_tiers_5x.png")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "out")
