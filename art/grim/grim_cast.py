"""Prismatic Rancher: the GRIM cast, all in one mood (owner 2026-12-10: unicorns are sunshine; the player, goblins, orc and
troll are not). Takes the approved models and repaints them by art/style.py: muddy colours, tired eyes, no blush, dirty feet,
and the Company's clean pink heart badge. The approved files are not touched; results go to art/grim/out.
Run: python3 -I grim_cast.py out            (SE sample of each)
     python3 -I grim_cast.py out --8dir     (after approval: 8-direction atlases)
"""
import sys, os, math, importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("style", os.path.join(HERE, "../style.py"))
style = importlib.util.module_from_spec(spec); spec.loader.exec_module(style)

# ---------------- CONFIG ----------------
# dried mud on feet and hems: two tones, height above the ground in pixels
MUD, MUD_ROWS = ["#5A4630", "#3E2F20"], 4
# the rancher's worn hat
HAT = True
# the rider sample: frame, ground row
RFRAME, RGROUND = 96, 82
# ---------------- end CONFIG ----------------

def muck(img, ground, seed=3):
    rng = np.random.default_rng(seed)
    H, W = img.shape[:2]
    lum = img[..., :3] @ np.array([0.2126, 0.7152, 0.0722])
    for y in range(max(0, ground - MUD_ROWS), min(H, ground + 4)):
        for x in range(W - 1):
            if img[y, x, 3] and lum[y, x] > 40 and rng.random() < 0.16 + 0.10 * (y > ground - 2):
                img[y, x:x + 2, :3][img[y, x:x + 2, 3] > 0] = style.np.array([int(MUD[0][i:i + 2], 16) for i in (1, 3, 5)])
    return img

def heart(pu, img, at):
    """A 3 x 3 heart badge: two pixels, three, one."""
    if not at: return
    x, y = at
    for dx, dy, c in ((-1, 0, 0), (1, 0, 0), (-1, 1, 1), (0, 1, 1), (1, 1, 1), (0, 2, 1)):
        if img[y + dy, x + dx, 3]: img[y + dy, x + dx, :3] = pu.hexrgb(style.BADGE[c])

def put(pu, img, x, y, c):
    if img[y, x, 3]: img[y, x, :3] = pu.hexrgb(c)

def rancher():
    m = style.load("human", "chibi-folk/chibi_human.py"); pu = m.pu
    R = {k: style.grim_ramp(v) for k, v in m.RAMPS.items()}
    R["skin"] = ["#EAD6CA", "#D2B2A2", "#AC8474", "#664840"]
    parts = list(pu.PARTS)
    if HAT:
        parts = [p for p in parts if not (p[0] == "ell" and p[-1] == "hair" and p[1][1] > 39)]
        parts += [pu.E((1.0, 40.6, 0), (13.4, 1.5, 12.6), "boots"), pu.E((0.4, 44.4, 0), (8.4, 5.6, 8.2), "boots"), pu.E((0.6, 42.2, 0), (8.9, 1.5, 8.7), "accent")]
    pu.RAMPS, pu.MATS, pu.PARTS = R, list(R), parts
    def det(img, RR, vg, D):
        at = lambda p: pu.visible(RR, vg, D, p)
        for s in (1, -1):
            e = at((10.6, 32.0, s * 3.6))
            if e:
                x, y = e
                for dx in (0, 1):
                    put(pu, img, x + dx, y - 1, R["skin"][3]); put(pu, img, x + dx, y, m.EYE_DARK); put(pu, img, x + dx, y + 1, m.EYE_DARK); put(pu, img, x + dx, y + 2, R["skin"][2])
                put(pu, img, x, y, "#E8DCCB")
            b = at((10.2, 35.4, s * 3.8))
            if b:
                for dx in (-1, 0, 1): put(pu, img, b[0] + dx, b[1], R["hair"][2])
        for k in range(-5, 6):
            for j in range(3):
                p = at((10.2 - 0.12 * k * k - j, 27.0 - j * 0.9, k * 1.1))
                if p and (p[0] + p[1]) % 2: put(pu, img, p[0], p[1], R["skin"][2])
        for k, dy in ((-1, 0.6), (0, 0), (1, 0.6)):
            p = at((11.0, 28.6 - 0.0 * dy, k * 1.1))
            if p: put(pu, img, p[0], p[1] + (1 if k else 0), R["skin"][3])
        heart(pu, img, at((6.2, 22.0, -3.4)))
        return muck(img, pu.GROUND_ROW, 5)
    pu.add_details = det
    return pu

