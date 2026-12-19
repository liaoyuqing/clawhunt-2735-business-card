"""Layout plans for both card schemes. Geometry is millimetres, origin bottom-left.

Every text box lives inside the safe area (6, 6) - (86, 50) with a 0.2 mm guard; the trim box
is (2, 2) - (92, 56) on the 94 x 58 mm sheet, and bleed graphics may run to the page edge.
"""
from __future__ import annotations

from .spec import BLEED, PAGE_H, PAGE_W, SAFE_RECT, TRIM_RECT, field_spec, validate_fields

PAD = 0.6  # inner padding inside a text box, millimetres


def _text(field, box, align="left", color="ink", font=None):
    return {
        "field": field,
        "box": box,
        "align": align,
        "color": color,
        "font": font or field_spec(field)["font"],
        "tracking": field_spec(field).get("tracking", 0.0),
    }


def _rect(box, fill=None, stroke=None, width=0.0, radius=0.0):
    return {"op": "roundrect" if radius else "rect", "box": box, "fill": fill,
            "stroke": stroke, "width": width, "radius": radius}


def _line(p1, p2, color="rule", width=0.3):
    return {"op": "line", "p1": p1, "p2": p2, "stroke": color, "width": width}


def _rule(p1, p2, color="rule", width=0.25):
    return _line(p1, p2, color, width)


def _circle(center, radius, fill="brass"):
    return {"op": "circle", "center": center, "radius": radius, "fill": fill}


def _polyline(points, color="ink", width=0.5):
    return {"op": "polyline", "points": points, "stroke": color, "width": width}


def logo_mark(x, y, size):
    """Geometric mark: a brass frame, two nodes and a connector that reads as a space plan."""
    s = size
    shapes = [
        _rect((x, y, x + s, y + s), stroke="brass", width=0.9, radius=0.9),
        _polyline([(x + s * 0.26, y + s * 0.72), (x + s * 0.26, y + s * 0.30),
                   (x + s * 0.74, y + s * 0.30)], color="ink", width=0.55),
        _circle((x + s * 0.26, y + s * 0.72), s * 0.075, "brass"),
        _circle((x + s * 0.74, y + s * 0.30), s * 0.075, "ink"),
        _circle((x + s * 0.74, y + s * 0.72), s * 0.055, "ink_soft"),
    ]
    return shapes


def qr_block(x, y, size, payload):
    return {"x": x, "y": y, "size": size, "payload": payload, "border": 4}


def _accent_shapes():
    return [_rect((0.0, 0.0, 1.8, PAGE_H), fill="ink")]


def scheme_a_front(values):
    """Front: brand lockup on top, identity block and contact rows below, QR at the foot."""
    shapes = _accent_shapes() + logo_mark(7.0, 40.8, 3.6)
    shapes.append(_line((6.8, 39.8), (85.2, 39.8), "rule", 0.35))
    texts = [
        _text("wordmark", (11.8, 40.6, 44.0, 44.6)),
        _text("brand_zh", (50.0, 40.6, 85.2, 44.6), align="right"),
        _text("name_zh", (6.8, 33.0, 56.0, 38.6)),
        _text("title_zh", (6.8, 26.0, 60.0, 32.0)),
        _text("dept_zh", (6.8, 23.0, 56.0, 26.2), color="ink_soft"),
        _text("mobile", (6.8, 19.4, 56.0, 21.8), color="ink_soft"),
        _text("landline", (6.8, 16.2, 56.0, 18.6), color="ink_soft"),
        _text("email", (6.8, 13.0, 56.0, 15.4), color="ink_soft"),
        _text("address_zh", (6.8, 6.3, 58.0, 12.0), color="ink_soft"),
        _text("tagline", (58.0, 36.4, 85.2, 39.0), align="right", color="ink_soft"),
    ]
    return {"shapes": shapes, "texts": texts,
            "qr": qr_block(70.0, 20.0, 12.0, values["card_url"])}


def scheme_a_back(values):
    """Back of scheme A: the same grid carried in English."""
    shapes = [_rect((92.2, 0.0, 94.0, PAGE_H), fill="ink")] + logo_mark(7.0, 40.8, 3.6)
    shapes.append(_line((6.8, 39.8), (85.2, 39.8), "rule", 0.35))
    texts = [
        _text("wordmark", (11.8, 40.6, 44.0, 44.6)),
        _text("tagline", (52.0, 40.9, 85.2, 44.5), align="right", color="ink_soft"),
        _text("name_en", (6.8, 33.0, 62.0, 39.0)),
        _text("title_en", (6.8, 28.2, 62.0, 32.4)),
        _text("dept_en", (6.8, 23.0, 62.0, 27.6), color="ink_soft"),
        _text("mobile", (6.8, 18.8, 62.0, 21.2), color="ink_soft"),
        _text("landline", (6.8, 15.6, 62.0, 18.0), color="ink_soft"),
        _text("email", (6.8, 12.4, 64.0, 14.8), color="ink_soft"),
        _text("address_en", (6.8, 6.3, 85.2, 11.8), color="ink_soft"),
        _text("date_line", (66.0, 12.4, 85.2, 14.8), color="ink_soft"),
    ]
    return {"shapes": shapes, "texts": texts,
            "qr": qr_block(70.0, 20.0, 12.0, values["card_url"])}


