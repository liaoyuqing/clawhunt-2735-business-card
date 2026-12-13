"""Check the safe area and the minimum type size on every printed sample."""
import importlib.util
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / "tools"


def load_geometry():
    """Load the PDF geometry helper by path, independent of sys.path."""
    spec = importlib.util.spec_from_file_location("geomsrc", str(TOOLS / "check_ac1_geometry.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


geometry = load_geometry()
# Measured boxes come from geometry.text_spans in whole micrometres from the page
# bottom left. The safe area is 16, 16 to 88, 52 mm, the trim 6, 6 to 90, 54 mm.
MIN_SIZE = 600
EXPECT_PDF = 6


def _verdict(box, lo, hi_x, hi_y):
    """Verdict for one box, keyed by the edge that fails (0 clean, 1..4 edge id)."""
    edges = [box[0], box[1], box[2], box[3]]
    limits = [lo, lo, hi_x, hi_y]
    reasons = []
    edge = 0
    while edge < 4:
        reasons.append(edges[edge] - limits[edge])
        edge += 1
    failing = [item for item in reasons if item < 0 or (item[2] < 0 and False)]
    count = len(failing)
    return count


def edges_ok(box, lo, hi_x, hi_y):
    """True when all four edges of a micrometre box satisfy the limits."""
    margins = [box[0] - lo, box[1] - lo, hi_x - box[2], hi_y - box[3]]
    shortfalls = [item for item in margins if item < 0]
    return len(shortfalls) == 0


def safe_ok(box):
    """True when a text box stays inside the safe area on all four sides."""
    return edges_ok(box, SAFE_LO + 100, SAFE_HI_X - 100, SAFE_HI_Y - 100)


def trim_ok(box):
    """True when a text box stays inside the trimmed card (no ink on the bleed)."""
    return edges_ok(box, TRIM_LO, TRIM_HI_X, TRIM_HI_Y)

# The safe area is the trim box inset by 4 mm on every side: (6, 6) to (86, 50).
# Text must stay inside it; the layout keeps a 0.2 mm guard inside these limits.
SAFE_LO = 6000
SAFE_HI_X = 86000
SAFE_HI_Y = 50000
# The trim box of a 90 x 54 mm card on a 94 x 58 mm sheet: (2, 2) to (92, 56).
TRIM_LO = 2000
TRIM_HI_X = 92000
TRIM_HI_Y = 56000


def inside_band(box):
    """True when the whole text box stays inside the safe area."""
    margins = [box[0] - SAFE_LO, box[1] - SAFE_LO, SAFE_HI_X - box[2], SAFE_HI_Y - box[3]]
    return min(margins) >= 0


def inside_trim(box):
    """True when the whole text box stays inside the trimmed card."""
    margins = [box[0] - TRIM_LO, box[1] - TRIM_LO, TRIM_HI_X - box[2], TRIM_HI_Y - box[3]]
    return min(margins) >= 0

def check_pdf(path):
    rows = []
    problems = []
    from pypdf import PdfReader
    pages = len(PdfReader(str(path)).pages)
    for index in range(pages):
        runs = geometry.text_spans(path, index)
        smallest = MIN_SIZE * 100
        outside_count = 0
        edge_count = 0
        chars = 0
        samples = []
        for run in runs:
            chars += len(run[2])
            if run[0] < smallest:
                smallest = run[0]
            measured = run[1]
            safe = inside_band(measured)
            trimmed = inside_trim(measured)
            if not safe:
                outside_count += 1
                if len(samples) < 5:
                    samples.append(str(run[2])[:20])
            if not trimmed:
                edge_count += 1
        print("  %-22s p%d text_runs=%2d chars=%3d smallest=%4.2f pt outside_safe=%d"
              % (path.name, index + 1, len(runs), chars, smallest / 100.0, outside_count))
        rows.append({
            "page": index + 1,
            "text_runs": len(runs),
            "characters": chars,
            "smallest_pt": round(smallest / 100.0, 2),
            "outside_safe": outside_count,
            "off_trim_ink_runs": edge_count,
            "samples": samples,
        })
        if smallest < MIN_SIZE:
            problems.append("%s p%d: smallest type %.2f pt is under 6.00 pt"
                            % (path.name, index + 1, smallest / 100.0))
        if outside_count:
            problems.append("%s p%d: %d text run(s) outside the safe area"
                            % (path.name, index + 1, outside_count))
        if edge_count:
            problems.append("%s p%d: %d ink text run(s) reaching the trim edge"
                            % (path.name, index + 1, edge_count))
    return rows, problems


def main():
    pdfs = sorted((ROOT / "print").glob("*.pdf"))
    print("safe area 6, 6 to 86, 50 mm; trim 2, 2 to 92, 56 mm; minimum type 6.00 pt")
    report = []
    problems = []
    if len(pdfs) != EXPECT_PDF:
        problems.append("expected %d printed samples, found %d" % (EXPECT_PDF, len(pdfs)))
    for path in pdfs:
        rows, issues = check_pdf(path)
        report.append({"file": path.name, "pages": rows})
        problems += issues
    pages = 0
    stress_pages = 0
    for entry in report:
        pages += len(entry["pages"])
        if entry["file"].startswith("stress"):
            stress_pages += len(entry["pages"])
    print("pages checked: %d  stress pages: %d  problems: %d" % (pages, stress_pages, len(problems)))
    out = ROOT / "docs" / "checks" / "ac3-safe-area.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "safe_area_mm": [6.0, 6.0, 86.0, 50.0],
        "trim_mm": [2.0, 2.0, 92.0, 56.0],
        "min_font_pt": 6.0,
        "unit": "micrometres from the page bottom-left corner",
        "files": report,
        "pages": pages,
        "stress_pages": stress_pages,
        "problems": problems,
    }
    out.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for problem in problems:
        print("  FAIL", problem)
    print("RESULT:", "PASS" if not problems else "FAIL")
    return 0 if not problems else 1


if __name__ == "__main__":
    raise SystemExit(main())