def goblin(i):
    m = style.load(f"goblin{i}", "chibi-folk/chibi_goblin.py"); pu = m.pu
    skins = (["#A6A57A", "#7F8157", "#5F623F", "#2E301C"], ["#9CA073", "#767B50", "#555A39", "#2A2D1A"], ["#969C6C", "#6E754A", "#4F5536", "#282C1A"], ["#828A60", "#5D653F", "#43492F", "#22261A"])
    for t in m.TIERS:
        for k in ("cloth", "apron", "glove", "toolr"): t[k] = style.grim_ramp(t[k])
    g0 = m.TIERS[0]["glove"]
    for t, sk in zip(m.TIERS, skins): t["skin"] = sk
    m.TIERS[0]["glove"], m.TIERS[0]["eye"] = skins[0], "lidded"
    m.BASE_RAMPS.update({k: style.grim_ramp(m.BASE_RAMPS[k]) for k in ("wood", "metal")})
    for tt in m.TIERS:
        for k in ("cloth", "glove", "toolr"): tt[k] = tt[k][:3] + [tt["cloth"][3]]
    for k in ("wood", "metal"): m.BASE_RAMPS[k][3] = m.TIERS[i]["cloth"][3]
    t = m.set_tier(i); base = m.add_details
    L = t["lean"]; hx, hy = 3.0 + L, 25.5 - L * 0.45
    def det(img, RR, vg, D):
        img = base(img, RR, vg, D)
        at = lambda p: pu.visible(RR, vg, D, p)
        for s in (1, -1):
            e = at((hx + 7.4, hy + 1.2, s * 3.3))
            if e and t["eye"] != "glow":
                for dx in (0, 1): put(pu, img, e[0] + dx, e[1] + 2, t["skin"][2])
                if t["eye"] == "lidded": put(pu, img, e[0], e[1], "#E8DCCB")
        heart(pu, img, at((L * 0.5 + 5.6, 16.4, 0.6)))
        return muck(img, pu.GROUND_ROW, 7 + i)
    pu.add_details = det
    return pu

