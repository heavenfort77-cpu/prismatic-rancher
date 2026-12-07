"""Prismatic Rancher: land round 2 (meadow) and first ranch scene, with the 10 degree sprites.
Original art. Ground drawn straight down and calm; props upright (10 degree pitch look), contact shadows,
gummy edge translucency on candy, rarity-colour contrast check against each ground.
Run: python3 -I scenes_round2.py out
"""
import sys, os, colorsys
import numpy as np
from PIL import Image, ImageDraw

# ---------------- CONFIG ----------------
# scene size at 1x and display scale
W, H, SHOW = 320, 180, 3
SEED = 11
# light direction (screen x right, y up, toward viewer negative z), same side as the sprites' baked light
LIGHT = (-0.55, 0.65, -0.52)
# meadow ground: two close mint tones in broad swirls, very sparse sprinkles (deepened in round 2 so bone-white unicorns read: delta E check)
MEADOW = ["#BDE8D1", "#ABDDC3"]
MEADOW_WAVE = (0.045, 0.035, 2.4)
SPRINKLE_DENSITY = 0.0015
SPRINKLES = ["#F28C8C", "#F2C94C", "#7CC0EE", "#B79BEA"]
# ranch yard ground: biscuit, calm, sparse crumbs
YARD = ["#F0DBB0", "#E8CE9C"]
CRUMB = "#D6B07A"
# contact shadow: ground colour multiplied by this
SHADOW_MUL = 0.80
# ramps (hi, base, shadow, deep)
COOKIE = ["#F2CF97", "#DDAA6A", "#B37E47", "#7A5230"]
STICK = ["#FFF8F0", "#EADBCC", "#C2AE9C", "#8A7462"]
LOLLY_R = ["#FF8C9A", "#F2506A", "#C22F4C", "#7E1E33"]
LOLLY_W = ["#FFFFFF", "#FFF0F2", "#F2CDD6", "#7E1E33"]
GUM = ["#C9F29E", "#8FD65A", "#5FA83A", "#3A6B24"]
TOFFEE = ["#FFD99A", "#F2A93E", "#C97B1F", "#7E4A12"]
LEAF = ["#C8F59A", "#8FD65A", "#5FA83A", "#3A6B24"]
BEANS = ["#F2506A", "#F2C94C", "#7CC0EE", "#B79BEA", "#8FD65A"]
CANE_R, CANE_W = ["#FF7A86", "#E8394F", "#B4223A", "#6E1424"], ["#FFFFFF", "#F6EEF0", "#D9C8CE", "#6E1424"]
GINGER = ["#E0A66C", "#C08049", "#94602F", "#5A361A"]
ICING = ["#FFFFFF", "#FBF2F5", "#E3D3DB", "#9A8590"]
CHOC = ["#8A5434", "#6A3B22", "#4A2614", "#2A140A"]
SUGARGLASS = ["#E2F6FF", "#A9DDF3", "#78BEDF", "#3E7896"]
MACHINE = ["#FFC4DC", "#F28DB6", "#C85F8C", "#7A2E52"]
BRASS = ["#F7DA88", "#E2B850", "#B48A2E", "#6E5418"]
COPPER = ["#F2AE72", "#D67C42", "#A2522A", "#5A2A12"]
SOIL = ["#9A6A44", "#7A5032", "#5C3A22", "#3A2414"]
STEAM = "#F6F4FA"
SPEC = "#FFFFFF"
# rarity colours (body felt base), commonest first; ramps are generated with the approved shadow rule
RARITY = [("red", "#D95B5B"), ("orange", "#E8893E"), ("yellow", "#E8C64A"), ("green", "#6DBE6A"), ("blue", "#5B8FD9"),
          ("indigo", "#5D5CB8"), ("violet", "#B481AF"), ("pink", "#F29BC1"), ("black", "#4A4350"),
          ("bone-white", "#E8E0D2"), ("silver", "#BFC6CF"), ("gold", "#E0B13A")]
# approved felt ramp in the atlas (swapped per rarity colour)
FELT = ["#CFABCC", "#B481AF", "#8A568B"]
# minimum colour difference (CIE76 delta E) between a unicorn's felt and the ground it stands on
MIN_DELTA_E = 15.0
# the rare quietly-wrong detail (a bite out of one lollipop)
WRONG_BITE = True
# ---------------- end CONFIG ----------------

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(SEED)
L = np.array(LIGHT, float); L /= np.linalg.norm(L)
yy, xx = np.mgrid[0:H, 0:W].astype(float)

def hx(h):
    h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.uint8)

def band(v, ramp):
    t = np.where(v > 0.70, 0, np.where(v > 0.12, 1, np.where(v > -0.32, 2, 3)))
    return np.array([hx(c) for c in ramp])[t]

