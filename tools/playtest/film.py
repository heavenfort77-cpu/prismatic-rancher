# The moments of one step in one picture: three across, then down. film.py <out.png> <jpg>...
import os
import sys
from PIL import Image
out, pics = sys.argv[1], sys.argv[2:]
w, h = 560, 315
cols = min(3, len(pics))
rows = (len(pics) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w + (cols - 1) * 4, rows * h + (rows - 1) * 4))
for i, p in enumerate(pics):
    sheet.paste(Image.open(p).resize((w, h), Image.LANCZOS), ((i % cols) * (w + 4), (i // cols) * (h + 4)))
    os.remove(p)
sheet.save(out)
