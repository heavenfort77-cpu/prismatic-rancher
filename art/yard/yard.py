"""Prismatic Rancher: everything that was still a box or a line. Original art, on the approved ranch scene's own drawing code.
Company property (barn, pens, harvester, counter, boards) is SUNNY candy; the hands' homes (shed, workshop, den, hut) are GRIM.
Sizes are the game's own footprints at 24 art pixels to a unit.
Run: python3 -I yard.py out      (one sheet of every piece; pack_sprites.py takes them from here)
"""
import sys, os, math, importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("style", os.path.join(HERE, "../style.py"))
style = importlib.util.module_from_spec(spec); spec.loader.exec_module(style)
RC = style.load("rc", "racecourse/racecourse.py")
S = RC.S
W, H = RC.W, RC.H
xx, yy, hx, band, paint, disc, spec_ = S.xx, S.yy, S.hx, S.band, S.paint, S.disc, S.spec
CX, BY = 200, 236
NONE = (1, 2, 3)

# ---------------- CONFIG ----------------
CANE_R, CANE_W, GINGER, ICING, CHOC, GLASS, PINK, BRASS, COOKIE, STICK = S.CANE_R, S.CANE_W, S.GINGER, S.ICING, S.CHOC, S.SUGARGLASS, S.MACHINE, S.BRASS, S.COOKIE, S.STICK
# grim wood, tin, thatch, hide and stone for the hands' homes
PLANK = ["#8A7A62", "#6B5C48", "#4C4032", "#2A231B"]
TIN = ["#A3A39C", "#7C7C78", "#585856", "#2C2C2E"]
THATCH = ["#A0946A", "#7E7350", "#5A5238", "#302B1C"]
HIDE = ["#A08468", "#7C6450", "#574638", "#2E241C"]
STONE = ["#97938C", "#75716C", "#54514E", "#2C2A2A"]
MOSS = ["#8A9468", "#677049", "#4A5135", "#262A1A"]
HEART = style.BADGE
BULB = ["#FFE58A", "#FFFFFF"]
# crystal walls and roofs of the caverns
CRYSTAL = ["#EBDDFF", "#B796E8", "#8C63CF", "#553A8C"]
# key tones a game colour is painted over (hi, base, shadow, outline)
KEY = ["#FF0000", "#FF0050", "#FF00A0", "#FF00F0"]
# ---------------- end CONFIG ----------------

def grow(m):
    g = m.copy()
    g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
    return g

def piece(fn):
    """Draws on an empty sheet and cuts it out: (image, anchor x, anchor y)."""
    g = np.zeros((H, W, 3), np.uint8); g[:] = NONE
    sc = S.Scene(g); sc.shadow = lambda *a: None
    fn(sc); img = sc.render()
    a = (img != NONE).any(-1)
    ys, xs = np.where(a)
    t, b, l, r = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    out = np.dstack([img, np.where(a, 255, 0).astype(np.uint8)])[t:b, l:r]
    return out, CX - l, BY + 1 - t

def shape(sc, m, v, ramp, line=None):
    paint(sc, m, band(v, ramp) if not np.isscalar(v) else np.broadcast_to(band(np.full((H, W), float(v)), ramp), (H, W, 3)), line or ramp[3])

def box(x0, x1, y0, y1): return (xx >= x0) & (xx <= x1) & (yy >= y0) & (yy <= y1)

def wall(sc, x0, x1, y0, y1, ramp, plank=6, flat=False):
    m = box(x0, x1, y0, y1)
    v = np.where(xx < x0 + 3, 0.8, np.where(xx > x1 - 4, -0.2, 0.3))
    shape(sc, m, v, ramp)
    if plank: sc.rgb[m & ((xx - x0) % plank < 1) & (xx > x0)] = hx(ramp[2])
    sc.rgb[m & (yy > y1 - 2)] = hx(ramp[2])

def heart(sc, x, y, k=1):
    for dx, dy, c in ((-1, 0, 0), (1, 0, 0), (-1, 1, 1), (0, 1, 1), (1, 1, 1), (0, 2, 1)):
        sc.rgb[y + dy * k:y + dy * k + k, x + dx * k:x + dx * k + k] = hx(HEART[c])

