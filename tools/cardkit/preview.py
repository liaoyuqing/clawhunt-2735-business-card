"""Offline preview check built on PyMuPDF's SVG import: geometry plus a rendered sidecar."""
from __future__ import annotations

import re
from pathlib import Path

import fitz

MM = 72.0 / 25.4


def pt_units(svg_text):
    """Return a copy whose root width/height are expressed in points."""
    return re.sub(
        r'(width|height)="([0-9.]+)mm"',
        lambda match: '%s="%.3f"' % (match.group(1), float(match.group(2)) * MM),
        svg_text,
        count=2,
    )


def load(svg_text):
    return fitz.open(stream=pt_units(svg_text).encode("utf-8"), filetype="svg")


def render_png(svg_text, png_path, dpi=150):
    document = load(svg_text)
    document[0].get_pixmap(dpi=dpi).save(str(png_path))
    return Path(png_path).stat().st_size
