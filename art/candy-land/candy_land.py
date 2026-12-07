"""Prismatic Rancher: candy-land meadow scene sample (original art; no film reference).
Glossy candy ground and props around the approved Felt Plush Chibi unicorn.
Run: python3 -I candy_land.py OUTDIR   (needs ../felt-plush-chibi/out/atlas_baked.png)
"""
import sys, os
import numpy as np
from PIL import Image

# ---------------- CONFIG ----------------
# scene size in pixels (one phone-landscape-ish view at 1x)
W, H = 320, 180
# display scale for the sample sheet (whole numbers only)
SHOW = 3
# random seed for sprinkles and crumbs
SEED = 7
# sprinkle density on frosting (share of ground pixels)
SPRINKLES = 0.012
# frosting piping wave: x frequency, y wobble frequency, wobble amount
PIPE_FX, PIPE_FY, PIPE_AMP = 0.42, 0.21, 2.2
# light direction for props (screen x, y up, toward viewer); same side as the unicorn's baked light
LIGHT = (-0.55, 0.65, -0.52)
# ramps: hi, base, shadow, deep
MINT = ["#D6F7E6", "#B2EBCF", "#8CD3AF", "#5E9F86"]
PINK = ["#FFE0EE", "#FBBBD6", "#E592B7", "#B3638B"]
COOKIE = ["#F4D39B", "#DDAA6A", "#B37E47", "#7A5230"]
STICK = ["#FFF8F0", "#EADBCC", "#C2AE9C", "#8A7462"]
LOLLY_R = ["#FF8C9A", "#F2506A", "#C22F4C", "#7E1E33"]
LOLLY_W = ["#FFFFFF", "#FFF0F2", "#F2CDD6", "#7E1E33"]
TOFFEE = ["#FFD99A", "#F2A93E", "#C97B1F", "#7E4A12"]
LEAF = ["#C8F59A", "#8FD65A", "#5FA83A", "#3A6B24"]
CANE_R, CANE_W = ["#FF7A86", "#E8394F", "#B4223A", "#6E1424"], ["#FFFFFF", "#F6EEF0", "#D9C8CE", "#6E1424"]
SPRINKLE_COLS = ["#FF6B6B", "#FFD24D", "#6BC8FF", "#B98CFF", "#FFFFFF"]
SPEC = "#FFFFFF"
# hard shadow tone on frosting (one colour, no blending)
SHADOW = "#7FBF9F"
# the rare "quietly wrong" detail: a bite out of one lollipop (on/off)
WRONG_BITE = True
# where the approved unicorn stands (feet anchor) and which atlas frame (1 = SE)
UNICORN_AT, UNICORN_FRAME = (150, 128), 1
# ---------------- end CONFIG ----------------

def hx(h):
    h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.uint8)

rng = np.random.default_rng(SEED)
L = np.array(LIGHT, float); L /= np.linalg.norm(L)
yy, xx = np.mgrid[0:H, 0:W].astype(float)

def band(v, ramp):
    t = np.where(v > 0.70, 0, np.where(v > 0.12, 1, np.where(v > -0.32, 2, 3)))
    return np.array([hx(c) for c in ramp])[t]

# path crust and crumbs stay in the cookie hi/base tones so the unicorn's dark outline reads on the path (contrast gate)
# ---------------- ground layer ----------------
def ground():
    img = np.zeros((H, W, 3), np.uint8)
    wave = np.sin(xx * PIPE_FX + np.sin(yy * PIPE_FY) * PIPE_AMP)
    tone = np.where(wave > 0.55, 0, np.where(wave > -0.35, 1, 2))
    img[:] = np.array([hx(c) for c in MINT])[tone]
    blob = np.zeros((H, W))
    for cx, cy, r in ((60, 40, 26), (260, 60, 30), (230, 150, 22), (40, 150, 18)):
        blob = np.maximum(blob, 1 - np.hypot((xx - cx) / r, (yy - cy) / (r * 0.7)))
    pink = blob > 0
    ptone = np.where(wave > 0.4, 0, 1)
    ptone = np.where(blob < 0.12, 2, ptone)
    img[pink] = np.array([hx(c) for c in PINK])[ptone][pink]
    path = np.abs(yy - (96 + 14 * np.sin(xx / 46.0))) < 9
    edge = np.abs(np.abs(yy - (96 + 14 * np.sin(xx / 46.0))) - 9) < 1
    crumbs = rng.random((H, W))
    ct = np.where(crumbs < 0.06, 0, 1)
    img[path] = np.array([hx(c) for c in COOKIE])[ct][path]
    img[edge] = hx(COOKIE[0])
    fros = ~path & ~edge
    sp = (rng.random((H, W)) < SPRINKLES) & fros
    for y, x in zip(*np.where(sp)):
        c = hx(SPRINKLE_COLS[rng.integers(len(SPRINKLE_COLS))])
        dx, dy = ((1, 0), (0, 1), (1, 1))[rng.integers(3)]
        for k in range(2):
            yy2, xx2 = y + k * dy, x + k * dx
            if yy2 < H and xx2 < W and fros[yy2, xx2]:
                img[yy2, xx2] = c
    return img, path

