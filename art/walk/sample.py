"""Samples for the owner: the walk (GIF) and the trait marks (PNG), on a true-pixel meadow screenshot, shown at twice life size.
Run: python3 -I sample.py MEADOW.png OUTDIR   (after walk_unicorn.py and marks_unicorn.py)"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
COLORS = ['#d95b5b', '#e8893e', '#e8c64a', '#6dbe6a', '#5b8fd9', '#5d5cb8', '#b481af', '#f29bc1', '#4a4350', '#e8e0d2', '#bfc6cf', '#e0b13a']
FELT = ["#CFABCC", "#B481AF", "#8A568B"]
TRAITS = "fizz heat spike swirl puff hush glow".split()
import colorsys
def rgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]
def tones(hexa):
    """The game's own felt rule (src/sprites.js): light, base and shadow from one colour."""
    h, s, v = colorsys.rgb_to_hsv(*[c / 255 for c in rgb(hexa)])
    d = (2 / 3 - h + .5) % 1 - .5
    f = colorsys.hsv_to_rgb
    c = [f(h, s * .6, min(1, v + .1)), None, f((h + np.sign(d) * min(abs(d), 1 / 60)) % 1, min(1, s * 1.3 + .05), max(0, v - .16))]
    return [[round(x * 255) for x in (t or [q / 255 for q in rgb(hexa)])] for t in c]
def paint(a, color):
    a = a.copy(); out = a.copy()
    for k, t in zip(FELT, tones(COLORS[color])):
        out[(a[..., :3] == rgb(k)).all(-1) & (a[..., 3] > 0), :3] = t
    return Image.fromarray(out)
def load(p): return np.array(Image.open(os.path.join(HERE, p)).convert("RGBA"))
STAND, WALK = load("../felt-plush-chibi/out/atlas_baked.png"), load("out/unicorn_walk.png")
MARK = {t: load(f"out/mark_{t}.png") for t in TRAITS}
def cell(a, d, step=0): return a[step * 64:step * 64 + 64, d * 64:d * 64 + 64]
def shadow(im, x, y):
    o = Image.new("RGBA", im.size, 0); ImageDraw.Draw(o).ellipse((x - 20, y - 5, x + 22, y + 5), fill=(60, 50, 75, 70)); im.alpha_composite(o)
def draw(im, x, y, color, d, step=None, traits=()):
    x, y = int(round(x)), int(round(y)); shadow(im, x, y)
    im.alpha_composite(paint(cell(STAND, d) if step is None else cell(WALK, d, step), color), (x - 32, y - 55))
    for t in traits: im.alpha_composite(paint(cell(MARK[t], d), color), (x - 32, y - 55))
def font(s):
    return ImageFont.load_default(size=s)
def label(im, x, y, text, s=18, fill=(52, 36, 62)):
    ImageDraw.Draw(im).text((x, y), text, font=font(s), fill=fill, anchor="mm")

def walk_gif(bg, out):
    """One phone width of the game at its portrait play size: 220 art pixels across."""
    bg = bg.crop((305, 85, 525, 525)); W, H = bg.size
    side, MS, pace, flee = 56, 60, 1.6 * 24, 5.6 * 24
    R = side / (2 * np.sin(np.pi / 8)); cx, cy = 110, 240
    H8 = [(1, 0), (.7071, .7071), (0, 1), (-.7071, .7071), (-1, 0), (-.7071, -.7071), (0, -1), (.7071, -.7071)]
    P = [np.array((cx - side / 2, cy - R * np.cos(np.pi / 8)))]
    for h in H8: P.append(P[-1] + side * np.array(h))
    n = int(round(side * 8 / pace * 1000 / MS))
    frames = []
    for f in range(n):
        t = f / n * side * 8 / pace; im = bg.copy(); todo = []
        for k, c in enumerate((0, 4, 8, 7)):
            s = (t * pace + k * side * 2) % (side * 8); d = int(s // side)
            p = P[d] + (s - d * side) * np.array(H8[d])
            todo.append((p[1], p[0], c, d, int(s / 5) % 4))
        for y, x, c, d, st in sorted(todo): draw(im, x, y, c, d, st)
        # top: today's glide leads, the walk follows; bottom: fleeing
        x = -35 + (W + 140) * (f / n * 2 % 1)
        draw(im, x, 66, 6, 0); label(im, int(x), 78, "now", 11)
        draw(im, x - 70, 66, 6, 0, int((x + 200) / 5) % 4); label(im, int(x) - 70, 78, "walk", 11)
        fx = -35 + (W + 70) * (f / n * 5 % 1)
        draw(im, W - fx, H - 30, 2, 4, int(t * 12) % 4); label(im, int(W - fx), H - 18, "fleeing", 11)
        frames.append(im.convert("RGB"))
    strip = Image.new("RGB", (W, H * 8))
    for k in range(8): strip.paste(frames[k * n // 8], (0, k * H))
    pal = strip.quantize(255, method=Image.Quantize.MEDIANCUT, kmeans=3, dither=0)
    q = [f.quantize(palette=pal, dither=0).resize((W * 3, H * 3), 0) for f in frames]
    q[0].save(out, save_all=True, append_images=q[1:], duration=MS, loop=0, optimize=False)
    print(out, n, "frames", os.path.getsize(out) // 1024, "KB")

def marks_png(bg, out):
    W, top, step = 222, 70, 84
    im = Image.new("RGBA", (W, 640), (187, 232, 208, 255)); dr = ImageDraw.Draw(im); words = []
    cells = [(k, c, d, (k,)) for k, (c, d) in enumerate(((4, 1), (6, 0), (2, 3), (3, 1), (0, 1), (1, 3), (5, 0)))]
    cells += [(7 + k, c, d, tr) for k, (c, d, tr) in enumerate(((7, 1, (0, 3, 6)), (8, 3, (1, 4, 6)), (9, 0, (1, 2, 5)), (10, 3, (0, 2, 4)), (11, 1, (1, 3, 5))))]
    y = 0
    for k, c, d, tr in cells:
        x, y = 37 + (k % 3) * 74, top + (k // 3) * step
        draw(im, x, y, c, d, None, [TRAITS[i] for i in tr])
        words.append((x, y + 13, TRAITS[k].capitalize() if k < 7 else " + ".join(TRAITS[i].capitalize() for i in tr), 11 if k < 7 else 7))
    words.append((W // 2, y + 34, "one unicorn, all eight ways", 11)); y += 100
    for k in range(8):
        draw(im, 29 + (k % 4) * 55, y + (k // 4) * 74, 4, k, None, ["heat", "puff", "hush"])
    im = im.crop((0, 0, W, y + 86)); im = im.resize((W * 3, im.height * 3), 0)
    for x, yy, text, s in words: label(im, x * 3, yy * 3, text, s * 3)
    im.convert("RGB").save(out)

bg = Image.open(sys.argv[1]).convert("RGBA")
os.makedirs(sys.argv[2], exist_ok=True)
walk_gif(bg, os.path.join(sys.argv[2], "W1_walk_sample.gif"))
marks_png(bg, os.path.join(sys.argv[2], "W2_trait_marks_sample.png"))
