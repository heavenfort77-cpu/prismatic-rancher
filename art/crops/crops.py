"""Prismatic Rancher: the 28 candy crops (GDD 7 order), ripe, SUNNY mood. Original art.
Same maker as the unicorns (art/style.py): little 3D parts models drawn at play size.
Run: python3 -I crops.py out
"""
import sys, os, math, importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("style", os.path.join(HERE, "../style.py"))
style = importlib.util.module_from_spec(spec); spec.loader.exec_module(style)
pu = style.load("pu", "felt-plush-chibi/plush_unicorn.py")
E, C = pu.E, pu.C

# ---------------- CONFIG ----------------
FRAME, GROUND_ROW = 48, 42
# colour per crop: the game's own list (src/config.js crops.color)
COLOR = ['#f9a6d0', '#e8475f', '#f7a531', '#f4dd4a', '#6cc24a', '#46a8e0', '#5b5fd4', '#9a5fd6', '#f59ac4', '#efe6d2', '#3c3644', '#c9ced6', '#e8b83a',
         '#7fe0d0', '#e8603a', '#8c6b4a', '#b98be0', '#f2c48a', '#8aa6b8', '#ffd84a', '#ff8fc8', '#d9b48a', '#9fe3ff', '#ff9e5e', '#ff5c8a', '#8ff0b0', '#a06cff', '#fff3a0']
NAME = ['Cotton Candy Grass', 'Cherry Gumdrop Bush', 'Taffy Vine', 'Lemon Drop Shrub', 'Sour Apple Jelly-Bean Stalk', 'Blue Raspberry Rock-Candy Reed', 'Bilberry Bonbon Tree', 'Violet Cream Bulb', 'Bubblegum Blossom', 'Marshmallow Mushroom', 'Black Licorice Root', 'Dragee Pod', 'Honeycomb Hive-Plant',
        'Sherbet Root', 'Cinnamon Fire Pepper', 'Clove Thorn', 'Star-Anise Swirl', 'Ginger Puffball', 'Cardamom Hush Pod', 'Saffron Spark', 'Sprinkle Clover', 'Nougat Pumpkin', 'Soda Bean', 'Rock-Candy Carrot', 'Love-Heart Melon', 'Peppermint Leaf', 'Gobstopper Gourd', 'Popping Corn']
LEAF = ["#C8F59A", "#8FD65A", "#5FA83A", "#3A6B24"]
CREAM = ["#FFFFFF", "#FFF3E2", "#E6D2C0", "#8E6A5A"]
STICK = ["#FFF8F0", "#EADBCC", "#C2AE9C", "#8A7462"]
CHOC = ["#A06A46", "#74452A", "#51301C", "#2C190F"]
SPRINKLES = ["#F2506A", "#F2C94C", "#7CC0EE", "#B79BEA"]
# ---------------- end CONFIG ----------------
cos, sin, tau = math.cos, math.sin, math.tau

def leaves(n, y, r, ry=1.6, a0=0.4, m="leaf"):
    return [E((r * 0.62 * cos(a0 + k * tau / n), y, r * 0.62 * sin(a0 + k * tau / n)), (r * 0.55, ry, r * 0.42), m) for k in range(n)]

def stem(x0, y0, x1, y1, r=1.2, m="leaf"):
    return C((x0, y0, 0), (x1, y1, 0), r, r * 0.9, m)

def mound(h=9, r=10):
    return [E((-r * 0.45, h * 0.5, 1), (r * 0.62, h * 0.52, r * 0.6), "leaf"), E((r * 0.45, h * 0.46, 0), (r * 0.62, h * 0.48, r * 0.6), "leaf"), E((0, h * 0.7, 1), (r * 0.66, h * 0.6, r * 0.6), "leaf")]

def dots(n, y0, y1, r, size, m="fruit", z=-6, tall=1.0):
    P = []
    for k in range(n):
        a = k * 2.4
        x = r * (0.25 + 0.75 * ((k * 0.618) % 1)) * (1 if k % 2 else -1)
        P.append(E((x, y0 + (y1 - y0) * ((k * 0.382 + 0.1) % 1), z), (size, size * tall, size), m))
    return P

