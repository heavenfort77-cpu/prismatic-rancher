"""One approval sheet of the new art beside the approved art, all at one scale (3x) with a play-size strip."""
import os, importlib.util
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
p = lambda f: os.path.join(HERE, f)
spec = importlib.util.spec_from_file_location("style", p("style.py")); style = importlib.util.module_from_spec(spec); spec.loader.exec_module(style)
F = ImageFont.load_default(22); FB = ImageFont.load_default(28)
INK, BG = (62, 40, 34, 255), (240, 219, 176, 255)
Z = 3
def im(f, box=None):
    i = Image.open(p(f)).convert("RGBA"); return i.crop(box) if box else i
def up(i, z=Z): return i.resize((i.width * z, i.height * z), Image.NEAREST)
def text(d, x, y, s, f=F): d.text((x, y), s, font=f, fill=INK)

# sheet 1: the cast
W = 1140
sh = Image.new("RGBA", (W, 1760), BG); d = ImageDraw.Draw(sh)
text(d, 24, 16, "SUNSHINE: the unicorns", FB)
sh.paste((189, 232, 209, 255), (0, 60, W, 660))
sh.alpha_composite(up(im("elder/out/elder_SE_1x.png")), (20, 66))
uni = im("felt-plush-chibi/out/atlas_baked.png", (64, 0, 128, 64))
sh.alpha_composite(up(uni), (620, 450)); text(d, 640, 622, "Unicorn (approved)")
sh.alpha_composite(up(im("grim/out/rancher_SE_1x.png")), (850, 450)); text(d, 880, 622, "You")
text(d, 290, 622, "The Elder (new)")
text(d, 24, 676, "GRIM: everyone who works here", FB)
row = [("troll", "Troll (new)"), ("orc", "Orc (new)"), ("racer", "Rival rider (new)")]
x = 30
for k, lab in (("troll", "Troll (new)"), ("orc", "Orc (new)")):
    sh.alpha_composite(up(im(f"grim/out/{k}_SE_1x.png"), 4), (x, 720)); text(d, x + 70, 964, lab); x += 205
x = 470
for s in ("death", "famine", "war", "pestilence", "headless"):
    sh.alpha_composite(up(im(f"grim/out/racer_{s}_SE_1x.png", (26, 12, 74, 90)), 3), (x, 734)); x += 133
text(d, 470, 964, "Riders: Death, Famine, War, Pestilence, Headless (new)")
text(d, 24, 1010, "You and the goblins: approved, then repainted grim", FB)
old = [im("chibi-folk/out/atlas_baked.png", (64, 0, 128, 64))] + [im(f"chibi-folk/goblin_out/goblin_t{k}_SE_1x.png") for k in (1, 2, 3, 4)]
new = [im("grim/out/rancher_SE_1x.png")] + [im(f"grim/out/goblin{k}_SE_1x.png") for k in (1, 2, 3, 4)]
for k, (a, b) in enumerate(zip(old, new)):
    sh.alpha_composite(up(a), (20 + k * 218, 1050)); sh.alpha_composite(up(b), (20 + k * 218, 1270))
text(d, 24, 1060, "approved"); text(d, 24, 1280, "grim")
text(d, 24, 1500, "Play size", FB)
sh.paste((189, 232, 209, 255), (0, 1540, W, 1760))
sh.alpha_composite(im("elder/out/elder_SE_1x.png"), (20, 1560))
x = 206
for f in (["felt-plush-chibi"] + ["grim/out/rancher", "grim/out/goblin1", "grim/out/goblin2", "grim/out/goblin3", "grim/out/goblin4", "grim/out/troll", "grim/out/orc"]):
    i = uni if f.startswith("felt") else im(f + "_SE_1x.png")
    sh.alpha_composite(i, (x, 1685)); x += 58
for s in ("death", "famine", "war", "pestilence", "headless"):
    sh.alpha_composite(im(f"grim/out/racer_{s}_E_1x.png"), (x, 1658)); x += 80
os.makedirs(p("sheet_out"), exist_ok=True)
sh.convert("RGB").save(p("sheet_out/1_cast.png"))

# sheet 2: crops and kettle
NAME = None
spec = importlib.util.spec_from_file_location("crops", p("crops/crops.py")); cr = importlib.util.module_from_spec(spec); spec.loader.exec_module(cr)
Z2 = 4; cw, ch = 220, 230
sh = Image.new("RGBA", (cw * 5, 60 + ch * 6), BG); d = ImageDraw.Draw(sh)
text(d, 24, 14, "Crops (new, 28) and the kettle (approved)", FB)
f2 = ImageFont.load_default(17)
for i in range(30):
    x, y = (i % 5) * cw, 60 + (i // 5) * ch
    sh.paste((189, 232, 209, 255) if (i + i // 5) % 2 else (178, 224, 200, 255), (x, y, x + cw, y + ch))
    if i < 28:
        sh.alpha_composite(up(im(f"crops/out/crop_{i:02d}.png"), Z2), (x + 14, y - 8)); lab = cr.NAME[i]
    elif i == 28:
        k = im("scenes/out/ranch_1x.png", (60, 64, 94, 110)); sh.alpha_composite(up(k, Z2), (x + 42, y)); lab = "Kettle (approved)"
    else: continue
    words, lines = lab.split(" "), [""]
    for w in words:
        if f2.getlength((lines[-1] + " " + w).strip()) > cw - 16: lines.append("")
        lines[-1] = (lines[-1] + " " + w).strip()
    for n, l in enumerate(lines): d.text((x + (cw - f2.getlength(l)) / 2, y + ch - 44 + n * 19), l, font=f2, fill=INK)
sh.convert("RGB").save(p("sheet_out/2_crops.png"))
im("racecourse/out/racecourse_3x.png").convert("RGB").save(p("sheet_out/3_racecourse.png"))
