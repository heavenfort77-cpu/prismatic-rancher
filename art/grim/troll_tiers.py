"""Rainbow Rancher: the troll's four tiers (owner 2026-12-11: "build that, starting with the troll's four looks").
Tier 1 is the approved troll, untouched. Each tier is built on it: bigger, more hunched, narrower then glowing eyes, more
tusk, more iron, more candy stains (candy only, no blood). Sample first; not in the game until the owner says yes.
Run: python3 -I troll_tiers.py out       (SE of each, the checks, and a sheet)
"""
import sys, os, importlib.util
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("cast", os.path.join(HERE, "grim_cast.py"))
cast = importlib.util.module_from_spec(spec); spec.loader.exec_module(cast)

# ---------------- CONFIG ----------------
NAMES = ["Hauler", "Drover", "Breaker", "Repo Man"]
# size next to the approved troll
SCALE = [1.16, 1.2, 1.25, 1.3]
SKIN = [None, ["#9A9274", "#736B4E", "#50492F", "#28241A"], ["#86846C", "#615E46", "#423F2E", "#201E16"], ["#716F62", "#4E4C40", "#35332A", "#191812"]]
CLOTH = [None, ["#6C5664", "#4E3A46", "#362630", "#1A1218"], ["#5C4854", "#42303A", "#2C1F28", "#160F14"], ["#4A3A44", "#34262E", "#221820", "#120C10"]]
IRON = ["#8A8794", "#62606E", "#42404C", "#1E1C26"]
STRAP = ["#8C7050", "#654E36", "#453424", "#221810"]
# candy stains: icing pink and syrup blue
STAIN = ["#D978A0", "#6FA6C8"]
# eyes: tier 3 ember, tier 4 glow
EMBER, GLOW, GLOW_HOT = "#F08A3C", "#FF5A4A", "#E6DCC4"
# the crook, from the ground by the near hand up over the shoulder
CROOK = [(9.0, 1.6, -19.5), (3.0, 21.0, -20.6), (-3.4, 39.0, -21.6), (-4.8, 42.6, -21.6), (-7.8, 44.6, -21.6), (-11.4, 44.2, -21.6), (-13.4, 41.6, -21.6), (-13.4, 38.4, -21.6)]
# ---------------- end CONFIG ----------------

