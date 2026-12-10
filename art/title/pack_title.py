"""Packs art/title/out into src/title_art.js. Run: python3 -I art/title/pack_title.py (after title_art.py)"""
import base64, io, os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
names = {"vLeft": "v_left", "vRight": "v_right", "vSplat": "v_splat", "logo": "logo", "ribbon": "ribbon", "unicorn": "unicorn", "machine": "harvester"}
out = "// ===== TITLE ART =====\n// Written by art/title/pack_title.py; do not edit. The V, the title lettering and the two figures: [width, height, picture].\nexport const TITLE_ART = Object.freeze({\n"
for k, f in names.items():
    im = Image.open(os.path.join(HERE, "out", f + ".png")).convert("RGBA"); q = im.quantize(255, method=Image.Quantize.FASTOCTREE)
    best = None
    for pic in (im, q):
        b = io.BytesIO(); pic.save(b, "PNG")
        if pic is q and list(q.convert("RGBA").getdata()) != list(im.getdata()): continue
        if best is None or len(b.getvalue()) < len(best): best = b.getvalue()
    out += "  %s: [%d, %d, 'data:image/png;base64,%s'],\n" % (k, im.width, im.height, base64.b64encode(best).decode())
open(os.path.join(HERE, "../../src/title_art.js"), "w").write(out + "});\n"); print(len(out), "bytes")
