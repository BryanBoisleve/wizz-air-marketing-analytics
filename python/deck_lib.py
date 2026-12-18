"""Layout library for the deck (python-pptx), 16:9.
Design language: cream paper background, heavy black titles with one phrase in the accent colour ([[...]] markers),
small monospace captions, outlined panels, a grid of small squares as the graphic motif, and a segmented progress bar.
Accent = Wizz Air magenta, the same colour used for Wizz Air in every figure.
"""
import hashlib, os, re
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from lxml import etree
from PIL import Image, ImageChops, ImageFont

SW, SH = 13.333, 7.5
MX = 0.6
CW = SW - 2 * MX
CREAM, INK, ACCENT, MUTED = "FFF8E8", "141414", "C6007E", "5E584B"
RULE, PINK, BLUE, GREY = "DDD6C2", "F5CFE5", "2A6F97", "8A8F98"
HEAD, BLACK, MONO = "Arial", "Arial Black", "Courier New"
TOP, BOTTOM = 1.95, 6.6           # content area of a content slide (inches)

_SUPP = "/System/Library/Fonts/Supplemental/"
_FP = {"reg": _SUPP + "Arial.ttf", "bold": _SUPP + "Arial Bold.ttf", "black": _SUPP + "Arial Black.ttf", "mono": _SUPP + "Courier New.ttf"}
_cache = {}
_META = []          # (slide, kind) for the footer pass
WARNINGS = []


def rgb(h):
    return RGBColor.from_string(h)


def _font(kind, size):
    key = (kind, size)
    if key not in _cache:
        _cache[key] = ImageFont.truetype(_FP[kind], int(size * 10))
    return _cache[key]


def plain(text):
    return text.replace("[[", "").replace("]]", "")


def text_lines(text, kind, size, width_in, safety=0.93):
    wpt, f, n = width_in * 72 * safety, _font(kind, size), 0
    for para in plain(text).split("\n"):
        cur, k = "", 1
        for w in para.split(" "):
            t = (cur + " " + w).strip()
            if f.getlength(t) / 10 <= wpt:
                cur = t
            else:
                k += 1; cur = w
        n += k
    return n


def lh(size, spacing=1.2):
    return size * spacing / 72


def new_deck():
    _META.clear(); WARNINGS.clear()
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(SW), Inches(SH)
    return prs


