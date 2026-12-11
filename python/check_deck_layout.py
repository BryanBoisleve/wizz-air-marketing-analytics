"""Contrôle de débordement du texte du deck (estimation avec les métriques d'une police réelle).
Usage : .venv/bin/python python/check_deck_layout.py [chemin.pptx]
Signale toute zone de texte dont la hauteur estimée dépasse sa boîte, et toute zone qui sort de la diapositive.
"""
import sys
from pptx import Presentation
from pptx.util import Emu
from PIL import ImageFont

FONT_FILES = ["/System/Library/Fonts/Supplemental/Arial.ttf", "/Library/Fonts/Arial.ttf", "/System/Library/Fonts/Helvetica.ttc"]
def font(size, bold=False):
    for f in FONT_FILES:
        try:
            return ImageFont.truetype(f, int(size * 10))
        except Exception:
            continue
    raise SystemExit("Aucune police trouvée")

def text_width_pt(text, size, bold):
    return font(size, bold).getlength(text) / 10.0

def wrap_lines(text, size, bold, width_pt):
    lines, cur = 0, ""
    for para in text.split("\n"):
        words, cur, n = para.split(" "), "", 1
        for w in words:
            t = (cur + " " + w).strip()
            if text_width_pt(t, size, bold) <= width_pt:
                cur = t
            else:
                n += 1; cur = w
        lines += n
    return lines

path = sys.argv[1] if len(sys.argv) > 1 else "outputs/deck/Wizz_Air_Marketing_Analytics.pptx"
prs = Presentation(path)
SW, SH = prs.slide_width, prs.slide_height
problems = 0
for i, slide in enumerate(prs.slides, start=1):
    for sh in slide.shapes:
        if sh.left is not None and (sh.left + sh.width > SW + 10 or sh.top + sh.height > SH + 10):
            print(f"slide {i}: forme hors diapositive ({sh.shape_type})"); problems += 1
        if not sh.has_text_frame or not sh.text_frame.text.strip():
            continue
        width_pt = Emu(sh.width).pt - 6
        need_pt = 0
        for p in sh.text_frame.paragraphs:
            if not p.runs:
                continue
            size = p.runs[0].font.size.pt if p.runs[0].font.size else 18
            bold = bool(p.runs[0].font.bold)
            txt = "".join(r.text for r in p.runs)
            n = wrap_lines(txt, size, bold, width_pt)
            ls = p.line_spacing if isinstance(p.line_spacing, float) else 1.1
            sa = p.space_after.pt if p.space_after is not None else 0
            need_pt += n * size * 1.2 * ls + sa
        have_pt = Emu(sh.height).pt
        if need_pt > have_pt * 1.02:
            print(f"slide {i}: débordement estimé {need_pt:.0f} pt pour {have_pt:.0f} pt : « {sh.text_frame.text[:70]}... »")
            problems += 1
print("Problèmes :", problems)
