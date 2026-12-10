"""Prismatic Rancher: the troll and the orc (hired workers), original characters.
Reuses the Felt Plush Chibi renderer (3D parts model at sprite size), as the goblin does.
Troll: big, slow, gentle hauler; heavy arms, low head, candy toadstools on its back, patched dungarees.
Orc: lean, fast catcher; headband, running vest, shorts, trainers, a lasso on the hip.
Run: python3 -I chibi_workers.py workers_out            (one SE sample each, beside the rancher and goblin)
     python3 -I chibi_workers.py workers_out --8dir     (after approval: 8-direction atlases)
"""
import sys, os, math, importlib.util
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("pu", os.path.join(HERE, "../felt-plush-chibi/plush_unicorn.py"))
pu = importlib.util.module_from_spec(spec); spec.loader.exec_module(pu)
E, C = pu.E, pu.C

# ---------------- CONFIG ----------------
# ramps: hi, base, shadow, deep
TROLL_RAMPS = {
    "skin":   ["#CDBF95", "#A49568", "#7A6A4A", "#3E3222"],
    "nose":   ["#F2B8A8", "#D98C80", "#B06458", "#5E3034"],
    "cloth":  ["#D08AA6", "#A8587A", "#7A3858", "#3C1A2E"],
    "patch":  ["#F4DE8E", "#DDBB56", "#B08F34", "#5A4716"],
    "moss":   ["#9CCBFF", "#5C9BEB", "#3E6FBF", "#22365E"],
    "cap":    ["#FF9FC4", "#F0659C", "#BE3F74", "#6A1E40"],
    "stalk":  ["#FFF8EC", "#EFE2CC", "#CDBB9E", "#7A6A50"],
}
ORC_RAMPS = {
    "skin":   ["#B9DEC0", "#7FB58E", "#558868", "#27483A"],
    "hair":   ["#5A4660", "#3C2E42", "#281E2E", "#15101A"],
    "band":   ["#FFA6CC", "#F0659C", "#BE3F74", "#6A1E40"],
    "vest":   ["#FFE08A", "#F2BE3E", "#C08E22", "#5E4410"],
    "shorts": ["#6E7FB8", "#4A5A94", "#34406E", "#1A2140"],
    "shoe":   ["#FFFFFF", "#EEE8EC", "#C4BAC6", "#5E5468"],
    "sole":   ["#FFA6CC", "#F0659C", "#BE3F74", "#6A1E40"],
    "rope":   ["#F0D9A8", "#D2B274", "#A5854C", "#553F1E"],
}
TROLL_SCALE, ORC_SCALE = 1.16, 1.12
EYE_DARK, EYE_GLINT, TUSK, MOUTH, BADGE, STITCH = "#1E1826", "#FFFFFF", "#FFFFFF", "#281E2E", "#FFF8EC", "#FFF4CC"
# ---------------- end CONFIG ----------------

def troll_parts():
    P = [
        # hump, chest, belly in dungarees
        E((-6, 31, 0), (9.5, 9.5, 12.5), "skin"),
        E((0, 25, 0), (9.5, 10, 12), "skin"),
        E((1.6, 18.5, 0), (10, 9.5, 11.6), "cloth"),
        E((6.6, 25, 0), (4.6, 5.2, 6.4), "cloth"),
        # head low and forward, heavy brow and jaw, big nose
        E((9, 36.5, 0), (8, 7.4, 8.4), "skin"),
        E((11.6, 31.2, 0), (6.4, 4.0, 7.2), "skin"),
        E((14.0, 41.0, 0), (2.6, 1.4, 6.2), "skin"),
        E((17.4, 34.4, 0), (3.6, 3.0, 2.8), "nose"),
        C((6, 37, 7.5), (2, 39, 14.5), 2.8, 1.4, "skin"),
        C((6, 37, -7.5), (2, 39, -14.5), 2.8, 1.4, "skin"),
        # moss hair
        E((7, 43.2, 0), (5.2, 2.6, 5.6), "moss"),
        E((3.5, 42.2, 3.6), (3.4, 2.4, 3.0), "moss"),
        E((3.5, 42.2, -3.6), (3.4, 2.4, 3.0), "moss"),
        # toadstools on the hump
        C((-8, 37, 3.0), (-10, 43.5, 4.0), 1.5, 1.3, "stalk"),
        E((-10, 45.0, 4.0), (4.6, 2.7, 4.6), "cap"),
        C((-13, 33, 1.0), (-17.5, 37.5, 1.0), 1.3, 1.1, "stalk"),
        E((-18, 38.8, 1.0), (3.6, 2.2, 3.6), "cap"),
        # legs and feet
        C((0, 13, 5.6), (0.4, 4.5, 6.2), 5.4, 4.6, "cloth"),
        C((0, 13, -5.6), (0.4, 4.5, -6.2), 5.4, 4.6, "cloth"),
        E((3.0, 2.6, 6.4), (6.8, 2.7, 4.6), "skin"),
        E((3.0, 2.6, -6.4), (6.8, 2.7, 4.6), "skin"),
    ]
    for s in (1, -1):
        P += [
            C((-1.5, 28.5, 13.2 * s), (4.0, 12.5, 15.0 * s), 4.4, 3.9, "skin"),
            E((7.0, 8.0, 15.0 * s), (5.4, 5.0, 4.8), "skin"),
            C((1.0, 31, 7.0 * s), (6.5, 22, 7.0 * s), 1.7, 1.7, "cloth"),
        ]
    return P

