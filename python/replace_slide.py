"""Replace the shapes of ONE slide of an existing deck with the shapes of the same slide of a freshly built deck.
Everything else in the target (your manual edits on other slides, notes, order) is left untouched.
Usage: .venv/bin/python python/replace_slide.py target.pptx fresh.pptx SLIDE_NUMBER out.pptx
Only for slides made of plain shapes and text (no pictures), like the stat cards of slide 6.
"""
import copy, sys
from pptx import Presentation

tgt, src, n, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
T, S = Presentation(tgt), Presentation(src)
ts, ss = T.slides[n - 1], S.slides[n - 1]
if any("image" in r.reltype for r in ss.part.rels.values()) or any("image" in r.reltype for r in ts.part.rels.values()):
    sys.exit("This slide contains pictures: not supported by this script.")
SHAPE_TAGS = ("sp", "pic", "graphicFrame", "grpSp", "cxnSp")
is_shape = lambda el: el.tag.split("}")[1] in SHAPE_TAGS
tree = ts.shapes._spTree
removed = 0
for el in list(tree):
    if is_shape(el):
        tree.remove(el); removed += 1
added = 0
for el in ss.shapes._spTree:
    if is_shape(el):
        tree.append(copy.deepcopy(el)); added += 1
T.save(out)
print(f"slide {n}: {removed} shapes removed, {added} shapes added -> {out}")
