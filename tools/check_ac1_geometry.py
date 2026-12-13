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
    out = ROOT / "docs" / "checks" / "ac1-geometry.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"pdfs": report, "pages": sides, "problems": problems}, indent=2) + "\n",
                   encoding="utf-8")
    print("pages checked:", sides, "problems:", len(problems))
    for item in problems:
        print("  FAIL", item)
    ok = not problems and sides == EXPECT_PAGES
    print("RESULT:", "PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())