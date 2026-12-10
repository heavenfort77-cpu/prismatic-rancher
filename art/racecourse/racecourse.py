"""Prismatic Rancher: the racecourse (track, cane rails, start gate, tote board), SUNNY mood, with the horsemen riders and the
goblin bookmaker on it. Built with the approved ranch scene's own drawing code (scenes_round2.py). Original art.
Run after grim_cast.py: python3 -I racecourse.py out
"""
import sys, os, importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("style", os.path.join(HERE, "../style.py"))
style = importlib.util.module_from_spec(spec); spec.loader.exec_module(style)
S = style.load("scn", "scenes/scenes_round2.py")

# ---------------- CONFIG ----------------
W, H = 400, 250
# the running surface: biscuit crumb, harrowed in rows; icing kerb
DIRT = ["#E3BC84", "#D8AE74", "#C99C62"]
KERB = ["#FFFFFF", "#F6E6EE", "#D9BCCB"]
TRACK_TOP, TRACK_BOTTOM = 118, 206
BULBS = ["#FFE58A", "#FFFFFF"]
BOARD = ["#5E3463", "#432349"]
ODDS = [("#D95B5B", "2"), ("#E8C64A", "4"), ("#5B8FD9", "6"), ("#F29BC1", "7"), ("#6DBE6A", "13")]
FONT = {"0": "757", "1": "262", "2": "717", "3": "737", "4": "571", "6": "477", "7": "711"}
DIGIT = {"1": ["010", "110", "010", "010", "111"], "2": ["111", "001", "111", "100", "111"], "3": ["111", "001", "111", "001", "111"], "4": ["101", "101", "111", "001", "001"], "6": ["100", "100", "111", "101", "111"], "7": ["111", "001", "010", "010", "010"]}
# ---------------- end CONFIG ----------------
S.W, S.H = W, H
S.yy, S.xx = np.mgrid[0:H, 0:W].astype(float)
S.rng = np.random.default_rng(S.SEED)
xx, yy, hx, band, paint, disc = S.xx, S.yy, S.hx, S.band, S.paint, S.disc