def troll(i):
    pu = cast.worker("troll")
    if i == 0: return pu
    E, C = pu.E, pu.C
    R = pu.RAMPS
    R["skin"], R["cloth"] = list(SKIN[i]), list(CLOTH[i])
    if i == 1: R["strap"] = STRAP
    else: R["iron"] = IRON
    R["horn"] = ["#E6DCC4", "#BFB296", "#8C8066", "#453C30"] if "horn" not in R else R["horn"]
    R.pop("stalk")
    stay = []
    for p in pu.PARTS:
        # the toadstools' stalks take the horn colour (eight materials at most)
        stay.append(p[:-1] + ("horn",) if p[-1] == "stalk" else p)
    P = stay
    up = [0, 0, 1, 1][i]
    # brow lower and heavier each tier, tusks longer
    P += [E((14.6, 40.4 - 0.3 * i, 0), (3.0, 1.5 + 0.35 * i, 7.0), "skin")]
    for s in (1, -1):
        P += [C((14.2, 29.8, 6.0 * s), (16.6, 32.6 + 1.3 * i, (7.0 + 0.5 * i) * s), 1.35 + 0.12 * i, 0.5, "horn")]
    band = "strap" if i == 1 else "iron"
    # the hauling strap, then chain, over one shoulder
    path = [(-3.0, 35.0, 9.5), (4.5, 32.5, 8.6), (9.6, 28.0, 5.4), (11.8, 22.0, 0.6), (11.6, 16.6, -4.6), (8.0, 14.2, -9.0)]
    if i == 1:
        for a, b in zip(path, path[1:]): P.append(C(a, b, 1.5, 1.5, band))
    else:
        for a, b in zip(path, path[1:]):
            for t in (0.0, 0.5):
                P.append(E(tuple(a[k] + (b[k] - a[k]) * t for k in range(3)), (1.9, 1.5, 1.5) if t else (1.4, 1.9, 1.7), band))
    if i >= 1:
        # a third toadstool
        P += [C((-9, 35, -5), (-12, 42, -6.0), 1.4, 1.2, "horn"), E((-12.2, 43.4, -6.0), (4.0, 2.5, 4.0), "cap")]
    if i >= 2:
        # iron shoulders with stolen horns for spikes, and an iron jaw strap
        for s in (1, -1):
            P += [E((-1.0, 31.5, 13.4 * s), (6.0, 4.2, 5.2), "iron"),
                  C((-1.0, 34.0, 15.0 * s), (-1.5, 41.0 + 1.5 * (i - 2), 20.5 * s), 1.8, 0.5, "horn"),
                  E((6.2, 11.4, 15.0 * s), (4.9, 1.7, 4.6), "iron")]
        P += [E((12.2, 28.6, 0), (6.2, 1.5, 6.8), "iron")]
    if i == 3:
        # a hunch of horns up the back, trophies on the belt, and the meat hook
        for k, (x, y) in enumerate(((-11, 39), (-14.5, 33.5), (-15.5, 27.0))):
            P.append(C((x, y, -1.5), (x - 5.5, y + 5.0 - 2 * k, -1.5), 1.6, 0.5, "horn"))
        P += [E((2.0, 13.6, 0), (10.6, 1.6, 12.2), "iron")]
        for z in (-5.0, 5.2):
            P.append(C((11.6, 13.0, z), (13.0, 6.2, z * 1.1), 1.6, 0.6, "patch"))
        # the crook: a candy cane as tall as he is, its hook behind his shoulder
        # its stripes alternate bone and red, the toadstools' colour
        R["cap"] = ["#B45A60", "#8E3A44", "#642830", "#2A1418"]
        pts = []
        for a, b in zip(CROOK, CROOK[1:]):
            a, b = np.array(a, float), np.array(b, float); n = max(1, round(np.linalg.norm(b - a) / 2.6))
            pts += [tuple(a + (b - a) * t / n) for t in range(n)]
        pts.append(CROOK[-1])
        for k, (a, b) in enumerate(zip(pts, pts[1:])):
            P.append(C(a, b, 1.9, 1.9 if k < len(pts) - 2 else 1.1, "horn" if k // 2 % 2 else "cap"))
    if i == 2:
        # a wrecking ball on a chain
        P += [E((2.0, 5.6, -21.5), (5.4, 5.4, 5.4), "iron"), C((2.0, 10.5, -21.5), (-0.5, 13.4, -23.0), 1.3, 0.5, "horn")]
        for k in range(4): P.append(E((7.0 - 1.1 * k, 9.5 - 0.2 * k, -16.5 - 0.9 * k), (1.5, 1.2, 1.5), "iron"))
        P += [C((-1.6, 7.0, -24.5), (-4.6, 8.6, -27.0), 1.4, 0.4, "horn"), C((6.0, 7.6, -23.0), (9.0, 9.6, -24.6), 1.4, 0.4, "horn")]
    if i >= 2:
        # a duller, smaller nose
        P = [E((17.2, 34.6, 0), (3.0, 2.5, 2.4), "nose") if q[-1] == "nose" else q for q in P]
        R["nose"] = ["#9C7466", "#785048", "#583832", R["cloth"][3]]
    # one darkest tone for all: 32 colours at most
    for k in R: R[k] = list(R[k][:3]) + [R["cloth"][3]]
    for k in ("cap", "patch", "moss"): R[k][0] = R[k][1]
    pu.PARTS, pu.MATS, pu.MODEL_SCALE = P, list(R), SCALE[i]
    base = pu.add_details
    def det(img, RR, vg, D):
        img = base(img, RR, vg, D)
        at = lambda p: pu.visible(RR, vg, D, p)
        for s in (1, -1):
            e = at((16.2, 38.8, 3.7 * s)) or at((16.6, 38.0, 3.7 * s))
            if not e: continue
            x, y = e
            # the eye: a slit (tier 2), an ember (3), a glow (4)
            for dy in range(-1, 4):
                for dx in (0, 1): cast.put(pu, img, x + dx, y + dy, R["skin"][2 if dy in (-1, 3) else 3])
            if i == 1:
                cast.put(pu, img, x, y + 1, "#E8DCCB"); cast.put(pu, img, x + 1, y + 1, "#1E1826")
            elif i == 2:
                for dx in (0, 1): cast.put(pu, img, x + dx, y + 1, EMBER)
            else:
                for dx in (0, 1):
                    cast.put(pu, img, x + dx, y, GLOW); cast.put(pu, img, x + dx, y + 1, GLOW)
                cast.put(pu, img, x, y, GLOW_HOT)
        # teeth along the jaw
        for k in range(-i, i + 1):
            m = at((17.8, 30.6, k * 1.5))
            if m: cast.put(pu, img, m[0], m[1], R["horn"][0])
        # candy stains on the bib and hands
        rng = np.random.default_rng(4)
        for k in range(5 * i):
            q = at((11.0 + rng.uniform(-1, 1), 13.5 + rng.uniform(0, 9), rng.uniform(-8, 8)))
            if q:
                cast.put(pu, img, q[0], q[1], STAIN[k % 3 == 2]); cast.put(pu, img, q[0], q[1] + 1, STAIN[k % 3 == 2])
        for s in (1, -1):
            for k in range(2 * i):
                q = at((11.4, 7.0 + rng.uniform(-3, 3), 15.0 * s + rng.uniform(-3, 3)))
                if q: cast.put(pu, img, q[0], q[1], STAIN[0])
        cast.heart(pu, img, at((10.8, 25.4, -1.0)) or at((11.8, 25.4, -2.6)))
        return img
    pu.add_details = det
    return pu

def main(out):
    os.makedirs(out, exist_ok=True)
    ims, res = [], []
    for i in range(4):
        pu = troll(i); pu.EYE = None
        d = pu.render_dir(cast.yaw_of(pu, "SE"))
        Image.fromarray(d["img"]).save(f"{out}/troll{i + 1}_SE_1x.png")
        ims.append(d["img"])
        res.append(cast.style.check(f"troll {i + 1}", d["img"], "grim"))
        rows = np.where(d["img"][..., 3].any(1))[0]
        cols = len({tuple(c) for c in d["img"][d["img"][..., 3] > 0][:, :3]})
        print(NAMES[i], "height", rows.max() - rows.min() + 1, "colours", cols)
        for c, v, ok in pu.checks(d["img"]):
            if c.startswith("height"): continue
            res.append(ok)
            if not ok: print("FAIL", NAMES[i], c, v)
    print(f"{sum(res)} of {len(res)} pass")
    S = 5
    sh = Image.new("RGBA", (4 * 80 * S, 80 * S), (236, 216, 176, 255))
    for i, a in enumerate(ims): sh.alpha_composite(Image.fromarray(a).resize((80 * S, 80 * S), Image.NEAREST), (i * 80 * S, 0))
    sh.save(f"{out}/troll_tiers_5x.png")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "out")