# ---------------- props (shape, bevel light, outline) ----------------
class Layer:
    def __init__(self):
        self.rgb = np.zeros((H, W, 3), np.uint8); self.a = np.zeros((H, W), bool); self.z = np.full((H, W), -1e9)
    def put(self, mask, rgb, z):
        m = mask & (z >= self.z)
        self.rgb[m] = rgb[m] if rgb.ndim == 3 else rgb; self.a |= m; self.z[m] = z if np.isscalar(z) else z[m]

def disc_shade(cx, cy, rx, ry):
    nx, ny = (xx - cx) / rx, -(yy - cy) / ry
    r2 = nx ** 2 + ny ** 2
    inside = r2 <= 1
    nz = -np.sqrt(np.clip(1 - r2, 0, 1))
    v = nx * L[0] + ny * L[1] + nz * L[2]
    return inside, v

def outline(layer, mask, deep):
    grow = mask.copy()
    grow[1:] |= mask[:-1]; grow[:-1] |= mask[1:]; grow[:, 1:] |= mask[:, :-1]; grow[:, :-1] |= mask[:, 1:]
    ring = grow & ~mask & ~layer.a
    layer.rgb[ring] = hx(deep); layer.a |= ring; layer.z[ring] = layer.z.max()

def shadow(gimg, cx, cy, rx, ry):
    m = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
    gimg[m] = hx(SHADOW)

def spec_dot(layer, x, y):
    layer.rgb[y, x] = hx(SPEC)

def lollipop(gimg, P, bx, by, size, bite=False):
    shadow(gimg, bx + 5, by, size * 0.55, size * 0.18)
    stick = (np.abs(xx - bx) <= 1) & (yy <= by) & (yy >= by - size * 1.6)
    sv = np.where(xx < bx, 0.8, np.where(xx > bx, -0.4, 0.3))
    P.put(stick, band(sv, STICK), by)
    cx, cy, r = bx, by - size * 1.6 - size * 0.55, size * 0.75
    inside, v = disc_shade(cx, cy, r, r)
    ang = np.arctan2(yy - cy, xx - cx); rad = np.hypot(xx - cx, yy - cy) / r
    swirl = np.sin(ang * 1 + rad * 9.0) > 0
    if bite:
        b = np.hypot(xx - (cx + r * 0.75), yy - (cy - r * 0.45)) < r * 0.42
        inside = inside & ~b
    rgb = np.where(swirl[..., None], band(v, LOLLY_R), band(v, LOLLY_W))
    P.put(inside, rgb, by + 0.5)
    outline(P, inside | stick, LOLLY_R[3])
    spec_dot(P, int(cx - r * 0.45), int(cy - r * 0.45)); spec_dot(P, int(cx - r * 0.35), int(cy - r * 0.5))

def toffee_plant(gimg, P, bx, by):
    shadow(gimg, bx + 4, by, 10, 3)
    mask_all = np.zeros((H, W), bool)
    for dx, dy, rx, ry in ((-6, -6, 6, 3.2), (6, -7, 6, 3.2), (0, -12, 4.5, 2.8)):
        inside, v = disc_shade(bx + dx, by + dy, rx, ry)
        P.put(inside, band(v, LEAF), by); mask_all |= inside
    for dx, dy in ((-3, -17), (3, -19), (0, -23)):
        inside, v = disc_shade(bx + dx, by + dy, 3.2, 3.6)
        P.put(inside, band(v, TOFFEE), by + 1); mask_all |= inside
        spec_dot(P, int(bx + dx - 1), int(by + dy - 2))
    stem = (np.abs(xx - bx) < 1) & (yy <= by - 5) & (yy >= by - 20)
    P.put(stem & ~mask_all, band(np.full((H, W), 0.2), LEAF), by + 0.2); mask_all |= stem
    outline(P, mask_all, LEAF[3])

