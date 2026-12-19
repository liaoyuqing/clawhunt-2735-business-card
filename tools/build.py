"""Build every deliverable: print PDFs, QR PNGs, editable SVG templates, Word template."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))

from cardkit import docx_template, pdf, plan, qr, svg  # noqa: E402
from cardkit.fonts import register  # noqa: E402
from cardkit.spec import CATALOG, FIELDS, PAGE_H, PAGE_W  # noqa: E402

SCHEMES = ("scheme-a", "scheme-b")
SIDES = ("front", "back")
# Guides are drawn only into the print-proof copies under evidence/guides.
TEXT_GUIDES = False


def load_people():
    with open(ROOT / "data" / "people.json", encoding="utf-8") as handle:
        return json.load(handle)


def build_person_pdf(person, out_dir, qr_dir):
    """Two-sheet PDF per scheme: sheet 1 = front, sheet 2 = back."""
    results = []
    for scheme in SCHEMES:
        sheet_paths = []
        for side in SIDES:
            body = plan.build_plan(scheme, side, person["values"])
            page_path = out_dir / f".{person['id']}-{scheme}-{side}.pdf"
            placed = pdf.render_side(page_path, body)
            sheet_paths.append((page_path, placed, body))
        merged = out_dir / f"{person['id']}-{scheme}.pdf"
        from pypdf import PdfWriter
        writer = PdfWriter()
        for page_path, placed, body in sheet_paths:
            from pypdf import PdfReader
            writer.append(str(page_path))
            results.append({"person": person["id"], "scheme": scheme,
                            "side": body["side"], "placed": placed})
        with open(merged, "wb") as handle:
            writer.write(handle)
        for page_path, _, _ in sheet_paths:
            page_path.unlink()
        qr_png = qr_dir / f"{person['id']}-{scheme}.png"
        _write_qr_png(person["values"]["card_url"], qr_png)
    return results


def _write_qr_png(payload, path):
    import qrcode
    image = qrcode.make(payload, border=4)
    image.save(path)


def build_svg(person, out_dir):
    written = []
    for scheme in SCHEMES:
        for side in SIDES:
            body = plan.build_plan(scheme, side, person["values"])
            target = out_dir / ("%s-%s-%s.svg" % (scheme, side, person["id"]))
            target.write_text(svg.render(body, editable=True, guides=False), encoding="utf-8")
            written.append(target)
            proof = out_dir / ("_guides/%s-%s.svg" % (scheme, side))
            proof.parent.mkdir(exist_ok=True)
            proof.write_text(svg.render(body, editable=True, guides=True), encoding="utf-8")
    return written


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=str(ROOT), help="repository root")
    args = parser.parse_args(argv)
    root = Path(args.root).resolve()
    paths = register()
    data = load_people()
    print("fonts:", {"cjk": paths["cjk"][0], "latin": paths["latin"][0]})
    print("page:", PAGE_W, "x", PAGE_H, "mm")
    for scheme, meta in CATALOG.items():
        print("catalog:", scheme, "-", meta["description"])
    print_people = [p for p in data["people"] if p["role"] == "typical"]
    out_print = root / "print"
    out_qr = root / "evidence" / "qr"
    out_print.mkdir(parents=True, exist_ok=True)
    out_qr.mkdir(parents=True, exist_ok=True)
    out_svg = root / "template" / "svg"
    out_svg.mkdir(parents=True, exist_ok=True)
    summary = []
    for person in data["people"]:
        results = build_person_pdf(person, out_print, out_qr)
        cases = 4 if person["role"] == "stress" else 2
        summary.append({"person": person["id"], "role": person["role"],
                        "text_boxes_placed": sum(r["placed"] for r in results),
                        "cards": cases * 2})
        print("pdf:", person["id"], "text boxes placed by renderer:",
              sum(r["placed"] for r in results))
    svg_files = []
    for person in data["people"]:
        svg_files += build_svg(person, out_svg)
    print("svg:", len(svg_files), "editable files")
    spec_dir = root / "template" / "spec"
    spec_dir.mkdir(parents=True, exist_ok=True)
    fields_path = spec_dir / "fields.json"
    fields_path.write_text(json.dumps({
        "page_mm": [PAGE_W, PAGE_H],
        "trim_mm": 90.0, "bleed_mm": 2.0, "safe_mm": 4.0, "min_font_pt": 6.0,
        "colour_space": "DeviceCMYK",
        "properties": len(FIELDS),
        "fields": FIELDS,
        "schemes": CATALOG,
        "samples": [p["id"] for p in data["people"]],
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("spec:", fields_path.name, "properties", len(FIELDS))
    template_path = root / "template" / "word" / "card-template.docx"
    template_path.parent.mkdir(parents=True, exist_ok=True)
    pairs = docx_template.write_template(template_path, data["people"][0])
    print("docx:", template_path.name, "editable property paragraphs:", len(pairs))
    manifest = {
        "page_mm": [PAGE_W, PAGE_H],
        "print_files": sorted(p.name for p in out_print.glob("*.pdf")),
        "svg_files": sorted(p.name for p in out_svg.glob("*.svg")),
        "summary": summary,
    }
    manifest["figma_plugin_files"] = ["figma/plugin/manifest.json", "figma/plugin/code.js", "figma/plugin/card-data.json"]
    manifest["figma_spec_files"] = ["specs/figma-component-spec.json"]
    (root / "evidence" / "build-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("build-manifest.json written")
    import build_figma_plugin
    # --root keeps sourcing data/tools from this project; --out-root follows build.py output redirection.
    rc = build_figma_plugin.main(["--root", str(ROOT), "--out-root", str(root)])
    if rc:
        return rc
    return 0


if __name__ == "__main__":
    raise SystemExit(main())