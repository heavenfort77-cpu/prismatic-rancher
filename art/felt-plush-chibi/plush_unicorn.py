"""Prismatic Poacher: plush unicorn sample (cocolito method 2: small 3D parts model rendered at sprite size).
Original art. Outputs colour sprite (baked bands), normal map, material map, lighting comparison, passes strip, checks.
Run: python3 -I plush_unicorn.py OUTDIR
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw

# ---------------- CONFIG ----------------
# frame size in pixels (owner's standard rung)
FRAME = 64
# supersample per axis before 4x4 block conversion
SS = 4
# view yaw in degrees (3/4 front-left view for a straight-down camera with 3/4-drawn art)
YAW = 35.0
# view pitch in degrees (looking down at the figure); owner decision 2026-12-07: 10 so figures read upright on the top-down ground (was 28)
PITCH = 10.0
# row where the ground point (world origin) lands in the frame
GROUND_ROW = 55
# baked light direction in view space (x right, y up, z into screen); light from upper-left-front
LIGHT_BAKED = (-0.55, 0.65, -0.52)
# band thresholds on N.L for hi / base / shadow (below last = deep)
BANDS = (0.70, 0.12, -0.32)
# model scale (1.0 = parts list units are pixels); fits the tallest view in the frame
MODEL_SCALE = 1.0
# block is opaque when at least this many of SS*SS samples hit
OPAQUE_MIN = 9
# colour cap and orphan limit for the gate (from the chibi-3d-to-pixel gate)
GATE_COLOURS = 32
GATE_ORPHANS = 0.18
# demo point lights in view space (u, v, w); w negative = toward camera / above the scene
LIGHT_LEFT = (-30.0, 20.0, -18.0)
LIGHT_RIGHT = (30.0, 6.0, -14.0)
# ambient offset added to N.L in the point-light demo
AMBIENT = 0.10
# display scale for sheets (whole numbers only)
SHOW = 4

# palette ramps: hi, base, shadow, deep. Felt from the Etsy reference (measured), yarn shares the felt deep tone
RAMPS = {
    "felt":    ["#CFABCC", "#B481AF", "#8A568B", "#5E3463"],
    "horn":    ["#FFFFFF", "#ECE4EE", "#C2B4CA", "#5E3463"],
    "muzzle":  ["#FFF3E6", "#F7E0CF", "#DDBCAF", "#5E3463"],
    "purple":  ["#B796E8", "#8C63CF", "#653FA6", "#5E3463"],
    "magenta": ["#F48CCF", "#DE4FAE", "#AE2F84", "#5E3463"],
    "yellow":  ["#FFE58A", "#F2C641", "#C99A2A", "#5E3463"],
    "mint":    ["#A8EBB8", "#5FCB86", "#3C9A66", "#5E3463"],
    "blue":    ["#9CCBFF", "#5C9BEB", "#3E6FBF", "#5E3463"],
}
EYE_DARK = "#2A1F2E"
EYE_GLINT = "#FFFFFF"
# edge stitch: a dash one tone darker than the felt under it (reads as a stitched indent)
# horn spiral thread
HORN_THREAD = "#E2B850"
# embroidered butcher cut-line (original detail for the tone: pretty thread, grim meaning)
CUTLINE = "#E46FA6"
# ---------------- end CONFIG ----------------

def hexrgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

MATS = list(RAMPS.keys())

# ---------------- model: parts list (units = px, y up, figure faces +x) ----------------
def E(c, r, mat):
    return ("ell", np.array(c, float), np.array(r, float), mat)

def C(a, b, r1, r2, mat):
    return ("cone", np.array(a, float), np.array(b, float), r1, r2, mat)

def RC(a, b, r1, r2, mat):
    return C(a, b, r1, r2, mat)

YARN = ["purple", "magenta", "yellow", "mint", "blue"]
PARTS = [
    E((0, 17, 0), (15, 11, 10.5), "felt"),
    E((14, 29, 0), (9.5, 9, 9), "felt"),
    E((22, 25.5, 0), (5.5, 4.8, 6), "muzzle"),
    E((11, 38, 5.2), (2.2, 3.8, 1.6), "felt"),
    E((11, 38, -5.2), (2.2, 3.8, 1.6), "felt"),
    C((16, 36.5, 0), (19.5, 47, 0), 2.8, 0.9, "horn"),
    E((14.5, 40.5, 0), (3.4, 3.0, 3.8), "purple"),
    E((9.5, 41, 0), (4.8, 4.4, 5.6), "magenta"),
    E((5, 37.5, 0), (4.8, 4.6, 6.0), "yellow"),
    E((1.5, 32.5, 0), (4.6, 4.6, 6.0), "mint"),
    E((-1.5, 27.5, 0), (4.2, 4.2, 5.6), "blue"),
    E((-15.5, 22, 0), (4.2, 4.2, 4.0), "purple"),
    E((-19, 17, 0), (3.6, 4.6, 3.6), "magenta"),
    E((-19.5, 11.5, 0), (3.0, 3.6, 3.0), "yellow"),
]
for lx in (8.5, -8.5):
    for lz in (5.5, -5.5):
        PARTS.append(E((lx, 7, lz), (3.8, 6.5, 3.8), "felt"))
        PARTS.append(E((lx, 1.8, lz), (3.9, 2.0, 3.9), "felt"))

def sd_ell(p, c, r):
    q = (p - c) / r
    k0 = np.linalg.norm(q, axis=-1)
    k1 = np.linalg.norm((p - c) / (r * r), axis=-1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-6)

def sd_cone(p, a, b, r1, r2):
    ba = b - a
    l2 = ba @ ba
    pa = p - a
    h = np.clip((pa @ ba) / l2, 0, 1)
    d = np.linalg.norm(pa - h[..., None] * ba, axis=-1)
    return d - (r1 + (r2 - r1) * h)

def part_sd(p, part):
    if part[0] == "ell":
        return sd_ell(p, part[1], part[2])
    return sd_cone(p, part[1], part[2], part[3], part[4])

def scene(p):
    q = p / MODEL_SCALE
    ds = np.stack([part_sd(q, pt) for pt in PARTS], axis=-1) * MODEL_SCALE
    return ds.min(axis=-1), ds.argmin(axis=-1)

# ---------------- view ----------------
def rot_view(yaw, pitch):
    y, x = np.radians(yaw), np.radians(pitch)
    ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    rx = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]])
    return rx @ ry

def render(yaw=YAW, pitch=PITCH):
    R = rot_view(yaw, pitch)
    v_ground = (R @ np.zeros(3))[1]
    n = FRAME * SS
    ii, jj = np.meshgrid(np.arange(n), np.arange(n))
    u = (ii + 0.5) / SS - FRAME / 2
    v = (GROUND_ROW - (jj + 0.5) / SS) + v_ground
    o_view = np.stack([u, v, np.full_like(u, -120.0)], -1).reshape(-1, 3)
    d_view = np.array([0, 0, 1.0])
    o = o_view @ R
    d = d_view @ R
    t = np.zeros(len(o))
    hit = np.zeros(len(o), bool)
    alive = np.ones(len(o), bool)
    for _ in range(160):
        idx = np.where(alive)[0]
        if len(idx) == 0:
            break
        dist, _m = scene(o[idx] + t[idx, None] * d)
        t[idx] += dist
        h = dist < 0.01
        hit[idx[h]] = True
        alive[idx[h]] = False
        alive[idx[t[idx] > 260]] = False
    p = o + t[:, None] * d
    _, mid = scene(p)
    e = 0.05
    nrm = np.zeros_like(p)
    for k in range(3):
        dv = np.zeros(3); dv[k] = e
        nrm[:, k] = scene(p + dv)[0] - scene(p - dv)[0]
    nrm /= np.maximum(np.linalg.norm(nrm, axis=-1, keepdims=True), 1e-9)
    nview = nrm @ R.T
    mat = np.array([MATS.index(PARTS[k][-1]) for k in range(len(PARTS))])[mid]
    return dict(hit=hit.reshape(n, n), mat=mat.reshape(n, n), part=mid.reshape(n, n),
                n=nview.reshape(n, n, 3), depth=t.reshape(n, n), R=R, v_ground=v_ground)

def blocks(r):
    F, S = FRAME, SS
    hit = r["hit"].reshape(F, S, F, S).transpose(0, 2, 1, 3).reshape(F, F, S * S)
    part = r["part"].reshape(F, S, F, S).transpose(0, 2, 1, 3).reshape(F, F, S * S)
    nn = r["n"].reshape(F, S, F, S, 3).transpose(0, 2, 1, 3, 4).reshape(F, F, S * S, 3)
    dd = r["depth"].reshape(F, S, F, S).transpose(0, 2, 1, 3).reshape(F, F, S * S)
    alpha = hit.sum(-1) >= OPAQUE_MIN
    P = np.full((F, F), -1)
    N = np.zeros((F, F, 3))
    D = np.full((F, F), 1e9)
    for y in range(F):
        for x in range(F):
            if not alpha[y, x]:
                continue
            hs = hit[y, x]
            vals, cnt = np.unique(part[y, x][hs], return_counts=True)
            pk = vals[cnt.argmax()]
            sel = hs & (part[y, x] == pk)
            P[y, x] = pk
            nv = nn[y, x][sel].mean(0)
            N[y, x] = nv / max(np.linalg.norm(nv), 1e-9)
            D[y, x] = dd[y, x][sel].mean()
    return alpha, P, N, D

def band(val):
    t = np.full(val.shape, 3)
    t[val > BANDS[2]] = 2
    t[val > BANDS[1]] = 1
    t[val > BANDS[0]] = 0
    return t

def compose(alpha, P, N, D, tone, details=True, outline=True, seams=True, cleanup=True):
    F = FRAME
    matname = np.full((F, F), "", object)
    for y in range(F):
        for x in range(F):
            if alpha[y, x]:
                matname[y, x] = PARTS[P[y, x]][-1]
    T = tone.copy()
    FX = np.zeros((F, F), bool)
    if seams:
        for y in range(F):
            for x in range(F):
                if not alpha[y, x]:
                    continue
                for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < F and 0 <= xx < F and alpha[yy, xx] and P[yy, xx] != P[y, x] and D[yy, xx] < D[y, x] - 0.5:
                        T[y, x] = 3 if D[y, x] - D[yy, xx] > 2.5 else max(T[y, x], 2)
                        FX[y, x] = True
    if cleanup:
        T2 = T.copy()
        for y in range(1, F - 1):
            for x in range(1, F - 1):
                if not alpha[y, x]:
                    continue
                same, neigh = 0, []
                for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                    yy, xx = y + dy, x + dx
                    if alpha[yy, xx] and P[yy, xx] == P[y, x]:
                        neigh.append(T[yy, xx])
                        same += T[yy, xx] == T[y, x]
                if same == 0 and len(neigh) >= 3:
                    T2[y, x] = max(set(neigh), key=neigh.count)
        T = T2
    img = np.zeros((F, F, 4), np.uint8)
    for y in range(F):
        for x in range(F):
            if alpha[y, x]:
                img[y, x, :3] = hexrgb(RAMPS[matname[y, x]][T[y, x]])
                img[y, x, 3] = 255
    if outline:
        out = img.copy()
        for y in range(F):
            for x in range(F):
                if alpha[y, x]:
                    continue
                best = None
                for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < F and 0 <= xx < F and alpha[yy, xx]:
                        if best is None or D[yy, xx] < D[best]:
                            best = (yy, xx)
                if best:
                    out[y, x, :3] = hexrgb(RAMPS[matname[best]][3])
                    out[y, x, 3] = 255
                    FX[y, x] = True
                    matname[y, x] = matname[best]
        img = out
    return img, (matname, FX)

def project(R, v_ground, pt):
    q = R @ np.array(pt, float)
    x = q[0] + FRAME / 2
    y = GROUND_ROW - (q[1] - v_ground)
    return int(np.floor(x)), int(np.floor(y)), q[2]

def visible(R, v_ground, D, pt):
    x, y, z = project(R, v_ground, np.array(pt, float) * MODEL_SCALE)
    if not (0 <= x < FRAME and 0 <= y < FRAME):
        return None
    depth_from_cam = z + 120.0
    if D[y, x] > 1e8:
        return None
    if D[y, x] < depth_from_cam - 2.5:
        return None
    return x, y

def add_details(img, R, vg, D):
    for side in (1, -1):
        pos = visible(R, vg, D, (18.5, 30.5, side * 7.7))
        if pos is None:
            continue
        x, y = pos
        for dx in (-1, 0, 1):
            img[y - 1, x + dx, :3] = hexrgb(RAMPS["felt"][3])
            img[y, x + dx, :3] = hexrgb(EYE_DARK)
        img[y, x - 1, :3] = hexrgb(EYE_GLINT)
    m = visible(R, vg, D, (26.5, 23.5, 2.0))
    if m:
        img[m[1], m[0] - 1, :3] = hexrgb(RAMPS["felt"][3])
        img[m[1], m[0], :3] = hexrgb(RAMPS["felt"][3])
    for side in (1, -1):
        for k in range(10):
            if k % 2:
                continue
            s = visible(R, vg, D, (-4.0, 9.5 + k * 1.5, side * 10.1))
            if s:
                img[s[1], s[0], :3] = hexrgb(CUTLINE)
        for k in range(6):
            if k % 2:
                continue
            s = visible(R, vg, D, (-5.5 - k * 1.5, 13.0, side * 9.2))
            if s:
                img[s[1], s[0], :3] = hexrgb(CUTLINE)
    return img

def stitch_pass(img, matname, outline_mask):
    F = FRAME
    fx = np.zeros((F, F), bool)
    st = np.zeros((F, F), bool)
    for y in range(1, F - 1):
        for x in range(1, F - 1):
            if outline_mask[y, x] or img[y, x, 3] == 0:
                continue
            m = matname[y, x]
            if m == "horn" and (x + y) % 3 == 0:
                img[y, x, :3] = hexrgb(HORN_THREAD); fx[y, x] = True
            elif m == "felt" and (x + 2 * y) % 4 in (0, 1) and any(outline_mask[y + dy, x + dx] for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0))):
                ramp = [hexrgb(h) for h in RAMPS["felt"]]
                cur = tuple(int(v) for v in img[y, x, :3])
                t = ramp.index(cur) if cur in ramp else 1
                img[y, x, :3] = ramp[min(t + 1, 3)]
                st[y, x] = True
    return img, (fx, st)

def lit_palette(alpha, P, N, light):
    F = FRAME
    yy, xx = np.mgrid[0:F, 0:F]
    pu = xx + 0.5 - F / 2
    pv = GROUND_ROW - (yy + 0.5)
    L = np.stack([light[0] - pu, light[1] - pv, np.full_like(pu, light[2])], -1)
    dist = np.linalg.norm(L, axis=-1, keepdims=True)
    L = L / dist
    att = np.clip(60.0 / dist[..., 0], 0.4, 1.0)
    val = (N * L).sum(-1) * att + AMBIENT
    return band(val), val

def smooth_lit(alpha, P, N, val):
    F = FRAME
    img = np.zeros((F, F, 4), np.uint8)
    for y in range(F):
        for x in range(F):
            if alpha[y, x]:
                base = np.array(hexrgb(RAMPS[PARTS[P[y, x]][-1]][1]), float)
                k = 0.45 + 0.75 * max(val[y, x], -0.2)
                img[y, x, :3] = np.clip(base * k, 0, 255)
                img[y, x, 3] = 255
    return img

def up(img, s=SHOW):
    return Image.fromarray(img).resize((img.shape[1] * s, img.shape[0] * s), Image.NEAREST)

def checks(img):
    a = img[..., 3] > 0
    rows = np.where(a.any(1))[0]
    h = rows.max() - rows.min() + 1
    cols = {tuple(c) for c in img[a][:, :3]}
    F = FRAME
    orph = 0
    for y in range(1, F - 1):
        for x in range(1, F - 1):
            if a[y, x]:
                c = img[y, x, :3]
                if not any(a[y + dy, x + dx] and (img[y + dy, x + dx, :3] == c).all() for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx):
                    orph += 1
    orate = orph / a.sum()
    seen = np.zeros_like(a)
    stack = [tuple(np.argwhere(a)[0])]
    while stack:
        y, x = stack.pop()
        if seen[y, x]:
            continue
        seen[y, x] = True
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                yy, xx = y + dy, x + dx
                if 0 <= yy < F and 0 <= xx < F and a[yy, xx] and not seen[yy, xx]:
                    stack.append((yy, xx))
    one_piece = seen.sum() == a.sum()
    edge = a[0].any() or a[-1].any() or a[:, 0].any() or a[:, -1].any()
    res = [
        ("height px (40-58)", h, 40 <= h <= 58),
        ("colours <= %d" % GATE_COLOURS, len(cols), len(cols) <= GATE_COLOURS),
        ("orphans <= %.0f%%" % (GATE_ORPHANS * 100), "%.1f%%" % (orate * 100), orate <= GATE_ORPHANS),
        ("one connected piece", one_piece, one_piece),
        ("no pixel on frame edge", not edge, not edge),
        ("feet gap to bottom >= 1", F - 1 - rows.max(), F - 1 - rows.max() >= 1),
    ]
    return res

DIR_NAMES = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"]

def facing_label(R):
    f = R @ np.array([1.0, 0, 0])
    ang = np.degrees(np.arctan2(-f[2], f[0]))
    return DIR_NAMES[int(round(ang / 45.0)) % 8]

def render_dir(yaw):
    r = render(yaw=yaw)
    alpha, P, N, D = blocks(r)
    Lb = np.array(LIGHT_BAKED); Lb /= np.linalg.norm(Lb)
    tone = band((N * Lb).sum(-1))
    img, (matname, FX) = compose(alpha, P, N, D, tone)
    outline_mask = (img[..., 3] > 0) & ~alpha
    img, (sfx, STX) = stitch_pass(img, matname, outline_mask)
    FX = FX | sfx
    before = img.copy()
    img = add_details(img, r["R"], r["v_ground"], D)
    FX = FX | (img != before).any(-1)
    nm = np.zeros((FRAME, FRAME, 4), np.uint8)
    nm[..., 0] = np.clip((N[..., 0] * 0.5 + 0.5) * 255, 0, 255)
    nm[..., 1] = np.clip((N[..., 1] * 0.5 + 0.5) * 255, 0, 255)
    nm[..., 2] = np.clip((-N[..., 2] * 0.5 + 0.5) * 255, 0, 255)
    nm[..., 3] = img[..., 3]
    mf = np.zeros((FRAME, FRAME, 4), np.uint8)
    for y in range(FRAME):
        for x in range(FRAME):
            if img[y, x, 3]:
                mf[y, x, 0] = MATS.index(matname[y, x]) * 36
                mf[y, x, 1] = 255 if FX[y, x] else (128 if STX[y, x] else 0)
                mf[y, x, 3] = 255
    return dict(img=img, nm=nm, mf=mf, alpha=alpha, P=P, N=N, D=D, r=r, label=facing_label(r["R"]))

def relit(d, light):
    t, val = lit_palette(d["alpha"], d["P"], d["N"], light)
    im, (mn, _f) = compose(d["alpha"], d["P"], d["N"], d["D"], t)
    im, _s = stitch_pass(im, mn, (im[..., 3] > 0) & ~d["alpha"])
    return add_details(im, d["r"]["R"], d["r"]["v_ground"], d["D"]), val

def main(out):
    os.makedirs(out, exist_ok=True)
    dirs = {}
    for k in range(8):
        d = render_dir(k * 45.0)
        dirs[d["label"]] = d
    missing = [n for n in DIR_NAMES if n not in dirs]
    if missing:
        print("FAIL direction labels missing:", missing)
        return
    order = [dirs[n] for n in DIR_NAMES]
    for key, name in (("img", "baked"), ("nm", "normal"), ("mf", "matfix")):
        Image.fromarray(np.concatenate([d[key] for d in order], 1)).save(f"{out}/atlas_{name}.png")
    se = dirs["SE"]
    Image.fromarray(se["img"]).save(f"{out}/plush_unicorn_1x.png")
    up(se["img"], 3).save(f"{out}/plush_unicorn_3x.png")
    W3 = FRAME * 3
    sheet = Image.new("RGBA", (8 * (W3 + 8) + 8, 2 * (W3 + 24) + 8), (58, 64, 54, 255))
    dr = ImageDraw.Draw(sheet)
    for i, (n, d) in enumerate(zip(DIR_NAMES, order)):
        x0 = 8 + i * (W3 + 8)
        dr.text((x0, 6), n + " baked", fill=(255, 255, 255, 255))
        sheet.alpha_composite(up(d["img"], 3), (x0, 20))
        im, _ = relit(d, LIGHT_LEFT)
        dr.text((x0, W3 + 30), n + " ramp, lamp left", fill=(255, 255, 255, 255))
        sheet.alpha_composite(up(im, 3), (x0, W3 + 44))
    sheet.save(f"{out}/plush_unicorn_8dir_3x.png")
    panels = [("Phone: baked bands", se["img"])]
    for name, L in (("Desktop: palette-ramp, lamp left", LIGHT_LEFT), ("Desktop: palette-ramp, lamp right", LIGHT_RIGHT)):
        panels.append((name, relit(se, L)[0]))
    _, val = lit_palette(se["alpha"], se["P"], se["N"], LIGHT_LEFT)
    panels.append(("Smooth light, lamp left", add_details(smooth_lit(se["alpha"], se["P"], se["N"], val), se["r"]["R"], se["r"]["v_ground"], se["D"])))
    W = FRAME * SHOW
    cmp_ = Image.new("RGBA", ((W + 16) * len(panels) + 16, W + 60), (58, 64, 54, 255))
    dr = ImageDraw.Draw(cmp_)
    for i, (name, im) in enumerate(panels):
        x0 = 16 + i * (W + 16)
        cmp_.alpha_composite(up(im), (x0, 40))
        cols = len({tuple(c) for c in im[im[..., 3] > 0][:, :3]})
        dr.text((x0, 8), name, fill=(255, 255, 255, 255))
        dr.text((x0, 22), f"{cols} colours", fill=(220, 220, 200, 255))
    cmp_.save(f"{out}/plush_unicorn_lighting_compare_4x.png")
    results = {}
    for n, d in zip(DIR_NAMES, order):
        for cname, val_, ok in checks(d["img"]):
            results.setdefault(cname, []).append((n, val_, ok))
    for cname, rows in results.items():
        passed = sum(ok for _, _, ok in rows)
        fails = ", ".join(f"{n}={v}" for n, v, ok in rows if not ok)
        print(("PASS" if passed == 8 else "FAIL"), f"{cname}: {passed} of 8", ("| failing: " + fails) if fails else "")
    import json
    json.dump([RAMPS[m] for m in MATS], open(f"{out}/ramps.json", "w"))
    print("materials", MATS)

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "out")