def barn(sc):
    w, wh, rh = 240, 88, 92
    x0, x1 = CX - w // 2, CX + w // 2
    m = box(x0, x1, BY - wh, BY)
    sc.rgb[m] = np.where((xx < x0 + 10)[..., None], hx(GINGER[0]), hx(GINGER[1]))[m]
    sc.rgb[m & ((xx - x0) % 24 < 2)] = hx(GINGER[2]); sc.rgb[m & (yy > BY - 5)] = hx(GINGER[2])
    top = BY - wh - rh
    half = np.where(yy < top + rh * 0.45, 20 + (yy - top) * 1.45, 80 + (yy - top - rh * 0.45) * 1.02)
    roof = (yy >= top) & (yy <= BY - wh) & (np.abs(xx - CX) <= half)
    st = (((xx - yy) // 11) % 2 == 0)[..., None]
    lit = np.where(xx < CX, 0.8, 0.1)
    sc.rgb[roof] = np.where(st, band(lit, CANE_R), band(lit, CANE_W))[roof]
    edge = roof & ~(np.roll(roof, 4, 1) & np.roll(roof, -4, 1) & np.roll(roof, 4, 0))
    sc.rgb[edge] = hx(ICING[1])
    drip = box(x0 - 14, x1 + 14, BY - wh - 3, BY - wh + 2) | (box(x0, x1, BY - wh, BY - wh + 14) & (np.abs((xx - x0) % 15 - 7) < 3) & (yy < BY - wh + 5 + 8 * ((((xx - x0) // 15) % 3) / 2)))
    sc.rgb[drip] = hx(ICING[1]); sc.rgb[drip & (yy > BY - wh + 1) & ~np.roll(drip, -1, 0)] = hx(ICING[2])
    allm = m | roof | drip
    # the big doors, open on the dark, with a cane cross on each leaf
    door = box(CX - 30, CX + 30, BY - 60, BY) & ~((yy < BY - 44) & (np.hypot((xx - CX) * 0.55, yy - (BY - 44)) > 16.5))
    paint(sc, door, np.where((np.abs(xx - CX) < 9)[..., None], hx(CHOC[3]), band(np.where(xx < CX, 0.3, -0.2), CHOC)), CHOC[3])
    for s in (-1, 1):
        leaf = door & (xx * s > CX * s + 10)
        sc.rgb[leaf & ((np.abs(yy - (BY - 22)) < 1.5) | (np.abs((xx - CX) * s - 20 - (yy - BY + 22) * 0.45) < 1.2) | (np.abs((xx - CX) * s - 20 + (yy - BY + 22) * 0.45) < 1.2))] = hx(CANE_W[1])
    for wx in (x0 + 44, x1 - 44):
        w_, v = disc(wx, BY - 46, 15, 15); paint(sc, w_, band(v, GLASS), ICING[3], gummy=GLASS[0])
        sc.rgb[w_ & ((np.abs(xx - wx) < 1) | (np.abs(yy - BY + 46) < 1))] = hx(ICING[1]); spec_(sc, wx - 7, BY - 55, 4)
        pl = box(wx - 17, wx + 17, BY - 29, BY - 25); shape(sc, pl, 0.4, COOKIE)
    loft, v = disc(CX, BY - wh - 36, 17, 17); paint(sc, loft, band(v, CHOC), ICING[3])
    ring = loft & (np.hypot(xx - CX, yy - (BY - wh - 36)) > 13.5); sc.rgb[ring] = hx(ICING[1])
    heart(sc, CX - 2, BY - wh - 42, 5)
    # a gold horseshoe over the door
    r = np.hypot(xx - CX, (yy - (BY - 72)) * 1.05); shoe = (r <= 8) & (r >= 4.5) & ~((yy < BY - 73) & (np.abs(xx - CX) < 4))
    paint(sc, shoe, band(0.6 - (xx - CX) / 10, BRASS), BRASS[3])
    sc.rgb[grow(allm) & ~allm] = hx(GINGER[3])

def cane(sc, px, by, h, top=True):
    m = box(px - 2, px + 2, by - h, by)
    st = (((xx + yy) // 4) % 2 == 0)[..., None]; v = 0.9 - (xx - px + 2) * 0.35
    paint(sc, m, np.where(st, band(v, CANE_R), band(v, CANE_W)), CANE_R[3])
    if top:
        k, kv = disc(px, by - h - 2, 3.6, 3.4); paint(sc, k, band(kv, PINK), PINK[3])

def bar(sc, x0, x1, y, h=3):
    m = box(x0, x1, y, y + h - 1); st = (((xx + yy) // 5) % 2 == 0)[..., None]; v = 0.9 - (yy - y) * 0.5
    paint(sc, m, np.where(st, band(v, CANE_R), band(v, CANE_W)), CANE_R[3])

def vbar(sc, x, y0, y1):
    m = box(x - 1, x + 1, y0, y1); st = (((xx + yy) // 5) % 2 == 0)[..., None]; v = 0.9 - (xx - x + 1) * 0.5
    paint(sc, m, np.where(st, band(v, CANE_R), band(v, CANE_W)), CANE_R[3])

# a pen: 4.6 x 4.4 units, the gate gap 1.6 wide in the south side; anchor: the middle of its back side
def fence_back(sc):
    hw, d, by = 55, 106, 110
    for dy in (5, 12): bar(sc, CX - hw, CX + hw, by - dy - 2)
    for s in (-1, 1):
        vbar(sc, CX + s * hw, by - 12, by + d - 10)
        for k in range(0, 4): cane(sc, CX + s * hw, by + k * d // 4, 18)
    cane(sc, CX, by, 18)

def fence_front(sc):
    hw = 55
    for s in (-1, 1):
        a, b = sorted((CX + s * 19, CX + s * hw))
        for dy in (5, 12): bar(sc, a, b, BY - dy - 2)
        cane(sc, CX + s * hw, BY, 18); cane(sc, CX + s * 19, BY, 22)

def harvester(sc):
    w, bh = 96, 104
    x0, x1 = CX - w // 2, CX + w // 2
    m = box(x0, x1, BY - bh, BY)
    st = (((xx - CX) // 8) % 2 == 0)[..., None]
    v = np.where(xx < x0 + 14, 0.85, np.where(xx > x1 - 14, -0.45, 0.3))
    paint(sc, m, np.where(st, band(v, PINK), band(v, ICING)), PINK[3])
    # the tunnel of fun: an arch off the left side that the belt runs into
    arch = box(x0 - 14, x0 + 12, BY - 92, BY - 34) & ~((yy < BY - 78) & (np.hypot(xx - (x0 - 1), yy - (BY - 78)) > 14))
    shape(sc, arch, 0.5 - (xx - x0) / 30, BRASS)
    hole = box(x0 - 14, x0 + 5, BY - 80, BY - 42); sc.rgb[hole & arch] = hx(CHOC[3])
    for k, sx in enumerate(range(x0 - 13, x0 + 5, 4)):
        strip = box(sx, sx + 1, BY - 80, BY - (52 if k % 2 else 58)); sc.rgb[strip & arch] = np.where(((yy // 4) % 2 == 0)[..., None], hx(CANE_R[1]), hx(ICING[1]))[strip & arch]
    for a in np.linspace(math.pi, 2 * math.pi, 7):
        bx, by_ = int(x0 - 1 + 11 * math.cos(a)), int(BY - 78 + 11 * math.sin(a)); sc.rgb[by_:by_ + 2, bx:bx + 2] = hx(BULB[0])
    # the happy face
    fx, fy = CX + 14, BY - 60
    face, fv = disc(fx, fy, 27, 25); paint(sc, face, band(fv * 0.5 + 0.4, ICING), PINK[3])
    for s in (-1, 1):
        e, _ = disc(fx + s * 10, fy - 6, 5, 7); sc.rgb[e] = hx(CHOC[3]); sc.rgb[fy - 11:fy - 8, fx + s * 10 - 3:fx + s * 10] = hx(ICING[0])
        c, _ = disc(fx + s * 18, fy + 5, 4, 2.5); sc.rgb[c & face] = hx("#FFA6B8")
    rr = np.hypot((xx - fx) * 0.9, yy - fy - 2)
    sm = (rr < 14) & (yy > fy + 5); paint(sc, sm, np.where(((xx // 4) % 2 == 0)[..., None] & (yy < fy + 10)[..., None], hx(ICING[0]), hx("#7E1E33")), PINK[3])
    for bx in range(x0 + 5, x1, 10):
        b, _ = disc(bx, BY - bh + 5, 2.4, 2.4); sc.rgb[b] = hx(BULB[0]); sc.rgb[BY - bh + 5, bx] = hx(BULB[1])
    for gx, gr in ((x0 + 22, 7), (x0 + 36, 5)):
        g, gv = disc(gx, BY - 14, gr, gr); paint(sc, g, band(gv, BRASS), BRASS[3]); sc.rgb[g & (np.hypot(xx - gx, yy - BY + 14) < 2)] = hx(BRASS[3])
    plate = box(CX - 2, CX + 34, BY - 20, BY - 8); shape(sc, plate, 0.4, BRASS); heart(sc, CX + 15, BY - 18, 2)
    # the glass dome with its sweets
    dx, dy = CX + 4, BY - bh - 14
    dome, dv = disc(dx, dy, 37, 31); dome &= yy <= BY - bh - 1
    paint(sc, dome, band(dv, GLASS), GLASS[3], gummy=GLASS[0])
    rng = np.random.default_rng(5)
    for k in range(26):
        ox, oy = dx + rng.uniform(-31, 31), dy + rng.uniform(-2, 13)
        o, ov = disc(ox, oy, rng.uniform(2.6, 4.4), rng.uniform(2, 3.4)); o &= dome
        sc.rgb[o] = band(ov, [S.ORGANS[k % 5]] * 2 + [style.ramp(S.ORGANS[k % 5])[2], PINK[3]])[o]
    spec_(sc, dx - 24, dy - 14, 6); spec_(sc, dx - 23, dy - 17, 4); spec_(sc, dx - 16, dy - 22, 2)
    lv = box(x1 - 9, x1 - 7, BY - bh - 14, BY - bh); shape(sc, lv, 0.3, BRASS)
    kn, kv = disc(x1 - 8, BY - bh - 17, 5, 5); paint(sc, kn, band(kv, S.LOLLY_R), S.LOLLY_R[3])
    ch = box(x1 - 2, x1 + 26, BY - 30, BY - 4) & (yy - (BY - 30) >= (xx - x1) * 0.6) & (yy - (BY - 18) <= (xx - x1) * 0.6); shape(sc, ch, 0.5 - (yy - BY + 20) / 20, BRASS)

# the belt: 7.5 units long, rising 0.3 units; back and front are two pieces so riders go between them. Anchor: its west end
def belt_back(sc):
    x0, x1, y0 = 120, 300, BY - 10
    top = y0 - (xx - x0) * (7.0 / 180)
    m = (xx >= x0) & (xx <= x1) & (yy >= top - 12) & (yy <= top + 9)
    roll = (((xx + 2) // 6) % 2 == 0)[..., None]
    paint(sc, m, np.where(roll, hx(CHOC[1]), hx(CHOC[2])), CHOC[3])
    b = m & (yy < top - 8); sc.rgb[b] = np.where(((xx // 8) % 2 == 0)[..., None], hx(BRASS[1]), hx(BRASS[2]))[b]

def belt_front(sc):
    x0, x1, y0 = 120, 300, BY - 10
    top = y0 - (xx - x0) * (7.0 / 180)
    for lx in (140, 190, 240, 284):
        leg = box(lx - 2, lx + 2, 200, BY) & (yy > top + 9); shape(sc, leg, 0.5 - (xx - lx) / 4, BRASS)
    m = (xx >= x0) & (xx <= x1) & (yy >= top + 6) & (yy <= top + 11)
    paint(sc, m, np.where(((xx // 8) % 2 == 0)[..., None], hx(CANE_R[1]), hx(CANE_W[0])), CANE_R[3])
    for k in range(x0 + 6, x1, 16): sc.rgb[int(y0 - (k - x0) * 7 / 180 + 9), k] = hx(BULB[0])

def counter(sc):
    for s in (-1, 1): cane(sc, CX + s * 24, BY, 46, False)
    wall(sc, CX - 23, CX + 23, BY - 20, BY, COOKIE, 8)
    top = box(CX - 26, CX + 26, BY - 24, BY - 20); shape(sc, top, 0.8, ICING)
    heart(sc, CX, BY - 14, 2)
    for k, c in enumerate(S.ORGANS[:4]):
        j, v = disc(CX - 16 + k * 10, BY - 28, 3.4, 4); paint(sc, j, band(v, style.ramp(c)), style.ramp(c)[3])
    aw = box(CX - 30, CX + 30, BY - 58, BY - 46) & (np.abs(xx - CX) <= 24 + (yy - BY + 58) * 0.5)
    scal = aw | ((yy > BY - 46) & (yy <= BY - 41) & (np.abs(xx - CX) <= 30) & (np.hypot((xx - CX + 30) % 12 - 6, (yy - BY + 46) * 1.2) < 6))
    st = (((xx - CX + 30) // 12) % 2 == 0)[..., None]; v = 0.9 - (yy - BY + 58) / 14
    paint(sc, scal, np.where(st, band(v, PINK), band(v, ICING)), PINK[3])

def kettle(sc):
    for s in (-1, 1): shape(sc, box(CX + s * 10 - 1, CX + s * 10 + 1, BY - 10, BY), 0.2, CHOC)
    for k, c in enumerate(("#F2A93E", "#E8394F", "#FFE58A")):
        f, _ = disc(CX - 5 + k * 5, BY - 3, 2.4, 4); sc.rgb[f] = hx(c)
    pot, v = disc(CX, BY - 18, 16, 12); paint(sc, pot, band(v, S.COPPER), S.COPPER[3])
    rim = box(CX - 14, CX + 14, BY - 30, BY - 26); shape(sc, rim, 0.4, CHOC)
    goo, _ = disc(CX, BY - 31, 12, 2.4); sc.rgb[goo] = hx(PINK[1]); sc.rgb[BY - 32, CX - 5:CX + 1] = hx(PINK[0])
    sp = (np.abs((xx - CX - 6) - (BY - 30 - yy) * 0.5) < 1.4) & (yy < BY - 30) & (yy > BY - 48); shape(sc, sp, 0.5, STICK)
    for dx, dy, r in ((-6, -38, 4), (-9, -46, 3), (-4, -52, 2.2)):
        s, _ = disc(CX + dx, BY + dy, r, r * 0.8); sc.rgb[s] = hx(S.STEAM)

def shed(sc):
    wall(sc, CX - 18, CX + 18, BY - 24, BY, PLANK, 6)
    rf = (yy >= BY - 42) & (yy <= BY - 22) & (np.abs(xx - CX - 2) <= 12 + (yy - BY + 42) * 0.6); shape(sc, rf, 0.6 - (xx - CX) / 40, TIN)
    sc.rgb[rf & ((xx - CX) % 5 < 1)] = hx(TIN[2]); sc.rgb[rf & box(CX + 3, CX + 10, BY - 34, BY - 28)] = hx(HIDE[1])
    d = box(CX - 12, CX - 1, BY - 17, BY); shape(sc, d, -0.5, PLANK); sc.rgb[BY - 9, CX - 3] = hx(BRASS[1])
    w_ = box(CX + 5, CX + 13, BY - 18, BY - 11); shape(sc, w_, 0.3, style.grim_ramp(S.TOFFEE)); sc.rgb[w_ & (xx == CX + 9)] = hx(PLANK[3])
    br = (np.abs((xx - CX - 21) + (BY - yy) * 0.18) < 1.1) & box(CX, CX + 30, BY - 26, BY); shape(sc, br, 0.3, HIDE)
    bk, v = disc(CX - 23, BY - 4, 4.5, 4.5); paint(sc, bk, band(v, TIN), TIN[3]); heart(sc, CX - 6, BY - 25, 1)

def workshop(sc):
    wall(sc, CX - 22, CX + 22, BY - 26, BY, TIN, 5)
    rf = (yy >= BY - 40) & (yy <= BY - 25) & (xx >= CX - 25) & (xx <= CX + 25) & (yy - (BY - 40) >= (CX + 25 - xx) * 0.28); shape(sc, rf, 0.5, STONE)
    ch = box(CX + 10, CX + 16, BY - 54, BY - 36); shape(sc, ch, 0.6 - (xx - CX - 10) / 6, PLANK)
    for dx, dy, r in ((13, -59, 3.6), (17, -65, 3)): s, v = disc(CX + dx, BY + dy, r, r); paint(sc, s, band(v, STONE), STONE[2])
    d = box(CX - 17, CX + 1, BY - 20, BY); sc.rgb[d] = hx(TIN[3]); sc.rgb[d & (yy < BY - 10) & ((yy % 3) == 0)] = hx(TIN[2])
    for gx, gy, r in ((CX + 13, BY - 12, 7), (CX + 21, BY - 4, 4)):
        g = np.hypot(xx - gx, yy - gy) + 0.9 * np.sign(np.sin(np.arctan2(yy - gy, xx - gx) * 8)) <= r
        paint(sc, g, band(0.6 - np.hypot(xx - gx + 2, yy - gy + 2) / 9, style.grim_ramp(BRASS)), "#2C2418"); sc.rgb[np.hypot(xx - gx, yy - gy) < 1.6] = hx(TIN[3])
    sc.rgb[BY - 8:BY - 2, CX - 12:CX - 8] = hx("#FF8A3C"); sc.rgb[BY - 7:BY - 3, CX - 11:CX - 9] = hx(BULB[0]); heart(sc, CX - 8, BY - 25, 1)

def den(sc):
    for dx, dy, rx, ry in ((-16, -12, 18, 14), (16, -12, 18, 13), (0, -24, 24, 18)):
        m, v = disc(CX + dx, BY + dy, rx, ry); m &= yy <= BY; paint(sc, m, band(v, STONE), STONE[3])
    for dx, dy, rx in ((-4, -40, 15), (-22, -24, 7), (22, -23, 6)):
        m, v = disc(CX + dx, BY + dy, rx, 4); paint(sc, m, band(v, MOSS), MOSS[3])
    mouth = (((xx - CX) / 13) ** 2 + ((yy - BY) / 22) ** 2 <= 1) & (yy <= BY); sc.rgb[mouth] = hx(STONE[3]); sc.rgb[grow(mouth) & ~mouth & (yy <= BY)] = hx(STONE[2])
    for s in (-1, 1): sc.rgb[BY - 9:BY - 7, CX + s * 4:CX + s * 4 + 2] = hx("#E8C64A")
    for dx, h, r in ((-28, 9, 5), (29, 7, 4), (34, 4, 3)):
        st = box(CX + dx - 1, CX + dx + 1, BY - h, BY); shape(sc, st, 0.4, HIDE); c, v = disc(CX + dx, BY - h - 1, r, r * 0.65); paint(sc, c, band(v, style.grim_ramp(["#D8A088", "#B06A58", "#804A40", "#40241E"])), "#40241E")
    bn = box(CX - 24, CX - 15, BY - 3, BY - 1); shape(sc, bn, 0.6, STICK); heart(sc, CX, BY - 30, 2)

def hut(sc):
    t = (yy >= BY - 44) & (yy <= BY) & (np.abs(xx - CX) <= 2 + (yy - BY + 44) * 0.55); shape(sc, t, 0.6 - (xx - CX) / 26, HIDE)
    sc.rgb[t & (np.abs((yy - BY + 44) * 0.22 - np.abs(xx - CX - 6)) < 0.8) & (yy > BY - 30)] = hx(HIDE[2])
    for s in (-1, 1):
        p = (np.abs((xx - CX) - s * (BY - 40 - yy) * 0.6) < 1) & (yy < BY - 40) & (yy > BY - 52); shape(sc, p, 0.3, PLANK)
    f = (yy >= BY - 24) & (yy <= BY) & (np.abs(xx - CX) <= (yy - BY + 24) * 0.36); sc.rgb[f] = hx(HIDE[3])
    pc = box(CX + 9, CX + 16, BY - 16, BY - 9); shape(sc, pc & t, 0.3, style.grim_ramp(S.TOFFEE))
    for k in range(3):
        sh, v = disc(CX - 30 + k * 4, BY - 2 - k % 2, 4, 2.4); paint(sc, sh, band(v, style.grim_ramp(["#FFFFFF", "#EEE8EC", "#C4BAC6", "#5E5468"])), "#3A343C")
    r = np.hypot(xx - CX - 29, yy - BY + 8); cl = (r < 7) & (r > 3.6); paint(sc, cl, band(0.4 - (xx - CX - 29) / 10, THATCH), THATCH[3]); heart(sc, CX, BY - 34, 1)

def lectern(sc):
    shape(sc, box(CX - 2, CX + 2, BY - 18, BY), 0.6 - (xx - CX) / 4, GINGER); ft, v = disc(CX, BY - 1, 8, 2.6); paint(sc, ft, band(v, GINGER), GINGER[3])
    for s in (-1, 1):
        pg = (xx * s >= CX * s) & (np.abs(xx - CX) <= 13) & (yy >= BY - 32 + np.abs(xx - CX) * 0.15) & (yy <= BY - 18 + np.abs(xx - CX) * 0.15); shape(sc, pg, 0.8 if s < 0 else 0.3, ICING)
        for k in range(3): sc.rgb[pg & (yy.astype(int) == BY - 28 + k * 3 + 1) & (np.abs(xx - CX) > 2) & (np.abs(xx - CX) < 11)] = hx(ICING[2])
    sc.rgb[BY - 30:BY - 25, CX + 5:CX + 9] = hx(S.RARITY[7][1]); sc.rgb[BY - 29:BY - 25, CX - 9:CX - 5] = hx(S.RARITY[4][1]); shape(sc, box(CX + 1, CX + 2, BY - 18, BY - 10), 0.5, S.LOLLY_R)

def board(sc):
    for s in (-1, 1): cane(sc, CX + s * 16, BY, 24, False)
    f = box(CX - 23, CX + 23, BY - 50, BY - 16); shape(sc, f, 0.8 - (yy - BY + 50) / 34, PINK); inn = box(CX - 19, CX + 19, BY - 46, BY - 20); sc.rgb[inn] = hx(COOKIE[1])
    for k, (c, dx) in enumerate((("#D95B5B", -12), ("#5B8FD9", 0), ("#E0B13A", 12))):
        p = box(CX + dx - 5, CX + dx + 5, BY - 43 + (k % 2) * 2, BY - 25 + (k % 2) * 2); shape(sc, p, 0.4, ICING)
        y = BY - 38 + (k % 2) * 2; sc.rgb[y:y + 6, CX + dx - 3:CX + dx + 2] = hx(c); sc.rgb[y + 2:y + 6, CX + dx + 2:CX + dx + 4] = hx("#FBE6D8"); sc.rgb[y - 2:y, CX + dx + 1] = hx(BULB[0]); sc.rgb[y - 4, CX + dx] = hx(S.LOLLY_R[1])
    for k in range(6): sc.rgb[BY - 49:BY - 47, CX - 20 + k * 8:CX - 18 + k * 8] = hx(BULB[k % 2])

def bin_(level):
    def fn(sc):
        wall(sc, CX - 13, CX + 13, BY - 16, BY, COOKIE, 7); shape(sc, box(CX - 15, CX + 15, BY - 19, BY - 15), 0.6, ICING)
        for k in range((0, 3, 7)[level]):
            x, y = CX - 9 + (k % 4) * 6, BY - 21 - (k // 4) * 5; m, v = disc(x, y, 5, 4.5); paint(sc, m, band(v, style.ramp("#f9a6d0")), style.ramp("#f9a6d0")[3])
        if not level: sc.rgb[box(CX - 12, CX + 12, BY - 18, BY - 17)] = hx(CHOC[2])
    return fn

def post(sc):
    cane(sc, CX, BY, 70, False); m = box(CX - 18, CX + 18, BY - 84, BY - 62); shape(sc, m, 0.8 - (yy - BY + 84) / 22, GLASS)
    r = np.hypot(xx - CX, (yy - BY + 74) * 1.05); sh = (r <= 8) & (r >= 4.4) & ~((yy > BY - 73) & (np.abs(xx - CX) < 4)); paint(sc, sh, band(0.6 - (xx - CX) / 10, BRASS), BRASS[3])
    for s in (-1, 1): k, v = disc(CX + s * 18, BY - 86, 4, 4); paint(sc, k, band(v, S.LOLLY_R), S.LOLLY_R[3])
    ft, v = disc(CX, BY - 1, 9, 3); paint(sc, ft, band(v, COOKIE), COOKIE[3])

def tote(sc):
    RC.ODDS = [("#FFE58A", o) for _, o in RC.ODDS]; RC.tote(sc, CX, BY)

def gate(sc):
    cane(sc, CX, BY, 62, False)
    b = box(CX - 34, CX + 34, BY - 84, BY - 60); shape(sc, b, 0.9 - (yy - BY + 84) / 26, PINK); sc.rgb[b & ((yy < BY - 81) | (yy > BY - 63))] = hx(BRASS[1])
    for k in range(-5, 6): sc.rgb[BY - 83, CX + k * 6] = hx(BULB[0]); sc.rgb[BY - 62, CX + k * 6] = hx(BULB[0])
    for k, r in enumerate((S.LOLLY_R, S.TOFFEE, S.GUM)): m, v = disc(CX - 21 + 21 * k, BY - 72, 7, 7); paint(sc, m, band(v, r), r[3]); spec_(sc, CX - 24 + 21 * k, BY - 76, 2)

# the race office (R1): gingerbread ticket house in racing silks; the approved goblin, cut at the waist, is the clerk
SILK_A = ["#9A78D8", "#6E4FB4", "#4C3488", "#2C1C56"]
SILK_B = ["#FFF0B8", "#FFD769", "#DCA83A", "#8A6420"]
DARK = ["#3B2440", "#2A1830"]

def clerk():
    """Left half of the approved goblin (goggles), facing south, mirrored: no staff in the way."""
    import re, io, base64, json
    t = open(os.path.join(HERE, "../../src/atlas.js")).read()
    f = json.loads(re.search(r"FRAMES = Object.freeze\((\{.*?\})\);", t).group(1))["goblin3"]
    im = Image.open(io.BytesIO(base64.b64decode(re.search(r"ATLAS_PNG = 'data:image/png;base64,([^']+)", t).group(1)))).convert("RGBA")
    a = np.array(im)[f["y"]:f["y"] + 64, f["x"] + 128:f["x"] + 192]
    out = a.copy(); out[:, 32:] = a[:, 31::-1][:, :32]
    return out

def office(sc):
    w, wh, rh = 146, 64, 44
    x0, x1 = CX - w // 2, CX + w // 2
    m = box(x0, x1, BY - wh, BY)
    sc.rgb[m] = np.where((xx < x0 + 7)[..., None], hx(GINGER[0]), np.where((xx > x1 - 8)[..., None], hx(GINGER[2]), hx(GINGER[1])))[m]
    sc.rgb[m & ((xx - x0) % 18 < 1)] = hx(GINGER[2]); sc.rgb[m & (yy > BY - 8)] = hx(COOKIE[2]); sc.rgb[m & (yy == BY - 8)] = hx(COOKIE[0])
    # the roof: jockey's silks, purple and gold diamonds, icing on the eave
    top, eave = BY - wh - rh, BY - wh
    half = 52 + (yy - top) * (28 / rh)
    roof = (yy >= top) & (yy <= eave) & (np.abs(xx - CX) <= half)
    dia = (((xx - CX) / 9 + (yy - top) / 11) // 1 + ((xx - CX) / 9 - (yy - top) / 11) // 1) % 2 == 0
    lit = np.where(np.abs(xx - CX) > half - 7, np.where(xx < CX, 0.8, -0.2), np.where(yy > eave - 6, -0.2, 0.3))
    sc.rgb[roof] = np.where(dia[..., None], band(lit, SILK_A), band(lit, SILK_B))[roof]
    ridge = box(CX - 55, CX + 55, top - 3, top + 1); shape(sc, ridge, 0.7 - (xx - CX) / 90, ICING)
    drip = box(x0 - 9, x1 + 9, eave - 3, eave + 2) | (box(x0 - 7, x1 + 7, eave, eave + 12) & (np.abs((xx - x0) % 13 - 6) < 3) & (yy < eave + 4 + 6 * ((((xx - x0) // 13) % 3) / 2)))
    sc.rgb[drip] = hx(ICING[1]); sc.rgb[drip & ~np.roll(drip, -1, 0)] = hx(ICING[2])
    allm = m | roof | ridge | drip
    # two pennants
    for s in (-1, 1):
        px = CX + s * 48
        pole = box(px - 1, px, top - 30, top - 3); shape(sc, pole, 0.6 - (xx - px), BRASS)
        fl = (xx >= px + 1) & (xx <= px + 17) & (np.abs(yy - (top - 24)) <= 6 - (xx - px) * 0.35); paint(sc, fl, band(0.7 - (yy - top + 30) / 12, CANE_R if s < 0 else S.GUM), CANE_R[3] if s < 0 else S.GUM[3])
        allm |= pole | fl
    # the crest: a gold horseshoe hung so the luck runs out, on a pink round with bulbs
    cy = top - 3
    rd, v = disc(CX, cy, 24, 24); paint(sc, rd, band(v, PINK), PINK[3])
    inn, iv = disc(CX, cy, 18, 18); sc.rgb[inn] = hx(ICING[1])
    for a in np.linspace(0, 2 * math.pi, 14, endpoint=False):
        bx, by_ = int(CX + 21 * math.cos(a)), int(cy + 21 * math.sin(a)); sc.rgb[by_:by_ + 2, bx:bx + 2] = hx(BULB[0])
    r = np.hypot(xx - CX, (yy - cy - 1) * 1.05); shoe = (r <= 13.5) & (r >= 7.5) & ~((yy > cy + 3) & (np.abs(xx - CX) < 7))
    paint(sc, shoe, band(0.6 - (xx - CX) / 14, BRASS), BRASS[3])
    for a in (200, 235, 270, 305, 340):
        sc.rgb[int(cy + 1 + 10.3 * math.sin(math.radians(a))), int(CX + 10.5 * math.cos(math.radians(a)))] = hx(BRASS[3])
    allm |= rd
    # the door, standing open on the dark, with a lolly handle
    dx = CX - 42
    fr = box(dx - 19, dx + 19, BY - 47, BY) & ~((yy < BY - 33) & (np.hypot(xx - dx, (yy - (BY - 33)) * 1.15) > 19)); paint(sc, fr, band(0.6 - (xx - dx) / 30, ICING), ICING[3])
    dr = fr & (np.abs(xx - dx) <= 14) & (yy > BY - 43); sc.rgb[dr] = hx(DARK[0]); sc.rgb[dr & (yy < BY - 26)] = hx(DARK[1])
    mat = dr & (yy > BY - 7) & (np.abs(xx - dx) <= 11 + (yy - BY)); sc.rgb[mat] = hx(CANE_R[1])
    lf = dr & (xx < dx - 5); sc.rgb[lf] = hx(PINK[1]); sc.rgb[lf & (xx < dx - 12)] = hx(PINK[0]); sc.rgb[lf & (xx >= dx - 6)] = hx(PINK[2])
    heart(sc, dx - 10, BY - 30, 1); sc.rgb[BY - 18:BY - 15, dx - 8:dx - 6] = hx(BRASS[0])
    # the betting window: the clerk behind a sill, an awning over him, odds and a full jar beside him
    wx, w0, w1, y0, y1 = CX + 24, CX - 10, CX + 58, BY - 50, BY - 20
    f2 = box(w0 - 4, w1 + 4, y0 - 3, y1 + 2); paint(sc, f2, band(0.7 - (xx - w0) / 70, PINK), PINK[3])
    sc.rgb[box(w0, w1, y0, y1)] = hx(DARK[0]); sc.rgb[box(w0, w1, y0, y0 + 8)] = hx(DARK[1])
    # pigeonholes with paid-out tickets at the back
    for k in range(5):
        for j in range(2):
            q = box(w0 + 3 + k * 5, w0 + 5 + k * 5, y0 + 13 + j * 8, y0 + 17 + j * 8)
            if k < 3: sc.rgb[q] = hx([ICING[2], S.TOFFEE[1], CANE_W[2]][(k + j) % 3])
    g = clerk(); gy, gx = y1 - 35, wx - 32
    h = y1 - gy + 1; a = g[:h, :, 3] > 0
    reg = sc.rgb[gy:gy + h, gx:gx + 64]; keep = a & (np.arange(h)[:, None] + gy >= y0)
    reg[keep] = g[:h, :, :3][keep]
    jr, jv = disc(w1 - 9, y1 - 8, 6, 8); paint(sc, jr, band(jv, GLASS), GLASS[3], gummy=GLASS[0])
    for k in range(6): sc.rgb[y1 - 5 + (k % 3) * 2, w1 - 13 + k * 2 - (k % 2)] = hx(S.SPRINKLES[k % 4]); sc.rgb[y1 - 6 + (k % 3) * 2, w1 - 12 + k * 2 - (k % 2)] = hx(S.SPRINKLES[(k + 1) % 4])
    sc.rgb[y1 - 17:y1 - 15, w1 - 13:w1 - 4] = hx(BRASS[1])
    sill = box(w0 - 8, w1 + 8, y1 - 1, y1 + 5); paint(sc, sill, band(0.8 - (yy - y1) / 6, COOKIE), COOKIE[3])
    bl, bv = disc(w0 + 6, y1 - 3, 4, 3.4); paint(sc, bl & (yy <= y1 - 2), band(bv, BRASS), BRASS[3])
    for k, c in enumerate(("#FFFFFF", "#FFD769", "#FFA6CC")):
        q = box(w0 + 16 + k * 2, w0 + 22 + k * 2, y1 - 2 + k, y1 - 1 + k); sc.rgb[q] = hx(c)
    # a paying slot under the sill
    sl = box(wx - 13, wx + 13, y1 + 8, y1 + 14); shape(sc, sl, 0.4, BRASS); sc.rgb[box(wx - 9, wx + 9, y1 + 10, y1 + 11)] = hx(DARK[1]); sc.rgb[box(wx - 5, wx + 2, y1 + 11, y1 + 15)] = hx(ICING[0])
    aw = box(w0 - 10, w1 + 10, y0 - 12, y0 - 2); v = 0.9 - (yy - y0 + 12) / 13
    sc_ = aw | ((yy > y0 - 2) & (yy <= y0 + 3) & (xx >= w0 - 10) & (xx <= w1 + 10) & (np.hypot((xx - w0 + 10) % 11 - 5.5, (yy - y0 + 2) * 1.2) < 5.6))
    st = (((xx - w0 + 10) // 11) % 2 == 0)[..., None]
    paint(sc, sc_, np.where(st, band(v, SILK_A), band(v, SILK_B)), SILK_A[3])
    # cane posts at the corners
    for px in (x0 + 2, x1 - 2): cane(sc, px, BY, wh - 4, False)
    sc.rgb[grow(allm) & ~allm] = hx(GINGER[3])

def railpost(sc): cane(sc, CX, BY, 14)

# ---- small things ----
def bang(sc):
    m = box(CX - 2, CX + 2, BY - 18, BY - 7) | box(CX - 2, CX + 2, BY - 4, BY); paint(sc, m, np.where((xx < CX)[..., None], hx("#FFF6A0"), hx("#FFD23A")), "#6A4A14")
def cork(sc):
    m = box(CX - 4, CX + 4, BY - 8, BY) & ((yy < BY - 3) | (np.abs(xx - CX) < 3)); shape(sc, m, 0.6 - (xx - CX) / 6, BRASS)
def net(sc):
    m, v = disc(CX, BY - 9, 10, 9); ln = m & ((((xx + yy) % 5) < 1) | (((xx - yy) % 5) < 1) | (np.hypot((xx - CX) / 10, (yy - BY + 9) / 9) > 0.82)); paint(sc, ln, hx("#FFFFFF"), "#8A7462")
def netted(sc):
    m, v = disc(CX, BY - 22, 30, 22); ln = m & ((((xx + yy) % 9) < 1) | (((xx - yy) % 9) < 1) | (np.hypot((xx - CX) / 30, (yy - BY + 22) / 22) > 0.94)); paint(sc, ln, hx("#FFFFFF"), "#B9A48E")
    for k in range(7): b, bv = disc(CX - 27 + k * 9, BY - 6 + abs(k - 3) * -3, 2, 2); paint(sc, b, band(bv, TIN), TIN[3])
def clamp(open_):
    def fn(sc):
        p, v = disc(CX, BY - 3, 13, 4); paint(sc, p, band(v, TIN), TIN[3])
        rx, ry, cy = (14, 8, BY - 8) if open_ else (6, 9, BY - 10)
        for s in (-1, 1):
            m = np.zeros((H, W), bool); st = np.zeros((H, W), bool)
            for k in range(40):
                a = math.radians(-75 + 150 * k / 39); d = np.hypot(xx - (CX + s * rx * math.cos(a)), yy - (cy + ry * math.sin(a))) <= 2.1
                m |= d; st |= d & ((k // 5) % 2 == 0)
            paint(sc, m, np.where(st[..., None], hx(CANE_R[1]), hx(CANE_W[0])), CANE_R[3])
        if open_: g, gv = disc(CX, BY - 7, 4, 3.6); paint(sc, g, band(gv, S.GUM), S.GUM[3]); sc.rgb[BY - 9, CX - 1] = hx("#FFFFFF")
    return fn
def bait(sc):
    b, v = disc(CX, BY - 4, 10, 4.5); paint(sc, b, band(v, COOKIE), COOKIE[3])
    for k, c in enumerate(S.ORGANS): m, v = disc(CX - 6 + k * 3, BY - 8 - (k % 2) * 3, 3, 2.8); paint(sc, m, band(v, style.ramp(c)), style.ramp(c)[3])
def crumb(sc): m, v = disc(CX, BY - 3, 3.4, 3); paint(sc, m, band(v, style.ramp("#f2c94c")), style.ramp("#f2c94c")[3])
def piece_(sc):
    m, v = disc(CX, BY - 5, 6, 5); m |= disc(CX + 3, BY - 8, 4, 4)[0]; paint(sc, m, band(v, KEY), KEY[3]); spec_(sc, CX - 3, BY - 8, 2)
def dot(sc): m, v = disc(CX, BY - 2, 3, 2.4); sc.rgb[m] = hx(KEY[1])
def hungry(sc):
    m = box(CX - 8, CX + 8, BY - 8, BY) & (np.abs(xx - CX) <= 9 - (yy - BY + 8) * 0.4); paint(sc, m, band(0.6 - (xx - CX) / 10, KEY), KEY[3]); sc.rgb[box(CX - 6, CX + 6, BY - 8, BY - 7)] = hx("#2A1F2E")
    for k in (-4, 0, 4): sc.rgb[BY - 14:BY - 10, CX + k] = hx(KEY[3])
def gas(k):
    def fn(sc):
        cx, cy = CX, BY - 20
        if k == 0: m = (yy <= cy + 13) & (yy >= cy - 15) & (np.abs(xx - cx) <= (yy - cy + 15) * 0.62)
        elif k == 1: m = np.hypot(xx - cx, yy - cy) <= 15
        else: m = box(cx - 13, cx + 13, cy - 13, cy + 13)
        paint(sc, m, band(0.5 - (xx - cx + yy - cy) / 26, KEY), KEY[3])
        for s in (-1, 0, 1): w = (np.abs(xx - cx - s * 6 - 2 * np.sin((yy - cy) * 0.6)) < 1) & (np.abs(yy - cy - 2) < 7); sc.rgb[w & m] = hx("#FFFFFF")
    return fn
def cloud(sc):
    ms = np.zeros((H, W), bool); V = np.full((H, W), -9.0)
    for dx, dy, r in ((-18, -14, 14), (16, -13, 15), (0, -24, 18), (-6, -9, 12), (22, -24, 9), (-24, -24, 8)):
        m, v = disc(CX + dx, BY + dy, r, r * 0.9); V = np.where(m & ~ms | (m & (v > V)), v, V); ms |= m
    paint(sc, ms, band(V, KEY), KEY[3])
    for x, y in ((-12, -20), (8, -26), (14, -10)): r = np.hypot(xx - CX - x, yy - BY - y); sc.rgb[(np.abs(r - 4) < 0.8) & (xx > CX + x - 2)] = hx(KEY[2])
def crystal(k):
    def fn(sc):
        for dx, h, r, lean in (((-8, 26, 5, -5), (0, 40, 6, 0), (8, 22, 5, 5)), ((-6, 34, 6, -3), (6, 28, 6, 4)), ((-9, 20, 5, -6), (9, 34, 6, 3), (0, 26, 6, -1)))[k]:
            c = CX + dx + lean * (BY - yy) / h
            m = (yy <= BY) & (yy >= BY - h) & (np.abs(xx - c) <= np.minimum(r, (yy - BY + h) * 0.7)); shape(sc, m, np.where(xx < c - 1, 0.9, np.where(xx < c + 2, 0.3, -0.3)), CRYSTAL)
    return fn
def crater(sc):
    cy = BY - 64; r = np.hypot(xx - CX, yy - cy) + 2.5 * np.sin(np.arctan2(yy - cy, xx - CX) * 9)
    m = r <= 60; sc.rgb[m] = hx(S.CHOC[1]); sc.rgb[r <= 54] = hx("#3A2016"); sc.rgb[r <= 42] = hx("#24120A"); sc.rgb[m & (r > 55) & (yy < cy)] = hx(S.CHOC[0])

def icon_fuel(sc):
    m = box(CX - 7, CX + 7, BY - 15, BY); paint(sc, m, np.array([hx(c) for c in S.FUEL])[np.clip(((yy - BY + 15) // 2.7).astype(int), 0, 5)], BRASS[3])
    c = box(CX - 8, CX + 8, BY - 18, BY - 15) | box(CX - 8, CX + 8, BY - 1, BY + 1); shape(sc, c, 0.6, BRASS); sc.rgb[box(CX - 5, CX - 4, BY - 13, BY - 5)] = hx("#FFFFFF")
def icon_steak(sc):
    m = disc(CX - 1, BY - 8, 10, 8)[0] | disc(CX + 5, BY - 6, 6, 6)[0]; v = disc(CX, BY - 8, 13, 10)[1]; paint(sc, m, band(v, PINK), PINK[3])
    sc.rgb[disc(CX - 3, BY - 9, 4.2, 3.4)[0]] = hx(ICING[0]); sc.rgb[disc(CX - 3, BY - 9, 1.8, 1.5)[0]] = hx(PINK[1])
    for x, y in ((5, -11), (7, -5), (1, -4)): sc.rgb[BY + y, CX + x] = hx("#FFFFFF")
def icon_shard(sc):
    for dx, h, r in ((-4, 12, 4), (3, 18, 5)):
        c = CX + dx + (BY - yy) * 0.15; m = (yy <= BY) & (yy >= BY - h) & (np.abs(xx - c) <= np.minimum(r, (yy - BY + h) * 0.45)); shape(sc, m, np.where(xx < c - 1, 0.9, np.where(xx < c + 2, 0.3, -0.3)), ["#FFFFFF", "#ECE4EE", "#C2B4CA", "#5E3463"])
        sc.rgb[m & ((xx.astype(int) + 2 * yy.astype(int)) % 7 == 0)] = hx("#E2B850")
def icon_heart(sc):
    m = disc(CX - 4, BY - 9, 5, 4.6)[0] | disc(CX + 4, BY - 9, 5, 4.6)[0] | ((yy >= BY - 9) & (yy <= BY) & (np.abs(xx - CX) <= (BY - yy) * 0.98)); paint(sc, m, band(0.5 - (xx - CX + yy - BY + 8) / 14, ["#FFA6CC", "#F0659C", "#BE3F74", "#6A1E40"]), "#6A1E40"); spec_(sc, CX - 6, BY - 11, 2)
def icon_swap(sc):
    for s in (-1, 1):
        y = BY - 8 + s * 4; m = box(CX - 7, CX + 7, y - 1, y + 1) | ((np.abs(yy - y) <= 4 - np.abs(xx - (CX + s * 5)) * 1.0) & (xx * s >= (CX + s * 5) * s)); paint(sc, m, hx(ICING[0]), "#432349")
def icon_hook(sc):
    r = np.hypot(xx - CX, yy - BY + 7); m = ((np.abs(r - 6) < 1.8) & ((yy > BY - 8) | (xx < CX))) | box(CX - 1, CX + 1, BY - 20, BY - 12); paint(sc, m, band(0.5 - (xx - CX) / 10, BRASS), BRASS[3])
def icon_star(sc):
    a = np.arctan2(yy - BY + 10, xx - CX); r = np.hypot(xx - CX, yy - BY + 10); m = r <= 6 + 4 * np.cos(a * 5 + math.pi / 2 + 3.14); paint(sc, m, band(0.6 - (xx - CX + yy - BY + 10) / 14, S.TOFFEE), S.TOFFEE[3])
def icon_puff(sc):
    for dx, dy, r in ((-5, -7, 6), (5, -6, 5), (0, -12, 6)): m, v = disc(CX + dx, BY + dy, r, r); paint(sc, m, band(v, style.ramp("#8FD65A")), style.ramp("#8FD65A")[3])

PIECES = {"fuel": icon_fuel, "steak": icon_steak, "shard": icon_shard, "heart": icon_heart, "swap": icon_swap, "hook": icon_hook, "star": icon_star, "puff": icon_puff, "barn": barn, "fenceBack": fence_back, "fenceFront": fence_front, "harvester": harvester, "beltBack": belt_back, "beltFront": belt_front, "counter": counter, "kettle": kettle, "shed": shed, "workshop": workshop,
          "den": den, "hut": hut, "lectern": lectern, "board": board, "bin0": bin_(0), "bin1": bin_(1), "bin2": bin_(2), "post": post, "tote": tote, "gate": gate, "office": office, "railpost": railpost, "bang": bang, "cork": cork, "net": net, "netted": netted,
          "clampOpen": clamp(True), "clampShut": clamp(False), "bait": bait, "crumb": crumb, "piece": piece_, "dot": dot, "hungry": hungry, "gas0": gas(0), "gas1": gas(1), "gas2": gas(2), "cloud": cloud,
          "crystal0": crystal(0), "crystal1": crystal(1), "crystal2": crystal(2), "crater": crater}
# anchors that are not the bottom middle: (x, y) on the drawing sheet
ANCHOR = {"fenceBack": (CX, 110), "beltBack": (120, BY - 10), "beltFront": (120, BY - 10), "crater": (CX, BY - 64)}

def cart_dirs():
    pu = style.load("cart", "felt-plush-chibi/plush_unicorn.py"); E, C = pu.E, pu.C
    pu.FRAME, pu.GROUND_ROW = 48, 40
    pu.RAMPS = {"wood": GINGER, "cane": CANE_R, "white": CANE_W, "hub": BRASS}; pu.MATS = list(pu.RAMPS)
    P = []
    for z in (-6, -2, 2, 6): P.append(C((-9, 8, z), (9, 8, z), 2.2, 2.2, "wood"))
    for s in (-1, 1): P += [C((-9.5, 12.5, 7.5 * s), (9.5, 12.5, 7.5 * s), 1.5, 1.5, "cane"), C((-9.5, 8, 7.5 * s), (-9.5, 13, 7.5 * s), 1.4, 1.4, "white"), C((9.5, 8, 7.5 * s), (9.5, 13, 7.5 * s), 1.4, 1.4, "white")]
    for s in (-1, 1):
        for x in (-6, 6): P += [E((x, 4.6, 9.6 * s), (4.6, 4.6, 1.2), "white"), E((x, 4.6, 10.4 * s), (1.6, 1.6, 0.9), "hub")]
    P += [C((-9.5, 12.5, -7.5), (-9.5, 12.5, 7.5), 1.4, 1.4, "cane"), C((9, 7, 0), (17, 9, 0), 1.2, 1.0, "wood")]
    pu.PARTS = P; pu.add_details = lambda img, R, vg, D: img; pu.stitch_pass = lambda img, m, o: (img, (np.zeros(img.shape[:2], bool),) * 2)
    got = {}
    for k in range(8): d = pu.render_dir(k * 45.0); got[d["label"]] = d["img"]
    return [got[n] for n in pu.DIR_NAMES]

def all_pieces():
    out = {}
    for n, fn in PIECES.items():
        img, ax, ay = piece(fn)
        if n in ANCHOR:
            g_ax, g_ay = CX - ax, BY + 1 - ay
            ax, ay = ANCHOR[n][0] - g_ax, ANCHOR[n][1] - g_ay
        out[n] = (img, int(ax), int(ay))
    return out

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "out"
    os.makedirs(out, exist_ok=True)
    P = all_pieces(); Z = 2
    sh = Image.new("RGBA", (1400, 1500), (240, 222, 180, 255)); x = y = 10; rowh = 0
    items = list(P.items()) + [("cart", (np.concatenate(cart_dirs()[:4], 1), 0, 0))]
    for n, (im, ax, ay) in items:
        i = Image.fromarray(im); i = i.resize((i.width * Z, i.height * Z), 0)
        if x + i.width > 1390: x, y, rowh = 10, y + rowh + 12, 0
        sh.alpha_composite(i, (x, y)); x += i.width + 14; rowh = max(rowh, i.height)
    sh.crop((0, 0, 1400, min(1500, y + rowh + 10))).save(f"{out}/yard_2x.png")
    print(len(P), "pieces", {n: im.shape[:2][::-1] for n, (im, _, _) in P.items()})