def orc_parts():
    P = [
        E((4.5, 34.5, 0), (7.6, 7.2, 7.4), "skin"),
        E((8.0, 30.4, 0), (5.2, 3.6, 5.6), "skin"),
        E((11.6, 33.4, 0), (2.0, 1.8, 2.2), "skin"),
        C((3, 35, 6.6), (0.5, 38.2, 11.8), 2.0, 0.7, "skin"),
        C((3, 35, -6.6), (0.5, 38.2, -11.8), 2.0, 0.7, "skin"),
        E((1.2, 39.6, 0), (6.2, 3.6, 6.2), "hair"),
        C((-2, 41, 0), (-7.5, 45.5, 0), 2.6, 1.2, "hair"),
        E((-8.4, 44.6, 0), (2.2, 3.0, 2.0), "hair"),
        E((4.5, 37.4, 0), (8.0, 1.7, 7.9), "band"),
        C((-3.2, 37.0, 1.5), (-9.0, 34.0, 3.2), 1.3, 0.8, "band"),
        # V-shaped chest in a running vest
        E((1.6, 24.2, 0), (5.6, 6.6, 7.8), "vest"),
        E((0.8, 18.6, 0), (4.8, 5.0, 5.4), "vest"),
        E((0.4, 14.2, 0), (5.2, 3.4, 6.0), "shorts"),
        C((0.6, 13.4, 3.0), (2.6, 9.6, 3.4), 3.1, 2.7, "shorts"),
        C((0.6, 13.4, -3.0), (-0.8, 9.6, -3.4), 3.1, 2.7, "shorts"),
        C((2.6, 9.6, 3.4), (1.0, 4.0, 3.6), 2.2, 1.8, "skin"),
        C((-0.8, 9.6, -3.4), (-2.4, 4.0, -3.6), 2.2, 1.8, "skin"),
        E((2.6, 2.6, 3.7), (4.6, 2.2, 2.6), "shoe"),
        E((2.6, 0.9, 3.7), (4.9, 0.9, 2.8), "sole"),
        E((-0.8, 2.6, -3.7), (4.6, 2.2, 2.6), "shoe"),
        E((-0.8, 0.9, -3.7), (4.9, 0.9, 2.8), "sole"),
    ]
    # bare arms bent as a runner's
    P += [
        E((1.0, 27.0, 8.2), (2.9, 2.9, 2.7), "skin"), C((1.0, 26.5, 8.8), (-2.0, 19.0, 10.2), 2.4, 2.0, "skin"),
        C((-2.0, 19.0, 10.2), (3.0, 14.6, 10.6), 2.1, 2.0, "skin"), E((4.0, 13.6, 10.6), (2.4, 2.3, 2.3), "skin"),
        E((1.0, 27.0, -8.2), (2.9, 2.9, 2.7), "skin"), C((1.0, 26.5, -8.8), (-1.6, 19.0, -10.0), 2.4, 2.0, "skin"),
        C((-1.6, 19.0, -10.0), (4.0, 15.2, -10.4), 2.1, 2.0, "skin"), E((5.2, 14.4, -10.4), (2.4, 2.3, 2.3), "skin"),
        E((1.8, 15.6, 10.6), (2.0, 1.5, 2.5), "band"),
    ]
    # a lasso coiled on the hip
    for k in range(16):
        a = k * math.tau / 16
        P.append(E((11.6 + 4.4 * math.cos(a), 20.0 + 4.8 * math.sin(a), -9.4), (1.2, 1.2, 1.2), "rope"))
    return P

