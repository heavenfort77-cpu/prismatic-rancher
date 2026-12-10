"""Rainbow Rancher: the V logo, the title lettering and the two figures on the title screen. Original art, approved palettes and parts.
Run: python3 -I title_art.py   writes out/*.png at 1x
"""
import os, sys, importlib.util
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd

# ---------------- CONFIG ----------------
# drawn this many times larger, then cut to blocks
SS = 4
# the V: canvas, the two horns and the point they meet at
V_W, V_H = 156, 136
# each horn: its top, the point it bends by, its radius at the top
V_L, V_R, V_TIP = ((24, 22), (64, 58), 18.0), ((136, 20), (104, 62), 11.0), (84, 130)
# stripe length along each horn, art pixels
V_PITCH = (9.0, 10.0)
# lettering: cap height and how far each letter is puffed out, art pixels
CAP, PUFF = 34, 1.6
FONT = "/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf"
RAINBOW = ["#F0525F", "#F58A3C", "#F7CE45", "#5FCB86", "#4FA3EE", "#8C63CF", "#E65BB0"]
CREAM = ["#FFFFFF", "#FFF1DC", "#E9C9AE", "#6E1424"]
GOO = ["#FFB3D6", "#F0609F", "#C23A7C", "#6E1440"]
GOLD = ["#FFE9A6", "#F2C24C", "#B9822A", "#5F3A12"]
INK = "#2A1329"
# ---------------- end CONFIG ----------------
HERE = os.path.dirname(os.path.abspath(__file__))
def load(name, path):
    s = importlib.util.spec_from_file_location(name, os.path.join(HERE, path)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
style = load("style", "../style.py")
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)
def tone(v, hi=0.62, lo=-0.05, deep=-0.55): return np.where(v > hi, 0, np.where(v > lo, 1, np.where(v > deep, 2, 3)))
def blank(w, h): return np.zeros((h, w, 4), np.uint8)
def put(img, m, c): img[m, :3] = c[m] if getattr(c, "ndim", 1) == 3 else hx(c); img[m, 3] = 255
def outline(img, c=INK, n=1):
    a = img[..., 3] > 0
    for _ in range(n):
        g = nd.binary_dilation(a); img[g & ~a, :3] = hx(c); img[g & ~a, 3] = 255; a = g
def save(img, name): Image.fromarray(img).save(os.path.join(HERE, "out", name)); print(name, img.shape[1], img.shape[0], len(np.unique(img[img[..., 3] > 0][:, :3], axis=0)), "colours")

def horn(img, top, pitch, ramps, lean):
    yy, xx = np.mgrid[0:V_H, 0:V_W] + 0.5
    (ax, ay), (cx, cy), r = top; bx, by = V_TIP
    T = np.linspace(0, 1, 500); px = (1 - T) ** 2 * ax + 2 * T * (1 - T) * cx + T * T * bx; py = (1 - T) ** 2 * ay + 2 * T * (1 - T) * cy + T * T * by
    dx, dy = np.gradient(px), np.gradient(py); l = np.hypot(dx, dy); dx, dy = dx / l, dy / l; arc = np.concatenate([[0], np.cumsum(np.hypot(np.diff(px), np.diff(py)))]); L = arc[-1]
    k = np.argmin((xx[..., None] - px) ** 2 + (yy[..., None] - py) ** 2, -1)
    ux, uy = dx[k], dy[k]; u = arc[k] + (xx - px[k]) * ux + (yy - py[k]) * uy; d = (xx - px[k]) * -uy + (yy - py[k]) * ux
    t = np.clip(u / L, 0, 1); rad = r * (1 - t) ** 0.8 + 1.1
    n = d / rad; dome = r * 0.24 * np.sqrt(np.clip(1 - n * n, 0, 1))
    m = (np.abs(n) <= 1) & (u >= -dome) & (u <= L + 1)
    # the twist: stripes slant round the horn and tighten towards the point
    q = (u * (1 + 0.55 * t) + lean * np.arcsin(np.clip(n, -1, 1)) * rad * 0.62) / pitch
    k = np.floor(q).astype(int); f = q - k
    # light from the upper left; each coil bulges
    nx, ny = -uy * n, ux * n
    v = -nx * 0.75 - ny * 0.45 + 0.28 + 0.55 * (0.5 - np.abs(f - 0.42)); b = tone(v)
    C = np.array([[hx(c) for c in rp] for rp in ramps]); put(img, m, C[k % len(ramps), b])
    put(img, m & (f < 0.13), C[k % len(ramps), np.minimum(b + 1, 3)])
    # the gold cap it was mounted on
    cap = (np.abs(n) <= 1.0) & (u >= -dome) & (u <= r * 0.42 - dome * 0.9); G = np.array([hx(c) for c in GOLD])
    put(img, cap, G[tone(-nx * 1.0 - ny * 0.3 + 0.2)])
    put(img, cap & (u > r * 0.42 - dome * 0.9 - 1.4), GOLD[2])