def ground():
    img = S.meadow_ground()
    m = (yy >= TRACK_TOP) & (yy <= TRACK_BOTTOM)
    wob = yy + 1.4 * np.sin(xx * 0.05)
    row = ((wob // 5) % 2 == 0)[..., None]
    img[m] = np.where(row, hx(DIRT[0]), hx(DIRT[1]))[m]
    r = np.random.default_rng(4)
    for _ in range(150):
        x, y = r.integers(2, W - 4), r.integers(TRACK_TOP + 3, TRACK_BOTTOM - 3)
        img[y, x:x + 2] = hx(DIRT[2])
    # hoof prints with a speck of spilled rainbow
    for k in range(34):
        x, y = r.integers(6, W - 8), r.integers(TRACK_TOP + 8, TRACK_BOTTOM - 8)
        img[y:y + 2, x:x + 3] = hx(DIRT[2])
        if k % 5 == 0: img[y, x + 4] = hx(S.SPRINKLES[k % 4])
    for y0, up in ((TRACK_TOP - 3, 1), (TRACK_BOTTOM + 1, -1)):
        for d, c in enumerate(KERB): img[y0 + d] = hx(c)
    # the chocolate-and-icing start line
    c = (((xx // 4) + (yy // 4)) % 2 == 0)[..., None]
    sl = m & (xx >= 246) & (xx < 258)
    img[sl] = np.where(c, hx("#FFFFFF"), hx(S.CHOC[1]))[sl]
    return img

def rails(sc, y):
    for px in range(8, W, 28): S.cane_post(sc, px, y, 12)
    def bar(sc):
        m = (yy >= y - 10) & (yy <= y - 8)
        st = (((xx + yy) // 4) % 2 == 0)[..., None]
        v = 0.9 - (yy - y + 10) * 0.45
        paint(sc, m, np.where(st, band(v, S.CANE_R), band(v, S.CANE_W)), S.CANE_R[3])
    sc.add(y + 0.1, bar)

def gate(sc):
    bx, top = 252, 46
    for y in (TRACK_TOP - 6, TRACK_BOTTOM + 7):
        def post(sc, y=y, h=72 if y < 150 else 150):
            p = (np.abs(xx - bx) <= 3) & (yy <= y) & (yy >= top + 8) if y < 150 else (np.abs(xx - bx) <= 3) & (yy <= y) & (yy >= y - 22)
            st = (((xx + yy) // 4) % 2 == 0)[..., None]
            v = 1 - (xx - bx + 3) / 4.2
            paint(sc, p, np.where(st, band(v, S.CANE_R), band(v, S.CANE_W)), S.CANE_R[3])
        sc.shadow(bx + 5, y, 8, 2.5)
        sc.add(y, post)
    def top_(sc):
        # banner with the three start lamps, held by the far post, over the line
        b = (yy >= top - 12) & (yy <= top + 10) & (np.abs(xx - bx) <= 38) & ~((np.abs(xx - bx) > 35) & ((yy < top - 9) | (yy > top + 7)))
        rim = b & ((yy < top - 9) | (yy > top + 7) | (np.abs(xx - bx) > 35))
        v = 0.9 - (yy - top + 12) / 26
        paint(sc, b, band(v, S.MACHINE), S.MACHINE[3])
        sc.rgb[rim & b] = hx(S.BRASS[1])
        for k in range(-5, 6):
            for yb in (top - 11, top + 9):
                sc.rgb[yb, bx + k * 6] = hx(BULBS[0])
        for k, ramp in enumerate((S.LOLLY_R, S.TOFFEE, S.GUM)):
            m, vv = disc(bx - 22 + 22 * k, top - 1, 7, 7)
            paint(sc, m, band(vv, ramp), ramp[3]); S.spec(sc, bx - 25 + 22 * k, top - 5, 2)
    sc.add(TRACK_TOP - 5.5, top_)

def tote(sc, cx, by):
    sc.shadow(cx + 6, by + 1, 52, 5)
    def draw(sc):
        for lx in (-36, 36):
            leg = (np.abs(xx - cx - lx) <= 2) & (yy <= by) & (yy >= by - 20)
            st = (((xx + yy) // 3) % 2 == 0)[..., None]
            paint(sc, leg, np.where(st, hx(S.CANE_R[1]), hx(S.CANE_W[1])), S.CANE_R[3])
        x0, x1, y0, y1 = cx - 46, cx + 46, by - 86, by - 16
        fr = (xx >= x0) & (xx <= x1) & (yy >= y0) & (yy <= y1)
        fr |= ((xx - cx) / 30) ** 2 + ((yy - y0) / 16) ** 2 <= 1
        paint(sc, fr, band(0.9 - (yy - y0 + 16) / 90, S.MACHINE), S.MACHINE[3])
        inn = (xx >= x0 + 6) & (xx <= x1 - 6) & (yy >= y0 + 8) & (yy <= y1 - 6)
        sc.rgb[inn] = np.where((((yy - y0 - 8) // 11) % 2 == 0)[..., None], hx(BOARD[0]), hx(BOARD[1]))[inn]
        edge = inn & ((xx < x0 + 8) | (xx > x1 - 8) | (yy < y0 + 10) | (yy > y1 - 8))
        sc.rgb[edge] = hx(S.BRASS[1])
        for k in range(11):
            for yb in (y0 + 4, y1 - 3):
                x = x0 + 6 + k * 8; sc.rgb[yb:yb + 2, x:x + 2] = hx(BULBS[k % 2])
        for k in range(1, 8):
            for xb in (x0 + 2, x1 - 4):
                y = y0 + 4 + k * 8; sc.rgb[y:y + 2, xb:xb + 2] = hx(BULBS[k % 2])
        # crest: a gold horseshoe hung upside down, so the luck runs out
        r = np.hypot((xx - cx), (yy - (y0 - 4)) * 1.1)
        shoe = (r <= 9) & (r >= 5) & ~((yy > y0 - 2) & (np.abs(xx - cx) < 5))
        paint(sc, shoe, band(0.6 - (xx - cx) / 12, S.BRASS), S.BRASS[3])
        for i, (col, od) in enumerate(ODDS):
            y = int(y0 + 13 + i * 10)
            f = [style.ramp(col)[0], col]
            # a runner's head in its colour, the pink stake hearts, the odds
            sc.rgb[y:y + 6, x0 + 13:x0 + 19] = hx(f[1]); sc.rgb[y + 2:y + 6, x0 + 18:x0 + 22] = hx("#FBE6D8"); sc.rgb[y - 2:y, x0 + 17] = hx(BULBS[0]); sc.rgb[y, x0 + 13:x0 + 17] = hx(f[0]); sc.rgb[y + 2, x0 + 16] = hx("#2A1F2E")
            n = [44, 30, 22, 16, 9][i]
            sc.rgb[y + 1:y + 5, x0 + 27:x0 + 27 + n] = hx(col); sc.rgb[y + 1, x0 + 27:x0 + 27 + n] = hx(f[0])
            xd = x1 - 11 - 4 * len(od)
            for ch in od:
                for dy, r_ in enumerate(DIGIT[ch]):
                    for dx, b in enumerate(r_):
                        if b == "1": sc.rgb[y + dy, xd + dx] = hx(BULBS[0])
                xd += 4
    sc.add(by, draw)

def spr(path, frame=None):
    return np.array(Image.open(os.path.join(HERE, "..", path)).convert("RGBA"))

def place(sc, img, fx, fy, ground_row, rx, ry):
    h, w = img.shape[:2]
    sc.shadow(fx + 2, fy + 1, rx, ry)
    def draw(sc):
        ys, xs = np.where(img[..., 3] > 0)
        ty, tx = ys + fy - ground_row, xs + fx - w // 2
        ok = (ty >= 0) & (ty < H) & (tx >= 0) & (tx < W)
        sc.rgb[ty[ok], tx[ok]] = img[ys[ok], xs[ok], :3]
    sc.add(fy, draw)

def puffs(sc, x, y, n=3):
    def draw(sc):
        for k in range(n):
            m, v = disc(x - k * 8, y - 2 - (k % 2) * 3, 4.5 - k, 3.4 - k * 0.7)
            sc.rgb[m] = band(v, ["#FFF6E2", "#F2DDB4", "#DDBF8C", "#C99C62"])[m]
    sc.add(y - 0.5, draw)

def main(out):
    os.makedirs(out, exist_ok=True)
    g = ground(); sc = S.Scene(g)
    S.lollipop_tree(sc, 24, 86, 13); S.gumdrop(sc, 46, 96, 8); S.lollipop_tree(sc, 372, 92, 15); S.gumdrop(sc, 348, 98, 7, S.MACHINE); S.gumdrop(sc, 292, 98, 8)
    tote(sc, 122, 108)
    rails(sc, TRACK_TOP - 4); rails(sc, TRACK_BOTTOM + 6); gate(sc)
    place(sc, spr("grim/out/goblin4_SE_1x.png"), 190, 108, 55, 10, 3)
    place(sc, spr("grim/out/rancher_SE_1x.png"), 56, 108, 55, 8, 2.5)
    place(sc, spr("grim/out/orc_SE_1x.png"), 318, 108, 55, 8, 2.5)
    for k, (n, x, y) in enumerate((("death", 232, 156), ("war", 344, 160), ("pestilence", 60, 164), ("famine", 148, 178), ("headless", 292, 196))):
        place(sc, spr(f"grim/out/racer_{n}_E_1x.png"), x, y, 82, 16, 4); puffs(sc, x - 26, y)
    img = sc.render()
    Image.fromarray(img).save(f"{out}/racecourse_1x.png")
    Image.fromarray(img).resize((W * 3, H * 3), Image.NEAREST).save(f"{out}/racecourse_3x.png")
    b = S.busyness(g); n = len(np.unique(img.reshape(-1, 3), axis=0))
    print("PASS" if b <= 10 else "FAIL", "ground busyness", round(b, 1), "<= 10")
    style.check("racecourse", np.dstack([img, np.full((H, W), 255, np.uint8)]), "sunny")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "out")