def worker(who):
    m = style.load(who, "chibi-folk/chibi_workers.py"); pu = m.pu
    m.TROLL_RAMPS.update({
        "skin":  ["#A79C80", "#80755A", "#5C5340", "#2E281E"], "nose": ["#C08E7E", "#9A6658", "#744840", "#3A2422"],
        "cloth": ["#75606C", "#57424F", "#3D2D38", "#1E161C"], "patch": style.grim_ramp(m.TROLL_RAMPS["patch"]),
        "moss":  ["#8A9468", "#677049", "#4A5135", "#262A1A"], "cap": style.grim_ramp(["#D8A088", "#B06A58", "#804A40", "#40241E"]),
        "stalk": style.grim_ramp(m.TROLL_RAMPS["stalk"])})
    m.ORC_RAMPS.update({
        "skin": ["#8FA48C", "#66806A", "#475E4E", "#22302A"], "hair": style.grim_ramp(m.ORC_RAMPS["hair"]), "band": style.grim_ramp(["#C87878", "#A04C50", "#74343A", "#38181C"]),
        "vest": ["#A88E5C", "#80693E", "#5C4A2C", "#2C2214"], "shorts": style.grim_ramp(m.ORC_RAMPS["shorts"]), "shoe": style.grim_ramp(m.ORC_RAMPS["shoe"]),
        "sole": style.grim_ramp(["#C87878", "#A04C50", "#74343A", "#38181C"]), "rope": style.grim_ramp(m.ORC_RAMPS["rope"])})
    for k in ("rope", "shoe", "vest"): m.ORC_RAMPS[k][3] = m.ORC_RAMPS["shorts"][3]
    m.EYE_GLINT, m.TUSK, m.BADGE = "#E8DCCB", "#E8DCCB", m.TROLL_RAMPS["cloth"][1]
    m.use(who); base = m.add_details
    # a wider frame: arms and topknot need the room from the side and back
    pu.FRAME, pu.GROUND_ROW = 80, 68
    if who == "orc":
        # the free hand hangs; the coil moves to the hip on the near side, clear of the chest
        pu.PARTS = [p for p in pu.PARTS if p[-1] != "rope"]
        import math
        pu.PARTS += [pu.E((1.5 + 3.6 * math.cos(a), 10.2 + 4.2 * math.sin(a), -7.4), (1.1, 1.1, 1.1), "rope") for a in np.linspace(0, math.tau, 14, endpoint=False)]
    def det(img, RR, vg, D):
        img = base(img, RR, vg, D)
        at = lambda p: pu.visible(RR, vg, D, p)
        for s in (1, -1):
            e = at((16.2, 38.8, 3.7 * s)) if who == "troll" else at((11.0, 34.8, 3.0 * s))
            R = pu.RAMPS
            if e:
                top = e[1] if who == "troll" else e[1] - 1
                for dx in (0, 1):
                    put(pu, img, e[0] + dx, top, R["skin"][3])
                    put(pu, img, e[0] + dx, e[1] + (3 if who == "troll" else 1), R["skin"][2])
                put(pu, img, e[0], top + 1, "#E8DCCB")
        heart(pu, img, at((10.8, 25.4, -1.0)) if who == "troll" else at((6.6, 26.6, 0.6)))
        return muck(img, pu.GROUND_ROW, 21)
    pu.add_details = det
    return pu

