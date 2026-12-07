"""Render the unicorn and the rancher at several camera pitches on candy ground, to choose the top-down view angle.
Run: python3 -I view_angle_test.py
"""
import importlib.util, os, numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
# CONFIG
# camera pitches to compare (degrees down from horizontal; 28 = current, 90 = straight overhead)
PITCHES = [28, 45, 60, 90]
# yaws to show (0 = E side view, 45 = SE three-quarter)
YAWS = [(0, "E"), (45, "SE")]
# display scale
SHOW = 3
def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
uni = load("uni", os.path.join(HERE, "felt-plush-chibi/plush_unicorn.py"))
hum = load("hum", os.path.join(HERE, "chibi-folk/chibi_human.py")).pu
def sprite(mod, yaw, pitch):
    orig = mod._orig_render if hasattr(mod, "_orig_render") else mod.render
    mod._orig_render = orig
    mod.render = lambda yaw=yaw, pitch=pitch: orig(yaw, pitch)
    mod.GROUND_ROW = 58 if pitch < 50 else 50
    d = mod.render_dir(yaw)
    return d["img"]
ground = np.array(Image.open(os.path.join(HERE, "candy-land/round1/out/layer_ground.png")).convert("RGBA"))
cellw, cellh = 150, 80
sheet = Image.new("RGBA", (len(PITCHES) * (cellw * SHOW + 10) + 10, len(YAWS) * (cellh * SHOW + 26) + 10), (30, 34, 29, 255))
dr = ImageDraw.Draw(sheet)
for r, (yaw, yn) in enumerate(YAWS):
    for c, p in enumerate(PITCHES):
        cell = Image.fromarray(ground[40:40 + cellh, 100:100 + cellw])
        u = Image.fromarray(sprite(uni, yaw, p)); h = Image.fromarray(sprite(hum, yaw, p))
        cell.alpha_composite(h, (8, 8)); cell.alpha_composite(u, (70, 8))
        x0, y0 = 10 + c * (cellw * SHOW + 10), 10 + r * (cellh * SHOW + 26)
        dr.text((x0, y0), f"pitch {p}{' (current)' if p == 28 else ''}, {yn}", fill=(255, 255, 255, 255))
        sheet.alpha_composite(cell.resize((cellw * SHOW, cellh * SHOW), Image.NEAREST), (x0, y0 + 14))
sheet.save(os.path.join(HERE, "view_angle_test_3x.png")); print("ok")