def model(i):
    P = []
    if i == 0:
        for x, y, r in ((-8, 13, 5.5), (0, 19, 6.5), (8, 14, 5.5)):
            P += [stem(x * 0.4, 0, x, y, 1.0, "stick"), E((x, y, 0), (r, r * 0.9, r), "fruit"), E((x - 2, y + r * 0.7, -1), (r * 0.6, r * 0.55, r * 0.6), "fruit"), E((x + 2.5, y + r * 0.3, -2), (r * 0.6, r * 0.55, r * 0.6), "fruit")]
    elif i == 1:
        P = mound(17, 12) + [E((x, y, -7), (3.2, 3.4, 3.0), "fruit") for x, y in ((-7, 8), (0, 13), (7, 9), (-3.5, 4), (4.5, 3.6))]
    elif i == 2:
        P = leaves(3, 2, 8)
        for s0, m in ((0, "fruit"), (math.pi, "cream")):
            for k in range(19):
                a = s0 + k * 0.5
                P.append(E((3.1 * cos(a) + 0.12 * k, 2 + k * 1.3, 2.9 * sin(a)), (2.6, 1.9, 2.6), m))
        P += [E((4, 27.5, -1), (3.2, 1.5, 2), "leaf")]
    elif i == 3:
        P = [stem(0, 0, 0, 9, 1.6, "choc"), E((0, 15, 0), (10.5, 8, 8), "leaf"), E((-5, 18.5, 0), (6, 5.5, 5), "leaf"), E((5, 19, 0), (6, 5.5, 5), "leaf")]
        for x, y in ((-7, 12), (-1, 17), (6, 13), (1, 9.6), (7.5, 19)): P += [E((x, y, -7), (2.4, 3.0, 2.4), "fruit"), E((x, y - 2.9, -7), (0.9, 1.0, 0.9), "fruit")]
    elif i == 4:
        P = [stem(0, 0, 1, 13, 1.5), stem(1, 13, -1, 28, 1.3)] + leaves(3, 2, 7)
        for k in range(6): P.append(E(((4 if k % 2 else -4), 7 + k * 3.8, -1.5), (3.4, 2.2, 2.2), "fruit"))
        P.append(E((-1, 29.5, 0), (2.6, 3.0, 2.4), "fruit"))
    elif i == 5:
        for x, h, l in ((-7, 17, -2), (-2.5, 26, -0.6), (3, 21, 1), (7.5, 14, 2.4)):
            P += [C((x * 0.6, 0, 0), (x + l, h, 0), 2.3, 2.0, "fruit"), C((x + l, h, 0), (x + l * 1.2, h + 4.5, 0), 2.0, 0.3, "fruit")]
        P += leaves(4, 1.6, 8)
    elif i == 6:
        P = [stem(0, 0, 0, 12, 2.0, "choc")]
        for x, y in ((-6.5, 15), (6.5, 16), (0, 23)):
            P += [E((x, y, -2), (4.8, 4.8, 4.8), "fruit"), C((x - 4.2, y, -2), (x - 8, y + 1, -2), 0.8, 2.6, "cream"), C((x + 4.2, y, -2), (x + 8, y + 1, -2), 0.8, 2.6, "cream")]
    elif i == 7:
        P = leaves(5, 2.2, 10) + [E((0, 8, 0), (7.6, 6.6, 7.6), "fruit"), E((0, 13.5, 0), (5.8, 4.4, 5.8), "fruit"), E((0.8, 17.5, 0), (3.8, 3.2, 3.8), "cream"), C((1, 19, 0), (3.4, 23, 0), 2.0, 0.6, "cream")]
    elif i == 8:
        P = [stem(0, 0, 0, 15, 1.3)] + leaves(3, 3, 8)
        for k in range(6):
            a = k * tau / 6 + 0.3
            P.append(E((7.0 * cos(a), 19 + 6.4 * sin(a), -1), (4.2, 4.0, 2.4), "fruit"))
        P += [E((0, 19, -5), (5.2, 5.2, 5.2), "bub")]
    elif i == 9:
        for x, h, r in ((-7, 9, 0.8), (3, 16, 1.15), (10, 6, 0.65)):
            P += [C((x, 0, 0), (x, h, 0), 2.4 * r, 2.0 * r, "cream"), E((x - 3.2 * r, h + 2.2 * r, 0), (4.0 * r, 3.6 * r, 3.8 * r), "cream"), E((x + 3.2 * r, h + 2.2 * r, 0), (4.0 * r, 3.6 * r, 3.8 * r), "cream")]
    elif i == 10:
        for s0 in (0, math.pi):
            for k in range(16):
                a = s0 + k * 0.55
                P.append(E((3.4 * cos(a) * (1 - k * 0.03) + 0.25 * k, 1 + k * 1.35, 3.4 * sin(a)), (2.3, 1.7, 2.3), "fruit" if s0 else "gloss"))
        P += [C((-3, 3, 0), (-10, 0, 0), 1.9, 0.9, "fruit"), C((3, 3, 0), (9, 0.5, 0), 1.9, 0.9, "fruit"), E((6.5, 22.5, 0), (3.2, 1.5, 2), "leaf"), E((2, 24.5, 0), (2.6, 1.5, 2), "leaf")]
    elif i == 11:
        P = leaves(3, 2, 8) + [stem(-6, 0, -8, 8, 1.2), C((-9, 8, 1), (10, 17, 1), 4.2, 3.2, "leaf"), C((10, 17, 1), (14, 20, 1), 2.4, 0.5, "leaf")]
        for k in range(4): P.append(E((-6.4 + 4.8 * k, 9.6 + 2.3 * k, -3.4), (2.7, 2.7, 2.7), "fruit"))
    elif i == 12:
        P = [stem(0, 0, 0, 6, 1.6)] + leaves(4, 2.4, 10)
        for k, r in enumerate((6.4, 8.6, 9.4, 8.2, 5.8, 3.2)): P.append(E((0, 6 + k * 3.7, 0), (r, 2.7, r), "fruit"))
        P += [E((0, 13.4, -8.4), (2.4, 2.4, 1.6), "choc")]
    elif i == 13:
        P = [E((0, 7, 0), (8.0, 7.4, 8.0), "fruit"), C((0, 2, 0), (1, -2, 0), 3, 1, "fruit")]
        for x, h in ((-5, 22), (0, 26), (5, 21)): P += [stem(x * 0.3, 12, x, h, 1.1), E((x, h, 0), (2.8, 3.6, 2.2), "leaf")]
        P += [E((x, y, z), (1.3, 1.3, 1.3), "cream") for x, y, z in ((-3, 9, -7.3), (2, 6, -8), (4.5, 10, -6), (-4.5, 4.5, -6))]
    elif i == 14:
        P = [stem(0, 0, 0, 13, 1.4)] + [E((-6, 8, 0), (4.5, 1.9, 3), "leaf"), E((6, 9.5, 0), (4.5, 1.9, 3), "leaf")]
        for x, y, l in ((-6.5, 12, -2.5), (0, 14, 0), (6.5, 13, 2.5)): P += [E((x, y, -2), (2.6, 1.5, 2.6), "leaf"), C((x, y + 1, -2), (x + l, y + 10, -2), 2.6, 0.6, "fruit")]
    elif i == 15:
        P = [E((0, 9, 0), (5.5, 6, 5.5), "fruit")] + leaves(4, 1.8, 8)
        for k in range(11):
            a = k * tau / 11 + 0.2
            P.append(C((4 * cos(a), 10 + 4 * sin(a), -3.5), (11.5 * cos(a), 11.5 + 11 * sin(a), -4), 1.7, 0.4, "fruit"))
        P += [C((0, 12, -5), (1, 14, -10), 2.0, 0.7, "fruit"), E((0, 11, -6.2), (2.2, 2.2, 1.6), "bub")]
    elif i == 16:
        P = [stem(0, 0, 0, 14, 1.3)] + leaves(3, 3, 8)
        for k in range(8):
            a = k * tau / 8
            P.append(C((2 * cos(a), 19 + 2 * sin(a), -1), (10 * cos(a), 19 + 10 * sin(a), -1), 2.5, 0.8, "fruit"))
        P += [E((0, 19, -3.4), (3.0, 3.0, 2.0), "cream"), E((0, 19, -5.2), (1.4, 1.4, 1.0), "choc")]
    elif i == 17:
        P = leaves(5, 2, 10) + [E((0, 11.5, 0), (9.6, 9.0, 9.6), "fruit")]
        for k in range(9):
            a = k * 2.4; r = 8.0 * math.sqrt((k + 0.5) / 9)
            P.append(E((r * cos(a), 12 + r * sin(a) * 0.95, -8.8 + r * 0.45), (2.2, 2.1, 2.0), "fruit"))
    elif i == 18:
        P = leaves(3, 2, 8) + [C((-5, 0, 0), (-4, 16, 0), 1.4, 1.2, "leaf"), C((-4, 16, 0), (1, 23, 0), 1.2, 1.1, "leaf"), C((1, 23, 0), (6, 21, 0), 1.1, 1.0, "leaf")]
        P += [E((6.6, 13.5, -1), (4.6, 7.4, 4.4), "fruit"), C((6.6, 8, -1), (6.8, 3.6, -1), 2.2, 0.5, "fruit"), E((6.4, 20, -1), (3.2, 1.7, 3), "leaf")]
    elif i == 19:
        P = [stem(0, 0, 0, 8, 1.4)] + leaves(4, 2, 9, 1.4)
        for x, t in ((-6.5, -1), (6.5, -1), (0, 2)): P.append(C((x * 0.35, 9, -1), (x, 20, t), 4.0, 1.4, "bub"))
        for x in (-3.2, 0, 3.2): P += [C((x * 0.4, 12, -4), (x, 24, -4.5), 1.0, 0.9, "fruit"), E((x, 25, -4.5), (1.9, 1.9, 1.9), "fruit")]
    elif i == 20:
        for x, h, r in ((-6, 11, 1), (5, 16, 1.25)):
            P.append(stem(x * 0.3, 0, x, h, 1.1))
            for k in range(3):
                a = math.pi / 2 + k * tau / 3
                P.append(E((x + 3.4 * r * cos(a), h + 3.0 * r * sin(a), -1), (3.1 * r, 2.9 * r, 1.8), "leaf"))
        P += [E((x, y, -3.4), (0.9, 0.9, 0.9), "fruit") for x, y in ((-6, 15), (-8, 10), (-3.6, 9.5), (5, 21.5), (2, 14.5), (8.6, 14.5), (5.4, 18))]
    elif i == 21:
        for k in range(5): P.append(E((-8 + 4 * k, 8, -abs(2 - k) * -1.4), (4.0, 7.6, 7.0), "fruit"))
        P += [stem(0, 14, 1.5, 19, 1.5), E((6, 16.5, -2), (4, 1.6, 3), "leaf"), E((-6, 16, -2), (3.4, 1.5, 3), "leaf")]
    elif i == 22:
        P = [stem(0, 0, 0, 25, 1.3)] + leaves(3, 2, 8)
        for x, y in ((-6, 18), (6, 14), (-5, 8)):
            P += [stem(0, y + 5, x, y + 5, 0.9), E((x, y, -1), (3.3, 4.6, 3.2), "fruit"), E((x, y + 4.8, -1), (1.6, 1.2, 1.6), "bub")]
        P.append(E((0, 26, 0), (3, 1.8, 2), "leaf"))
    elif i == 23:
        P = [C((0, 12, 0), (0, 3, 0), 6.2, 2.4, "fruit"), E((0, 13, 0), (6.4, 2.6, 6.2), "fruit"), C((-3, 12, -3), (-5, 17, -3), 2.4, 0.4, "fruit"), C((3.5, 12, -3), (5.5, 16.5, -3), 2.2, 0.4, "fruit")]
        for x, h in ((-4, 25), (0, 28), (4.5, 24)): P += [stem(x * 0.2, 13, x, h, 1.2), E((x, h - 1, 0), (2.2, 4.0, 1.8), "leaf")]
    elif i == 24:
        P = [E((-4.2, 13.5, 0), (6.0, 5.6, 5.4), "fruit"), E((4.2, 13.5, 0), (6.0, 5.6, 5.4), "fruit"), C((0, 11, 0), (0, 2.6, 0), 7.2, 1.8, "fruit"), stem(0, 17, 2, 22, 1.3), E((6, 21.5, 0), (4, 1.7, 3), "leaf"), E((-3.5, 21, 0), (3.2, 1.5, 3), "leaf")]
    elif i == 25:
        P = [stem(0, 0, 0, 20, 1.2, "mint")]
        for y, r in ((4, 8.5), (10.5, 7.2), (16.5, 5.6)):
            for s in (1, -1): P += [E((s * r * 0.75, y + 1.4, -1), (r * 0.62, 2.6, 2.6), "mint"), E((s * r * 0.8, y + 2.0, -3.2), (r * 0.42, 0.8, 0.8), "cream")]
        P.append(E((0, 22, 0), (3.2, 3.8, 2.4), "mint"))
    elif i == 26:
        for k in range(6):
            y = 3 + k * 2.4; r = 9.0 * math.sqrt(max(0.1, 1 - ((y - 8.5) / 9.2) ** 2))
            P.append(E((0, y, 0), (r, 1.9, r), ("fruit", "cream", "pink")[k % 3]))
        P += [E((0, 17, 0), (3.8, 3.0, 3.8), "fruit"), C((0, 18, 0), (3, 24, 0), 2.4, 1.2, "fruit"), E((6.5, 22.5, 0), (3.6, 1.6, 2.6), "leaf")]
    else:
        P = [stem(0, 0, 0, 12, 1.5), E((-7, 10, 0), (2.6, 8, 2), "leaf"), E((7, 9, 0), (2.6, 7, 2), "leaf"), E((0, 15, 0), (4.4, 8.4, 4.2), "corn")]
        P += [E((x, y, z), (r, r * 0.9, r), "fruit") for x, y, z, r in ((0, 24, -1, 4.2), (-4, 21, -2, 3.4), (4.2, 22, -2, 3.4), (1.8, 27.5, 0, 3.0), (-9.5, 25, 0, 2.2), (9.5, 28, 0, 2.2))]
    return P