def splat():
    """The candy goo the horns land in."""
    h, w = 40, 110; yy, xx = np.mgrid[0:h, 0:w] + 0.5; m = np.zeros((h, w), bool); X = V_TIP[0] - V_W / 2 + w / 2
    blobs = [(0, 22, 26, 7), (-20, 24, 16, 5), (21, 25, 18, 5), (-38, 23, 5, 2.5), (40, 22, 6, 2.6), (-9, 28, 20, 6), (14, 29, 16, 5), (-49, 27, 2.5, 1.6), (50, 27, 2.5, 1.6)]
    for x, y, a, b in blobs: m |= ((xx - X - x) / a) ** 2 + ((yy - y) / b) ** 2 <= 1
    # spikes thrown up by the landing
    for x, y, r in [(-24, 11, 2.4), (-13, 6, 1.8), (17, 8, 2.2), (28, 12, 2.6), (-33, 15, 1.7), (36, 15, 1.7)]: m |= np.hypot(xx - X - x, yy - y) <= r
    for x, z, e in [(-18, -24, 13), (20, 27, 13), (-9, -13, 11), (12, 16, 11)]:
        for q in np.linspace(0, 1, 40): m |= np.hypot(xx - X - (x + (z - x) * q), yy - (24 + (e - 24) * q)) <= 2.6 * (1 - q) + 0.6
    img = blank(w, h); C = [hx(c) for c in GOO]; up = np.roll(m, 1, 0); up2 = np.roll(m, 2, 0); low = np.roll(m, -2, 0)
    put(img, m, GOO[1]); put(img, m & ~low, GOO[2]); put(img, m & ~up, GOO[0]); put(img, m & (((xx * 7 + yy * 13).astype(int) % 29) == 0) & up2 & low, "#FFF4D6")
    outline(img); save(img, "v_splat.png")

def the_v():
    rain = [style.ramp(c) for c in RAINBOW]; rain = [[r[0], r[1], r[2], r[2]] for r in rain]
    pearl = [["#FFFFFF", "#FFF4F8", "#DCC6DA", "#B79CC0"], ["#FFD9E8", "#F79BC2", "#C85F95", "#9C3F76"]]
    left, right = blank(V_W, V_H), blank(V_W, V_H)
    horn(left, V_L, V_PITCH[0], rain, 1.0); outline(left, n=2)
    horn(right, V_R, V_PITCH[1], pearl, -1.0); outline(right, n=2)
    save(left, "v_left.png"); save(right, "v_right.png"); splat()
    full = right.copy(); a = left[..., 3] > 0; full[a] = left[a]; save(full, "v_full.png")