class Scene:
    def __init__(self, ground):
        self.rgb = ground.copy(); self.ground = ground.copy()
        self.items = []
    def add(self, foot_y, fn):
        self.items.append((foot_y, fn))
    def shadow(self, cx, cy, rx, ry):
        m = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
        self.rgb[m] = (self.ground[m] * SHADOW_MUL).astype(np.uint8)
    def render(self):
        for _, fn in sorted(self.items, key=lambda t: t[0]):
            fn(self)
        return self.rgb

def paint(sc, mask, rgb, deep, gummy=None):
    sc.rgb[mask] = rgb[mask] if rgb.ndim == 3 else rgb
    if gummy is not None:
        edge = mask & ~np.roll(np.roll(mask, -1, 0), -1, 1)
        sc.rgb[edge] = hx(gummy)
    grow = mask.copy()
    grow[1:] |= mask[:-1]; grow[:-1] |= mask[1:]; grow[:, 1:] |= mask[:, :-1]; grow[:, :-1] |= mask[:, 1:]
    sc.rgb[grow & ~mask] = hx(deep)

def disc(cx, cy, rx, ry):
    nx, ny = (xx - cx) / rx, -(yy - cy) / ry
    r2 = nx ** 2 + ny ** 2
    nz = -np.sqrt(np.clip(1 - r2, 0, 1))
    return r2 <= 1, nx * L[0] + ny * L[1] + nz * L[2]

def spec(sc, x, y, n=2):
    for k in range(n):
        if 0 <= y + k < H and 0 <= x + k < W:
            sc.rgb[int(y + k), int(x + k)] = hx(SPEC)

# ---------------- grounds ----------------
def meadow_ground():
    f, g, a = MEADOW_WAVE
    wave = np.sin(xx * f + np.sin(yy * g) * a)
    img = np.where((wave > 0.2)[..., None], hx(MEADOW[0]), hx(MEADOW[1])).astype(np.uint8)
    for y, x in zip(*np.where(rng.random((H, W)) < SPRINKLE_DENSITY)):
        img[y, x:x + 2] = hx(SPRINKLES[rng.integers(len(SPRINKLES))])
    return img

def yard_ground():
    wave = np.sin(xx * 0.03 + np.sin(yy * 0.05) * 1.8)
    img = np.where((wave > 0.0)[..., None], hx(YARD[0]), hx(YARD[1])).astype(np.uint8)
    img[rng.random((H, W)) < 0.004] = hx(CRUMB)
    return img

# ---------------- props (upright) ----------------
def lollipop_tree(sc, bx, by, r, bite=False):
    sc.shadow(bx + 4, by, r * 0.9, r * 0.28)
    def draw(sc):
        stick = (np.abs(xx - bx) <= 1.2) & (yy <= by) & (yy >= by - r * 2.4)
        sc.rgb[stick] = band(np.where(xx < bx, 0.8, -0.1), STICK)[stick]
        cx, cy = bx, by - r * 2.4 - r * 0.85
        m, v = disc(cx, cy, r, r)
        if bite:
            m &= ~(np.hypot(xx - (cx + r * 0.78), yy - (cy - r * 0.5)) < r * 0.45)
        ang = np.arctan2(yy - cy, xx - cx); rad = np.hypot(xx - cx, yy - cy) / r
        sw = (np.sin(ang + rad * 9.0) > 0)[..., None]
        rgb = np.where(sw, band(v, LOLLY_R), band(v, LOLLY_W))
        paint(sc, m, rgb, LOLLY_R[3], gummy=LOLLY_W[0])
        grow = stick.copy(); grow[:, 1:] |= stick[:, :-1]; grow[:, :-1] |= stick[:, 1:]
        sc.rgb[grow & ~stick & ~m & (yy > cy + r)] = hx(STICK[3])
        spec(sc, cx - r * 0.5, cy - r * 0.55, 3)
    sc.add(by, draw)

def gumdrop(sc, bx, by, r, ramp=GUM):
    sc.shadow(bx + 2, by, r * 1.05, r * 0.3)
    def draw(sc):
        m, v = disc(bx, by - r * 0.55, r, r * 0.9)
        m &= yy <= by
        paint(sc, m, band(v, ramp), ramp[3], gummy=ramp[0])
        sp = m & (rng.random((H, W)) < 0.06)
        sc.rgb[sp] = hx(SPEC)
    sc.add(by, draw)

