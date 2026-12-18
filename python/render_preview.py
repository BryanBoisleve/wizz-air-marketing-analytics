"""Render slides of a PPTX to PNG with macOS Quick Look (one single-slide copy per slide).
Usage: .venv/bin/python python/render_preview.py deck.pptx outdir [slide numbers, e.g. 1 5 14]
Approximate renderer (Apple's Office preview): good enough to spot overflow, overlaps and layout problems.
"""
import copy, os, subprocess, sys, tempfile, shutil
from pptx import Presentation

src, outdir = sys.argv[1], sys.argv[2]
wanted = [int(x) for x in sys.argv[3:]]
os.makedirs(outdir, exist_ok=True)
n = len(Presentation(src).slides)
slides = wanted or list(range(1, n + 1))
tmp = tempfile.mkdtemp(prefix="qlprev_")
for i in slides:
    prs = Presentation(src)
    ids = prs.slides._sldIdLst
    keep = list(ids)[i - 1]
    for el in list(ids):
        if el is not keep:
            ids.remove(el)
    one = os.path.join(tmp, f"s{i:02d}.pptx")
    prs.save(one)
    subprocess.run(["qlmanage", "-t", "-s", "1600", "-o", outdir, one], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)
    png = os.path.join(outdir, f"s{i:02d}.pptx.png")
    if os.path.exists(png):
        os.replace(png, os.path.join(outdir, f"slide_{i:02d}.png"))
shutil.rmtree(tmp, ignore_errors=True)
print("rendered:", sorted(f for f in os.listdir(outdir) if f.startswith("slide_")))
