"""SVG edit surface: the same plan emitted as absolute-unit (px) SVG text."""
from __future__ import annotations

from xml.sax.saxutils import escape

from .fonts import register
from .plan import PAD
from .qr import matrix
from .spec import PALETTE_HEX, PAGE_H, PAGE_W, SAFE_RECT, TRIM_RECT, field_spec
from .textfit import fit, line_baselines

U = 72.0 / 25.4  # one SVG user unit = 1 pt
FAMILY = {
    "han": "Noto Sans SC, Source Han Sans CN, Microsoft YaHei, sans-serif",
    "latin": "Noto Sans, Arial, Helvetica, sans-serif",
    "latin_bold": "Noto Sans, Arial, Helvetica, sans-serif",
}
FONT_NAME = {"han": "Han", "latin": "Latin", "latin_bold": "LatinBold"}


def _n(value):
    return ("%.2f" % value).rstrip("0").rstrip(".")


def _mm(value):
    return value * U


def _shape(parts, index, shape):
    ident = "shape-%02d" % index
    op = shape["op"]
    if op in ("rect", "roundrect"):
        x0, y0, x1, y1 = shape["box"]
        if x0 < -0.01 or y0 < -0.01 or x1 > PAGE_W + 0.01 or y1 > PAGE_H + 0.01:
            raise ValueError("shape %d leaves the page: %s" % (index, shape["box"]))
        fill = PALETTE_HEX[shape["fill"]] if shape["fill"] else "none"
        stroke = PALETTE_HEX[shape["stroke"]] if shape["stroke"] else "none"
        parts.append(
            '    <rect id="%s" x="%s" y="%s" width="%s" height="%s" rx="%s" fill="%s" '
            'stroke="%s" stroke-width="%s"/>'
            % (ident, _n(_mm(x0)), _n(_mm(PAGE_H - y1)), _n(_mm(x1 - x0)), _n(_mm(y1 - y0)),
               _n(_mm(shape.get("radius") or 0)), fill, stroke, _n(_mm(shape.get("width") or 0))),
        )
    elif op == "line":
        (x0, y0), (x1, y1) = shape["p1"], shape["p2"]
        parts.append(
            '    <line id="%s" x1="%s" y1="%s" x2="%s" y2="%s" stroke="%s" stroke-width="%s"/>'
            % (ident, _n(_mm(x0)), _n(_mm(PAGE_H - y0)), _n(_mm(x1)), _n(_mm(PAGE_H - y1)),
               PALETTE_HEX[shape["stroke"]], _n(_mm(shape["width"]))),
        )
    elif op == "polyline":
        points = " ".join("%s,%s" % (_n(_mm(x)), _n(_mm(PAGE_H - y))) for x, y in shape["points"])
        parts.append(
            '    <polyline id="%s" points="%s" fill="none" stroke="%s" stroke-width="%s" '
            'stroke-linejoin="round"/>'
            % (ident, points, PALETTE_HEX[shape["stroke"]], _n(_mm(shape["width"]))),
        )
    elif op == "circle":
        (cx, cy), radius = shape["center"], shape["radius"]
        parts.append(
            '    <circle id="%s" cx="%s" cy="%s" r="%s" fill="%s"/>'
            % (ident, _n(_mm(cx)), _n(_mm(PAGE_H - cy)), _n(_mm(radius)), PALETTE_HEX[shape["fill"]]),
        )
    else:
        raise ValueError("unsupported shape op: %s" % op)


def _text_element(field, ident, x, y, size, tracking, color, anchor, family, content, extra):
    return ('    <text id="%s" data-field="%s" x="%s" y="%s" font-family="%s" font-size="%spt" '
            'letter-spacing="%spt" fill="%s" text-anchor="%s"%s>%s</text>'
            % (ident, field, _n(x), _n(y), family, _n(size), _n(tracking),
               PALETTE_HEX[color], anchor, extra, escape(content)))

def field_family(field):
    return field_spec(field)["font"]


