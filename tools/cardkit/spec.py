"""Geometry, palette and editable field specification for the member-space business card."""
from __future__ import annotations

MM = 72.0 / 25.4  # PostScript points per millimetre

TRIM_W, TRIM_H = 90.0, 54.0          # finished card, millimetres
BLEED = 2.0                          # bleed on every edge
SAFE = 4.0                           # safe area inside the trim
PAGE_W = TRIM_W + 2 * BLEED          # 94 mm
PAGE_H = TRIM_H + 2 * BLEED          # 58 mm

# Rectangles are (x0, y0, x1, y1) in millimetres, origin at page bottom-left.
TRIM_RECT = (BLEED, BLEED, BLEED + TRIM_W, BLEED + TRIM_H)
SAFE_RECT = (BLEED + SAFE, BLEED + SAFE, PAGE_W - BLEED - SAFE, PAGE_H - BLEED - SAFE)

# CMYK values (0..1). DeviceCMYK only: no RGB or spot colour is emitted by the renderer.
PALETTE = {
    "ink": (0.85, 0.45, 0.45, 0.45),      # deep teal, primary text
    "ink_soft": (0.55, 0.30, 0.30, 0.22), # secondary text
    "brass": (0.10, 0.32, 0.72, 0.08),    # accent / logo, foil target
    "rule": (0.30, 0.16, 0.16, 0.10),     # hairlines
    "paper": (0.0, 0.0, 0.0, 0.0),        # unprinted paper
}
# Approximate hex equivalents, only used by the SVG edit surface (see PRINT-SPEC.md).
PALETTE_HEX = {
    "ink": "#16332F",
    "ink_soft": "#5E7671",
    "brass": "#B08A3E",
    "rule": "#BFB4A6",
    "paper": "#FFFFFF",
}

CATALOG = {
    "scheme-a": {
        "name": "Scheme A",
        "description": "Front: Chinese contact block. Back: English contact block. Accent bar bleeds on the outer edge.",
    },
    "scheme-b": {
        "name": "Scheme B",
        "description": "Front: large horizontal lockup. Back: Chinese and English information in two columns.",
    },
}

# Every editable text property of the card component. Values are validated against
# max_chars / max_lines by the build and by tools/check_ac2_editable.py.
FIELDS = {
    "wordmark":   {"label": "Latin lockup",        "max_chars": 16, "nominal_pt": 6.4, "min_pt": 6.4, "max_lines": 1, "font": "latin", "tracking": 1.9, "fit": "shrink-then-track"},
    "brand_zh":   {"label": "Chinese lockup",      "max_chars": 8,  "nominal_pt": 6.4, "min_pt": 6.0, "max_lines": 1, "font": "han",   "tracking": 0.0},
    "name_zh":    {"label": "Name (Chinese)",      "max_chars": 4,  "nominal_pt": 15.0, "min_pt": 10.0, "max_lines": 1, "font": "han",   "tracking": 0.4},
    "name_en":    {"label": "Name (English)",      "max_chars": 24, "nominal_pt": 13.5, "min_pt": 10.8, "max_lines": 2, "font": "latin", "tracking": 0.2, "fit": "shrink-then-wrap"},
    "title_zh":   {"label": "Title (Chinese)",     "max_chars": 48, "nominal_pt": 8.4,  "min_pt": 6.0, "max_lines": 2, "font": "han",   "tracking": 0.2},
    "date_line":  {"label": "Issue date",          "max_chars": 24, "nominal_pt": 6.0,  "min_pt": 6.0, "max_lines": 1, "font": "latin", "tracking": 0.1},
    "title_en":   {"label": "Title (English)",     "max_chars": 64, "nominal_pt": 8.0,  "min_pt": 6.0, "max_lines": 1, "font": "latin", "tracking": 0.1, "fit": "shrink-then-wrap"},
    "dept_zh":    {"label": "Department (Chinese)","max_chars": 24, "nominal_pt": 7.0,  "min_pt": 6.0, "max_lines": 3, "font": "han",   "tracking": 0.2},
    "dept_en":    {"label": "Department (English)","max_chars": 48, "nominal_pt": 7.0,  "min_pt": 6.0, "max_lines": 3, "font": "latin", "tracking": 0.1, "fit": "shrink-then-wrap"},
    "mobile":     {"label": "Mobile",              "max_chars": 20, "nominal_pt": 6.8,  "min_pt": 6.0, "max_lines": 1, "font": "latin", "tracking": 0.1},
    "landline":   {"label": "Landline",            "max_chars": 20, "nominal_pt": 6.8,  "min_pt": 6.0, "max_lines": 1, "font": "latin", "tracking": 0.1},
    "email":      {"label": "Email",               "max_chars": 40, "nominal_pt": 6.8,  "min_pt": 6.0, "max_lines": 1, "font": "latin", "tracking": 0.0, "fit": "shrink-then-track"},
    "address_zh": {"label": "Address (Chinese)",   "max_chars": 40, "nominal_pt": 6.8,  "min_pt": 6.0, "max_lines": 2, "font": "han",   "tracking": 0.0},
    "address_en": {"label": "Address (English)",   "max_chars": 80, "nominal_pt": 6.6,  "min_pt": 6.0, "max_lines": 2, "font": "latin", "tracking": 0.0, "fit": "shrink-then-wrap"},
    "tagline":    {"label": "Tagline",             "max_chars": 30, "nominal_pt": 6.2,  "min_pt": 6.0, "max_lines": 1, "font": "han",   "tracking": 0.6},
}

# Auxiliary field carrying the Latin name inside the white knockout of name_zh: the white-out
# is implemented as opaque paper-coloured text, never as a white rectangle. It is fixed by the
# name_zh edit and is not one of the 15 editable properties.
WD_FIELD = {"label": "Latin name inside name_zh", "max_chars": 24, "nominal_pt": 9.0, "min_pt": 6.0,
            "max_lines": 1, "font": "latin", "tracking": 0.0, "fit": "shrink-then-track"}

# Fields that carry contact data and are policed by the fictional-data check.
CONTACT_FIELDS = ("mobile", "landline", "email", "address_zh", "address_en")

MIN_FONT_PT = 6.0
LEADING = 1.28
ASCENT = 0.88


def mm_rect_to_pt(rect):
    """Convert an (x0, y0, x1, y1) millimetre rectangle to PostScript points."""
    return tuple(v * MM for v in rect)


AUXILIARY = ("card_url", "name_en_wd")


def field_spec(key):
    """Declared limits for one field; the auxiliary Latin name has its own spec."""
    if key == "name_en_wd":
        return WD_FIELD
    return FIELDS[key]


def validate_fields(values):
    """Raise ValueError when a sample exceeds the declared field limits."""
    for key, value in values.items():
        if key in AUXILIARY:
            continue
        if key not in FIELDS:
            if key == "name_en_wd":
                continue
            raise ValueError(f"unknown field: {key}")
        spec = FIELDS[key]
        text = str(value)
        if not text.strip():
            raise ValueError(f"field {key} is empty")
        if len(text) > spec["max_chars"]:
            raise ValueError(
                f"field {key} has {len(text)} chars, limit is {spec['max_chars']}"
            )
    missing = [k for k in FIELDS if k not in values]
    if missing:
        raise ValueError(f"sample is missing fields: {missing}")