def ramps(i):
    R = {"fruit": style.ramp(COLOR[i]), "leaf": LEAF, "cream": CREAM, "stick": STICK, "choc": CHOC}
    if i in (8, 15): R["bub"] = style.ramp("#FFC2E2" if i == 8 else "#B0543A")
    if i == 19: R["bub"] = style.ramp("#B48AE8"); R["fruit"] = style.ramp("#FFB01E")
    if i == 22: R["bub"] = style.ramp("#E8475F")
    if i == 10: R["gloss"] = ["#8A7F9C", "#5A5068", "#3C3644", "#1A1620"]; R["fruit"] = ["#6A6078", "#3C3644", "#2A2532", "#14111A"]
    if i == 25: R["mint"] = style.ramp("#5FD69A")
    if i == 26: R["pink"] = style.ramp("#FF8FC8")
    if i == 27: R["corn"] = style.ramp("#F2B92E"); R["fruit"] = ["#FFFFFF", "#FFF6C8", "#EBD48A", "#9A7030"]
    if i == 20: R["fruit"] = style.ramp("#FF6FB5")
    return R

def sparkle(img, R, vg, D):
    # one sugar glint on each fruit part
    for p in pu.PARTS:
        if p[-1] in ("fruit", "bub") and p[0] == "ell" and p[2].min() > 2.0:
            q = p[1] + np.array([-0.45, 0.5, -0.75]) * p[2]
            v = pu.visible(R, vg, D, q)
            if v: img[v[1], v[0], :3] = 255
    return img

