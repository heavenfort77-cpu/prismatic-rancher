import importlib.util, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sp = importlib.util.spec_from_file_location("ta", "/home/claude/prismatic-rancher/art/title/title_art.py"); ta = importlib.util.module_from_spec(sp); sp.loader.exec_module(ta)
hx, put = ta.hx, ta.blank
def ribbon(t, name, k=4):
    f = ImageFont.truetype(ta.FONT, 56); x0, y0, x1, y1 = f.getbbox(t)
    W, H = ((x1 - x0 + 16) // 4 + 1) * 4, 72; im = Image.new("L", (W, H), 0); ImageDraw.Draw(im).text((8 - x0, 4), t, 255, font=f)
    tx = np.asarray(im).reshape(H // 4, 4, W // 4, 4).mean((1, 3)) > 127
    ys = np.where(tx.any(1))[0]; tx = tx[ys[0]:ys[-1] + 1]
    rh = tx.shape[0] + 10; rw = tx.shape[1] + 22; r = ta.blank(rw + 22, rh + 6); C = ["#FF7A9A", "#E8394F", "#B4223A"]
    for s in (0, 1):
        for y in range(rh):
            X = np.arange(0, 17); cut = np.abs(y - rh // 2) < (rh // 2 - X * 1.1); line = ~(cut & (X < 8)); xs = X if s == 0 else r.shape[1] - 1 - X; r[y + 5, xs[line]] = [*hx(C[2]), 255]
    r[0:rh, 11:11 + rw] = [*hx(C[1]), 255]; r[0:2, 11:11 + rw] = [*hx(C[0]), 255]; r[rh - 2:rh, 11:11 + rw] = [*hx(C[2]), 255]
    th, tw = tx.shape; oy, ox = (rh - th) // 2, 11 + (rw - tw) // 2
    for d, c in ((1, "#6E1424"), (0, "#FFF4D6")):
        q = np.zeros(r.shape[:2], bool); q[oy + d:oy + d + th, ox:ox + tw] = tx; r[q] = [*hx(c), 255]
    g = ta.blank(r.shape[1] + 4, r.shape[0] + 4); g[2:-2, 2:-2] = r; ta.outline(g, n=2)
    i = Image.fromarray(g); return i.resize((i.width * k, i.height * k), 0)

for n, t in dict(meadow="The unicorns|are adorable.", net="Net them.", pens="Breed them.", harvest="Then business|is business.", bog="Go further.", cave="Go further.", volcano="Go further.", hands="Hire help.", race="Race the dead.", elder="Find the Elder.", rodeo="Ride the Elder.", title="Play in your|browser").items():
    r = [ribbon(x, n, 5) for x in t.split("|")]; w = max(i.width for i in r); h = sum(i.height for i in r) - 20 * (len(r) - 1)
    o = Image.new("RGBA", (w, h)); y = 0
    for i in r: o.alpha_composite(i, ((w - i.width) // 2, y)); y += i.height - 20
    o.save("capv_%s.png" % n); print(n, w, h)
