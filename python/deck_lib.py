"""Bibliothèque de mise en page pour le deck (python-pptx), format 16:9.
Charte : fond blanc, accent magenta (Wizz Air focal), bleu (low-cost), gris (réseau), texte anthracite.
Règles : un message par slide, titre = conclusion, sources en pied de page, pas d'emoji.
"""
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from PIL import Image

W, H = Inches(13.333), Inches(7.5)
INK = RGBColor(0x1F, 0x24, 0x2D)
MUTED = RGBColor(0x5B, 0x63, 0x70)
LIGHT = RGBColor(0xF3, 0xF4, 0xF7)
ACCENT = RGBColor(0xC6, 0x00, 0x7E)   # Wizz Air (focal)
BLUE = RGBColor(0x2A, 0x6F, 0x97)     # low-cost
GREY = RGBColor(0x8A, 0x8F, 0x98)     # réseau
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
FONT = "Calibri"
MARGIN = Inches(0.6)


def new_deck():
    prs = Presentation()
    prs.slide_width, prs.slide_height = W, H
    return prs


def _blank(prs):
    return prs.slides.add_slide(prs.slide_layouts[6])


def _text(slide, x, y, w, h, text, size=18, bold=False, color=INK, align=PP_ALIGN.LEFT,
          anchor=MSO_ANCHOR.TOP, line_spacing=1.1):
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(0.02)
    lines = text if isinstance(text, list) else [text]
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        r = p.add_run()
        r.text = line
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = color
        r.font.name = FONT
    return tb


def _footer(slide, n, source=None):
    if source:
        _text(slide, MARGIN, Inches(7.0), Inches(10.8), Inches(0.35), "Source : " + source, 10, color=MUTED)
    _text(slide, Inches(12.0), Inches(7.0), Inches(0.8), Inches(0.35), str(n), 10, color=MUTED, align=PP_ALIGN.RIGHT)
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(0.18), H)
    bar.fill.solid(); bar.fill.fore_color.rgb = ACCENT; bar.line.fill.background()


def _title(slide, title, kicker=None):
    if kicker:
        _text(slide, MARGIN, Inches(0.35), Inches(12), Inches(0.35), kicker.upper(), 12, True, ACCENT)
    _text(slide, MARGIN, Inches(0.65), Inches(12.1), Inches(1.1), title, 28, True, INK, anchor=MSO_ANCHOR.TOP)


def title_slide(prs, title, subtitle, meta):
    s = _blank(prs)
    band = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(0.5), H)
    band.fill.solid(); band.fill.fore_color.rgb = ACCENT; band.line.fill.background()
    _text(s, Inches(1.1), Inches(2.2), Inches(11), Inches(1.8), title, 42, True, INK)
    _text(s, Inches(1.1), Inches(4.0), Inches(11), Inches(1.0), subtitle, 22, False, MUTED)
    _text(s, Inches(1.1), Inches(5.8), Inches(11), Inches(1.0), meta, 14, False, MUTED)
    return s


def section_slide(prs, n, title, subtitle=""):
    s = _blank(prs)
    _text(s, Inches(1.1), Inches(2.6), Inches(11), Inches(1.4), title, 38, True, INK)
    if subtitle:
        _text(s, Inches(1.1), Inches(4.0), Inches(11), Inches(1.0), subtitle, 20, False, MUTED)
    _footer(s, n)
    return s


def bullets_slide(prs, n, title, bullets, kicker=None, source=None, size=20, notes=None):
    s = _blank(prs)
    _title(s, title, kicker)
    tb = s.shapes.add_textbox(MARGIN, Inches(1.95), Inches(12.0), Inches(4.8))
    tf = tb.text_frame; tf.word_wrap = True
    for i, b in enumerate(bullets):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        sub = b.startswith("  ")
        p.level = 1 if sub else 0
        p.space_after = Pt(9)
        r = p.add_run(); r.text = ("- " if sub else "") + b.strip()
        r.font.size = Pt(size - 3 if sub else size); r.font.name = FONT
        r.font.color.rgb = MUTED if sub else INK
    _footer(s, n, source)
    if notes: s.notes_slide.notes_text_frame.text = notes
    return s


def _fit_image(slide, path, x, y, max_w, max_h):
    with Image.open(path) as im:
        iw, ih = im.size
    ratio = min(max_w / iw, max_h / ih)
    w, h = int(iw * ratio), int(ih * ratio)
    slide.shapes.add_picture(path, x + int((max_w - w) / 2), y + int((max_h - h) / 2), w, h)