def letters(word, colours, jig, big=1.0):
    """Puffed candy letters, one ramp a letter; returns the picture."""
    f = ImageFont.truetype(FONT, int(CAP * big * SS / 0.70)); gap = int(1.2 * SS)
    cut = []
    for k, ch in enumerate(word):
        x0, y0, x1, y1 = f.getbbox(ch); pad = 8 * SS
        im = Image.new("L", (x1 - x0 + 2 * pad, int(CAP * big * SS) + 2 * pad), 0)
        ImageDraw.Draw(im).text((pad - x0, pad + int(CAP * big * SS) - f.getbbox("H")[3]), ch, 255, font=f)
        a = np.asarray(im) > 127
        # puffed out, corners rounded
        a = nd.distance_transform_edt(~a) < PUFF * SS
        a = nd.gaussian_filter(a.astype(float), 1.1 * SS) > 0.5
        cut.append((a, pad))
    W = sum(a.shape[1] - 2 * p + int(2 * PUFF * SS) + gap for a, p in cut) + 32 * SS
    H = cut[0][0].shape[0] + 8 * SS
    W, H = (W // SS + 1) * SS, (H // SS + 1) * SS
    out = blank(W // SS, H // SS); x = 10 * SS
    bx = lambda z: z.reshape(H // SS, SS, W // SS, SS).mean((1, 3))
    for k, (a, p) in enumerate(cut):
        big_ = np.zeros((H, W)); dy = 4 * SS + jig[k % len(jig)] * SS; x0 = x - p + int(PUFF * SS)
        big_[dy:dy + a.shape[0], x0:x0 + a.shape[1]] = a
        dist = nd.distance_transform_edt(big_ > 0.5) / SS
        z = np.sqrt(np.clip(dist, 0, 4.2) / 4.2) * 4.2
        z = nd.gaussian_filter(z, 0.8 * SS); gy, gx = np.gradient(z, 1 / SS)
        v = (gx * 0.55 + gy * 0.85) / np.sqrt(1 + gx * gx + gy * gy) * 1.0 + 0.16
        m = bx(big_) > 0.5; vv = bx(v)
        C = np.array([hx(c) for c in colours[k % len(colours)]]); b = tone(vv, 0.46, -0.28, -0.9)
        put(out, m, C[b])
        # a bright glint on the upper left of each letter
        x += a.shape[1] - 2 * p + int(2 * PUFF * SS) + gap
    return out

def trim(img, pad=0):
    ys, xs = np.where(img[..., 3] > 0); return img[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def ext(img, c=INK, depth=4):
    """Outline, a solid drop under it, and an outline round both."""
    h, w = img.shape[:2]; o = blank(w + 8, h + depth + 8); o[4:4 + h, 4:4 + w] = img
    outline(o, n=2); a = o[..., 3] > 0; s = a.copy()
    for k in range(1, depth + 1): s[k:] |= a[:-k]
    o[s & ~a] = [*hx(c), 255]
    return o

def goo(img, seed, n, colour=GOO):
    """Candy goo over the tops of the letters, dripping."""
    a = img[..., 3] > 0; h, w = a.shape; rng = np.random.default_rng(seed); m = np.zeros_like(a)
    top = np.where(a.any(0), a.argmax(0), 999); xs = np.arange(w)
    wave = 4.2 + 1.3 * np.sin(xs * 0.55 + seed) + 0.8 * np.sin(xs * 0.23)
    for x in xs:
        if top[x] < h * 0.45: m[top[x]:top[x] + int(wave[x]), x] = True
    for x in np.linspace(5, w - 6, n).astype(int) + rng.integers(-3, 4, n):
        if top[x] >= h * 0.45: continue
        L = int(rng.integers(6, 15)); m[top[x]:top[x] + L, x - 1:x + 2] = True; m[top[x] + L - 2:top[x] + L + 1, x - 2:x + 3] = True
        m[top[x] + L + 1, x - 1:x + 2] = True
    m &= a
    C = np.array([hx(c) for c in colour]); up = np.roll(m, 1, 0); up[0] = False; lf = np.roll(m, 1, 1)
    low = np.roll(m, -1, 0); t = np.where(~up | ~lf, 0, np.where(~low, 2, 1)); put(img, m, C[t])

def logo():
    rain = [style.ramp(c) for c in RAINBOW]
    rain = [[r[0], r[1], r[2], r[2]] for r in rain]
    a = trim(letters("RAINBOW", rain, [1, -1, 1, -1, 1, -1, 1]))
    choc = [["#FFFFFF", "#FFF1DC", "#E5BFA6", "#E5BFA6"]]
    b = trim(letters("RANCHER", choc, [0, 1, 0, -1, 0, 1, 0], 0.98)); goo(b, 3, 13)
    A, B = ext(a), ext(b)
    w = max(A.shape[1], B.shape[1]); over = 7; o = blank(w, A.shape[0] + B.shape[0] - over)
    x = (w - B.shape[1]) // 2; y = A.shape[0] - over
    for im, X, Y in ((B, x, y), (A, (w - A.shape[1]) // 2, 0)):
        q = im[..., 3] > 0; o[Y:Y + im.shape[0], X:X + im.shape[1]][q] = im[q]
    save(trim(o), "logo.png")
    # GUTS & GLITTER on a ribbon
    f = ImageFont.truetype(FONT, 52); t = "GUTS & GLITTER"; x0, y0, x1, y1 = f.getbbox(t)
    im = Image.new("L", (x1 - x0 + 16, y1 - y0 + 16), 0); ImageDraw.Draw(im).text((8 - x0, 8 - y0), t, 255, font=f)
    W, H = (im.width // 4 + 1) * 4, (im.height // 4 + 1) * 4; p = np.zeros((H, W)); p[:im.height, :im.width] = np.asarray(im) / 255
    tx = p.reshape(H // 4, 4, W // 4, 4).mean((1, 3)) > 0.5
    rw, rh = tx.shape[1] + 18, 17; r = blank(rw + 22, rh + 6); C = ["#FF7A9A", "#E8394F", "#B4223A"]
    for s in (0, 1):
        for y in range(rh):
            X = np.arange(0, 17); cut = np.abs(y - rh // 2) < (rh // 2 - X * 1.1); line = np.where(cut & (X < 8), 0, 1).astype(bool)
            xs = X if s == 0 else r.shape[1] - 1 - X; r[y + 5, xs[line]] = [*hx(C[2]), 255]
    r[0:rh, 11:11 + rw] = [*hx(C[1]), 255]; r[0:2, 11:11 + rw] = [*hx(C[0]), 255]; r[rh - 2:rh, 11:11 + rw] = [*hx(C[2]), 255]
    th, tw = tx.shape; oy, ox = (rh - th) // 2, 11 + (rw - tw) // 2
    sh = np.zeros(r.shape[:2], bool); sh[oy + 1:oy + 1 + th, ox:ox + tw] = tx; r[sh] = [*hx("#6E1424"), 255]
    q = np.zeros_like(sh); q[oy:oy + th, ox:ox + tw] = tx; r[q] = [*hx("#FFF4D6"), 255]
    g = blank(r.shape[1] + 4, r.shape[0] + 4); g[2:-2, 2:-2] = r; outline(g); save(trim(g), "ribbon.png")

def figures():
    pu = load("pu", "../felt-plush-chibi/plush_unicorn.py")
    pu.FRAME, pu.GROUND_ROW, pu.MODEL_SCALE = 160, 140, 2.2
    pu.RAMPS["felt"] = ["#FFC4DC", "#F28DB6", "#C85F8C", "#5E3463"]
    d = {}
    for yaw in (35.0,):
        im = pu.render_dir(yaw)["img"]; save(trim(im), "unicorn.png")
    y = load("y", "../yard/yard.py"); im, _, _ = y.piece(y.harvester); save(im, "harvester.png")

if __name__ == "__main__":
    which = sys.argv[1:] or ["v", "logo", "fig"]
    if "v" in which: the_v()
    if "logo" in which: logo()
    if "fig" in which: figures()
