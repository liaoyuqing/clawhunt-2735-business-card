"""AC1: print PDF page size 94 x 58 mm including bleed, CMYK-only ink, vector artwork.

Prints one line per page and writes docs/checks/ac1-geometry.json.
Exit code 0 when every page passes.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

EXPECT_PAGES = 12

ROOT = Path(__file__).resolve().parents[1]
SAFE_MM = (6.0, 6.0, 88.0, 52.0)  # 4 mm safe margin inside the 90 x 54 mm trim
MIN_PT = 6.0

try:
    from pypdf import PdfReader
except ImportError:  # pragma: no cover
    sys.exit('pypdf is required: pip install pypdf')

import fitz  # PyMuPDF, reports glyph-level boxes for the text checks

TOL = 0.02  # mm
PT = 72.0 / 25.4
SHARED_AXIS_X = 46.0  # mm: centre of the 6..86 mm safe area in scheme B front


def _shape_bounds(shape):
    """Geometric bounds of one vector primitive, in mm (stroke width excluded)."""
    op = shape["op"]
    if op in ("rect", "roundrect"):
        return tuple(float(value) for value in shape["box"])
    if op == "polyline":
        points = shape["points"]
        xs, ys = zip(*points)
        return (min(xs), min(ys), max(xs), max(ys))
    if op == "line":
        x0, y0 = shape["p1"]
        x1, y1 = shape["p2"]
        return (min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1))
    if op == "circle":
        cx, cy = shape["center"]
        radius = shape["radius"]
        return (cx - radius, cy - radius, cx + radius, cy + radius)
    raise ValueError("unsupported shape primitive: %r" % op)


def check_scheme_b_front_centering():
    """Regression for AC2 artwork: the report-covered top lockup sits on x=46.0 mm.

    The first planned primitive is the safe-area hairline; every following primitive
    belongs to the logo mark. The four upper text boxes (name/title/department) keep
    their original boxes and share the same centre axis.
    """
    sys.path.insert(0, str(ROOT / "tools"))
    from cardkit import plan

    with open(ROOT / "data" / "people.json", encoding="utf-8") as handle:
        people = json.load(handle)["people"]
    person = next(item for item in people if item["id"] == "p1")
    body = plan.build_plan("scheme-b", "front", person["values"])
    checks = []
    problems = []

    def require(name, condition, detail):
        checks.append({"name": name, "ok": bool(condition), "detail": detail})
        if not condition:
            problems.append("scheme-b front centring: %s (%s)" % (name, detail))

    def near(actual, expected, tolerance=1e-6):
        return abs(actual - expected) <= tolerance

    def rounded(values):
        return [round(float(value), 4) for value in values]

    shapes = body["shapes"]
    mark_shapes = shapes[1:]
    bounds = [_shape_bounds(shape) for shape in mark_shapes]
    logo_box = (min(b[0] for b in bounds), min(b[1] for b in bounds),
                max(b[2] for b in bounds), max(b[3] for b in bounds))
    logo_centre_x = (logo_box[0] + logo_box[2]) / 2.0
    expected_logo_box = (40.6, 38.2, 51.4, 49.0)
    require("logo_mark_centre_x_46", near(logo_centre_x, SHARED_AXIS_X),
            "centre %.4f mm, bbox %s mm" % (logo_centre_x, rounded(logo_box)))
    require("logo_mark_bbox_and_size_unchanged",
            all(near(a, e, 1e-5) for a, e in zip(logo_box, expected_logo_box)),
            "bbox %s mm, expected %s mm" % (rounded(logo_box), rounded(expected_logo_box)))

    texts = {item["field"]: item for item in body["texts"]}
    expected_top_boxes = {
        "wordmark": (21.0, 34.2, 71.0, 37.6),
        "brand_zh": (25.0, 31.0, 67.0, 34.2),
        "tagline": (21.0, 27.8, 71.0, 30.6),
    }
    expected_body_boxes = {
        "name_zh": (6.8, 20.4, 85.2, 25.6),
        "name_en": (6.8, 14.4, 85.2, 19.8),
        "title_zh": (6.8, 10.4, 85.2, 14.2),
        "dept_zh": (6.8, 6.3, 85.2, 10.0),
    }
    for field, expected in expected_top_boxes.items():
        box = tuple(texts[field]["box"])
        require(field + "_box_recentred_only",
                all(near(a, e, 1e-6) for a, e in zip(box, expected)),
                "box %s mm, expected %s mm (original y/height kept)" % (rounded(box), rounded(expected)))
    for field, expected in expected_body_boxes.items():
        box = tuple(texts[field]["box"])
        require(field + "_box_unchanged",
                all(near(a, e, 1e-6) for a, e in zip(box, expected)),
                "box %s mm, expected %s mm" % (rounded(box), rounded(expected)))

    centres = {field: (box[0] + box[2]) / 2.0 for field, box in
               ((item["field"], item["box"]) for item in body["texts"])}
    require("top_three_text_centres_x_46",
            all(near(centres[field], SHARED_AXIS_X) for field in expected_top_boxes),
            ", ".join("%s=%.4f" % (field, centres[field]) for field in expected_top_boxes) + " mm")
    require("body_four_text_centres_x_46",
            all(near(centres[field], SHARED_AXIS_X) for field in expected_body_boxes),
            ", ".join("%s=%.4f" % (field, centres[field]) for field in expected_body_boxes) + " mm")
    require("logo_and_all_seven_text_boxes_share_axis",
            near(logo_centre_x, SHARED_AXIS_X) and all(near(value, SHARED_AXIS_X) for value in centres.values()),
            "logo=%.4f; text centres=%s mm" % (logo_centre_x, rounded(centres.values())))

    passed = sum(1 for item in checks if item["ok"])
    return {
        "axis_x_mm": SHARED_AXIS_X,
        "logo_bbox_mm": rounded(logo_box),
        "logo_centre_x_mm": round(logo_centre_x, 4),
        "text_centres_x_mm": {key: round(value, 4) for key, value in centres.items()},
        "passed": passed, "total": len(checks), "checks": checks,
    }, problems


def mm(box):
    return [float(value) / PT for value in box]


def _ink_operators(content):
    """Count colour operators actually used to paint: fill k, stroke K, RGB and grey."""
    return {
        "cmyk_fill": len(re.findall(r"(?<![\w.])[-\d.]+\s+[-\d.]+\s+[-\d.]+\s+[-\d.]+\s+k", content)),
        "cmyk_stroke": len(re.findall(r"(?<![\w.])[-\d.]+\s+[-\d.]+\s+[-\d.]+\s+[-\d.]+\s+K", content)),
        "rgb": len(re.findall(r"(?<![\w.])[-\d.]+\s+[-\d.]+\s+[-\d.]+\s+(rg|RG)", content)),
        "grey": len(re.findall(r"(?<![\w.])[-\d.]+\s+(g|G)(?![\w])", content)),
    }


MM_PER_PT = 25.4 / 72.0


def text_spans(path, page_index):
    """Per text span: (size_pt, (x0, low_y, x1, high_y) in micrometres, text, colour_set)."""
    doc = fitz.open(str(path))
    page = doc[page_index]
    height_pt = page.rect.height
    out = []
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            for span in line["spans"]:
                text = str(span["text"]).strip()
                if not text:
                    continue
                raw = [float(value) for value in span["bbox"]]
                box = (
                    int(round(raw[0] * MM_PER_PT * 1000.0)),
                    int(round((height_pt - raw[3]) * MM_PER_PT * 1000.0)),
                    int(round(raw[2] * MM_PER_PT * 1000.0)),
                    int(round((height_pt - raw[1]) * MM_PER_PT * 1000.0)),
                )
                size = int(round(float(span["size"]) * 100.0))
                out.append((size, box, text, span.get("color", 0)))
    doc.close()
    return out
def check_pdf(path):
    reader = PdfReader(str(path))
    problems = []
    pages = []
    for index, page in enumerate(reader.pages):
        media = mm(page.mediabox)
        trim = mm(page.trimbox)
        width = media[2] - media[0]
        height = media[3] - media[1]
        ink = _ink_operators(page.get_contents().get_data().decode('latin-1'))
        raster = len(page.images)
        pages.append({
            "page": index + 1,
            "media_mm": [round(width, 3), round(height, 3)],
            "trim_mm": [round(trim[2] - trim[0], 3), round(trim[3] - trim[1], 3)],
            "rotate": page.get("/Rotate", 0),
            "ink": ink,
            "raster_images": raster,
        })
        if abs(width - 94) > TOL or abs(height - 58) > TOL:
            problems.append("%s p%d media box %.3f x %.3f mm" % (path.name, index + 1, width, height))
        if abs((trim[2] - trim[0]) - 90) > TOL or abs((trim[3] - trim[1]) - 54) > TOL:
            problems.append("%s p%d trim box is not 90 x 54 mm" % (path.name, index + 1))
        if ink['rgb'] or ink['grey']:
            problems.append("%s p%d paints with RGB or grey operators" % (path.name, index + 1))
        if ink['cmyk_fill'] + ink['cmyk_stroke'] == 0:
            problems.append("%s p%d uses no CMYK colour" % (path.name, index + 1))
        if raster:
            problems.append("%s p%d embeds %d raster image(s)" % (path.name, index + 1, raster))
    return pages, problems


def main():
    print("AC1 print PDF geometry check")
    pdfs = sorted((ROOT / "print").glob("*.pdf"))
    print("pdf files:", len(pdfs), [p.name for p in pdfs])
    problems = []
    report = {}
    sides = 0
    for path in pdfs:
        pages, found = check_pdf(path)
        sides += len(pages)
        report[path.name] = pages
        problems.extend(found)
        for page in pages:
            print("  %-20s p%d media %s mm trim %s mm cmyk_fill=%d cmyk_stroke=%d rgb=%d grey=%d raster=%d"
                  % (path.name, page["page"], page["media_mm"], page["trim_mm"],
                     page["ink"]["cmyk_fill"], page["ink"]["cmyk_stroke"],
                     page["ink"]["rgb"], page["ink"]["grey"], page["raster_images"]))
    centring, centring_problems = check_scheme_b_front_centering()
    problems.extend(centring_problems)
    print("scheme-b front centring: %d/%d passed; logo bbox %s mm, centre x %.4f mm; all text boxes"
          % (centring["passed"], centring["total"], centring["logo_bbox_mm"], centring["logo_centre_x_mm"]))
    print("  on shared axis x = %.4f mm: %s" % (centring["axis_x_mm"], centring["text_centres_x_mm"]))
    out = ROOT / "docs" / "checks" / "ac1-geometry.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"pdfs": report, "pages": sides, "scheme_b_front_centring": centring,
                               "problems": problems}, indent=2) + "\n",
                   encoding="utf-8")
    print("pages checked:", sides, "problems:", len(problems))
    for item in problems:
        print("  FAIL", item)
    ok = not problems and sides == EXPECT_PAGES
    print("RESULT:", "PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