def render(plan, editable=True, guides=False):
    """Return a standalone SVG string for one card side, one text object per visual line."""
    register()
    parts = []
    parts.append(
        '<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="%spt" height="%spt" '
        'viewBox="0 0 %s %s">'
        % (_n(_mm(PAGE_W)), _n(_mm(PAGE_H)), _n(_mm(PAGE_W)), _n(_mm(PAGE_H))),
    )
    parts.append("  <title>%s %s</title>" % (plan["scheme"], plan["side"]))
    parts.append(
        '  <rect id="bleed" x="0" y="0" width="%s" height="%s" fill="%s"/>'
        % (_n(_mm(PAGE_W)), _n(_mm(PAGE_H)), PALETTE_HEX["paper"]),
    )
    parts.append('  <g id="artwork">')
    for index, shape in enumerate(plan["shapes"], start=1):
        _shape(parts, index, shape)
    parts.append('  </g>')
    parts.append('  <g id="texts">')
    for item in plan["texts"]:
        field = item["field"]
        spec = field_spec(field)
        x0, y0, x1, y1 = item["box"]
        size, lines, tracking = fit(str(plan["values"][field]), spec, x1 - x0, y1 - y0,
                                    FONT_NAME[item["font"]], pad_mm=PAD)
        first = (_mm(PAGE_H) - (line_baselines(item["box"], size, len(lines))[0]) * U)
        step = size * 1.28
        anchor = {"left": "start", "center": "middle", "right": "end"}[item["align"]]
        anchor_x = {"left": x0, "center": (x0 + x1) / 2.0, "right": x1 - 0.45}[item["align"]]
        extra = ""
        if editable:
            extra = ' data-max-chars="%s" data-min-pt="%s" data-max-lines="%s"' % (
                spec["max_chars"], spec["min_pt"], spec["max_lines"])
        for index, line in enumerate(lines):
            ident = "field-%s" % field if len(lines) == 1 else "field-%s-%d" % (field, index + 1)
            parts.append(_text_element(field, ident, _mm(anchor_x), first + index * step, size,
                                       tracking, item["color"], anchor, FAMILY[field_family(field)],
                                       line, extra))
    parts.append("  </g>")
    if plan.get("qr"):
        block = plan["qr"]
        grid = matrix(block["payload"], block["border"])
        n = len(grid)
        module = _mm(block["size"]) / n
        parts.append('  <g id="qr" transform="translate(%s %s) scale(%s)">'
                     % (_n(_mm(block["x"])), _n(_mm(PAGE_H - block["y"] - block["size"])), _n(module)))
        for row_index, row in enumerate(grid):
            y = n - 1 - row_index
            run_start = None
            for col_index, dark in enumerate(list(row) + [False]):
                if dark and run_start is None:
                    run_start = col_index
                elif not dark and run_start is not None:
                    parts.append('    <rect x="%d" y="%d" width="%d" height="1" fill="#000000"/>'
                                 % (run_start, y, col_index - run_start))
                    run_start = None
        parts.append("  </g>")
    if guides:
        tx0, ty0, tx1, ty1 = TRIM_RECT
        sx0, sy0, sx1, sy1 = SAFE_RECT
        parts.append('  <rect id="trim-guide" x="%s" y="%s" width="%s" height="%s" fill="none" '
                     'stroke="#C00000" stroke-width="0.6"/>'
                     % (_n(_mm(tx0)), _n(_mm(PAGE_H - ty1)), _n(_mm(tx1 - tx0)), _n(_mm(ty1 - ty0))))
        parts.append('  <rect id="safe-guide" x="%s" y="%s" width="%s" height="%s" fill="none" '
                     'stroke="#0070C0" stroke-width="0.6" stroke-dasharray="4 3"/>'
                     % (_n(_mm(sx0)), _n(_mm(PAGE_H - sy1)), _n(_mm(sx1 - sx0)), _n(_mm(sy1 - sy0))))
    parts.append("</svg>")
    return "\n".join(parts) + "\n"