def jockey_model(who, E, C):
    """The rivals (owner 2026-12-10: "skull face, ghost or other, in theme"): the Four Horsemen, now riding for a living,
    and the Headless Horseman for the fifth runner of a bet race. Parts face +x, in the unicorn's units."""
    P, hx, hy = [], -7.2, 48.5
    # the heads ride high, clear of the unicorn's mane
    def hd(dx, dy, dz, r, mat): return E((hx + dx, hy + dy, dz), r, mat)
    cap = [hd(-0.7, 3.8, 0, (7.9, 4.8, 8.0), "cap"), hd(7.1, 2.8, 0, (4.4, 1.1, 5.2), "cap")]
    body = [E((-8.5, 33, 0), (5.0, 7.0, 5.6), "silk"), C((-8.2, 37, 0), (hx - 0.4, hy - 4, 0), 3.0, 2.4, "silk")]
    legs = []
    for z in (1, -1):
        legs += [C((-8, 28.5, 4.6 * z), (-1.5, 22, 10.8 * z), 3.0, 2.4, "pants"), C((-1.5, 22, 10.8 * z), (-4.5, 14, 11.4 * z), 2.2, 2.0, "boots"), E((-3.0, 12.2, 11.6 * z), (3.4, 1.8, 2.0), "boots")]
        body += [C((-7.5, 37, 5.4 * z), (3.0, 30.5, 6.0 * z), 2.2, 1.8, "silk"), E((4.0, 30, 6.0 * z), (2.0, 2.0, 2.0), "face")]
    if who == "rancher":
        P = body + legs + [hd(0, 0, 0, (7.2, 7.0, 7.2), "face"), hd(-1.6, 2.0, 0, (7.4, 6.6, 7.8), "hair"), hd(-5.0, -2.0, 0, (4.0, 5.0, 5.6), "hair"), hd(0.2, 6.0, 0, (11.8, 1.4, 11.0), "cap"), hd(-0.4, 9.0, 0, (7.4, 4.6, 7.2), "cap")]
    elif who == "death":
        P = body + legs + cap + [hd(0, 0.4, 0, (7.4, 6.4, 7.4), "face"), hd(2.6, -5.0, 0, (4.8, 2.8, 5.0), "face")]
    elif who == "famine":
        P = [E((-8.0, 31, 0), (6.4, 10.0, 7.4), "face"), C((-8, 38, 0), (hx, hy - 4, 0), 5.2, 5.4, "face"), hd(0, 0, 0, (7.6, 7.6, 7.6), "face")] + cap
        for z in (1, -1):
            P += [C((-7.5, 37, 5.4 * z), (3.0, 31, 6.4 * z), 2.6, 2.6, "face"), C((3.0, 31, 6.4 * z), (4.2, 26.5, 7.0 * z), 2.4, 0.7, "face")]
            for x, y in ((-13, 16), (-7, 13), (-1, 17)): P.append(C((x * 0.8 - 1, 27, 6.5 * z), (x, y, 11.2 * z), 3.8, 1.2, "face"))
    elif who == "war":
        P = body + legs + [hd(0, 0.4, 0, (7.8, 7.6, 7.8), "iron"), hd(1.6, -4.4, 0, (6.2, 3.6, 6.6), "iron"), hd(-1.0, 8.4, 0, (7.4, 2.8, 1.7), "cap"), hd(-7.4, 4.0, 0, (2.8, 6.0, 1.7), "cap"), E((-8, 38, 6.4), (3.6, 3.0, 3.4), "iron"), E((-8, 38, -6.4), (3.6, 3.0, 3.4), "iron")]
    elif who == "pestilence":
        P = body + legs + [hd(0, 0, 0, (7.2, 7.0, 7.2), "silk"), hd(2.4, -0.4, 0, (5.8, 5.8, 6.4), "face"), C((hx + 5.5, hy - 0.8, 0), (hx + 18.5, hy - 6.0, 0), 3.6, 0.9, "face"), hd(0.5, 5.4, 0, (11.4, 1.3, 10.8), "cap"), hd(-0.3, 8.4, 0, (6.6, 4.2, 6.4), "cap")]
    else:
        # nobody's head: a stiff collar, a gap, and a carved nougat pumpkin hanging over it
        P = [p for p in body if not (p[0] == "cone" and p[3] == 3.0)] + legs + [E((-8.0, 39.6, 0), (4.4, 1.8, 4.8), "silk"), E((-7.8, 41.0, 0), (2.9, 0.8, 3.1), "boots")]
        P += [hd(0.4, 3.2, z, (7.0 - abs(z) * 0.12, 6.2, 3.6), "pumpkin") for z in (-4.6, 0, 4.6)] + [C((hx, hy + 8.6, 0), (hx - 1.2, hy + 12.4, 0), 1.4, 0.9, "boots")]
    return P