def image_slide(prs, n, title, image, takeaway=None, kicker=None, source=None, notes=None):
    """Figure à gauche (ou pleine largeur sans takeaway), message clé à droite."""
    s = _blank(prs)
    _title(s, title, kicker)
    if takeaway:
        _fit_image(s, image, MARGIN, Inches(1.85), Inches(8.1), Inches(5.0))
        box = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(9.0), Inches(1.95), Inches(3.75), Inches(4.7))
        box.fill.solid(); box.fill.fore_color.rgb = LIGHT; box.line.fill.background()
        lines = takeaway if isinstance(takeaway, list) else [takeaway]
        _text(s, Inches(9.2), Inches(2.1), Inches(3.4), Inches(4.4), lines, 16, False, INK, line_spacing=1.15)
    else:
        _fit_image(s, image, MARGIN, Inches(1.85), Inches(12.1), Inches(5.0))
    _footer(s, n, source)
    if notes: s.notes_slide.notes_text_frame.text = notes
    return s


def table_slide(prs, n, title, header, rows, kicker=None, source=None, col_widths=None, size=14, notes=None):
    s = _blank(prs)
    _title(s, title, kicker)
    nrows, ncols = len(rows) + 1, len(header)
    rh = min(0.45, 4.85 / nrows)             # hauteur de ligne : tient dans la diapositive
    if nrows > 9: size = min(size, 12)
    gt = s.shapes.add_table(nrows, ncols, MARGIN, Inches(1.95), Inches(12.1), Inches(rh * nrows)).table
    for ri in range(nrows): gt.rows[ri].height = Inches(rh)
    for j, h in enumerate(header):
        c = gt.cell(0, j); c.text = str(h)
        c.fill.solid(); c.fill.fore_color.rgb = INK
        for p in c.text_frame.paragraphs:
            for r in p.runs: r.font.size = Pt(size); r.font.bold = True; r.font.color.rgb = WHITE; r.font.name = FONT
    for i, row in enumerate(rows, start=1):
        for j, v in enumerate(row):
            c = gt.cell(i, j); c.text = str(v)
            c.fill.solid(); c.fill.fore_color.rgb = LIGHT if i % 2 == 0 else WHITE
            for p in c.text_frame.paragraphs:
                for r in p.runs:
                    r.font.size = Pt(size); r.font.name = FONT; r.font.color.rgb = INK
                    r.font.bold = (str(row[0]).startswith("Wizz"))
    if col_widths:
        for j, w in enumerate(col_widths): gt.columns[j].width = Inches(w)
    _footer(s, n, source)
    if notes: s.notes_slide.notes_text_frame.text = notes
    return s


def stat_slide(prs, n, title, stats, kicker=None, source=None, notes=None):
    """stats = [(valeur, libellé)] jusqu'à 4 grands chiffres."""
    s = _blank(prs)
    _title(s, title, kicker)
    k = len(stats); w = 12.1 / k
    for i, (val, lab) in enumerate(stats):
        x = MARGIN + Inches(w * i)
        _text(s, x, Inches(2.6), Inches(w - 0.2), Inches(1.4), val, 54 if len(val) <= 7 else 36, True, ACCENT)
        _text(s, x, Inches(4.1), Inches(w - 0.3), Inches(1.8), lab, 17, False, INK)
    _footer(s, n, source)
    if notes: s.notes_slide.notes_text_frame.text = notes
    return s


def statement_slide(prs, n, title, statement, bullets=None, kicker=None, source=None, notes=None):
    s = _blank(prs)
    _title(s, title, kicker)
    box = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, MARGIN, Inches(1.95), Inches(12.1), Inches(1.6))
    box.fill.solid(); box.fill.fore_color.rgb = LIGHT; box.line.fill.background()
    _text(s, Inches(0.85), Inches(2.05), Inches(11.6), Inches(1.4), statement, 22, True, INK, anchor=MSO_ANCHOR.MIDDLE)
    if bullets:
        tb = s.shapes.add_textbox(MARGIN, Inches(3.8), Inches(12.0), Inches(3.0))
        tf = tb.text_frame; tf.word_wrap = True
        for i, b in enumerate(bullets):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            p.space_after = Pt(8)
            r = p.add_run(); r.text = b; r.font.size = Pt(18); r.font.name = FONT; r.font.color.rgb = INK
    _footer(s, n, source)
    if notes: s.notes_slide.notes_text_frame.text = notes
    return s