def _new(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = rgb(CREAM)
    return s


def _rect(s, x, y, w, h, fill=None, line=None, line_w=1.0, name=None):
    sh = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill:
        sh.fill.solid(); sh.fill.fore_color.rgb = rgb(fill)
    else:
        sh.fill.background()
    if line:
        sh.line.color.rgb = rgb(line); sh.line.width = Pt(line_w)
    else:
        sh.line.fill.background()
    sh.shadow.inherit = False
    style = sh._element.find(qn("p:style"))
    if style is not None:
        sh._element.remove(style)
    if name:
        sh.name = name
    return sh


def _marked(text, size, bold, color=INK, font=HEAD, accent=ACCENT):
    """Split [[accent]] markers into runs."""
    out = []
    for i, part in enumerate(re.split(r"\[\[|\]\]", text)):
        if part:
            out.append((part, {"size": size, "bold": bold, "color": accent if i % 2 else color, "font": font}))
    return out


def _text(s, x, y, w, h, paras, anchor="top", name=None):
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = {"top": MSO_ANCHOR.TOP, "middle": MSO_ANCHOR.MIDDLE, "bottom": MSO_ANCHOR.BOTTOM}[anchor]
    for i, p in enumerate(paras):
        para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        para.alignment = p.get("align", PP_ALIGN.LEFT)
        if "space_after" in p:
            para.space_after = Pt(p["space_after"])
        if "line_spacing" in p:
            para.line_spacing = p["line_spacing"]
        for t, o in p["runs"]:
            r = para.add_run(); r.text = t
            f = r.font; f.name = o.get("font", HEAD); f.size = Pt(o.get("size", 14))
            f.bold = o.get("bold", False); f.color.rgb = rgb(o.get("color", INK))
    if name:
        tb.name = name
    return tb


def mono(s, x, y, w, text, size=10, color=MUTED, align=PP_ALIGN.LEFT, anchor="top", h=0.3, name=None):
    return _text(s, x, y, w, h, [{"runs": [(text, {"size": size, "font": MONO, "color": color})], "align": align}], anchor, name)


# ---------------------------------------------------------------- graphic motifs
def waffle(s, x, y, size, counts, colors, gap_ratio=0.18):
    """10 x 10 grid of squares, filled row by row with counts[i] squares of colors[i]."""
    cell = size / (10 + 9 * gap_ratio); gap = cell * gap_ratio
    seq = [c for cnt, c in zip(counts, colors) for _ in range(cnt)]
    seq += [colors[-1]] * (100 - len(seq))
    for i, c in enumerate(seq[:100]):
        _rect(s, x + (i % 10) * (cell + gap), y + (i // 10) * (cell + gap), cell, cell, fill=c, name=f"waffle {i}")


def stairs(s, x, y_bottom, base_w, rows=7, row_h=0.15, gap=0.035):
    """Staircase of bars, darkest and longest at the bottom, ending in a few loose squares."""
    def mix(t):
        a, b = [int(ACCENT[i:i + 2], 16) for i in (0, 2, 4)], [int(PINK[i:i + 2], 16) for i in (0, 2, 4)]
        return "".join(f"{round(a[k] + (b[k] - a[k]) * t):02X}" for k in range(3))
    for i in range(rows):
        t = i / max(rows - 1, 1)
        w = base_w * (1 - 0.11 * i)
        yy = y_bottom - (i + 1) * (row_h + gap)
        _rect(s, x, yy, w, row_h, fill=mix(t), name=f"stairs {i}")
        for k in range(1 + (i % 3)):
            _rect(s, x + w + 0.07 + k * (row_h + 0.07), yy, row_h, row_h, fill=mix(min(t + 0.25, 1)), name=f"stairs px {i}{k}")



_ICONS = {"star": MSO_SHAPE.STAR_5_POINT, "down": MSO_SHAPE.DOWN_ARROW, "no": MSO_SHAPE.NO_SYMBOL,
          "chat": MSO_SHAPE.ROUNDED_RECTANGULAR_CALLOUT, "right": MSO_SHAPE.RIGHT_ARROW, "bolt": MSO_SHAPE.LIGHTNING_BOLT,
          "time": MSO_SHAPE.FLOWCHART_COLLATE, "heart": MSO_SHAPE.HEART, "up": MSO_SHAPE.UP_ARROW}


def _shape(s, kind, x, y, w, h, fill, name=None):
    sh = s.shapes.add_shape(kind, Inches(x), Inches(y), Inches(w), Inches(h))
    sh.fill.solid(); sh.fill.fore_color.rgb = rgb(fill)
    sh.line.fill.background()
    sh.shadow.inherit = False
    st = sh._element.find(qn("p:style"))
    if st is not None:
        sh._element.remove(st)
    if name:
        sh.name = name
    return sh


def icon(s, kind, x, y, d=0.5):
    """Round pink badge with an accent glyph (native shapes, editable in PowerPoint)."""
    _shape(s, MSO_SHAPE.OVAL, x, y, d, d, PINK, "icon badge")
    g = d * 0.52
    _shape(s, _ICONS[kind], x + (d - g) / 2, y + (d - g) / 2, g, g, ACCENT, "icon glyph")


_PLANE = [".......@.......", "......@@@......", "......@@@......", "......@@@......", ".....#@@@#.....", "....##@@@##....",
          "...###@@@###...", "..####@@@####..", ".#####@@@#####.", "######@@@######", ".....#@@@#.....", "......@@@......",
          "....#.@@@.#....", "...####@####..."]


def pixel_plane(s, x, y, cell=0.25, gap=0.035):
    for r, row in enumerate(_PLANE):
        for c, ch in enumerate(row):
            if ch != ".":
                _rect(s, x + c * (cell + gap), y + r * (cell + gap), cell, cell, fill=ACCENT if ch == "#" else INK, name="pixel plane")


def _viz(s, x, y, w, spec):
    """Mini visual under a number: always a bar of the same height, with its caption on the same line."""
    kind = spec[0]
    H = 0.2
    if kind == "segments":                      # ("segments", [(count, colour)...], caption): one block per unit
        n = sum(c for c, _ in spec[1]); gap = 0.04
        bw = (w - gap * (n - 1)) / n
        i = 0
        for cnt, col in spec[1]:
            for _ in range(cnt):
                _rect(s, x + i * (bw + gap), y, bw, H, fill=col, name="segment"); i += 1
    elif kind == "bar":                         # ("bar", fraction, caption)
        _rect(s, x, y, w, H, fill=RULE, name="track")
        _rect(s, x, y, w * spec[1], H, fill=ACCENT, name="fill")
    elif kind == "span":                        # ("span", from_fraction, to_fraction, caption)
        _rect(s, x, y, w, H, fill=RULE, name="track")
        _rect(s, x + w * spec[1], y, w * (spec[2] - spec[1]), H, fill=ACCENT, name="fill")
    mono(s, x, y + H + 0.1, w, spec[-1], 10, color=MUTED, h=0.45)


# ---------------------------------------------------------------- slide types
def title_slide(prs, kicker, title_lines, subtitle, authors, meta):
    s = _new(prs)
    mono(s, 0.7, 0.55, 10.0, kicker, 10)
    paras = [{"runs": _marked(ln, 54, False, font=BLACK), "line_spacing": 0.92} for ln in title_lines]
    _text(s, 0.7, 1.05, 11.5, 2.7, paras, name="title")
    _text(s, 0.7, 3.95, 8.6, 0.8, [{"runs": [(subtitle, {"size": 18, "color": INK})]}], name="subtitle")
    _text(s, 0.7, 4.85, 9.5, 0.7, [{"runs": [(a, {"size": 14, "bold": True, "color": INK})], "space_after": 3} for a in authors], name="authors")
    mono(s, 0.7, 5.6, 9.0, meta, 10)
    stairs(s, 0.0, 7.3, 6.4, rows=5)
    _META.append((s, "title"))
    return s


def section_slide(prs, label, title, subtitle=""):
    s = _new(prs)
    mono(s, 0.7, 0.55, 6.0, label, 10)
    _text(s, 0.7, 2.0, 11.0, 1.6, [{"runs": _marked(title, 54, False, font=BLACK), "line_spacing": 0.92}], name="title")
    if subtitle:
        _text(s, 0.7, 3.6, 9.0, 0.8, [{"runs": [(subtitle, {"size": 18, "color": MUTED})]}])
    stairs(s, 0.0, 7.1, 7.5)
    _META.append((s, "section"))
    return s


def content_slide(prs, title, sub=None, source=None, tag=None, notes=None):
    s = _new(prs)
    size = 30
    L = text_lines(title, "bold", size, CW, 0.985)
    if L == 1 and _font("bold", size).getlength(plain(title)) / 10 > 0.9 * CW * 72:
        size = 28
    if L > 2:
        size = 26; L = text_lines(title, "bold", size, CW, 0.985)
    if L > 2:
        WARNINGS.append(f"title too long ({L} lines): {plain(title)[:60]}")
    _text(s, MX, 0.5, CW, L * lh(size, 1.05), [{"runs": _marked(title, size, True), "line_spacing": 0.95}], name="title")
    if tag:
        mono(s, MX, 0.2, CW, tag.upper(), 10, align=PP_ALIGN.LEFT, h=0.25, name="tag")
    if sub:
        if text_lines(sub, "reg", 14, CW) > 1:
            WARNINGS.append(f"subtitle wraps: {sub[:60]}")
        _text(s, MX, 0.5 + L * lh(size, 1.05) * 0.95 + 0.14, CW, 0.3, [{"runs": [(sub, {"size": 14, "color": MUTED})]}], name="subtitle")
    if source:
        if text_lines(source, "mono", 10, 10.2, 1.0) > 2:
            WARNINGS.append(f"source too long: {source[:50]}")
        _text(s, MX, 6.68, 10.2, 0.46, [{"runs": [(source, {"size": 10, "font": MONO, "color": MUTED})]}], "bottom", name="source")
    title_bottom = 0.5 + L * lh(size, 1.05) * 0.95
    s._top = (title_bottom + 0.14 + 0.3 + 0.22) if sub else (title_bottom + 0.35)
    if notes:
        s.notes_slide.notes_text_frame.text = notes
    _META.append((s, "content"))
    return s


def cream_image(path, outdir="outputs/deck/cream"):
    os.makedirs(outdir, exist_ok=True)
    out = os.path.join(outdir, hashlib.md5((path + "v2crop").encode()).hexdigest()[:8] + "_" + os.path.splitext(os.path.basename(path))[0] + ".png")
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(path):
        return out
    im = Image.open(path).convert("RGBA")
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
    rgb_im = bg.convert("RGB")
    # bounding box of everything that is not white, plus a small padding
    diff = ImageChops.difference(rgb_im, Image.new("RGB", rgb_im.size, (255, 255, 255))).convert("L").point(lambda v: 255 if v > 14 else 0)
    box = diff.getbbox()
    if box:
        pad = int(0.012 * max(rgb_im.size))
        box = (max(box[0] - pad, 0), max(box[1] - pad, 0), min(box[2] + pad, rgb_im.size[0]), min(box[3] + pad, rgb_im.size[1]))
        rgb_im = rgb_im.crop(box)
    ImageChops.multiply(rgb_im, Image.new("RGB", rgb_im.size, (255, 248, 232))).save(out)
    return out


def _place(s, path, x, y, w, h, framed):
    iw, ih = Image.open(path).size
    r = min(w / iw, h / ih)
    pw, ph = iw * r, ih * r
    px, py = x + (w - pw) / 2, y + (h - ph) / 2
    pic = s.shapes.add_picture(path, Inches(px), Inches(py), Inches(pw), Inches(ph))
    if framed:
        pic.line.color.rgb = rgb(INK)
        pic.line.width = Pt(1.5)


def image_slide(prs, title, image, takeaway=None, sub=None, source=None, tag=None, notes=None, framed=False):
    s = content_slide(prs, title, sub, source, tag, notes)
    top = s._top
    iw = 8.55 if takeaway else CW
    _place(s, image if framed else cream_image(image), MX, top, iw, BOTTOM - top, framed)
    if takeaway:
        px, pw, full = MX + iw + 0.3, CW - iw - 0.3, BOTTOM - top
        inner = pw - 0.4
        size = 14
        need = lh(10, 1.3) + 0.12 + sum(text_lines(t, "reg", size, inner) * lh(size, 1.2) + 0.1 for t in takeaway)
        if need > full - 0.4:
            WARNINGS.append(f"takeaway panel too tall ({need:.2f} in for {full - 0.4:.2f}): {title[:50]}")
        ph = min(full, max(need + 0.55, 2.4))
        top = max(top, top + (full - ph) / 2 - 0.2)
        _rect(s, px, top, pw, ph, line=INK, line_w=1.5, name="takeaway panel")
        paras = [{"runs": [("THE TAKEAWAY", {"size": 10, "font": MONO, "color": ACCENT})], "space_after": 8}]
        for i, t in enumerate(takeaway):
            paras.append({"runs": [(t, {"size": size, "bold": i == 0, "color": INK})], "space_after": 7})
        _text(s, px + 0.2, top + 0.2, inner, ph - 0.4, paras, name="takeaway")
    return s


def _rows(s, items, x, y, w, max_h, size=16, icons=None, center=True):
    """Rows separated by rules, each with a small accent square (or an icon badge); bold lead-in before the first colon."""
    off = 0.85 if icons else 0.35
    def height(sz):
        return [max(text_lines(t, "reg", sz, w - off, 0.97) * lh(sz, 1.22) + 0.34, 0.9 if icons else 0) for t in items]
    while True:
        hs = height(size)
        if sum(hs) <= max_h or size <= 14:
            break
        size -= 1
    if sum(hs) > max_h:
        WARNINGS.append(f"rows too tall ({sum(hs):.2f} in for {max_h:.2f}): {items[0][:40]}")
    yy = y + (max(0, (max_h - sum(hs)) / 2 * 0.85) if center else 0)
    for k, (t, h) in enumerate(zip(items, hs)):
        _rect(s, x, yy, w, 0.014, fill=INK, name="rule")
        if icons:
            icon(s, icons[k], x, yy + (h - 0.46) / 2, 0.46)
        else:
            _rect(s, x, yy + (h - text_lines(t, "reg", size, w - off, 0.97) * lh(size, 1.22)) / 2 + size * 1.17 / 72 / 2 - 0.075, 0.15, 0.15, fill=ACCENT, name="marker")
        m = re.match(r"^([^:]{3,62}):\s(.*)$", t, re.S)
        runs = ([(m.group(1) + ":", {"size": size, "bold": True, "color": INK}), (" " + m.group(2), {"size": size, "color": INK})]
                if m else [(t, {"size": size, "color": INK})])
        tl = text_lines(t, "reg", size, w - off, 0.97) * lh(size, 1.22)
        _text(s, x + off, yy + (h - tl) / 2, w - off - 0.05, tl + 0.05,
              [{"runs": runs, "line_spacing": 1.0}], name="row")
        yy += h
    _rect(s, x, yy, w, 0.014, fill=INK, name="rule")
    return yy


def bullets_slide(prs, title, items, sub=None, source=None, tag=None, notes=None, size=16, icons=None):
    s = content_slide(prs, title, sub, source, tag, notes)
    _rows(s, items, MX, s._top, CW, BOTTOM - s._top - 0.05, size, icons)
    return s


def statement_slide(prs, title, statement, items, sub=None, source=None, tag=None, notes=None, label="STATEMENT"):
    s = content_slide(prs, title, sub, source, tag, notes)
    size = 22
    inner = CW - 0.7
    L = text_lines(statement, "reg", size, inner)
    ph = L * lh(size, 1.3) + 0.95
    y = s._top + 0.05
    _rect(s, MX, y, CW, ph, line=INK, line_w=1.5, name="statement panel")
    mono(s, MX + 0.35, y + 0.22, 6.0, label, 10, color=ACCENT)
    runs = []
    for i, part in enumerate(re.split(r"\[\[|\]\]", statement)):
        if part:
            runs.append((part, {"size": size, "bold": bool(i % 2), "color": ACCENT if i % 2 else INK}))
    _text(s, MX + 0.35, y + 0.55, inner, L * lh(size, 1.3), [{"runs": runs, "line_spacing": 1.0}], name="statement")
    y0 = y + ph + 0.3
    _rows(s, items, MX, y0, CW, BOTTOM - y0 - 0.05, 15, center=False)
    return s


def _card_number_first(s, x, y, w, c, label_h, viz_y):
    """Number on top, rule under it, text right under the rule, bar close below the text."""
    _text(s, x, y, w, 0.75, [{"runs": [(c["num"], {"size": c.get("size", 34), "font": BLACK, "color": ACCENT})]}], "middle", name="stat")
    _rect(s, x, y + 0.85, w, 0.03, fill=INK, name="rule")
    _text(s, x, y + 1.05, w, label_h, [{"runs": [(c["label"], {"size": 14, "color": INK})], "line_spacing": 1.05}], name="stat label")
    if "viz" in c:
        _viz(s, x, viz_y, w, c["viz"])


def _card(s, x, y, w, h, c, inline):
    _rect(s, x, y, w, 0.03, fill=INK, name="rule")
    nsize = c.get("size", 36)
    _text(s, x, y + 0.2, w, 0.75, [{"runs": [(c["num"], {"size": nsize, "font": BLACK, "color": ACCENT})]}], "middle", name="stat")
    lsize = 15 if inline else 14
    if text_lines(c["label"], "reg", lsize, w) > 4:
        WARNINGS.append(f"card label too long: {c['label'][:40]}")
    _text(s, x, y + 1.1, w, 1.4, [{"runs": [(c["label"], {"size": lsize, "color": INK})], "line_spacing": 1.05}], name="stat label")
    if "viz" in c:
        _viz(s, x, y + 2.65, w, c["viz"])


def stat_slide(prs, title, cards, sub=None, source=None, tag=None, notes=None, left=None, number_first=False):
    """4 cards (number, text, optional bar): 2 x 2 next to an optional left graphic (waffle), or 4 columns."""
    s = content_slide(prs, title, sub, source, tag, notes)
    top, avail = s._top, BOTTOM - s._top
    if left:
        size = 3.6
        waffle(s, MX, top + 0.15, size, left["counts"], left["colors"])
        mono(s, MX, top + 0.15 + size + 0.14, size + 0.4, left["caption"], 10, color=INK, h=0.45)
        for i, (lab, col) in enumerate(left["legend"]):
            _rect(s, MX, top + size + 0.85 + i * 0.26, 0.13, 0.13, fill=col)
            mono(s, MX + 0.25, top + size + 0.81 + i * 0.26, size, lab, 10)
        x0 = MX + size + 0.7; gw = CW - (x0 - MX)
        gap = 0.45; cw = (gw - gap) / 2; ch = (avail - 0.2) / 2
        for i, c in enumerate(cards):
            _card(s, x0 + (i % 2) * (cw + gap), top + 0.15 + (i // 2) * (ch + 0.1), cw, ch, c, inline=True)
    else:
        k = len(cards); gap = 0.4; cw = (CW - gap * (k - 1)) / k
        if number_first:
            maxl = max(text_lines(c["label"], "reg", 14, cw) for c in cards)
            label_h = maxl * lh(14, 1.1) + 0.05
            viz_rel = 1.05 + label_h + 0.3                  # bars sit right under the longest text
            block = viz_rel + 0.2 + 0.1 + 0.4               # bar + caption
            y0 = top + max(0, (avail - block) / 2 * 0.9)
            for i, c in enumerate(cards):
                _card_number_first(s, MX + i * (cw + gap), y0, cw, c, label_h, y0 + viz_rel)
        else:
            ch = 3.55
            y0 = top + max(0, (avail - ch) / 2 * 0.9)
            for i, c in enumerate(cards):
                _card(s, MX + i * (cw + gap), y0, cw, ch, c, inline=False)
    return s


def _cell_border(cell, side, color, width_pt):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.findall(qn(f"a:{side}")):
        tcPr.remove(old)
    ln = etree.SubElement(tcPr, qn(f"a:{side}"), w=str(int(width_pt * 12700)), cap="flat", cmpd="sng", algn="ctr")
    if color:
        sf = etree.SubElement(ln, qn("a:solidFill")); etree.SubElement(sf, qn("a:srgbClr"), val=color)
        etree.SubElement(ln, qn("a:prstDash"), val="solid")
    else:
        etree.SubElement(ln, qn("a:noFill"))
    tcPr.remove(ln); tcPr.insert({"lnL": 0, "lnR": 1, "lnT": 2, "lnB": 3}[side], ln)


def table_slide(prs, title, header, rows, col_widths=None, sub=None, source=None, tag=None, notes=None, size=14):
    s = content_slide(prs, title, sub, source, tag, notes)
    n = len(rows) + 1
    avail = BOTTOM - s._top
    rh = min(0.62, (avail - 0.12) / n)
    fs = min(18, size + 2) if (n <= 7 and rh >= 0.55) else (size if rh >= 0.42 else (12 if rh >= 0.3 else 11))
    ty = s._top + max(0, (avail - rh * n) / 2 * 0.8)
    gf = s.shapes.add_table(n, len(header), Inches(MX), Inches(ty), Inches(CW), Inches(rh * n))
    gf.name = "table"
    tbl = gf.table
    tblPr = gf._element.graphic.graphicData.tbl.tblPr
    tblPr.set("firstRow", "0"); tblPr.set("bandRow", "0")
    sid = tblPr.find(qn("a:tableStyleId"))
    if sid is None:
        sid = etree.SubElement(tblPr, qn("a:tableStyleId"))
    sid.text = "{2D5ABB26-0587-4C30-8999-92F81FD0307C}"       # No Style, No Grid
    if col_widths:
        tot = sum(col_widths)
        for j, cwid in enumerate(col_widths):
            tbl.columns[j].width = Inches(CW * cwid / tot)
    for i in range(n):
        tbl.rows[i].height = Inches(rh)
        for j in range(len(header)):
            cell = tbl.cell(i, j)
            cell.margin_left = Inches(0.05 if j == 0 else 0.1); cell.margin_right = Inches(0.05)
            cell.margin_top = cell.margin_bottom = Inches(0.03)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            val = header[j] if i == 0 else rows[i - 1][j]
            is_w = i > 0 and str(rows[i - 1][0]).startswith("Wizz")
            tf = cell.text_frame; tf.word_wrap = True
            p = tf.paragraphs[0]; r = p.add_run(); r.text = str(val)
            f = r.font
            if i == 0:
                f.name, f.size, f.bold, f.color.rgb = MONO, Pt(10), False, rgb(MUTED)
                r.text = str(val).upper()
            else:
                f.name, f.size, f.bold = HEAD, Pt(fs), is_w or j == 0
                f.color.rgb = rgb(ACCENT if is_w else INK)
            for side in ("lnL", "lnR", "lnT"):
                _cell_border(cell, side, None, 0)
            _cell_border(cell, "lnB", INK if i == 0 else RULE, 1.5 if i == 0 else 0.75)
            if is_w:
                cell.fill.solid(); cell.fill.fore_color.rgb = rgb(PINK)
            else:
                cell.fill.background()
    return s


def finalize(prs):
    """Footer pass once the slide count is known: segmented progress bar and page number."""
    total = len(_META)
    gap = 0.03; seg = (CW - gap * (total - 1)) / total
    for i, (s, kind) in enumerate(_META):
        if kind == "title":
            continue
        for k in range(total):
            col = INK if k < i else (ACCENT if k == i else RULE)
            _rect(s, MX + k * (seg + gap), 7.22, seg, 0.06, fill=col, name="progress")
        mono(s, SW - MX - 1.6, 6.9, 1.6, f"{i + 1:02d} / {total}", 10, align=PP_ALIGN.RIGHT, anchor="bottom", h=0.25, name="page number")
