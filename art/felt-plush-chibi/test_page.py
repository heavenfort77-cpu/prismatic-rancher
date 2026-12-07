import sys, subprocess, time, io
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
PAL = {"#2A1F2E", "#3C9A66", "#3E6FBF", "#5C9BEB", "#5E3463", "#5FCB86", "#653FA6", "#8A568B", "#8C63CF", "#9CCBFF", "#A8EBB8", "#AE2F84", "#B481AF", "#B796E8", "#C2B4CA", "#C99A2A", "#CFABCC", "#DDBCAF", "#DE4FAE", "#E2B850", "#E46FA6", "#ECE4EE", "#F2C641", "#F48CCF", "#F7E0CF", "#FFE58A", "#FFF3E6", "#FFFFFF"}
PAL = {tuple(int(h[i:i+2],16) for i in (1,3,5)) for h in PAL}
BG = (0x3a,0x40,0x36); LAMP = (0xff,0xd2,0x7a)
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
res = []
def colours(png, top, bottom):
    a = np.array(Image.open(io.BytesIO(png)).convert("RGB"))[top:bottom]
    s = {tuple(c) for c in a.reshape(-1,3)}
    s.discard(BG); s.discard(LAMP)
    return s
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        for name, vp, touch in (("phone 390x844", {"width":390,"height":844}, True), ("desktop 1366x768", {"width":1366,"height":768}, False)):
            ctx = b.new_context(viewport=vp, device_scale_factor=1, has_touch=touch, is_mobile=touch)
            pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto("http://127.0.0.1:8765/test.html", timeout=60000)
            pg.wait_for_function("window.__test !== undefined", timeout=60000)
            pg.wait_for_timeout(2500)
            S = pg.evaluate("window.__test.scale()")
            top, bot = pg.evaluate("[Math.ceil(document.getElementById('info').getBoundingClientRect().bottom)+2, Math.floor(document.getElementById('ui').getBoundingClientRect().top)-2]")
            pg.evaluate("window.__test.setMode(1); window.__test.setLamp(-120, 60)"); pg.wait_for_timeout(600)
            c1 = colours(pg.screenshot(), top, bot)
            pg.evaluate("window.__test.setLamp(120, -40)"); pg.wait_for_timeout(600)
            shot = pg.screenshot(); c1b = colours(shot, top, bot)
            open(f"../out/test_{name.split()[0]}_ramp.png","wb").write(shot)
            pg.evaluate("window.__test.setMode(0)"); pg.wait_for_timeout(600)
            c0 = colours(pg.screenshot(), top, bot)
            pg.evaluate("window.__test.setMode(2)"); pg.wait_for_timeout(600)
            c2 = colours(pg.screenshot(), top, bot)
            res += [
                (f"{name}: no console or page errors", not errs, "; ".join(errs[:3])),
                (f"{name}: sprite scale is a whole number >= 1", isinstance(S,int) and S >= 1, S),
                (f"{name}: baked mode uses only palette colours", c0 <= PAL and len(c0) > 10, len(c0 - PAL)),
                (f"{name}: palette-ramp, lamp A: only palette colours", c1 <= PAL and len(c1) > 10, len(c1 - PAL)),
                (f"{name}: palette-ramp, lamp B: only palette colours", c1b <= PAL and len(c1b) > 10, len(c1b - PAL)),
                (f"{name}: smooth mode leaves the palette (control)", len(c2 - PAL) > 50, len(c2 - PAL)),
            ]
            ctx.close()
        b.close()
finally:
    srv.terminate()
n = sum(ok for _, ok, _ in res)
print(f"{n} of {len(res)} pass")
for t, ok, v in res:
    if not ok: print("FAIL", t, "|", v)
