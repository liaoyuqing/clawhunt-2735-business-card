"""DeviceCMYK PDF renderer for one card side (draws from a plan built by plan.py)."""
from __future__ import annotations

from reportlab.lib.colors import CMYKColor
from reportlab.pdfgen import canvas

from .fonts import register
from .plan import PAD
from .qr import matrix
from .spec import ASCENT, LEADING, MM, PALETTE
from .textfit import fit, line_baselines, text_width

FONT_NAMES = {"han": "Han", "latin": "Latin", "latin_bold": "LatinBold"}

# Right-aligned lines are inset from the box edge: the advance width the layout uses stops short of
# the final glyph's right side bearing, so the measured ink reaches a little past it.
RIGHT_INSET_MM = 0.45


def _cmyk(name):
    value = PALETTE[name]
    return CMYKColor(*value)


def _mm(value):
    return value * MM


def _setup(c):
    # Trim box and bleed box travel with the page so prepress tools can read them.
    from .spec import BLEED, SAFE, TRIM_H, TRIM_W
    c.setTrimBox((_mm(BLEED), _mm(BLEED), _mm(BLEED + TRIM_W), _mm(BLEED + TRIM_H)))
    c.setArtBox((_mm(BLEED + SAFE), _mm(BLEED + SAFE),
                 _mm(BLEED + TRIM_W - SAFE), _mm(BLEED + TRIM_H - SAFE)))


def _draw_shapes(c, shapes):
    for shape in shapes:
        op = shape["op"]
        if op in ("rect", "roundrect"):
            c.setFillColor(_cmyk(shape["fill"] or "paper"))
            x0, y0, x1, y1 = (_mm(v) for v in shape["box"])
            if op == "roundrect":
                c.roundRect(x0, y0, x1 - x0, y1 - y0, _mm(shape.get("radius", 0.0)),
                            stroke=0, fill=1)
            else:
                c.rect(x0, y0, x1 - x0, y1 - y0, stroke=0, fill=1)
        elif op == "line":
            c.setStrokeColor(_cmyk(shape["stroke"]))
            c.setLineWidth(_mm(shape["width"]))
            (x0, y0), (x1, y1) = shape["p1"], shape["p2"]
            c.line(_mm(x0), _mm(y0), _mm(x1), _mm(y1))
        elif op == "polyline":
            c.setStrokeColor(_cmyk(shape["stroke"]))
            c.setLineWidth(_mm(shape["width"]))
            path = c.beginPath()
            pts = [(_mm(x), _mm(y)) for x, y in shape["points"]]
            path.moveTo(*pts[0])
            for point in pts[1:]:
                path.lineTo(*point)
            c.drawPath(path, stroke=1, fill=0)
        elif op == "circle":
            c.setFillColor(_cmyk(shape["fill"]))
            x, y = (_mm(v) for v in shape["center"])
            c.circle(x, y, _mm(shape["radius"]), stroke=0, fill=1)
        else:
            raise ValueError(f"unsupported shape op: {op}")


def _draw_qr(c, block):
    grid = matrix(block["payload"], block["border"])
    n = len(grid)
    module = _mm(block["size"]) / n
    x0, y0 = _mm(block["x"]), _mm(block["y"])
    for row_index, row in enumerate(grid):
        # reportlab draws from the bottom-left; grid row 0 is the top row.
        y = y0 + (n - 1 - row_index) * module
        run_start = None
        for col_index, dark in enumerate(list(row) + [False]):
            if dark and run_start is None:
                run_start = col_index
            elif not dark and run_start is not None:
                c.rect(x0 + run_start * module, y, (col_index - run_start) * module,
                       module * 1.02, stroke=0, fill=1)
                run_start = None
    return n

def draw_texts(c, texts):
    """Place every text box with the auto-fit rule. Returns the boxes as placed."""
    from .spec import field_spec
    placed = []
    for item in texts:
        field = item["field"]
        spec = field_spec(field)
        font = FONT_NAMES[item["font"]]
        box = item["box"]
        width = box[2] - box[0]
        height = box[3] - box[1]
        text = str(item["text"])
        try:
            size, lines, tracking = fit(text, spec, width, height, font, pad_mm=PAD)
        except ValueError as exc:
            raise ValueError("scheme %s %s %r box=%s width=%.3f height=%.3f: %s"
                             % (item.get("scheme"), field, text, box, width, height, exc))
        c.saveState()
        c.setFont(font, size)
        c.setFillColor(_cmyk(item["color"]))
        for index, line in enumerate(lines):
            baseline = line_baselines(box, size, len(lines))[index]
            line_w = text_width(line, font, size, tracking)
            if item["align"] == "center":
                x = box[0] + (width - line_w / MM) / 2.0
            elif item["align"] == "right":
                x = box[2] - line_w / MM - RIGHT_INSET_MM
            else:
                x = box[0]
            text_obj = c.beginText()
            text_obj.setTextOrigin(_mm(x), _mm(baseline))
            text_obj.setFont(font, size)
            if tracking:
                # Compaction is negative tracking; the renderer must apply it, or the line
                # would print wider than the box the fitter measured.
                text_obj.setCharSpace(tracking)
            text_obj.textLine(line)
            c.drawText(text_obj)
        c.restoreState()
        print("PLACED", item.get("scheme"), item.get("side"), field, box, size, lines) if False else None
        placed.append({"field": field, "size": size, "lines": lines, "font": font,
                       "tracking": tracking, "box": box, "align": item["align"]})
    return placed


def render_side(path, plan, guide=False):
    """Write one card side as a single-page CMYK PDF."""
    register()
    from .spec import PAGE_W, PAGE_H
    c = canvas.Canvas(str(path), pagesize=(_mm(PAGE_W), _mm(PAGE_H)), pageCompression=1)
    c.setTitle("Member Space card %s %s" % (plan["scheme"], plan["side"]))
    c.setAuthor("Member Space Brand")
    c.setSubject("Business card, CMYK, bleed 2 mm, safe 4 mm, min type 6 pt")
    _setup(c)
    _draw_shapes(c, plan["shapes"])
    texts = []
    for item in plan["texts"]:
        entry = dict(item)
        entry["text"] = plan["values"][item["field"]]
        texts.append(entry)
    placed = draw_texts(c, texts)
    if plan.get("qr"):
        _draw_qr(c, plan["qr"])
    if guide:
        guide = plan["guide"]
        c.saveState()
        c.setStrokeColorCMYK(1, 0, 0, 0)
        c.setLineWidth(_mm(0.15))
        c.setDash([2, 1.5], 0)
        x0, y0, x1, y1 = guide["trim"]
        c.rect(_mm(x0), _mm(y0), _mm(x1 - x0), _mm(y1 - y0), stroke=1, fill=0)
        c.setStrokeColorCMYK(0, 0.6, 1, 0)
        x0, y0, x1, y1 = guide["safe"]
        c.rect(_mm(x0), _mm(y0), _mm(x1 - x0), _mm(y1 - y0), stroke=1, fill=0)
        c.restoreState()
    c.showPage()
    c.save()
    return len(placed)