def cane_fence(gimg, P, x0, y0, n):
    mask_all = np.zeros((H, W), bool)
    for i in range(n):
        px = x0 + i * 12
        post = (xx >= px - 1) & (xx <= px + 1) & (yy <= y0) & (yy >= y0 - 18)
        hook = (np.hypot(xx - (px + 3), yy - (y0 - 18)) <= 4) & (np.hypot(xx - (px + 3), yy - (y0 - 18)) >= 2) & (yy <= y0 - 18)
        m = post | hook
        stripe = ((xx + yy) // 2) % 2 == 0
        v = np.where(xx < px, 0.8, 0.2)
        P.put(m, np.where(stripe[..., None], band(v, CANE_R), band(v, CANE_W)), y0)
        mask_all |= m
        if i < n - 1:
            rail = (yy >= y0 - 12) & (yy <= y0 - 11) & (xx > px + 1) & (xx < px + 11)
            P.put(rail, np.where(stripe[..., None], band(np.full((H, W), 0.5), CANE_R), band(np.full((H, W), 0.5), CANE_W)), y0 - 0.5)
            mask_all |= rail
        shadow(gimg, px + 3, y0, 3, 1.2)
    outline(P, mask_all, CANE_R[3])

def main(out):
    os.makedirs(out, exist_ok=True)
    g, path = ground()
    P = Layer()
    lollipop(g, P, 52, 70, 11)
    lollipop(g, P, 282, 92, 13, bite=WRONG_BITE)
    lollipop(g, P, 205, 46, 9)
    toffee_plant(g, P, 98, 150)
    toffee_plant(g, P, 118, 158)
    cane_fence(g, P, 196, 172, 6)
    atlas = np.array(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../felt-plush-chibi/out/atlas_baked.png")))
    uni = atlas[:, UNICORN_FRAME * 64:(UNICORN_FRAME + 1) * 64]
    ux, uy = UNICORN_AT
    shadow(g, ux + 3, uy, 15, 4)
    U = np.zeros((H, W, 4), np.uint8)
    x0, y0 = ux - 32, uy - 55
    U[y0:y0 + 64, x0:x0 + 64] = uni
    comp = g.copy()
    order = P.z.copy()
    ua = U[..., 3] > 0
    comp[P.a & (order < uy)] = P.rgb[P.a & (order < uy)]
    comp[ua] = U[..., :3][ua]
    comp[P.a & (order >= uy)] = P.rgb[P.a & (order >= uy)]
    Image.fromarray(g).save(f"{out}/layer_ground.png")
    pl = np.zeros((H, W, 4), np.uint8); pl[..., :3] = P.rgb; pl[..., 3] = P.a * 255
    Image.fromarray(pl).save(f"{out}/layer_props.png")
    Image.fromarray(U).save(f"{out}/layer_unicorn.png")
    Image.fromarray(comp).save(f"{out}/candy_meadow_1x.png")
    Image.fromarray(comp).resize((W * SHOW, H * SHOW), Image.NEAREST).save(f"{out}/candy_meadow_{SHOW}x.png")
    checks(comp, U, g)

def lum(c):
    c = c / 255.0
    c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]

def checks(comp, U, g):
    a = U[..., 3] > 0
    edge = np.zeros_like(a)
    edge[1:-1, 1:-1] = a[1:-1, 1:-1] & ~(a[:-2, 1:-1] & a[2:, 1:-1] & a[1:-1, :-2] & a[1:-1, 2:])
    ys, xs = np.where(edge)
    worst = 99.0
    for y, x in zip(ys, xs):
        best = 0
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            if not a[y + dy, x + dx]:
                l1, l2 = lum(comp[y, x].astype(float)), lum(g[y + dy, x + dx].astype(float))
                best = max(best, (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05))
        if best:
            worst = min(worst, best)
    cols = len({tuple(c) for c in comp.reshape(-1, 3)})
    orph = 0
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            c = comp[y, x]
            if not ((comp[y - 1:y + 2, x - 1:x + 2] == c).all(-1).sum() > 1):
                orph += 1
    orate = orph / (W * H)
    gl, ul = float(np.median(lum(g[a].astype(float)))), float(np.median(lum(comp[a].astype(float))))
    body = (max(gl, ul) + 0.05) / (min(gl, ul) + 0.05)
    res = [("unicorn edge vs ground contrast >= 3:1 (every edge pixel)", round(worst, 2), worst >= 3.0),
           ("scene orphan pixels <= 18%", f"{orate * 100:.1f}%", orate <= 0.18),
           ("unicorn body vs ground median contrast >= 1.3:1", round(body, 2), body >= 1.3)]
    print(f"scene colours: {cols}")
    for n, v, ok in res:
        print("PASS" if ok else "FAIL", n, "=", v)

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "out")
