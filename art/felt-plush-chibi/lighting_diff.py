"""Emulates the test page shader on the round 5 atlases: baked, baked + glow card, palette-ramp, smooth.
Run: python3 -I lighting_diff.py out
"""
import sys, json
import numpy as np
from PIL import Image, ImageDraw
out = sys.argv[1]
# CONFIG
# lamp height toward the viewer, ambient, band thresholds (same as the page)
LAMP_W, AMB, BANDS = -18.0, 0.10, (0.70, 0.12, -0.32)
# cell size around the sprite in pixels, ground colour, glow card colour and radius
CELL_W, CELL_H, GROUND = 112, 84, (58, 64, 54)
GLOW, GLOW_R = (255, 190, 110), 34.0
# display scale and frames in the GIF
SHOW, GIF_FRAMES = 3, 24
DIR = 1  # SE
B = np.array(Image.open(f"{out}/atlas_baked.png"))[:, DIR*64:(DIR+1)*64].astype(float)
Nm = np.array(Image.open(f"{out}/atlas_normal.png"))[:, DIR*64:(DIR+1)*64].astype(float)
M = np.array(Image.open(f"{out}/atlas_matfix.png"))[:, DIR*64:(DIR+1)*64]
R = [[tuple(int(h[i:i+2], 16) for i in (1, 3, 5)) for h in ramp] for ramp in json.load(open(f"{out}/ramps.json"))]
alpha = B[..., 3] > 127
n = Nm[..., :3] / 255 * 2 - 1
n[..., 2] *= -1
n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)
mat = np.clip(np.round(M[..., 0] / 36).astype(int), 0, len(R) - 1)
fixed, stitch = M[..., 1] > 191, (M[..., 1] > 63) & (M[..., 1] <= 191)
yy, xx = np.mgrid[0:64, 0:64]
ox, oy = (CELL_W - 64) // 2, (CELL_H - 64) // 2

def shade(mode, lx, ly):
    pu, pv = xx + 0.5 - 32, 55 - (yy + 0.5)
    L = np.stack([lx - pu, ly - pv, np.full(pu.shape, LAMP_W)], -1)
    d = np.linalg.norm(L, axis=-1)
    val = (n * (L / d[..., None])).sum(-1) * np.clip(60 / d, 0.4, 1.0) + AMB
    img = B[..., :3].copy()
    if mode == "ramp":
        tone = np.where(val > BANDS[0], 0, np.where(val > BANDS[1], 1, np.where(val > BANDS[2], 2, 3)))
        tone = np.where(stitch, np.minimum(tone + 1, 3), tone)
        rc = np.array([[R[m][t] for t, m in zip(tr, mr)] for tr, mr in zip(tone, mat)], float)
        img = np.where((alpha & ~fixed)[..., None], rc, img)
    elif mode == "smooth":
        base = np.array([[R[m][1] for m in mr] for mr in mat], float)
        sm = base * (0.45 + 0.75 * np.maximum(val, -0.2))[..., None]
        img = np.where((alpha & ~fixed)[..., None], np.clip(sm, 0, 255), img)
    cell = np.zeros((CELL_H, CELL_W, 3)); cell[:] = GROUND
    cell[oy:oy+64, ox:ox+64][alpha] = img[alpha]
    if mode == "glow":
        cy, cx = np.mgrid[0:CELL_H, 0:CELL_W]
        gx, gy = ox + 32 + lx, oy + 55 - ly
        g = np.clip(1 - np.hypot(cx - gx, cy - gy) / GLOW_R, 0, 1) ** 2 * 0.55
        cell = np.clip(cell + g[..., None] * np.array(GLOW), 0, 255)
    sprite = cell[oy:oy+64, ox:ox+64][alpha].astype(int)
    cols = len({tuple(c) for c in sprite})
    lmx, lmy = int(ox + 32 + lx), int(oy + 55 - ly)
    if 1 <= lmx < CELL_W - 2 and 1 <= lmy < CELL_H - 2:
        cell[lmy-1:lmy+2, lmx-1:lmx+2] = (255, 210, 122)
    return cell.astype(np.uint8), cols

MODES = [("baked", "Phone: baked (lamp ignored)"), ("glow", "Baked + glow card"),
         ("ramp", "Palette-ramp (chosen)"), ("smooth", "Smooth light")]
LAMPS = [("lamp left", -34, 22), ("lamp right", 34, 8), ("lamp front-low", 0, -6)]
W, H = CELL_W * SHOW, CELL_H * SHOW
sheet = Image.new("RGB", (220 + len(LAMPS) * (W + 12), 30 + len(MODES) * (H + 30)), (30, 34, 29))
dr = ImageDraw.Draw(sheet)
for j, (ln, _, _) in enumerate(LAMPS):
    dr.text((220 + j * (W + 12), 8), ln, fill=(255, 255, 255))
for i, (m, label) in enumerate(MODES):
    y0 = 30 + i * (H + 30)
    dr.text((8, y0 + H // 2 - 6), label, fill=(255, 255, 255))
    for j, (_, lx, ly) in enumerate(LAMPS):
        cell, cols = shade(m, lx, ly)
        x0 = 220 + j * (W + 12)
        sheet.paste(Image.fromarray(cell).resize((W, H), Image.NEAREST), (x0, y0))
        dr.text((x0, y0 + H + 4), f"{cols} colours on the sprite", fill=(220, 220, 200))
sheet.save(f"{out}/lighting_difference_3x.png")
frames = []
for f in range(GIF_FRAMES):
    a = 2 * np.pi * f / GIF_FRAMES
    lx, ly = np.cos(a) * 38, 18 + np.sin(a) * 26
    fr = Image.new("RGB", (len(MODES) * (CELL_W * 2 + 8) + 8, CELL_H * 2 + 26), (30, 34, 29))
    d2 = ImageDraw.Draw(fr)
    for i, (m, label) in enumerate(MODES):
        cell, _ = shade(m, lx, ly)
        fr.paste(Image.fromarray(cell).resize((CELL_W * 2, CELL_H * 2), Image.NEAREST), (8 + i * (CELL_W * 2 + 8), 22))
        d2.text((8 + i * (CELL_W * 2 + 8), 6), label, fill=(255, 255, 255))
    frames.append(fr.convert("P", palette=Image.ADAPTIVE, colors=255))
frames[0].save(f"{out}/lighting_difference.gif", save_all=True, append_images=frames[1:], duration=110, loop=0)
print("ok")
