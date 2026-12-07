"""Prismatic Rancher: chibi human sample (the player rancher), original character.
Reuses the Felt Plush Chibi renderer (method 2: 3D parts model at sprite size) with its own parts, ramps and details.
Technique reference: owner-supplied chibi vinyl-toy render screenshot (measured colours only; no character copied).
Run: python3 -I chibi_human.py out
"""
import sys, os, importlib.util
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("pu", os.path.join(HERE, "../felt-plush-chibi/plush_unicorn.py"))
pu = importlib.util.module_from_spec(spec); spec.loader.exec_module(pu)

# ---------------- CONFIG ----------------
# ramps: hi, base, shadow, deep. Skin from the reference (brightened for the dimmed screenshot), shadow warmer and about 17% darker
RAMPS = {
    "skin":   ["#FBE2D8", "#EDC0B0", "#CF9584", "#7A4C42"],
    "hair":   ["#5A4A48", "#3B3032", "#272022", "#151012"],
    "hairhi": ["#7A6461", "#57474A", "#3B3032", "#151012"],
    "hoodie": ["#5E5856", "#423D3D", "#2E2A2B", "#191617"],
    "accent": ["#D08A55", "#A45F2E", "#7A4220", "#3F220F"],
    "pants":  ["#4A4E63", "#33364A", "#232536", "#121320"],
    "boots":  ["#9A6A4A", "#74492E", "#52321F", "#2C190F"],
    "metal":  ["#E9EDF2", "#BCC4CF", "#8A93A3", "#4A5160"],
}
# eyes: owner's human standard, 2 x 3 with a highlight pixel, plus brows
EYE_DARK = "#2A1A16"
EYE_GLINT = "#FFFFFF"
BLUSH = "#F0A49A"
MOUTH = "#9A5A50"
# model scale (parts are in pixels at 1.0)
MODEL_SCALE = 1.0
# ---------------- end CONFIG ----------------

E, RC = pu.E, pu.C
PARTS = [
    E((2, 33, 0), (9.5, 9, 9.5), "skin"),
    E((0.5, 35.5, 0), (10, 8.2, 10.2), "hair"),
    E((8.0, 39.5, 3.2), (3.0, 2.4, 3.0), "hair"),
    E((8.0, 39.5, -3.2), (3.0, 2.4, 3.0), "hair"),
    E((-6.5, 31, 0), (4.0, 5.2, 5.4), "hair"),
    E((1.5, 32, 9.2), (1.5, 2.0, 1.0), "skin"),
    E((1.5, 32, -9.2), (1.5, 2.0, 1.0), "skin"),
    E((0, 18, 0), (6.5, 7.5, 7.0), "hoodie"),
    E((3.2, 19, 0), (3.6, 4.2, 4.6), "accent"),
    E((-4.2, 24.2, 0), (4.0, 3.0, 5.6), "hoodie"),
    RC((0.5, 22, 7.2), (2.5, 13.5, 8.2), 2.4, 2.0, "hoodie"),
    RC((0.5, 22, -7.2), (2.5, 13.5, -8.2), 2.4, 2.0, "hoodie"),
    E((3.0, 12.5, 8.2), (1.8, 1.8, 1.8), "skin"),
    E((3.0, 12.5, -8.2), (1.8, 1.8, 1.8), "skin"),
    E((0, 10.5, 0), (6.0, 3.5, 6.3), "pants"),
    RC((0.5, 9, 3.0), (0.5, 3.5, 3.0), 2.6, 2.4, "pants"),
    RC((0.5, 9, -3.0), (0.5, 3.5, -3.0), 2.6, 2.4, "pants"),
    E((2.0, 2.0, 3.0), (3.6, 2.0, 2.6), "boots"),
    E((2.0, 2.0, -3.0), (3.6, 2.0, 2.6), "boots"),
    E((-7.2, 19, 0), (2.6, 4.2, 3.6), "metal"),
]
# hair strands: tufts every 28 degrees around the hair mass, alternating lighter and darker, skipping the face
import math
for k, ang in enumerate(range(0, 360, 28)):
    a = math.radians(ang)
    if math.cos(a) > 0.55:
        continue
    PARTS.append(E((0.5 + 9.3 * math.cos(a), 36.0, 9.5 * math.sin(a)), (2.2, 4.2, 2.2), "hairhi" if k % 2 else "hair"))

def add_details(img, R, vg, D):
    for side in (1, -1):
        e = pu.visible(R, vg, D, (10.6, 32.0, side * 3.6))
        if e:
            x, y = e
            for dy in (-1, 0, 1):
                for dx in (0, 1):
                    img[y + dy, x + dx, :3] = pu.hexrgb(EYE_DARK)
            img[y - 1, x, :3] = pu.hexrgb(EYE_GLINT)
        b = pu.visible(R, vg, D, (10.2, 35.0, side * 3.8))
        if b:
            x, y = b
            for dx in (-1, 0, 1):
                img[y, x + dx, :3] = pu.hexrgb(RAMPS["hair"][2])
        c = pu.visible(R, vg, D, (10.0, 29.6, side * 5.6))
        if c:
            img[c[1], c[0], :3] = pu.hexrgb(BLUSH)
    m = pu.visible(R, vg, D, (11.3, 28.4, 0.0))
    if m:
        img[m[1], m[0], :3] = pu.hexrgb(MOUTH)
    return img

def no_stitch(img, matname, outline_mask):
    z = np.zeros(img.shape[:2], bool)
    return img, (z, z)

pu.RAMPS, pu.MATS, pu.PARTS, pu.MODEL_SCALE = RAMPS, list(RAMPS.keys()), PARTS, MODEL_SCALE
pu.EYE_DARK, pu.EYE_GLINT = EYE_DARK, EYE_GLINT
pu.add_details, pu.stitch_pass = add_details, no_stitch

if __name__ == "__main__":
    pu.main(sys.argv[1] if len(sys.argv) > 1 else "out")
