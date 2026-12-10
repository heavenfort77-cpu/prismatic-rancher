"""Prismatic Rancher: the one style rule every sprite is built and checked with (owner 2026-12-10, "i do not want mismatch").
One maker (the approved plush unicorn's renderer: same light, tones, outline, pixel size), two moods:
  SUNNY  unicorns, the Elder, crops, the racecourse: clean bright candy colours.
  GRIM   the player, goblins, orc, troll, rival riders: worn, muddy, tired. One clean pink Company badge each.
"""
import os, colorsys, importlib.util
import numpy as np
from PIL import Image

# ---------------- CONFIG ----------------
# GRIM colours: saturation and brightness times these, and how far each colour moves to the mud colour
GRIM_SAT, GRIM_VAL, MUD, MUD_MIX = 0.62, 0.74, "#4A3C2E", 0.14
# GRIM limits (the approved rancher measures 0.30 bright, 0.10 colourful; the approved unicorn 0.51 and 0.23)
GRIM_LUMA, GRIM_VIVID = 0.40, 0.17
# SUNNY limits
SUNNY_LUMA, SUNNY_VIVID = 0.46, 0.18
# the Company badge: the one clean colour on a grim figure
BADGE = ["#FFA6CC", "#F0659C"]
# ---------------- end CONFIG ----------------

ART = os.path.dirname(os.path.abspath(__file__))

def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ART, path))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m

def rgb(h):
    h = h.lstrip("#"); return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]

def hexa(c):
    return "#%02X%02X%02X" % tuple(int(round(max(0, min(1, x)) * 255)) for x in c)

def grim(h):
    hh, s, v = colorsys.rgb_to_hsv(*rgb(h))
    c = colorsys.hsv_to_rgb(hh, s * GRIM_SAT, v * GRIM_VAL)
    return hexa([a * (1 - MUD_MIX) + b * MUD_MIX for a, b in zip(c, rgb(MUD))])

def grim_ramp(r):
    return [grim(h) for h in r]

def ramp(base):
    """Four tones from one colour, by the approved rarity rule: shadows turn towards blue."""
    h, s, v = colorsys.rgb_to_hsv(*rgb(base))
    def cool(deg):
        d = (240 / 360 - h + 0.5) % 1 - 0.5
        return (h + np.sign(d) * min(abs(d), deg / 360)) % 1
    f = colorsys.hsv_to_rgb
    return [hexa(f(h, s * 0.6, min(1, v + 0.10))), base, hexa(f(cool(6), min(1, s * 1.2 + 0.05), max(0.1, v - 0.18))),
            hexa(f(cool(14), min(1, s * 1.15 + 0.08), max(0.06, v * 0.42)))]

def mood(img):
    a = np.array(img.convert("RGBA")) if hasattr(img, "convert") else img
    p = a[a[..., 3] > 0][:, :3] / 255
    hsv = np.array([colorsys.rgb_to_hsv(*q) for q in p])
    return float((p @ [0.2126, 0.7152, 0.0722]).mean()), float((hsv[:, 1] * hsv[:, 2]).mean())

def check(name, img, want):
    l, v = mood(img)
    ok = (l <= GRIM_LUMA and v <= GRIM_VIVID) if want == "grim" else (l >= SUNNY_LUMA and v >= SUNNY_VIVID)
    print("PASS" if ok else "FAIL", f"{name}: {want} (bright {l:.2f}, colourful {v:.2f})")
    return ok
