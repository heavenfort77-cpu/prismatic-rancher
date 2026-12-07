"""Prismatic Rancher: goblin janitor, 4 upgrade tiers, original character.
Reuses the Felt Plush Chibi renderer (3D parts model at sprite size) with its own parts, ramps and details.
Menace climbs per tier: size, forward lean, eye shape, teeth, ear set, tool, candy stains, darker skin.
Run: python3 -I chibi_goblin.py out
"""
import sys, os, math, importlib.util
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("pu", os.path.join(HERE, "../felt-plush-chibi/plush_unicorn.py"))
pu = importlib.util.module_from_spec(spec); spec.loader.exec_module(pu)

# ---------------- CONFIG ----------------
# shared ramps: hi, base, shadow, deep (tool and cloth ramps are swapped per tier below)
BASE_RAMPS = {
    "skin":  None,
    "cloth": None,
    "apron": None,
    "glove": None,
    "wood":  ["#C99A64", "#A0703F", "#76502A", "#3E2914"],
    "tool":  None,
    "metal": ["#E9EDF2", "#BCC4CF", "#8A93A3", "#4A5160"],
}
# tiers: name, model scale, forward lean (px), ear lift, ramps, tool, eye style, teeth, stain count
TIERS = [
    dict(name="T1 Sweeper", scale=1.10, lean=0.0, ear_up=-2.0, eye="round", teeth=1, stains=0, tool="broom",
         skin=["#D8F2A8", "#A9D86E", "#7DAF4E", "#3F5E24"],
         cloth=["#9CC0E0", "#6E93BD", "#4D6C93", "#26364D"],
         apron=["#9CC0E0", "#6E93BD", "#4D6C93", "#26364D"],
         glove=["#D8F2A8", "#A9D86E", "#7DAF4E", "#3F5E24"],
         toolr=["#F6E19A", "#E2C064", "#B8953E", "#5E4A1C"]),
    dict(name="T2 Mopper", scale=1.20, lean=1.2, ear_up=0.0, eye="lidded", teeth=2, stains=2, tool="mop",
         skin=["#C9E896", "#97C95E", "#6C9C42", "#36521E"],
         cloth=["#8AA4C2", "#5E7798", "#435873", "#212C3C"],
         apron=["#FFFDF4", "#EDE6D2", "#C8BEA4", "#6E654F"],
         glove=["#FFF09A", "#F2D545", "#C9A92A", "#6A5614"],
         toolr=["#F2F2F2", "#D4D4DA", "#A8A8B4", "#56566A"]),
    dict(name="T3 Scrubber", scale=1.32, lean=2.6, ear_up=1.5, eye="narrow", teeth=3, stains=5, tool="brush",
         skin=["#B4D684", "#82B24E", "#5A8636", "#2E4618"],
         cloth=["#6F7E92", "#4E5B6E", "#38414F", "#1C2028"],
         apron=["#F3EDE2", "#DAD0BE", "#B0A48C", "#5E5442"],
         glove=["#9FE3D2", "#5EC4AC", "#3E9884", "#1E4E44"],
         toolr=["#9FE3D2", "#5EC4AC", "#3E9884", "#1E4E44"]),
    dict(name="T4 Disposer", scale=1.40, lean=3.8, ear_up=3.0, eye="glow", teeth=5, stains=8, tool="shovel",
         skin=["#9CC06C", "#6E9A3E", "#4E6E3A", "#2A2E2A"],
         cloth=["#5A4E66", "#3E354A", "#2B2434", "#16121C"],
         apron=["#6B5E7A", "#4A3F58", "#332B3E", "#1A1520"],
         glove=["#6B5E7A", "#4A3F58", "#332B3E", "#1A1520"],
         toolr=["#E9EDF2", "#BCC4CF", "#8A93A3", "#4A5160"]),
]
EYE_DARK = "#1E1A14"
EYE_GLINT = "#FFFFFF"
EYE_GLOW = ["#FFF6A0", "#FFD23A"]
TOOTH = "#FFF8E8"
MOUTH = "#3A1E1A"
# candy stains (candy gore only, no blood): sprinkle and goo colours
STAINS = ["#F2506A", "#7CC0EE", "#F2C64A", "#8FD65A", "#F48CCF"]
# ---------------- end CONFIG ----------------