T = {"who": None}

def dot(img, p, c):
    img[p[1], p[0], :3] = pu.hexrgb(c)

def add_details(img, R, vg, D):
    px = lambda p: pu.visible(R, vg, D, p)
    if T["who"] == "troll":
        for s in (1, -1):
            e = px((16.2, 38.8, 3.7 * s))
            if e:
                x, y = e
                for dx in (0, 1):
                    for dy in (0, 1, 2):
                        dot(img, (x + dx, y + dy), EYE_DARK)
                dot(img, (x, y), EYE_GLINT)
            t = px((17.4, 30.2, 3.0 * s))
            if t:
                dot(img, t, TUSK); dot(img, (t[0], t[1] - 1), TUSK)
        for k in range(-2, 3):
            m = px((17.6, 29.6, k * 0.95))
            if m: dot(img, m, MOUTH)
        # dungaree bib: pocket patch, its stitches and the Company name badge
        for yy in range(-2, 3):
            for zz in range(-3, 2):
                p = px((11.4, 18.5 + yy, zz - 0.5))
                if p: dot(img, p, TROLL_RAMPS["patch"][1] if abs(yy) < 2 and -3 < zz < 1 else TROLL_RAMPS["patch"][2])
        for zz in (3.6, 4.6, 5.6):
            p = px((10.6, 25.6, zz))
            if p: dot(img, p, BADGE)
        for q in ((-10, 45.2, 5.4), (-8.6, 44.4, 7.2), (-12.4, 44.2, 6.6), (-15.6, 40.4, -2.6)):
            p = px(q)
            if p: dot(img, p, "#FFFFFF")
    else:
        for s in (1, -1):
            e = px((11.0, 34.8, 3.0 * s))
            if e:
                x, y = e
                for dx in (0, 1):
                    dot(img, (x + dx, y), EYE_DARK); dot(img, (x + dx, y - 1), EYE_DARK)
                dot(img, (x, y - 1), EYE_GLINT)
            t = px((12.4, 30.6, 2.6 * s))
            if t:
                dot(img, t, TUSK); dot(img, (t[0], t[1] - 1), TUSK)
        for k in range(-2, 3):
            m = px((12.8, 29.8, k * 0.9))
            if m: dot(img, m, MOUTH)
        # race number on the vest
        for yy, zz in ((0, 0), (1, 0), (2, 0), (-1, 0), (2, 0.9), (-1, -0.9), (-1, 0.9)):
            p = px((7.1, 23.6 + yy, zz))
            if p: dot(img, p, ORC_RAMPS["vest"][3])
        for s in (1, -1):
            p = px((4.4 if s > 0 else 1.0, 3.6, 5.6 * s))
            if p: dot(img, p, ORC_RAMPS["sole"][1])
    return img

def no_stitch(img, matname, outline_mask):
    z = np.zeros(img.shape[:2], bool)
    return img, (z, z)

pu.add_details, pu.stitch_pass = add_details, no_stitch

def use(who):
    T["who"] = who
    R = TROLL_RAMPS if who == "troll" else ORC_RAMPS
    pu.RAMPS, pu.MATS = R, list(R.keys())
    pu.PARTS = troll_parts() if who == "troll" else orc_parts()
    pu.MODEL_SCALE = TROLL_SCALE if who == "troll" else ORC_SCALE

def se_yaw():
    return next(k * 45.0 for k in range(8) if pu.facing_label(pu.rot_view(k * 45.0, pu.PITCH)) == "SE")

def report(name, img):
    bad = 0
    for cname, val, ok in pu.checks(img):
        bad += not ok
        print("PASS" if ok else "FAIL", name, cname, val)
    return bad

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "workers_out"
    os.makedirs(out, exist_ok=True)
    for who in ("troll", "orc"):
        use(who)
        if "--8dir" in sys.argv:
            got = {}
            for k in range(8):
                d = pu.render_dir(k * 45.0); got[d["label"]] = d
            order = [got[n] for n in pu.DIR_NAMES]
            for key, name in (("img", "baked"), ("nm", "normal"), ("mf", "matfix")):
                Image.fromarray(np.concatenate([d[key] for d in order], 1)).save(f"{out}/{who}_atlas_{name}.png")
            for n, d in zip(pu.DIR_NAMES, order): report(f"{who} {n}", d["img"])
        else:
            d = pu.render_dir(se_yaw())
            Image.fromarray(d["img"]).save(f"{out}/{who}_SE_1x.png")
            report(who, d["img"])
