"""Which camera pitch makes the figures read upright and walking: low pitches, standing vs mid-stride.
Run: python3 -I upright_test.py
"""
import importlib.util, os, copy, numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
# CONFIG
# camera pitches to compare (degrees down from horizontal)
PITCHES = [0, 10, 20, 28]
# stride: how far feet move forward/back from the hip in pixels
STRIDE_UNI, STRIDE_HUM = 3.0, 3.0
# yaw for the test view (45 = SE three-quarter)
YAW = 45
SHOW = 3
def load(n, p):
    s = importlib.util.spec_from_file_location(n, p); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
uni = load("uni", os.path.join(HERE, "felt-plush-chibi/plush_unicorn.py"))
hum = load("hum", os.path.join(HERE, "chibi-folk/chibi_human.py")).pu
dl = load("dl", os.path.join(HERE, "diag_offlook.py")) if False else None
BASE_U, BASE_H = copy.deepcopy(uni.PARTS), copy.deepcopy(hum.PARTS)
def stride_uni(parts):
    out = []
    for p in parts:
        if p[0] == "ell" and p[3] == "felt" and p[1][1] < 8:
            c = p[1].copy(); s = 1 if p[1][2] > 0 else -1; d = 1 if p[1][0] > 0 else -1
            c[0] += STRIDE_UNI * s * d
            p = (p[0], c, p[2], p[3])
        out.append(p)
    return out
def stride_hum(parts):
    out = []
    for p in parts:
        if p[0] == "cone" and p[-1] == "pants" and p[2][1] < 5:
            b = p[2].copy(); b[0] += STRIDE_HUM * (1 if p[2][2] > 0 else -1); p = (p[0], p[1], b, p[3], p[4], p[5])
        elif p[0] == "ell" and p[3] == "boots":
            c = p[1].copy(); c[0] += STRIDE_HUM * (1 if p[1][2] > 0 else -1); p = (p[0], c, p[2], p[3])
        out.append(p)
    return out
def sprite(mod, base, pitch, walking, fn):
    mod.PARTS = fn(base) if walking else copy.deepcopy(base)
    o = getattr(mod, "_o", mod.render); mod._o = o
    mod.render = lambda yaw=YAW, pitch=pitch: o(yaw, pitch); mod.GROUND_ROW = 58
    return mod.render_dir(YAW)["img"]
# calm ground (same recipe as the control ladder cell 3)
W, H = 150, 76
yy, xx = np.mgrid[0:H, 0:W].astype(float)
wave = np.sin(xx * 0.045 + np.sin(yy * 0.035) * 2.4)
ground = np.where((wave > 0.2)[..., None], np.array([0xD6, 0xF7, 0xE6]), np.array([0xB2, 0xEB, 0xCF])).astype(np.uint8)
def cell(pitch, walking):
    g = ground.copy()
    for fx, fy, rx, ry in ((42, 66, 8, 2.5), (108, 68, 15, 3.5)):
        m = ((xx - fx) / rx) ** 2 + ((yy - fy) / ry) ** 2 <= 1
        g[m] = (g[m] * 0.8).astype(np.uint8)
    im = Image.fromarray(g).convert("RGBA")
    im.alpha_composite(Image.fromarray(sprite(hum, BASE_H, pitch, walking, stride_hum)), (42 - 32, 66 - 58))
    im.alpha_composite(Image.fromarray(sprite(uni, BASE_U, pitch, walking, stride_uni)), (108 - 32, 68 - 58))
    return im
sheet = Image.new("RGBA", (len(PITCHES) * (W * SHOW + 10) + 10, 2 * (H * SHOW + 24) + 10), (30, 34, 29, 255))
d = ImageDraw.Draw(sheet)
for r, walking in enumerate((False, True)):
    for c, p in enumerate(PITCHES):
        x0, y0 = 10 + c * (W * SHOW + 10), 10 + r * (H * SHOW + 24)
        d.text((x0, y0), f"pitch {p}{' (current)' if p == 28 else ''}, {'mid-stride' if walking else 'standing'}", fill=(255, 255, 255, 255))
        sheet.alpha_composite(cell(p, walking).resize((W * SHOW, H * SHOW), Image.NEAREST), (x0, y0 + 14))
sheet.save(os.path.join(HERE, "upright_test_3x.png")); print("ok")
