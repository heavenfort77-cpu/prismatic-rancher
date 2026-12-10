"""Prismatic Rancher: the GRIM cast, all in one mood (owner 2026-12-10: unicorns are sunshine; the player, goblins, orc and
troll are not). Takes the approved models and repaints them by art/style.py: muddy colours, tired eyes, no blush, dirty feet,
and the Company's clean pink heart badge. The approved files are not touched; results go to art/grim/out.
Run: python3 -I grim_cast.py out            (SE sample of each)
     python3 -I grim_cast.py out --8dir     (after approval: 8-direction atlases)
"""
import sys, os, importlib.util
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
# the rider sample: frame, ground row, jockey silk colours by racer
RFRAME, RGROUND = 96, 82
SILKS = {"mustard": "#C8A23C", "oxblood": "#9A4048", "bottle": "#4E7A58", "slate": "#5A6E92"}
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
    skins = (["#A9A87C", "#828459", "#5F623F", "#2E301C"], ["#9CA073", "#767B50", "#555A39", "#2A2D1A"], ["#969C6C", "#6E754A", "#4F5536", "#282C1A"], ["#828A60", "#5D653F", "#43492F", "#22261A"])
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

def racer(silk, felt):
    """A rival: a faceless jockey (blank sackcloth face) on a sunny unicorn."""
    pu = style.load("racer_" + silk, "felt-plush-chibi/plush_unicorn.py"); E, C = pu.E, pu.C
    base_det, base_st, n = pu.add_details, pu.stitch_pass, len(pu.PARTS)
    R = dict(pu.RAMPS); R["felt"] = style.load("scn", "scenes/scenes_round2.py").rarity_ramp(felt) + ["#5E3463"]
    uni_img = None
    s = style.grim_ramp(style.ramp(SILKS[silk]))
    # eight materials a sprite: the unicorn fills them, so the jockey is his own sprite drawn over it
    pu.RAMPS, pu.MATS = R, list(R)
    pu.FRAME, pu.GROUND_ROW = RFRAME, RGROUND
    jk = style.load("jockey_" + silk, "felt-plush-chibi/plush_unicorn.py")
    J = {"silk": s, "face": ["#B8A78E", "#968670", "#6E6252", "#342C24"], "cap": style.grim_ramp(style.ramp(SILKS[silk])), "pants": ["#A49C90", "#7E766C", "#5A544E", "#2A2624"], "boots": ["#5E4A3A", "#443428", "#2E231B", "#17110D"]}
    jk.RAMPS, jk.MATS, jk.FRAME, jk.GROUND_ROW = J, list(J), RFRAME, RGROUND
    jk.PARTS = [E((-8.5, 33, 0), (5.0, 7.0, 5.6), "silk"), E((-5.5, 45, 0), (7.4, 7.0, 7.6), "face"), E((-6.2, 48.6, 0), (7.9, 4.8, 8.0), "cap"), E((1.6, 47.0, 0), (4.6, 1.1, 5.4), "cap")]
    for z in (1, -1):
        jk.PARTS += [C((-8, 28.5, 4.6 * z), (-1.5, 22, 10.8 * z), 3.0, 2.4, "pants"), C((-1.5, 22, 10.8 * z), (-4.5, 14, 11.4 * z), 2.2, 2.0, "boots"), E((-3.0, 12.2, 11.6 * z), (3.4, 1.8, 2.0), "boots"),
                     C((-7.5, 37, 5.4 * z), (3.0, 30.5, 6.0 * z), 2.2, 1.8, "silk"), E((4.0, 30, 6.0 * z), (2.0, 2.0, 2.0), "face")]
    def jdet(img, RR, vg, D):
        at = lambda p: jk.visible(RR, vg, D, p)
        for a in range(-3, 4):
            p = at((-3.6, 33 + a * 1.4, 3.2))
        for s2 in (1, -1):
            for k in range(8):
                p = at((-8.5 + 2.2, 28 + k * 1.5, 4.9 * s2))
                if p and img[p[1], p[0], 3] and k % 3 != 2: jk_put(img, p, J["face"][0])
        # a stitched-shut blank: one seam down the face
        for k in range(-2, 3):
            p = at((1.8, 43.4 + k * 1.3, 0))
            if p and k % 2 == 0: jk_put(img, p, J["face"][3])
        return img
    def jk_put(img, p, c): img[p[1], p[0], :3] = jk.hexrgb(c)
    jk.add_details, jk.stitch_pass = jdet, (lambda img, mn, om: (img, (np.zeros(img.shape[:2], bool),) * 2))
    def both(yaw):
        u, j = pu.render_dir(yaw), jk.render_dir(yaw)
        img = u["img"].copy()
        a = j["img"][..., 3] > 0
        near = np.where(j["D"] < 1e8, j["D"], 0)
        # the jockey's pixel wins where it is nearer than the unicorn's; its outline goes with it
        jd = j["D"].copy(); ud = u["D"]
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)): jd = np.minimum(jd, np.roll(j["D"], (dy, dx), (0, 1)))
        win = a & (jd < np.where(u["img"][..., 3] > 0, np.where(ud < 1e8, ud, 1e9), 1e9) + 1.0)
        img[win] = j["img"][win]
        return img
    return pu, both

CAST = {"rancher": rancher, "goblin1": lambda: goblin(0), "goblin2": lambda: goblin(1), "goblin3": lambda: goblin(2), "goblin4": lambda: goblin(3), "troll": lambda: worker("troll"), "orc": lambda: worker("orc")}

def yaw_of(pu, name):
    return next(k * 45.0 for k in range(8) if pu.facing_label(pu.rot_view(k * 45.0, pu.PITCH)) == name)

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "out"
    os.makedirs(out, exist_ok=True)
    res = []
    for name, make in CAST.items():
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
    for silk, felt in (("mustard", "#D95B5B"), ("oxblood", "#E8C64A"), ("bottle", "#5B8FD9"), ("slate", "#F29BC1")):
        pu, both = racer(silk, felt)
        for dn in ("SE", "E"):
            Image.fromarray(both(yaw_of(pu, dn))).save(f"{out}/racer_{silk}_{dn}_1x.png")
    print(f"{sum(res)} of {len(res)} pass")
