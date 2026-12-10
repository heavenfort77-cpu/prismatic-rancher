"""Prismatic Rancher: the Elder Mega-Unicorn, the jackpot. Original character, SUNNY mood.
Not a scaled unicorn: a vast, smug, sunlit idol; gold spiral horn, braided mane, yarn beard, and the
butcher's dotted cuts sewn into its hide like the small unicorns' (pretty thread, grim meaning).
Run: python3 -I elder.py out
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
# frame and ground row (same pixel size as every sprite; the Elder is about three unicorns tall)
FRAME, GROUND_ROW, SS, OPAQUE = 192, 180, 3, 5
RAMPS = dict(pu.RAMPS)
RAMPS.update({
    "felt":   ["#FFFEF6", "#F8EFD9", "#E2CDB4", "#8E6A7E"],
    "muzzle": ["#FFEDE0", "#FBD6C4", "#E3AC9C", "#8E6A7E"],
    "horn":   ["#FFF3B0", "#F5C93F", "#CF9326", "#7E4E1A"],
})
CUT, BLUSH, EYE, GLINT = "#E46FA6", "#FFA6B8", "#2A1F2E", "#FFFFFF"
# ---------------- end CONFIG ----------------
YARN = ["purple", "magenta", "yellow", "mint", "blue"]
BODY = ((0, 54, 0), (50, 38, 37))

def parts():
    P = [E(*BODY, "felt"), E((30, 60, 0), (27, 30, 29), "felt"),
         E((50, 94, 0), (27, 25, 25), "felt"), E((72, 83.5, 0), (15, 12.5, 17), "muzzle"),
         E((40, 119, 15), (6, 11, 4.5), "felt"), E((40, 119, -15), (6, 11, 4.5), "felt"),
         C((57, 114, 0), (69, 158, 0), 7.5, 1.6, "horn")]
    for c, r, m in (((54, 121, 0), (10, 8, 12), "purple"), ((38, 119, 0), (14, 13, 18), "magenta"), ((22, 109, 0), (14, 13, 20), "yellow"),
                    ((9, 97, 0), (14, 13, 20), "mint"), ((-3, 86, 0), (13, 12, 18), "blue")):
        P.append(E(c, r, m))
    for s in (1, -1):
        for k in range(6):
            P.append(E((32 - 2.2 * k, 103 - 9.0 * k, (25 + 1.2 * k) * s), (7.5 - 0.5 * k, 6.4, 6.5 - 0.4 * k), YARN[k % 5]))
        P.append(E((19.5, 49, 32.6 * s), (4.2, 3.2, 4.2), "horn"))
    for k in range(4):
        P.append(E((72 - 1.0 * k, 72 - 7.0 * k, 0), (7.5 - 1.1 * k, 5.6, 8.5 - 1.4 * k), YARN[(k + 1) % 5]))
    for k, (x, y, r) in enumerate(((-52, 74, 13), (-65, 64, 14), (-71, 48, 14), (-70, 32, 12), (-63, 19, 9))):
        P.append(E((x, y, 0), (r, r, r * 0.95), YARN[k]))
    for x in (29, -29):
        for z in (19, -19):
            P.append(E((x, 20, z), (14, 21, 14), "felt"))
            P.append(E((x + 1, 5, z), (14.5, 6, 14.5), "horn"))
    return P

def add_details(img, R, vg, D):
    H, W = img.shape[:2]
    def put(x, y, c):
        if 0 <= x < W and 0 <= y < H and img[y, x, 3]:
            img[y, x, :3] = pu.hexrgb(c)
    at = lambda p: pu.visible(R, vg, D, p)
    for s in (1, -1):
        e = at((72.5, 101.5, 13.0 * s))
        if e:
            x, y = e
            # the far eye shows only its near half, so nothing draws past the edge of the face
            edge = next((k for k in range(1, 8) if not img[y, x + k, 3] or tuple(img[y, x + k, :3]) in [tuple(pu.hexrgb(RAMPS[m][q])) for m in ('felt', 'muzzle') for q in (3,)]), 8)
            if edge < 5: continue
            for dx in range(-3, 4):
                put(x + dx, y - 1, RAMPS["felt"][3])
                for dy in (0, 1, 2, 3):
                    if abs(dx) < 4 - max(0, dy - 1): put(x + dx, y + dy, EYE)
            for dx in (-2, -1): put(x + dx, y, GLINT); put(x + dx, y + 1, GLINT)
            put(x - 4, y - 2, EYE); put(x + 4, y - 2, EYE)
        b = at((69, 87, 18 * s))
        if b:
            for dx in range(-3, 4):
                for dy in (-1, 0, 1):
                    if abs(dx) + abs(dy) < 4: put(b[0] + dx, b[1] + dy, BLUSH)
        n = at((86, 88, 5.5 * s))
        if n:
            for dx in (0, 1): put(n[0] + dx, n[1], RAMPS["muzzle"][3]); put(n[0] + dx, n[1] + 1, RAMPS["muzzle"][3])
    for k in range(-6, 7):
        m = at((85.4 - abs(k) * 0.25, 79.5 + 0.10 * k * k, k * 1.3))
        if m: put(m[0], m[1], RAMPS["muzzle"][3])
    # the butcher's map: dotted seams over the flank, in embroidery pink
    (bx, by, bz), (rx, ry, rz) = BODY
    def flank(u, v, s):
        q = max(0.0, 1 - u * u - v * v)
        return at((bx + rx * u, by + ry * v, (bz + rz * math.sqrt(q)) * s))
    lines = [[(-0.42 + 0.05 * math.sin(t * 3), t) for t in np.linspace(-0.55, 0.85, 34)], [(0.12 + 0.05 * math.sin(t * 3 + 1), t) for t in np.linspace(-0.6, 0.8, 34)],
             [(t, -0.18 + 0.04 * math.sin(t * 5)) for t in np.linspace(-0.92, 0.6, 40)]]
    for s in (1, -1):
        for ln in lines:
            for k, (u, v) in enumerate(ln):
                if k % 4 < 2:
                    p = flank(u, v, s)
                    if p: put(p[0], p[1], CUT); put(p[0] + 1, p[1], CUT)
    return img

def stitch(img, matname, outline):
    z = np.zeros(img.shape[:2], bool)
    ys, xs = np.where((matname == "horn") & ~outline & (img[..., 3] > 0))
    for y, x in zip(ys, xs):
        if (x + 2 * y) % 9 < 2: img[y, x, :3] = pu.hexrgb(RAMPS["horn"][2])
    F = img.shape[0]
    for y in range(1, F - 1):
        for x in range(1, F - 1):
            if matname[y, x] == "felt" and not outline[y, x] and img[y, x, 3] and (x + 2 * y) % 8 < 3 and (outline[y, x + 1] or outline[y, x - 1] or outline[y + 1, x] or outline[y - 1, x]):
                img[y, x, :3] = pu.hexrgb(RAMPS["felt"][2])
    return img, (z, z)

pu.FRAME, pu.GROUND_ROW, pu.SS, pu.OPAQUE_MIN, pu.MODEL_SCALE = FRAME, GROUND_ROW, SS, OPAQUE, 1.0
pu.RAMPS, pu.MATS, pu.PARTS = RAMPS, list(RAMPS), parts()
pu.add_details, pu.stitch_pass = add_details, stitch

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "out"
    os.makedirs(out, exist_ok=True)
    if "--8dir" in sys.argv:
        got = {}
        for k in range(8):
            e = pu.render_dir(k * 45.0); got[e["label"]] = e
        for key, nm in (("img", "baked"), ("nm", "normal"), ("mf", "matfix")):
            Image.fromarray(np.concatenate([got[n][key] for n in pu.DIR_NAMES], 1)).save(f"{out}/elder_atlas_{nm}.png")
        sys.exit(print("8 of 8 directions"))
    yaw = next(k * 45.0 for k in range(8) if pu.facing_label(pu.rot_view(k * 45.0, pu.PITCH)) == "SE")
    d = pu.render_dir(yaw)
    Image.fromarray(d["img"]).save(f"{out}/elder_SE_1x.png")
    a = d["img"][..., 3] > 0
    ys = np.where(a.any(1))[0]
    n = len(np.unique(d["img"][a][:, :3], axis=0))
    print("height", ys.max() - ys.min() + 1, "colours", n, "edge", bool(a[0].any() or a[:, 0].any() or a[:, -1].any()))
    style.check("elder", d["img"], "sunny")
