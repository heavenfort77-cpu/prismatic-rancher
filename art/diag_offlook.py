"""Control ladder for 'all look off': add one suspected fix per cell, same 45 degree sprites.
Run: python3 -I diag_offlook.py
"""
import importlib.util, os, numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
# CONFIG
# sprite camera pitch for this test
PITCH = 45
# calm ground: wave frequencies (low = broad swirls) and sprinkle density
CALM_FX, CALM_FY, CALM_AMP, CALM_SPRINKLE = 0.045, 0.035, 2.4, 0.0015
# contact shadow tone factor (multiplies the ground colour)
SHADOW_MUL = 0.80
# lollipop tree size for the scale fix (pixels of the candy disc radius driver)
BIG_LOLLY = 24
SHOW = 3
def load(name, path):
    s = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
uni = load("uni", os.path.join(HERE, "felt-plush-chibi/plush_unicorn.py"))
hum = load("hum", os.path.join(HERE, "chibi-folk/chibi_human.py")).pu
cl = load("cl", os.path.join(HERE, "candy-land/candy_land.py"))
def sprite(mod, yaw):
    o = getattr(mod, "_o", mod.render); mod._o = o
    mod.render = lambda yaw=yaw, pitch=PITCH: o(yaw, pitch); mod.GROUND_ROW = 54
    return mod.render_dir(yaw)["img"]
U, Hm = sprite(uni, 45), sprite(hum, 45)
W, H = cl.W, cl.H
busy = np.array(Image.open(os.path.join(HERE, "candy-land/round1/out/layer_ground.png")).convert("RGB"))
yy, xx = np.mgrid[0:H, 0:W].astype(float)
wave = np.sin(xx * CALM_FX + np.sin(yy * CALM_FY) * CALM_AMP)
calm = np.where((wave > 0.2)[..., None], cl.hx(cl.MINT[0]), cl.hx(cl.MINT[1])).astype(np.uint8)
rng = np.random.default_rng(3)
for y, x in zip(*np.where(rng.random((H, W)) < CALM_SPRINKLE)):
    calm[y, x:x + 2] = cl.hx(cl.SPRINKLE_COLS[rng.integers(4)])
def busyness(img):
    l = img.astype(float) @ [0.2126, 0.7152, 0.0722]
    return float(np.abs(4 * l[1:-1, 1:-1] - l[:-2, 1:-1] - l[2:, 1:-1] - l[1:-1, :-2] - l[1:-1, 2:]).mean())
def shadow(g, cx, cy, rx, ry):
    m = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
    g[m] = (g[m] * SHADOW_MUL).astype(np.uint8)
def compose(ground, with_shadow, big_props):
    g = ground.copy()
    P = cl.Layer()
    if big_props:
        cl.lollipop(g, P, 40, 150, BIG_LOLLY // 2); cl.lollipop(g, P, 250, 120, BIG_LOLLY // 2 + 2)
    feet = [(120, 140, Hm, 9, 3), (190, 145, U, 16, 4)]
    if with_shadow:
        for fx, fy, _, rx, ry in feet: shadow(g, fx + 1, fy, rx, ry)
    img = Image.fromarray(g).convert("RGBA")
    pl = np.zeros((H, W, 4), np.uint8); pl[..., :3] = P.rgb; pl[..., 3] = P.a * 255
    img.alpha_composite(Image.fromarray(pl))
    for fx, fy, spr, _, _ in feet:
        img.alpha_composite(Image.fromarray(spr), (fx - 32, fy - 54))
    return img, busyness(g)
cells = [("1  as now: busy ground, no shadow", busy, False, False),
         ("2  + contact shadows", busy, True, False),
         ("3  + calm ground", calm, True, False),
         ("4  + props bigger than the unicorn", calm, True, True)]
cw, ch = 300, 120
sheet = Image.new("RGBA", (2 * (cw * SHOW + 12) + 12, 2 * (ch * SHOW + 40) + 12), (30, 34, 29, 255))
dr = ImageDraw.Draw(sheet)
for i, (lab, gnd, sh, big) in enumerate(cells):
    im, b = compose(gnd, sh, big)
    crop = im.crop((10, 50, 10 + cw, 50 + ch)).resize((cw * SHOW, ch * SHOW), Image.NEAREST)
    x0, y0 = 12 + (i % 2) * (cw * SHOW + 12), 12 + (i // 2) * (ch * SHOW + 40)
    dr.text((x0, y0), f"{lab}   (ground busyness {b:.1f})", fill=(255, 255, 255, 255))
    sheet.alpha_composite(crop, (x0, y0 + 16))
sheet.save(os.path.join(HERE, "offlook_ladder_3x.png")); print("ok")