def toffee_plant(sc, bx, by):
    sc.shadow(bx + 2, by, 8, 2.5)
    def draw(sc):
        allm = np.zeros((H, W), bool)
        stem = (np.abs(xx - bx) < 1) & (yy <= by) & (yy >= by - 16)
        sc.rgb[stem] = hx(LEAF[2]); allm |= stem
        for dx, dy in ((-5, -5), (5, -7)):
            m, v = disc(bx + dx, by + dy, 5, 2.6); sc.rgb[m] = band(v, LEAF)[m]; allm |= m
        for dx, dy in ((-3, -14), (3, -16), (0, -20)):
            m, v = disc(bx + dx, by + dy, 3, 3.4); sc.rgb[m] = band(v, TOFFEE)[m]; allm |= m
            spec(sc, bx + dx - 1, by + dy - 2, 1)
        grow = allm.copy(); grow[1:] |= allm[:-1]; grow[:-1] |= allm[1:]; grow[:, 1:] |= allm[:, :-1]; grow[:, :-1] |= allm[:, 1:]
        sc.rgb[grow & ~allm] = hx(LEAF[3])
    sc.add(by, draw)

def bean_stalk(sc, bx, by, h=26):
    sc.shadow(bx + 2, by, 5, 1.8)
    def draw(sc):
        allm = np.zeros((H, W), bool)
        t = np.clip((by - yy) / h, 0, 1)
        stalk = (np.abs(xx - (bx + 2 * np.sin(t * 6))) < 1.3) & (yy <= by) & (yy >= by - h)
        sc.rgb[stalk] = hx(LEAF[1]); allm |= stalk
        for k in range(5):
            py = by - 5 - k * 4.5; px = bx + (3 if k % 2 else -3) + 2 * np.sin(((by - py) / h) * 6)
            m, v = disc(px, py, 2.0, 1.5)
            sc.rgb[m] = band(v, [BEANS[k], BEANS[k], BEANS[k], LEAF[3]])[m]; allm |= m
        grow = allm.copy(); grow[1:] |= allm[:-1]; grow[:-1] |= allm[1:]; grow[:, 1:] |= allm[:, :-1]; grow[:, :-1] |= allm[:, 1:]
        sc.rgb[grow & ~allm] = hx(LEAF[3])
    sc.add(by, draw)

def stepping_stone(sc, cx, cy, r=6):
    m, v = disc(cx, cy, r, r * 0.7)
    sc.rgb[m] = band(v * 0.6 + 0.3, COOKIE)[m]
    for _ in range(3):
        px, py = cx + rng.uniform(-r * 0.5, r * 0.5), cy + rng.uniform(-r * 0.3, r * 0.3)
        sc.rgb[int(py), int(px)] = hx(CHOC[1])
    grow = m.copy(); grow[1:] |= m[:-1]; grow[:-1] |= m[1:]; grow[:, 1:] |= m[:, :-1]; grow[:, :-1] |= m[:, 1:]
    sc.rgb[grow & ~m] = hx(COOKIE[2])