E, C = pu.E, pu.C
T = {}

def build(t):
    L = t["lean"]
    hx_, hy = 3.0 + L, 25.5 - L * 0.45
    P = [
        E((hx_, hy, 0), (8.2, 7.2, 8.6), "skin"),
        C((hx_ + 7.0, hy - 0.5, 0), (hx_ + 12.5, hy - 2.8, 0), 2.2, 0.9, "skin"),
        C((hx_ - 1, hy + 2, 6.5), (hx_ - 4.5, hy + 3 + t["ear_up"], 16.5), 2.8, 0.6, "skin"),
        C((hx_ - 1, hy + 2, -6.5), (hx_ - 4.5, hy + 3 + t["ear_up"], -16.5), 2.8, 0.6, "skin"),
        E((L * 0.5, 13.5, 0), (5.6, 6.6, 5.6), "cloth"),
        E((L * 0.5 + 2.4, 12.5, 0), (3.8, 5.4, 4.8), "apron"),
        C((L * 0.5 + 0.5, 17.5, 5.4), (L * 0.5 + 4.0, 8.5, 7.0), 1.9, 1.5, "skin"),
        C((L * 0.5 + 0.5, 17.5, -5.4), (L * 0.5 + 4.0, 8.5, -7.0), 1.9, 1.5, "skin"),
        E((L * 0.5 + 4.6, 7.4, 7.2), (2.4, 2.4, 2.4), "glove"),
        E((L * 0.5 + 4.6, 7.4, -7.2), (2.4, 2.4, 2.4), "glove"),
        C((0, 8, 2.6), (0.5, 3, 2.8), 2.1, 1.9, "cloth"),
        C((0, 8, -2.6), (0.5, 3, -2.8), 2.1, 1.9, "cloth"),
        E((3.0, 1.7, 3.2), (4.8, 1.7, 2.6), "skin"),
        E((3.0, 1.7, -3.2), (4.8, 1.7, 2.6), "skin"),
    ]
    hxh, hz = L * 0.5 + 4.6, 7.2
    if t["tool"] == "broom":
        P += [C((hxh, 0.5, hz + 1.2), (hxh - 1, 24, hz + 1.2), 1.1, 1.1, "wood"),
              E((hxh + 0.4, 2.2, hz + 1.2), (3.0, 2.6, 2.0), "tool")]
    elif t["tool"] == "mop":
        P += [C((hxh, 3, hz + 1.2), (hxh - 1.5, 27, hz + 1.2), 1.1, 1.1, "wood"),
              E((hxh + 0.6, 2.4, hz + 1.2), (3.6, 2.4, 3.0), "tool")]
    elif t["tool"] == "brush":
        P += [C((hxh, 0.5, hz + 1.2), (hxh + 1, 31, hz + 1.2), 1.1, 1.1, "wood"),
              E((hxh + 1.1, 32.5, hz + 1.2), (3.4, 1.6, 2.2), "wood"),
              E((hxh + 1.1, 30.6, hz + 1.2), (3.0, 1.4, 1.8), "tool")]
    else:
        P += [C((hxh, 0.5, hz + 1.2), (hxh + 0.8, 27, hz + 1.2), 1.2, 1.2, "wood")]
        P += [E((hxh + 1.0, 28.5 + 2.4 * k, hz + 1.2), (3.9, 1.7, 1.0), "tool") for k in range(3)]
    if t["tier"] >= 3:
        P += [E((hx_ + 6.3, hy + 2.6, 3.2), (1.8, 0.9, 2.4), "skin"),
              E((hx_ + 6.3, hy + 2.6, -3.2), (1.8, 0.9, 2.4), "skin")]
    if t["tier"] == 3:
        P += [E((hx_, hy + 4.2, 0), (6.9, 0.9, 7.1), "cloth"),
              E((hx_ + 5.6, hy + 4.4, 3.0), (1.6, 1.7, 1.9), "metal"),
              E((hx_ + 5.6, hy + 4.4, -3.0), (1.6, 1.7, 1.9), "metal")]
    return P

