"""Prismatic Rancher: the cocolito, barn upgrade-counter shopkeeper, original character.
A round chocolate truffle sitting in a fluted paper cup, striped shop apron, coin-slot grin, white-chocolate curl on top.
Speaks only in the Company notice voice. Reuses the Felt Plush Chibi renderer (3D parts model at sprite size).
Run: python3 -I chibi_cocolito.py out          (SE sample sheet)
     python3 -I chibi_cocolito.py out --8dir   (all 8 directions, after approval)
"""
import sys, os, importlib.util
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("pu", os.path.join(HERE, "../felt-plush-chibi/plush_unicorn.py"))
pu = importlib.util.module_from_spec(spec); spec.loader.exec_module(pu)

# ---------------- CONFIG ----------------
# ramps: hi, base, shadow, deep
RAMPS = {
    # milk-chocolate truffle body, cocoa-dusted
    "choc":  ["#B07A52", "#7E4E2E", "#58331D", "#2A160C"],
    # fluted paper cup in the harvester's pink, so shop and machine share a brand
    "cup":   ["#FFC4DC", "#F28DB6", "#C85F8C", "#7A2E52"],
    # shop apron, cream
    "apron": ["#FFFDF4", "#EDE6D2", "#C8BEA4", "#6E654F"],
    # white-chocolate curl on top
    "curl":  ["#FFF8EC", "#F1E2C8", "#CDB896", "#6E5E44"],
    # brass coin
    "gold":  ["#F7DA88", "#E2B850", "#B48A2E", "#6E5418"],
}
EYE_DARK = "#1E120C"
EYE_GLINT = "#FFFFFF"
MOUTH = "#1E120C"
APRON_STRIPE = "#F28DB6"
COCOA_DUST = "#9C6A46"
# model scale (parts are in pixels at 1.0)
MODEL_SCALE = 1.40
# ---------------- end CONFIG ----------------

E, C = pu.E, pu.C
# truffle ball sits low in a short cup (cup about a third of the figure), no visible feet
BY = 15.5
PARTS = [
    E((0, BY, 0), (11.5, 11.0, 11.5), "choc"),
    E((0, 5.6, 0), (10.2, 5.6, 10.2), "cup"),
    E((6.4, BY - 4.5, 0), (5.4, 5.4, 8.4), "apron"),
    C((1.5, BY - 1, 10.6), (6.5, BY - 8, 12.0), 2.2, 1.8, "choc"),
    C((1.5, BY - 1, -10.6), (6.5, BY - 6, -11.6), 2.2, 1.8, "choc"),
    E((7.0, BY - 9.0, 12.2), (2.1, 2.1, 2.1), "choc"),
    E((7.2, BY - 6.8, -11.8), (2.1, 2.1, 2.1), "choc"),
    E((8.6, BY - 9.2, 12.4), (1.1, 3.0, 3.0), "gold"),
    E((-1.0, BY + 11.0, 0), (4.8, 2.0, 4.8), "curl"),
    E((0.2, BY + 13.4, 0), (3.0, 1.9, 3.0), "curl"),
]

def add_details(img, R, vg, D):
    px = lambda p: pu.visible(R, vg, D, p)
    rgb = pu.hexrgb
    for side in (1, -1):
        e = px((10.4, BY + 3.6, side * 3.9))
        if e:
            x, y = e
            for dy in (-1, 0, 1, 2):
                for dx in (0, 1, 2):
                    img[y + dy, x + dx, :3] = rgb(EYE_DARK)
            img[y - 1, x, :3] = rgb(EYE_GLINT); img[y, x, :3] = rgb(EYE_GLINT)
    m = px((11.2, BY - 0.6, 0.0))
    if m:
        x, y = m
        for dx in range(-3, 4):
            img[y, x + dx, :3] = rgb(MOUTH)
        img[y + 1, x - 1, :3] = rgb(RAMPS["gold"][1]); img[y + 1, x, :3] = rgb(RAMPS["gold"][0])
    for ang in np.linspace(0, 2 * np.pi, 18, endpoint=False):
        for yy in np.arange(1.2, 8.6, 0.5):
            r = 10.2 * np.sqrt(max(0.0, 1 - ((yy - 5.6) / 5.6) ** 2))
            f = px((r * np.cos(ang), yy, r * np.sin(ang)))
            if f:
                img[f[1], f[0], :3] = rgb(RAMPS["cup"][2])
    for yy in (BY - 7.0, BY - 4.0):
        s = px((11.6, yy, 0.0))
        if s:
            for dx in range(-3, 4):
                if img[s[1], s[0] + dx, 3] and (img[s[1], s[0] + dx, :3] != rgb(RAMPS["choc"][1])).any():
                    img[s[1], s[0] + dx, :3] = rgb(APRON_STRIPE)
    rng = np.random.default_rng(3)
    for _ in range(12):
        th, ph = rng.uniform(0, 2 * np.pi), rng.uniform(0.25, 1.2)
        d = px((11.4 * np.sin(ph) * np.cos(th), BY + 10.9 * np.cos(ph), 11.4 * np.sin(ph) * np.sin(th)))
        if d and (img[d[1], d[0], :3] == rgb(RAMPS["choc"][1])).all():
            img[d[1], d[0], :3] = rgb(COCOA_DUST)
    return img