def scheme_b_front(values):
    """Front of scheme B: the large horizontal lockup with the name block underneath."""
    # The whole front is centred on the safe area (x = 46.0 mm): the logo, the
    # three-line brand lockup and the four-line identity block share one axis.
    shapes = [_rect(SAFE_RECT, stroke="rule", width=0.35)] + logo_mark(40.6, 38.2, 10.8)
    texts = [
        _text("wordmark", (21.0, 34.2, 71.0, 37.6), align="center"),
        _text("brand_zh", (25.0, 31.0, 67.0, 34.2), align="center", color="ink_soft"),
        _text("tagline", (21.0, 27.8, 71.0, 30.6), align="center", color="ink_soft"),
        _text("name_zh", (6.8, 20.4, 85.2, 25.6), align="center"),
        _text("name_en", (6.8, 14.4, 85.2, 19.8), align="center", color="ink_soft"),
        _text("title_zh", (6.8, 10.4, 85.2, 14.2), align="center"),
        _text("dept_zh", (6.8, 6.3, 85.2, 10.0), align="center", color="ink_soft"),
    ]
    return {"shapes": shapes, "texts": texts, "qr": None}


def scheme_b_back(values):
    """Back of scheme B: a left brand column and a right contact column split by a hairline."""
    shapes = [_rect((57.8, 8.6, 58.1, 41.0), fill="rule")]
    shapes += logo_mark(7.0, 41.4, 3.0)
    texts = [
        _text("name_zh", (6.8, 36.6, 56.0, 41.2)),
        _text("name_en", (6.8, 31.4, 56.0, 36.4), color="ink_soft"),
        _text("title_zh", (6.8, 25.6, 56.0, 31.2)),
        _text("title_en", (6.8, 21.4, 56.0, 25.2), color="ink_soft"),
        _text("dept_zh", (6.8, 18.2, 56.0, 21.2), color="ink_soft"),
        _text("dept_en", (6.8, 15.0, 56.0, 18.0), color="ink_soft"),
        _text("email", (6.8, 12.6, 56.0, 15.2), color="ink_soft"),
        _text("address_zh", (6.8, 6.3, 56.0, 12.0), color="ink_soft"),
        _text("tagline", (58.6, 38.4, 85.2, 41.0), align="right", color="ink_soft"),
        _text("mobile", (58.6, 18.8, 85.2, 21.8), align="right", color="ink_soft"),
        _text("landline", (58.6, 15.6, 85.2, 18.6), align="right", color="ink_soft"),
    ]
    return {"shapes": shapes, "texts": texts,
            "qr": qr_block(69.6, 22.2, 12.0, values["card_url"])}


def build_plan(scheme, side, values):
    """Return the layout plan for one card side; validates field limits first."""
    validate_fields(values)
    builders = {
        ("scheme-a", "front"): scheme_a_front,
        ("scheme-a", "back"): scheme_a_back,
        ("scheme-b", "front"): scheme_b_front,
        ("scheme-b", "back"): scheme_b_back,
    }
    try:
        builder = builders[(scheme, side)]
    except KeyError:
        raise ValueError(f"unknown scheme/side: {scheme}/{side}") from None
    body = builder(values)
    for item in body["texts"]:
        item["scheme"] = scheme
        item["side"] = side
    for item in body["texts"]:
        x0, y0, x1, y1 = item["box"]
        if x1 - x0 < 4.0 or y1 - y0 < 0.6:
            raise ValueError(f"degenerate text box for {item['field']}: {item['box']}")
        sx0, sy0, sx1, sy1 = SAFE_RECT
        if x0 < sx0 - 0.01 or y0 < sy0 - 0.01 or x1 > sx1 + 0.01 or y1 > sy1 + 0.01:
            raise ValueError(f"text box for {item['field']} leaves the safe area: {item['box']}")
    body.update({"scheme": scheme, "side": side, "values": values,
                 "page_w": PAGE_W, "page_h": PAGE_H,
                 "bleed": BLEED, "trim": TRIM_RECT, "safe": SAFE_RECT})
    return body