def add_details(img, R, vg, D):
    t = T["cur"]; L = t["lean"]
    hx_, hy = 3.0 + L, 25.5 - L * 0.45
    px = lambda p: pu.visible(R, vg, D, p)
    dark = pu.hexrgb(EYE_DARK)
    for side in (1, -1):
        e = px((hx_ + 7.4, hy + 1.2, side * 3.3))
        if not e:
            continue
        x, y = e
        if t["eye"] == "round":
            for dy in (-1, 0, 1):
                for dx in (0, 1):
                    img[y + dy, x + dx, :3] = dark
            img[y - 1, x, :3] = pu.hexrgb(EYE_GLINT)
        elif t["eye"] == "lidded":
            for dx in (0, 1):
                img[y, x + dx, :3] = dark
                img[y + 1, x + dx, :3] = dark
                img[y - 1, x + dx, :3] = pu.hexrgb(t["skin"][3])
            img[y, x, :3] = pu.hexrgb(EYE_GLINT)
        elif t["eye"] == "narrow":
            img[y, x, :3] = dark; img[y, x + 1, :3] = dark; img[y, x - 1, :3] = dark
            img[y - 1, x - 1, :3] = pu.hexrgb(t["skin"][3]); img[y - 2, x - 2, :3] = pu.hexrgb(t["skin"][3])
        else:
            img[y, x, :3] = pu.hexrgb(EYE_GLOW[0]); img[y, x + 1, :3] = pu.hexrgb(EYE_GLOW[1]); img[y, x - 1, :3] = pu.hexrgb(EYE_GLOW[1])
            img[y + 1, x, :3] = pu.hexrgb(EYE_GLOW[1])
            img[y - 1, x - 1, :3] = pu.hexrgb(t["skin"][3]); img[y - 1, x, :3] = pu.hexrgb(t["skin"][3])
    m = px((hx_ + 7.0, hy - 4.4, 0.0))
    if m:
        x, y = m
        n = t["teeth"]
        half = max(1, n // 2 + (1 if n >= 3 else 0))
        for dx in range(-half, half + 1):
            img[y, x + dx, :3] = pu.hexrgb(MOUTH)
        if n == 1:
            img[y + 1, x, :3] = pu.hexrgb(TOOTH)
        elif n == 2:
            img[y + 1, x - half, :3] = pu.hexrgb(TOOTH); img[y + 1, x + half, :3] = pu.hexrgb(TOOTH)
        else:
            for k, dx in enumerate(range(-half, half + 1)):
                img[y + (0 if k % 2 else -1), x + dx, :3] = pu.hexrgb(TOOTH) if (k % 2 == 0 or n >= 5) else img[y, x + dx, :3]
            if n >= 5:
                img[y + 1, x - half, :3] = pu.hexrgb(TOOTH); img[y + 1, x + half, :3] = pu.hexrgb(TOOTH)
    rng = np.random.default_rng(t["tier"])
    for k in range(t["stains"]):
        s = px((L * 0.5 + 5.6, rng.uniform(8.5, 16.5), rng.uniform(-3.6, 3.6)))
        if s:
            img[s[1], s[0], :3] = pu.hexrgb(STAINS[k % len(STAINS)])
    return img

def no_stitch(img, matname, outline_mask):
    z = np.zeros(img.shape[:2], bool)
    return img, (z, z)

pu.add_details, pu.stitch_pass = add_details, no_stitch
pu.EYE_DARK, pu.EYE_GLINT = EYE_DARK, EYE_GLINT

def set_tier(i):
    t = dict(TIERS[i]); t["tier"] = i + 1
    T["cur"] = t
    R = dict(BASE_RAMPS)
    R.update(skin=t["skin"], cloth=t["cloth"], apron=t["apron"], glove=t["glove"], tool=t["toolr"])
    pu.RAMPS, pu.MATS, pu.PARTS, pu.MODEL_SCALE = R, list(R.keys()), build(t), t["scale"]
    return t

def main(out):
    os.makedirs(out, exist_ok=True)
    se_yaw = None
    set_tier(0)
    for k in range(8):
        if pu.facing_label(pu.rot_view(k * 45.0, pu.PITCH)) == "SE":
            se_yaw = k * 45.0
    sprites, fails = [], []
    for i in range(len(TIERS)):
        t = set_tier(i)
        d = pu.render_dir(se_yaw)
        img = d["img"]
        Image.fromarray(img).save(f"{out}/goblin_t{i + 1}_SE_1x.png")
        sprites.append((t["name"], img))
        for cname, val, ok in pu.checks(img):
            if not ok and not cname.startswith("height"):
                fails.append(f"{t['name']}: {cname} = {val}")
        rows = np.where((img[..., 3] > 0).any(1))[0]
        print(f"{t['name']}: height {rows.max() - rows.min() + 1} px, colours {len({tuple(c) for c in img[img[..., 3] > 0][:, :3]})}")
    hum = np.array(Image.open(os.path.join(HERE, "out/atlas_baked.png")))[:, 64:128]
    S = 4
    cells = [("Rancher (scale ref)", hum)] + sprites
    sheet = Image.new("RGBA", (len(cells) * (64 * S + 12) + 12, 64 * S + 40 + 64 * 1 + 24), (232, 214, 176, 255))
    dr = ImageDraw.Draw(sheet)
    for i, (n, im) in enumerate(cells):
        x0 = 12 + i * (64 * S + 12)
        dr.text((x0, 8), n, fill=(60, 40, 30, 255))
        sheet.alpha_composite(Image.fromarray(im).resize((64 * S, 64 * S), Image.NEAREST), (x0, 28))
    y1 = 28 + 64 * S + 8
    dr.text((12, y1), "1x play size:", fill=(60, 40, 30, 255))
    for i, (n, im) in enumerate(cells):
        sheet.alpha_composite(Image.fromarray(im), (110 + i * 60, y1 + 4))
    sheet.save(f"{out}/goblin_tiers_4x.png")
    print(f"{len(TIERS) * 5 - len(fails)} of {len(TIERS) * 5} pass (colours, orphans, one piece, frame edge, feet gap)")
    for f in fails:
        print("FAIL", f)

if __name__ == "__main__" and "--8dir" not in sys.argv:
    main(sys.argv[1] if len(sys.argv) > 1 else "out")

def main8(out):
    """All 8 directions per tier (after owner approval 2026-12-07): atlas per tier plus one 3x sheet."""
    os.makedirs(out, exist_ok=True)
    fails, total = [], 0
    rows = []
    for i in range(len(TIERS)):
        t = set_tier(i)
        got = {}
        for k in range(8):
            d = pu.render_dir(k * 45.0)
            got[d["label"]] = d
        missing = [n for n in pu.DIR_NAMES if n not in got]
        if missing:
            fails.append(f"{t['name']}: direction labels missing {missing}")
            continue
        order = [got[n] for n in pu.DIR_NAMES]
        for key, name in (("img", "baked"), ("nm", "normal"), ("mf", "matfix")):
            Image.fromarray(np.concatenate([d[key] for d in order], 1)).save(f"{out}/goblin_t{i + 1}_atlas_{name}.png")
        for n, d in zip(pu.DIR_NAMES, order):
            for cname, val, ok in pu.checks(d["img"]):
                if cname.startswith("height"):
                    continue
                total += 1
                if not ok:
                    fails.append(f"{t['name']} {n}: {cname} = {val}")
        rows.append((t["name"], order))
    S = 3
    sheet = Image.new("RGBA", (8 * (64 * S + 6) + 140, len(rows) * (64 * S + 6) + 30), (232, 214, 176, 255))
    dr = ImageDraw.Draw(sheet)
    for c, n in enumerate(pu.DIR_NAMES):
        dr.text((140 + c * (64 * S + 6) + 80, 8), n, fill=(60, 40, 30, 255))
    for r, (name, order) in enumerate(rows):
        y0 = 26 + r * (64 * S + 6)
        dr.text((8, y0 + 90), name, fill=(60, 40, 30, 255))
        for c, d in enumerate(order):
            sheet.alpha_composite(Image.fromarray(d["img"]).resize((64 * S, 64 * S), Image.NEAREST), (140 + c * (64 * S + 6), y0))
    sheet.save(f"{out}/goblin_tiers_8dir_3x.png")
    print(f"{total - len(fails)} of {total} pass (colours, orphans, one piece, frame edge, feet gap; 4 tiers x 8 directions)")
    for f in fails:
        print("FAIL", f)

if __name__ == "__main__" and "--8dir" in sys.argv:
    main8("goblin_out")
