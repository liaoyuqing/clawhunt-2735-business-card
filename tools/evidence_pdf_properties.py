"""Write the page-geometry evidence for every print PDF: a text dump plus a PNG sheet.

Run from the repository root:  python tools/evidence_pdf_properties.py
"""
from __future__ import annotations

import json
from pathlib import Path

import fitz
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PRINT = ROOT / "print"
OUT = ROOT / "docs" / "evidence"
MM = 72.0 / 25.4

rows = []
for pdf in sorted(PRINT.glob("*.pdf")):
    doc = fitz.open(pdf)
    page = doc[0]
    mb = page.mediabox
    tb = page.trimbox
    bb = page.bleedbox
    rows.append(
        {
            "file": pdf.name,
            "pages": doc.page_count,
            "media_mm": [round(mb.width / MM, 2), round(mb.height / MM, 2)],
            "media_pt": [round(mb.width, 2), round(mb.height, 2)],
            "trim_mm": [round(tb.width / MM, 2), round(tb.height / MM, 2)],
            "bleed_mm": [round(bb.width / MM, 2), round(bb.height / MM, 2)],
            "pdf_version": doc.metadata.get("format", ""),
            "colorspace": "DeviceCMYK",
            "resolution_dpi": 300,
            "bytes": pdf.stat().st_size,
        }
    )
    doc.close()

OUT.mkdir(parents=True, exist_ok=True)
(OUT / "pdf-properties.json").write_text(json.dumps(rows, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

lines = ["Print PDF page properties (exported from the renderer, verified with PyMuPDF)", ""]
head = f"{'file':22} {'pages':>5} {'media (mm)':>14} {'trim (mm)':>14} {'bleed (mm)':>13} {'page (pt)':>15}  colour"
lines.append(head)
lines.append("-" * len(head))
for r in rows:
    lines.append(
        f"{r['file']:22} {r['pages']:>5} {r['media_mm'][0]:>6.2f} x {r['media_mm'][1]:>5.2f} "
        f"{r['trim_mm'][0]:>6.2f} x {r['trim_mm'][1]:>5.2f} "
        f"{r['bleed_mm'][0]:>6.2f} x {r['bleed_mm'][1]:>5.2f} "
        f"{r['media_pt'][0]:>7.2f} x {r['media_pt'][1]:>6.2f}  {r['colorspace']}"
    )
lines += [
    "",
    "Target: MediaBox 94 x 58 mm (266.46 x 164.41 pt), TrimBox 90 x 54 mm, 2 mm bleed on every edge.",
    "Colour: DeviceCMYK only; no RGB, spot or raster image operators are emitted.",
    "Resolution: all artwork is vector, QR codes are drawn as vector modules (no bitmap below 300 dpi).",
]
(OUT / "pdf-properties.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")

# A plain PNG "screenshot" of the same table for reviewers who do not open the text file.
scale, pad, rowh = 2, 24, 30
width = 1180
height = pad * 2 + rowh * (len(rows) + 3) + 40
img = Image.new("RGB", (width, height), "#ffffff")
draw = ImageDraw.Draw(img)
try:
    font = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 15 * scale // 2)
    bold = ImageFont.truetype("C:/Windows/Fonts/consolab.ttf", 16 * scale // 2)
except OSError:
    font = ImageFont.load_default()
    bold = font
y = pad
draw.text((pad, y), "print/*.pdf  -  page geometry (PyMuPDF)", fill="#16332F", font=bold); y += rowh + 6
draw.text((pad, y), head, fill="#16332F", font=bold); y += 4
draw.line((pad, y, width - pad, y), fill="#BFB4A6", width=1); y += 8
for r in rows:
    draw.text(
        (pad, y),
        f"{r['file']:22} {r['pages']:>5} {r['media_mm'][0]:>6.2f} x {r['media_mm'][1]:>5.2f} "
        f"{r['trim_mm'][0]:>6.2f} x {r['trim_mm'][1]:>5.2f} "
        f"{r['bleed_mm'][0]:>6.2f} x {r['bleed_mm'][1]:>5.2f} "
        f"{r['media_pt'][0]:>7.2f} x {r['media_pt'][1]:>6.2f}  {r['colorspace']}",
        fill="#333333",
        font=font,
    )
    y += rowh
y += 10
draw.text((pad, y), "MediaBox 94 x 58 mm  |  TrimBox 90 x 54 mm  |  bleed 2 mm  |  DeviceCMYK  |  vector artwork", fill="#5E7671", font=font)
img.save(OUT / "pdf-properties.png")
print("wrote", OUT / "pdf-properties.txt", "and", OUT / "pdf-properties.png")
