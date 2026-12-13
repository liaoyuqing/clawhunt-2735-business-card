"""Text wrapping and auto-fit rules shared by the PDF and SVG renderers."""
from __future__ import annotations

import re

from reportlab.pdfbase import pdfmetrics

from .spec import ASCENT, LEADING, MIN_FONT_PT

_LATIN = re.compile(r"[A-Za-z0-9@._:/\-+&%#\u00c0-\u024f]+|\s+|.", re.UNICODE)
_NO_LINE_START = set("，。、；：）》」』！？%,.;:)]}!?/")


def tokens(text):
    """Split text into breakable units: Latin words stay whole, CJK breaks per glyph."""
    out = []
    for match in _LATIN.finditer(text):
        piece = match.group(0)
        out.append(" " if piece.isspace() else piece)
    return out


def text_width(text, font, size, tracking=0.0):
    width = pdfmetrics.stringWidth(text, font, size)
    if tracking and len(text) > 0:
        width += tracking * (len(text) - 1)
    return width


def wrap(text, font, size, width_pt, tracking=0.0):
    """Greedy wrap. Returns a list of visual lines that each fit width_pt."""
    lines = []
    current = ""
    for token in tokens(text):
        if token == " ":
            if current:
                current += " "
            continue
        candidate = current + token
        if text_width(candidate, font, size, tracking) <= width_pt - 1e-6:
            current = candidate
        elif (current.strip() and len(current.strip().split(" ")) > 1
              and text_width(current.rstrip(" "), font, size, tracking) + text_width(token, font, size, tracking) <= width_pt):
            # Run-on line break for single Latin words that are longer than the box.
            lines.append(current.rstrip())
            current = token
        elif not current.strip():
            # A single unit is wider than the box even on its own: split it glyph by glyph.
            chunk = ""
            for char in token:
                if text_width(chunk + char, font, size, tracking) <= width_pt - 1e-6:
                    chunk += char
                else:
                    if not chunk:
                        raise ValueError(f"glyph wider than box: {char!r}")
                    lines.append(chunk)
                    chunk = char
            current = chunk
        elif token in _NO_LINE_START:
            # Never leave closing punctuation at the start of a line: move it back.
            lines.append(current.rstrip())
            current = token
        else:
            lines.append(current.rstrip())
            current = token
    if current.strip():
        lines.append(current.rstrip())
    return [line for line in lines if line]


def _tracked_fits(text, font, size, width_pt):
    """Return the compacted tracking that makes text fit width_pt at size, or None.

    Compaction is clamped to [-1.2, 0] pt so the line stays legible; when even the clamped
    tracking leaves the line too wide the caller must step the size down instead.
    """
    extra = text_width(text, font, size, 0.0) - width_pt  # positive = too wide
    if extra <= 0:
        return 0.0
    per_gap = -extra / max(len(text) - 1, 1)
    if per_gap < -1.2:
        return None
    return round(per_gap, 2)


def fit(text, field_spec, box_w_mm, box_h_mm, font, pad_mm=0.6):
    """Apply the auto-fit rule for one field inside one box.

    1. Single-line fields never wrap: step the size down from nominal to the field
       minimum (never below 6 pt), then compact the letter spacing within -1.2 pt.
    2. Multi-line fields shrink first and only then wrap, up to the stated line
       count and the box height, never below 6 pt.
    Returns (size_pt, lines, tracking_pt).
    """
    # Keep a little ink slop: the measured glyph box of a line can reach past its advance width.
    width_pt = max((box_w_mm - 2 * pad_mm - 0.2) * 72.0 / 25.4, 12.0)
    height_pt = box_h_mm * 72.0 / 25.4
    nominal = float(field_spec["nominal_pt"])
    max_lines = int(field_spec["max_lines"])
    minimum = max(float(field_spec["min_pt"]), MIN_FONT_PT)
    tracking = float(field_spec.get("tracking", 0.0))
    count = int(round((nominal - minimum) / 0.2)) + 1
    chosen = None
    for step in range(count):
        size = round(nominal - 0.2 * step, 2)
        if size < minimum - 1e-9:
            continue
        if max_lines == 1:
            used = _tracked_fits(text, font, size, width_pt)
            if used is not None:
                return size, [text], used
            continue
        rows = wrap(text, font, size, width_pt, 0.0)
        if len(rows) > max_lines:
            continue
        block = len(rows) * size * LEADING
        if block > height_pt + 1e-6:
            continue
        chosen = (size, rows, tracking)
        break
    if chosen is not None:
        return chosen
    fail = ["text does not fit: %r needs more than %d line(s) at %.1f pt in %.1f x %.1f pt"
            % (text, max_lines, minimum, width_pt, height_pt)]
    raise ValueError(fail[0])

def line_baselines(box, size, line_count):
    """Baselines for a top-aligned text box, in millimetres from the page bottom."""
    x0, y0, x1, y1 = box
    mm = 25.4 / 72.0
    step = size * LEADING * mm
    need = ASCENT * size * mm + (line_count - 1) * step
    top = min(y1, y0 + need) if need > y1 - y0 else y1
    first = top - size * ASCENT * mm
    return [first - index * step for index in range(line_count)]