pu.FRAME, pu.GROUND_ROW = FRAME, GROUND_ROW
pu.add_details, pu.stitch_pass = sparkle, (lambda img, m, o: (img, (np.zeros(img.shape[:2], bool),) * 2))

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "out"
    os.makedirs(out, exist_ok=True)
    row, bad = [], 0
    for i in range(28):
        R = ramps(i); pu.PARTS = model(i)
        used = {p[-1] for p in pu.PARTS}
        pu.RAMPS = {k: v for k, v in R.items() if k in used}; pu.MATS = list(pu.RAMPS)
        d = pu.render_dir(0.0); img = d["img"]
        a = img[..., 3] > 0
        edge = a[0].any() or a[-1].any() or a[:, 0].any() or a[:, -1].any()
        n = len(np.unique(img[a][:, :3], axis=0)); ys = np.where(a.any(1))[0]; h = ys.max() - ys.min() + 1
        ok = not edge and n <= 24 and 16 <= h <= 40
        if not ok: bad += 1; print("FAIL", NAME[i], "edge", edge, "colours", n, "height", h)
        Image.fromarray(img).save(f"{out}/crop_{i:02d}.png"); row.append(img)
    Image.fromarray(np.concatenate(row, 1)).save(f"{out}/crops_strip_1x.png")
    print(f"{28 - bad} of 28 pass")
    style.check("crops", np.concatenate(row, 1), "sunny")