def jockey_face(who, jk, img, at):
    H, hx, hy = jk.hexrgb, -7.2, 48.5
    ca, sa = 0.55, 0.835
    def dot(p, dx, dy, c):
        if p and img[p[1] + dy, p[0] + dx, 3]: img[p[1] + dy, p[0] + dx, :3] = H(c)
    hole, ember, lens = "#191418", ["#FF7A3C", "#FFC24A"], ["#4E6A4A", "#9CC08A"]
    for z in (1, -1):
        eye = lambda r, dy, side=1.0: at((hx + r * ca * side, hy + dy, r * sa * z))
        if who == "rancher":
            p = eye(7.3, -0.4)
            for dx in (0, 1):
                for dy in (0, 1): dot(p, dx, dy, hole)
        elif who == "death":
            p = eye(7.2, 0.6)
            for dx in (0, 1):
                for dy in (0, 1, 2): dot(p, dx, dy, hole)
        elif who == "famine":
            p = eye(7.4, 0.6)
            for dx in (0, 1):
                for dy in (-2, -1, 0, 1): dot(p, dx, dy, hole)
        elif who == "war":
            p = eye(7.6, 0.6)
            for dx in (-3, -2, -1, 0, 1, 2): dot(p, dx, 0, hole); dot(p, dx, 1, hole)
            dot(p, 0, 0, ember[0]); dot(p, 1, 0, ember[1])
            for k in (3, 5): q = at((hx + 1.6 + 4.2, hy - k, 4.6 * z)); dot(q, 0, 0, hole); dot(q, 1, 0, hole)
        elif who == "pestilence":
            p = eye(7.6, 0.8)
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1): dot(p, dx, dy, hole if abs(dx) + abs(dy) else lens[1])
            dot(p, 0, 1, lens[0]); dot(p, 1, 0, lens[0])
        else:
            p = eye(7.0, 4.2)
            for dx, dy, c in ((-1, 0, 0), (0, 0, 1), (1, 0, 0), (0, -1, 0), (-1, 1, 0), (0, 1, 0), (1, 1, 0)): dot(p, dx, dy, ember[1] if c else hole)
    if who == "death":
        p = at((hx + 7.3, hy - 1.6, 0)); dot(p, 0, 0, hole); dot(p, 0, 1, hole)
        for k in range(-14, 15):
            a = k * 0.11
            p = at((hx + 2.6 + 4.7 * math.cos(a), hy - 4.9, 4.9 * math.sin(a)))
            if p: dot(p, 0, 0, hole if p[0] % 2 else "#EFE6D2")
    elif who == "famine":
        for z in (1, -1):
            p = at((hx + 6.6, hy - 3.8, 2.8 * z))
            for dx in (0, 1):
                for dy in (0, 1): dot(p, dx, dy, hole)
    elif who == "headless":
        for k in range(-8, 9):
            a = k * 0.15
            p = at((hx + 0.4 + 6.8 * math.cos(a), hy + 0.2, 7.4 * math.sin(a)))
            if p:
                dot(p, 0, 0, hole); dot(p, 0, 1 if p[0] % 3 == 0 else 0, ember[1] if p[0] % 3 == 0 else hole)
    return img

RIDERS = {"rancher": dict(silk="#4A4444", cap="#74492E", face=["#EAD6CA", "#D2B2A2", "#AC8474", "#664840"], hair=["#4A3E3E", "#322A2C", "#221C1E", "#120E10"]),
          "death": dict(silk="#3E3644", cap="#9A4048", face=["#EFE6D2", "#D2C5AA", "#9E9078", "#4A4034"]),
          "famine": dict(silk="#7E8A94", cap="#5A6E92", face=["#9DA5AA", "#707A82", "#4E5860", "#262D34"]),
          "war": dict(silk="#7E4038", cap="#9A4048", face=["#8A7A66", "#665848", "#463C32", "#221C18"], iron=["#A6A29A", "#76736E", "#4E4C4C", "#242226"]),
          "pestilence": dict(silk="#4E6A4E", cap="#3A3440", face=["#B4A27E", "#8E7C5C", "#665842", "#332A20"]),
          "headless": dict(silk="#4A4458", cap="#4A4458", face=["#8A8A7E", "#68685E", "#484842", "#24241F"], pumpkin=["#E8A860", "#C47A34", "#8E5222", "#4A2810"])}