def no_stitch(img, matname, outline_mask):
    z = np.zeros(img.shape[:2], bool)
    return img, (z, z)

pu.RAMPS, pu.MATS, pu.PARTS, pu.MODEL_SCALE = RAMPS, list(RAMPS.keys()), PARTS, MODEL_SCALE
pu.EYE_DARK, pu.EYE_GLINT = EYE_DARK, EYE_GLINT
pu.add_details, pu.stitch_pass = add_details, no_stitch

def report(rows):
    total = sum(len(r) for _, r in rows)
    fails = [f"{n}: {c} = {v}" for n, r in rows for c, v, ok in r if not ok]
    print(f"{total - len(fails)} of {total} pass")
    for f in fails:
        print("FAIL", f)

def sample(out):
    os.makedirs(out, exist_ok=True)
    yaw = next(k * 45.0 for k in range(8) if pu.facing_label(pu.rot_view(k * 45.0, pu.PITCH)) == "SE")
    d = pu.render_dir(yaw)
    img = d["img"]
    Image.fromarray(img).save(f"{out}/cocolito_SE_1x.png")
    rows = np.where((img[..., 3] > 0).any(1))[0]
    print(f"cocolito SE: height {rows.max() - rows.min() + 1} px, colours {len({tuple(c) for c in img[img[..., 3] > 0][:, :3]})}")
    report([("SE", pu.checks(img))])
    hum = np.array(Image.open(os.path.join(HERE, "out/atlas_baked.png")))[:, 64:128]
    gob = np.array(Image.open(os.path.join(HERE, "goblin_out/goblin_t1_SE_1x.png")))
    cells = [("Rancher (scale)", hum), ("Cocolito", img), ("Goblin T1 (scale)", gob)]
    S = 4
    sheet = Image.new("RGBA", (len(cells) * (64 * S + 12) + 12, 64 * S + 120), (232, 214, 176, 255))
    dr = ImageDraw.Draw(sheet)
    for i, (n, im) in enumerate(cells):
        x0 = 12 + i * (64 * S + 12)
        dr.text((x0, 8), n, fill=(60, 40, 30, 255))
        sheet.alpha_composite(Image.fromarray(im).resize((64 * S, 64 * S), Image.NEAREST), (x0, 28))
    y1 = 28 + 64 * S + 8
    dr.text((12, y1), "1x play size:", fill=(60, 40, 30, 255))
    for i, (n, im) in enumerate(cells):
        sheet.alpha_composite(Image.fromarray(im), (110 + i * 60, y1 + 4))
    sheet.save(f"{out}/cocolito_sample_4x.png")

def all8(out):
    os.makedirs(out, exist_ok=True)
    got = {}
    for k in range(8):
        d = pu.render_dir(k * 45.0)
        got[d["label"]] = d
    order = [got[n] for n in pu.DIR_NAMES]
    for key, name in (("img", "baked"), ("nm", "normal"), ("mf", "matfix")):
        Image.fromarray(np.concatenate([d[key] for d in order], 1)).save(f"{out}/cocolito_atlas_{name}.png")
    report([(n, pu.checks(d["img"])) for n, d in zip(pu.DIR_NAMES, order)])

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "cocolito_out"
    (all8 if "--8dir" in sys.argv else sample)(out)