def cane_post(sc, px, by, h=14):
    def draw(sc):
        post = (xx >= px - 1) & (xx <= px + 1) & (yy <= by) & (yy >= by - h)
        stripe = (((xx + yy) // 2) % 2 == 0)[..., None]
        v = np.where(xx < px, 0.8, 0.2)
        rgb = np.where(stripe, band(v, CANE_R), band(v, CANE_W))
        top, tv = disc(px, by - h - 2, 2.6, 2.4)
        paint(sc, post | top, np.where(top[..., None], band(tv, MACHINE), rgb), CANE_R[3], gummy=None)
    sc.add(by, draw)

def cane_rail(sc, x0, x1, y, h=8):
    def draw(sc):
        rail = (yy >= y - h) & (yy <= y - h + 1) & (xx >= x0) & (xx <= x1)
        stripe = (((xx + yy) // 2) % 2 == 0)[..., None]
        sc.rgb[rail] = np.where(stripe, hx(CANE_R[1]), hx(CANE_W[1]))[rail]
    sc.add(y - 0.5, draw)

def pen(sc, x0, y0, x1, y1, step=12):
    for x in range(int(x0), int(x1) + 1, step):
        cane_post(sc, x, y0); cane_post(sc, x, y1)
    for y in range(int(y0) + step, int(y1), step):
        cane_post(sc, x0, y); cane_post(sc, x1, y)
    cane_rail(sc, x0, x1, y0); cane_rail(sc, x0, x1, y1)

def barn(sc, x0, by, w=110, wall_h=46, roof_h=30, depth=40):
    top_h = int(depth * np.sin(np.radians(10)))
    sc.shadow(x0 + w / 2 + 8, by + 2, w * 0.58, 7)
    def draw(sc):
        wall = (xx >= x0) & (xx <= x0 + w) & (yy <= by) & (yy >= by - wall_h)
        ring = ((xx - x0) % 18 < 1) & wall
        rgb = np.where((xx < x0 + 6)[..., None], hx(GINGER[0]), hx(GINGER[1]))
        rgb = np.where(((by - yy) < 3)[..., None], hx(GINGER[2]), rgb)
        sc.rgb[wall] = rgb[wall]; sc.rgb[ring] = hx(GINGER[2])
        cx = x0 + w / 2
        roof = (yy <= by - wall_h) & (yy >= by - wall_h - roof_h) & (np.abs(xx - cx) <= (w / 2 + 6) * ((yy - (by - wall_h - roof_h)) / roof_h))
        stripes = (((xx - yy) // 5) % 2 == 0)[..., None]
        rr = np.where(stripes, band(np.where(xx < cx, 0.8, 0.1), CANE_R), band(np.where(xx < cx, 0.8, 0.1), CANE_W))
        roofall = roof.copy()
        ridge = (yy >= by - wall_h - roof_h - top_h) & (yy < by - wall_h - roof_h + 1) & (np.abs(xx - cx) <= 3)
        roofall |= ridge
        sc.rgb[roof] = rr[roof]; sc.rgb[ridge] = hx(CANE_W[0])
        trim = (np.abs(yy - (by - wall_h)) < 1.5) & (xx >= x0 - 6) & (xx <= x0 + w + 6)
        drip = trim | ((yy > by - wall_h) & (yy < by - wall_h + 4) & ((xx.astype(int) % 7) < 2) & (xx >= x0) & (xx <= x0 + w))
        sc.rgb[drip] = hx(ICING[1])
        door = (np.abs(xx - cx) <= 11) & (yy <= by) & (yy >= by - 24)
        doortop = door & (yy < by - 18) & (np.hypot(xx - cx, yy - (by - 18)) > 11)
        door &= ~doortop
        sc.rgb[door] = band(np.where(xx < cx, 0.3, -0.4), CHOC)[door]
        sc.rgb[door & (np.abs(xx - cx) < 0.6)] = hx(CHOC[3])
        allm = wall | roofall | drip
        for wx in (x0 + 18, x0 + w - 30):
            win, wv = disc(wx + 6, by - 32, 6, 6)
            paint(sc, win, band(wv, SUGARGLASS), ICING[3], gummy=SUGARGLASS[0]); allm |= win
            spec(sc, wx + 3, by - 36, 2)
        grow = allm.copy(); grow[1:] |= allm[:-1]; grow[:-1] |= allm[1:]; grow[:, 1:] |= allm[:, :-1]; grow[:, :-1] |= allm[:, 1:]
        sc.rgb[grow & ~allm] = hx(GINGER[3])
    sc.add(by, draw)

def harvester(sc, cx, by):
    sc.shadow(cx + 5, by + 1, 22, 5)
    def draw(sc):
        body = (np.abs(xx - cx) <= 18) & (yy <= by) & (yy >= by - 34)
        bv = np.where(xx < cx - 10, 0.85, np.where(xx > cx + 10, -0.4, 0.3))
        paint(sc, body, band(bv, MACHINE), MACHINE[3])
        dome, dv = disc(cx, by - 44, 15, 13)
        dome &= yy <= by - 34
        paint(sc, dome, band(dv, SUGARGLASS), SUGARGLASS[3], gummy=SUGARGLASS[0])
        spec(sc, cx - 8, by - 52, 3)
        chute = (xx >= cx + 12) & (xx <= cx + 28) & (yy <= by - 4) & (yy >= by - 12) & (yy - (by - 12) >= (xx - (cx + 12)) * 0.25)
        paint(sc, chute, band(np.full((H, W), 0.4), BRASS), BRASS[3])
        lever, lv = disc(cx - 18, by - 22, 3, 3); paint(sc, lever, band(lv, BRASS), BRASS[3])
        for k in range(3):
            g, gv = disc(cx - 8 + k * 8, by - 16, 2.5, 2.5); paint(sc, g, band(gv, BRASS), BRASS[3])
    sc.add(by, draw)

def kettle(sc, cx, by):
    sc.shadow(cx + 3, by + 1, 12, 3)
    def draw(sc):
        legs = ((np.abs(xx - (cx - 7)) < 1) | (np.abs(xx - (cx + 7)) < 1)) & (yy <= by) & (yy >= by - 8)
        sc.rgb[legs] = hx(CHOC[2])
        pot, pv = disc(cx, by - 13, 11, 8)
        paint(sc, pot | legs, np.where(pot[..., None], band(pv, COPPER), hx(CHOC[2])), COPPER[3])
        rim = (np.abs(yy - (by - 20)) < 1.2) & (np.abs(xx - cx) <= 10)
        sc.rgb[rim] = hx(CHOC[1])
        for k, (dx, dy, r) in enumerate(((-3, -26, 3), (2, -31, 3.5), (-1, -37, 2.5))):
            s, _ = disc(cx + dx, by + dy, r, r * 0.8)
            sc.rgb[s] = hx(STEAM)
    sc.add(by, draw)

def plot(sc, x0, y0, w, h):
    def draw(sc):
        m = (xx >= x0) & (xx <= x0 + w) & (yy >= y0) & (yy <= y0 + h)
        rows = (((yy - y0) // 6) % 2 == 0)
        sc.rgb[m] = np.where(rows[..., None], hx(SOIL[1]), hx(SOIL[2]))[m]
        grow = m.copy(); grow[1:] |= m[:-1]; grow[:-1] |= m[1:]; grow[:, 1:] |= m[:, :-1]; grow[:, :-1] |= m[:, 1:]
        sc.rgb[grow & ~m] = hx(SOIL[0])
    sc.add(y0 - 100, draw)

# big harvester: cheerful carnival machine, about twice a unicorn's height (owner 2026-12-07: comedy horror lands at the intake)
BULB_ON, BULB_CORE = "#FFE58A", "#FFFFFF"
ORGANS = ["#F2506A", "#F48CCF", "#F2C64A", "#8FD65A", "#7CC0EE"]
# conveyor: raised belt on brass legs, back rail, belt, then whatever rides it, then the front rail (owner 2026-12-07: no clipping)
CONV_KEY = 500
def belt_point(x0, y0, x1, y1, t):
    return x0 + (x1 - x0) * t, y0 + (y1 - y0) * t

def conveyor(sc, x0, y0, x1, y1, width=8, riders=()):
    sc.shadow((x0 + x1) / 2 + 4, max(y0, y1) + 2, abs(x1 - x0) / 2, 3)
    dx, dy = x1 - x0, y1 - y0; ln = np.hypot(dx, dy); ux, uy = dx / ln, dy / ln
    t = (xx - x0) * ux + (yy - y0) * uy; n = -(xx - x0) * uy + (yy - y0) * ux
    along = (t >= 0) & (t <= ln)
    def legs(sc):
        for k in range(1, 5):
            px, py = belt_point(x0, y0, x1, y1, k / 5)
            leg = (np.abs(xx - px) <= 1) & (yy >= py + width / 2) & (yy <= y0 + 3)
            paint(sc, leg, hx(BRASS[2]), BRASS[3])
    def belt(sc):
        m = along & (np.abs(n) <= width / 2)
        roll = ((t // 4) % 2 == 0)[..., None]
        paint(sc, m, np.where(roll, hx(CHOC[1]), hx(CHOC[2])), CHOC[3])
        back = along & (n >= -width / 2 - 2) & (n < -width / 2)
        paint(sc, back, hx(BRASS[1]), BRASS[3])
    def front(sc):
        fr = along & (n > width / 2 - 2) & (n <= width / 2 + 1)
        paint(sc, fr, np.where((((t // 6) % 2) == 0)[..., None], hx(BRASS[0]), hx(BRASS[1])), BRASS[3])
    sc.add(CONV_KEY, legs); sc.add(CONV_KEY + 1, belt)
    for k, (spr, tt) in enumerate(riders):
        px, py = belt_point(x0, y0, x1, y1, tt)
        def ride(sc, spr=spr, px=px, py=py):
            a = spr[..., 3] > 0
            ys, xs = np.where(a)
            ty, tx = (ys + py - 55 + width / 2 - 1).astype(int), (xs + px - 32).astype(int)
            ok = (ty >= 0) & (ty < H) & (tx >= 0) & (tx < W)
            sc.rgb[ty[ok], tx[ok]] = spr[ys[ok], xs[ok], :3]
        sc.add(CONV_KEY + 2 + k * 0.01, ride)
    sc.add(CONV_KEY + 3, front)

# big harvester: cheerful carnival machine, about twice a unicorn's height (owner 2026-12-07: comedy horror lands at the intake)
BULB_ON, BULB_CORE = "#FFE58A", "#FFFFFF"
ORGANS = ["#F2506A", "#F48CCF", "#F2C64A", "#8FD65A", "#7CC0EE"]
# intake mouth on the left of the front face: a tunnel-of-fun entrance with candy-stripe strip curtains
MOUTH_W, MOUTH_H = 24, 26
def harvester_big(sc, cx, by, w=80, body_h=64, dome_r=(26, 22)):
    sc.shadow(cx + 8, by + 2, w * 0.62, 7)
    x_l = cx - w / 2
    mx0, my1 = x_l + 4, by - 12
    mx1, my0 = mx0 + MOUTH_W, my1 - MOUTH_H
    def body(sc):
        m = (np.abs(xx - cx) <= w / 2) & (yy <= by) & (yy >= by - body_h)
        stripe = (((xx - cx) // 6) % 2 == 0)[..., None]
        bv = np.where(xx < cx - w / 3, 0.85, np.where(xx > cx + w / 3, -0.45, 0.3))
        paint(sc, m, np.where(stripe, band(bv, MACHINE), band(bv, ICING)), MACHINE[3])
        arch = (xx >= mx0 - 3) & (xx <= mx1 + 3) & (yy >= my0 - 4) & (yy <= my1)
        paint(sc, arch, band(np.full((H, W), 0.4), BRASS), BRASS[3])
        mouth = (xx >= mx0) & (xx <= mx1) & (yy >= my0) & (yy <= my1)
        sc.rgb[mouth] = hx(CHOC[3])
        for bx in range(int(mx0) - 1, int(mx1) + 3, 5):
            sc.rgb[int(my0) - 2, bx] = hx(BULB_ON)
        fx0 = cx + 14
        face = (np.abs(xx - fx0) <= 16) & (yy <= by - 16) & (yy >= by - 46)
        sc.rgb[face] = band(np.where(xx < fx0 - 8, 0.8, 0.3), ICING)[face]
        for ex in (fx0 - 7, fx0 + 7):
            e, _ = disc(ex, by - 36, 4, 4); sc.rgb[e] = hx(ICING[0])
            p_, _ = disc(ex - 2, by - 36, 2.2, 2.6); sc.rgb[p_] = hx(CHOC[3])
        smile = (np.abs(np.hypot(xx - fx0, yy - (by - 34)) - 9) < 1.2) & (yy > by - 29) & (np.abs(xx - fx0) < 8)
        sc.rgb[smile] = hx(MACHINE[3])
        for bx in range(int(cx - w / 2) + 4, int(cx + w / 2), 8):
            b, _ = disc(bx, by - body_h + 3, 2, 2)
            sc.rgb[b] = hx(BULB_ON); sc.rgb[int(by - body_h + 3), bx] = hx(BULB_CORE)
        dcx, dcy = cx + 10, by - body_h - dome_r[1] + 6
        dome, dv = disc(dcx, dcy, *dome_r)
        dome &= yy <= by - body_h + 2
        paint(sc, dome, band(dv, SUGARGLASS), SUGARGLASS[3], gummy=SUGARGLASS[0])
        prng = np.random.default_rng(5)
        for k in range(14):
            ox, oy = dcx + prng.uniform(-18, 18), dcy + prng.uniform(2, 16)
            if dome[int(oy), int(ox)]:
                o, ov = disc(ox, oy, prng.uniform(1.8, 3.2), prng.uniform(1.4, 2.4))
                o &= dome
                sc.rgb[o] = band(ov, [ORGANS[k % 5]] * 3 + [MACHINE[3]])[o]
        spec(sc, dcx - 15, dcy - 12, 4); spec(sc, dcx - 10, dcy - 16, 2)
        chute = (xx >= cx + w / 2 - 2) & (xx <= cx + w / 2 + 14) & (yy <= by - 6) & (yy >= by - 16) & (yy - (by - 16) >= (xx - (cx + w / 2)) * 0.3)
        paint(sc, chute, band(np.full((H, W), 0.4), BRASS), BRASS[3])
        lever = (np.abs(xx - (cx + w / 2 - 6)) <= 1) & (yy <= by - body_h + 10) & (yy >= by - body_h - 6)
        knob, kv = disc(cx + w / 2 - 6, by - body_h - 8, 3, 3)
        paint(sc, lever | knob, np.where(knob[..., None], band(kv, LOLLY_R), hx(BRASS[2])), BRASS[3])
        drng = np.random.default_rng(9)
        for k in range(14):
            px, py = cx + w / 2 + 10 + drng.uniform(0, 16), by - 3 + drng.uniform(-5, 5)
            d, dv2 = disc(px, py, 1.6, 1.2)
            sc.rgb[d] = band(dv2, [ORGANS[k % 5]] * 3 + [MACHINE[3]])[d]
    def curtain(sc):
        for k, sx in enumerate(np.arange(mx0 + 1, mx1, 3.4)):
            hang = my0 + MOUTH_H * (0.62 if k % 2 else 0.78)
            strip = (np.abs(xx - sx) <= 1) & (yy >= my0) & (yy <= hang)
            sc.rgb[strip] = np.where(((yy // 3) % 2 == 0)[..., None], hx(LOLLY_R[1]), hx(ICING[1]))[strip]
    sc.add(CONV_KEY - 1, body); sc.add(CONV_KEY + 4, curtain)
    return (mx0 + MOUTH_W * 0.45, my1 - 3)

# Toot Tap: brass cork on the unicorn's rear, rubber hose, glass tank of layered rainbow fuel with a gauge
RUBBER = "#3A3340"
FUEL = ["#F2506A", "#F2A93E", "#F2C94C", "#8FD65A", "#7CC0EE", "#B79BEA"]
def fuel_tank(sc, cx, by, w=14, h=26):
    sc.shadow(cx + 3, by + 1, w * 0.7, 2.5)
    def draw(sc):
        glass = (np.abs(xx - cx) <= w / 2) & (yy <= by - 3) & (yy >= by - h)
        level = by - 3 - (h - 6) * 0.7
        liquid = glass & (yy >= level)
        sc.rgb[glass] = band(np.where(xx < cx - 3, 0.8, 0.3), SUGARGLASS)[glass]
        k = ((yy - level) // 3).astype(int) % len(FUEL)
        sc.rgb[liquid] = np.array([hx(c) for c in FUEL])[k][liquid]
        caps = (np.abs(xx - cx) <= w / 2 + 1) & ((np.abs(yy - (by - h)) <= 1.5) | (np.abs(yy - (by - 2)) <= 1.5))
        allm = glass | caps
        paint(sc, allm, np.where(caps[..., None], hx(BRASS[1]), sc.rgb), BRASS[3], gummy=None)
        sc.rgb[liquid & ~caps] = np.array([hx(c) for c in FUEL])[k][liquid & ~caps]
        g, gv = disc(cx + w / 2 + 3, by - h + 7, 3, 3)
        paint(sc, g, np.full((H, W, 3), hx(ICING[0])), BRASS[3])
        sc.rgb[int(by - h + 7), int(cx + w / 2 + 3):int(cx + w / 2 + 5)] = hx(LOLLY_R[2])
        spec(sc, cx - w / 2 + 2, by - h + 4, 3)
    sc.add(by, draw)

def toot_hose(sc, rear, tank_top, sag=10):
    def draw(sc):
        (x0, y0), (x1, y1) = rear, tank_top
        for t in np.linspace(0, 1, 120):
            x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)
            sc.rgb[int(y):int(y) + 2, int(x):int(x) + 2] = hx(RUBBER)
        c, cv = disc(x0, y0, 2.6, 2.6)
        paint(sc, c, band(cv, BRASS), BRASS[3])
    sc.add(999, draw)

# ---------------- sprites ----------------
ATLAS_U = np.array(Image.open(os.path.join(HERE, "../felt-plush-chibi/out/atlas_baked.png")))
ATLAS_H = np.array(Image.open(os.path.join(HERE, "../chibi-folk/out/atlas_baked.png")))
DIRS = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"]

def rarity_ramp(base):
    r, g, b = [c / 255 for c in hx(base)]
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    def toward_blue(hh, deg):
        d = (240 / 360 - hh + 0.5) % 1 - 0.5
        return (hh + np.sign(d) * min(abs(d), deg / 360)) % 1
    hi = colorsys.hsv_to_rgb(h, s * 0.6, min(1, v + 0.10))
    sh = colorsys.hsv_to_rgb(toward_blue(h, 6), min(1, s * 1.3 + 0.05), max(0, v - 0.16))
    to = lambda c: "#%02X%02X%02X" % tuple(int(round(x * 255)) for x in c)
    return [to(hi), base, to(sh)]

def unicorn(colour, d):
    spr = ATLAS_U[:, DIRS.index(d) * 64:(DIRS.index(d) + 1) * 64].copy()
    ramp = rarity_ramp(colour)
    for old, new in zip(FELT, ramp):
        m = (spr[..., :3] == hx(old)).all(-1) & (spr[..., 3] > 0)
        spr[m, :3] = hx(new)
    return spr

def put_sprite(sc, spr, fx, fy, rx, ry):
    sc.shadow(fx + 2, fy, rx, ry)
    def draw(sc):
        a = spr[..., 3] > 0
        ys, xs = np.where(a)
        ty, tx = ys + fy - 58, xs + fx - 32
        ok = (ty >= 0) & (ty < H) & (tx >= 0) & (tx < W)
        sc.rgb[ty[ok], tx[ok]] = spr[ys[ok], xs[ok], :3]
    sc.add(fy, draw)

# ---------------- checks ----------------
def lab(c):
    c = np.asarray(c, float) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = M @ c / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.array([116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])])

def busyness(img):
    l = img.astype(float) @ [0.2126, 0.7152, 0.0722]
    return float(np.abs(4 * l[1:-1, 1:-1] - l[:-2, 1:-1] - l[2:, 1:-1] - l[1:-1, :-2] - l[1:-1, 2:]).mean())

def lum_spread(img):
    l = img.astype(float) @ [0.2126, 0.7152, 0.0722]
    return float(np.percentile(l, 90) - np.percentile(l, 10))

# ---------------- scenes ----------------
def meadow():
    g = meadow_ground(); sc = Scene(g)
    for k in range(9):
        stepping_stone(sc, 20 + k * 34, 98 + 10 * np.sin(k * 0.9))
    lollipop_tree(sc, 40, 70, 14); lollipop_tree(sc, 292, 96, 16, bite=WRONG_BITE); lollipop_tree(sc, 226, 52, 12)
    gumdrop(sc, 74, 74, 9); gumdrop(sc, 88, 78, 7); gumdrop(sc, 262, 162, 10, MACHINE)
    plot(sc, 18, 136, 74, 34); plot(sc, 150, 20, 46, 22)
    toffee_plant(sc, 60, 160); toffee_plant(sc, 78, 168); bean_stalk(sc, 30, 150)
    toffee_plant(sc, 164, 38); bean_stalk(sc, 182, 40, 20)
    put_sprite(sc, ATLAS_H[:, 64:128], 140, 130, 8, 2.5)
    put_sprite(sc, unicorn("#B481AF", "SE"), 196, 134, 15, 3.5)
    put_sprite(sc, unicorn("#E0B13A", "W"), 300, 160, 15, 3.5)
    return sc.render(), g

def ranch():
    g = yard_ground(); sc = Scene(g)
    barn(sc, 6, 74)
    pen(sc, 124, 20, 200, 70)
    put_sprite(sc, unicorn("#D95B5B", "E"), 150, 52, 14, 3); put_sprite(sc, unicorn("#5B8FD9", "W"), 180, 64, 14, 3)
    fuel_tank(sc, 112, 92)
    toot_hose(sc, (131, 30), (112, 66), 12); toot_hose(sc, (199, 42), (115, 66), 22)
    intake = harvester_big(sc, 262, 170)
    conveyor(sc, 132, 172, intake[0], intake[1], riders=[(unicorn("#F29BC1", "NE"), 0.58)])
    kettle(sc, 76, 106)
    plot(sc, 8, 126, 96, 44)
    for k in range(4):
        toffee_plant(sc, 20 + k * 24, 142)
        bean_stalk(sc, 20 + k * 24, 166, 20)
    put_sprite(sc, ATLAS_H[:, 0:64], 112, 178, 8, 2.5)
    return sc.render(), g

def rarity_strip(ground_fn, label):
    g = ground_fn(); sc = Scene(g[:])
    for i, (name, col) in enumerate(RARITY):
        put_sprite(sc, unicorn(col, "SE"), 24 + (i % 6) * 52, 80 + (i // 6) * 80, 14, 3)
    return sc.render()

def main(out):
    os.makedirs(out, exist_ok=True)
    res = []
    for name, fn in (("meadow", meadow), ("ranch", ranch)):
        img, g = fn()
        Image.fromarray(img).save(f"{out}/{name}_1x.png")
        Image.fromarray(img).resize((W * SHOW, H * SHOW), Image.NEAREST).save(f"{out}/{name}_{SHOW}x.png")
        b, s = busyness(g), lum_spread(img)
        res.append((f"{name}: ground busyness <= 10 (refs 5.6-8.1)", round(b, 1), b <= 10))
        res.append((f"{name}: scene light-to-dark range >= 100 (refs about 125)", round(s, 1), s >= 100))
    for gname, gfn in (("meadow", meadow_ground), ("yard", yard_ground)):
        gl = [lab(hx(c)) for c in (MEADOW if gname == "meadow" else YARD)]
        fails = []
        for name, col in RARITY:
            de = min(float(np.linalg.norm(lab(hx(col)) - gg)) for gg in gl)
            if de < MIN_DELTA_E:
                fails.append(f"{name} {de:.1f}")
        res.append((f"rarity colours vs {gname} ground: delta E >= {MIN_DELTA_E:.0f} for all 12", ", ".join(fails) or "all clear", not fails))
        st = rarity_strip(gfn, gname)
        Image.fromarray(st).resize((W * SHOW, H * SHOW), Image.NEAREST).save(f"{out}/rarity_on_{gname}_{SHOW}x.png")
    n = sum(ok for _, _, ok in res)
    print(f"{n} of {len(res)} pass")
    for t, v, ok in res:
        print("PASS" if ok else "FAIL", t, "=", v)

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "out")