def racer(who, felt):
    """A rival on a sunny unicorn. The unicorn fills the eight materials, so the rider is his own sprite drawn over it."""
    pu = style.load("racer_" + who, "felt-plush-chibi/plush_unicorn.py")
    R = dict(pu.RAMPS); R["felt"] = style.load("scn", "scenes/scenes_round2.py").rarity_ramp(felt) + ["#5E3463"]
    pu.RAMPS, pu.MATS = R, list(R)
    jk = style.load("jockey_" + who, "felt-plush-chibi/plush_unicorn.py")
    r = RIDERS[who]
    J = {"silk": style.grim_ramp(style.ramp(r["silk"])), "face": r["face"], "cap": style.grim_ramp(style.ramp(r["cap"])), "pants": ["#A49C90", "#7E766C", "#5A544E", "#2A2624"], "boots": ["#5E4A3A", "#443428", "#2E231B", "#17110D"]}
    if who == "death": J["silk"] = ["#5A5060", "#40384A", "#2C2634", "#16121C"]
    for k in ("iron", "pumpkin", "hair"):
        if k in r: J[k] = r[k]
    jk.RAMPS, jk.MATS = J, list(J)
    for m in (pu, jk): m.FRAME, m.GROUND_ROW = RFRAME, RGROUND
    jk.PARTS = jockey_model(who, jk.E, jk.C)
    jk.add_details = lambda img, RR, vg, D: jockey_face(who, jk, img, lambda p: jk.visible(RR, vg, D, p))
    jk.stitch_pass = lambda img, mn, om: (img, (np.zeros(img.shape[:2], bool),) * 2)
    def both(yaw):
        u, j = pu.render_dir(yaw), jk.render_dir(yaw)
        img = u["img"].copy()
        jd = j["D"].copy(); ud = u["D"]
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)): jd = np.minimum(jd, np.roll(j["D"], (dy, dx), (0, 1)))
        win = (j["img"][..., 3] > 0) & (jd < np.where(u["img"][..., 3] > 0, ud, 1e9) + 1.0)
        img[win] = j["img"][win]
        both.win = win
        return img, j["img"]
    return pu, both

CAST = {"rancher": rancher, "goblin1": lambda: goblin(0), "goblin2": lambda: goblin(1), "goblin3": lambda: goblin(2), "goblin4": lambda: goblin(3), "troll": lambda: worker("troll"), "orc": lambda: worker("orc")}

def yaw_of(pu, name):
    return next(k * 45.0 for k in range(8) if pu.facing_label(pu.rot_view(k * 45.0, pu.PITCH)) == name)

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "out"
    os.makedirs(out, exist_ok=True)
    res = []
    only = [a for a in sys.argv[2:] if a in CAST]
    for name, make in CAST.items():
        if only and name not in only: continue
        pu = make()
        pu.EYE = None
        dirs = pu.DIR_NAMES if "--8dir" in sys.argv else ["SE"]
        ds = [pu.render_dir(yaw_of(pu, d)) for d in dirs]
        if len(dirs) == 8:
            for key, nm in (("img", "baked"), ("nm", "normal"), ("mf", "matfix")):
                Image.fromarray(np.concatenate([d[key] for d in ds], 1)).save(f"{out}/{name}_atlas_{nm}.png")
        else:
            Image.fromarray(ds[0]["img"]).save(f"{out}/{name}_SE_1x.png")
        for dn, d in zip(dirs, ds):
            res.append(style.check(f"{name} {dn}", d["img"], "grim"))
            for c, v, ok in pu.checks(d["img"]):
                if c.startswith("height"): continue
                res.append(ok)
                if not ok: print("FAIL", name, dn, c, v)
    if "--8dir" in sys.argv and not only:
        for who in RIDERS:
            pu, both = racer(who, "#B481AF")
            lay = []
            for dn in pu.DIR_NAMES:
                img, _ = both(yaw_of(pu, dn))
                r = img.copy(); r[~both.win] = 0
                lay.append(r)
            Image.fromarray(np.concatenate(lay, 1)).save(f"{out}/rider_{who}_atlas_baked.png")
        print("6 of 6 riders, 8 directions")
    for who, felt in (("death", "#F29BC1"), ("famine", "#E8C64A"), ("war", "#D95B5B"), ("pestilence", "#6DBE6A"), ("headless", "#5B8FD9")):
        pu, both = racer(who, felt)
        for dn in ("SE", "E"):
            img, rider = both(yaw_of(pu, dn))
            Image.fromarray(img).save(f"{out}/racer_{who}_{dn}_1x.png")
            res.append(style.check(f"rider {who} {dn}", rider, "grim"))
    print(f"{sum(res)} of {len(res)} pass")
