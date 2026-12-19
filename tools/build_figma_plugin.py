"""Generate the installable Figma local-development plugin and its machine-readable spec.

The plugin uses the same cardkit plan as the print PDFs and SVG/Word templates. This script also
computes the fitted default sizes for the p1 sample with the v1 textfit engine, serialises QR
modules as row runs, bundles the pure CardModel with the plugin template, and records the
expected component-property counts. It does not launch Figma and does not fabricate .fig files
or screenshots.
"""
from __future__ import annotations

import argparse
import copy
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))

from cardkit import fonts, plan, qr, spec, textfit  # noqa: E402

LABELS_ZH = {
    "wordmark": "拉丁字标",
    "brand_zh": "中文品牌字标",
    "name_zh": "中文姓名",
    "name_en": "英文姓名",
    "title_zh": "中文职务",
    "title_en": "英文职务",
    "dept_zh": "中文部门",
    "dept_en": "英文部门",
    "mobile": "手机",
    "landline": "座机",
    "email": "电子邮箱",
    "address_zh": "中文地址",
    "address_en": "英文地址",
    "tagline": "品牌标语",
    "date_line": "日期标记",
}

EXPECTED = {
    "scheme-a": {"textProperties": 15, "variants": {"scheme-a-front": 10, "scheme-a-back": 10}},
    "scheme-b": {"textProperties": 13, "variants": {"scheme-b-front": 7, "scheme-b-back": 11}},
}

FONT_CANDIDATES = {
    "latin": [
        {"family": "Inter", "styles": ["Medium", "Regular"]},
        {"family": "Arial", "styles": ["Regular"]},
        {"family": "Segoe UI", "styles": ["Regular"]},
        {"family": "Helvetica", "styles": ["Regular"]},
        {"family": "Roboto", "styles": ["Regular"]},
    ],
    "han": [
        {"family": "Noto Sans SC", "styles": ["Regular", "Medium"]},
        {"family": "Source Han Sans SC", "styles": ["Regular", "Normal"]},
        {"family": "Source Han Sans CN", "styles": ["Regular", "Normal"]},
        {"family": "Microsoft YaHei", "styles": ["Regular"]},
        {"family": "Microsoft YaHei UI", "styles": ["Regular"]},
        {"family": "PingFang SC", "styles": ["Regular"]},
        {"family": "SimHei", "styles": ["Regular"]},
        {"family": "SimSun", "styles": ["Regular"]},
        {"family": "Arial Unicode MS", "styles": ["Regular"]},
    ],
}

SCHEME_META = {
    "scheme-a": ("名片 / 方案 A", "方案 A：正面中文信息，背面英文信息；页边出血色条。"),
    "scheme-b": ("名片 / 方案 B", "方案 B：正面居中大字号组合；背面中英文双栏信息。"),
}


def _runs(matrix):
    rows = []
    for row in matrix:
        runs = []
        start = None
        for index, value in enumerate(row):
            if value and start is None:
                start = index
            elif not value and start is not None:
                runs.append([start, index])
                start = None
        if start is not None:
            runs.append([start, len(row)])
        rows.append(runs)
    return rows


def _qr_payload(block):
    if not block:
        return None
    grid = qr.matrix(block["payload"], border_modules=block["border"])
    runs = _runs(grid)
    return {
        "x": block["x"], "y": block["y"], "size": block["size"], "payload": block["payload"],
        "n": len(grid), "rows": runs,
        "darkRuns": sum(len(row) for row in runs),
        "darkModules": sum(b - a for row in runs for a, b in row),
    }


def build_card(root: Path) -> dict:
    data = json.loads((root / "data" / "people.json").read_text(encoding="utf-8"))
    samples = {person["id"]: copy.deepcopy(person["values"]) for person in data["people"]}
    assert set(samples) == {"p1", "p2", "stress"}, sorted(samples)
    fonts.register()
    fields = {}
    for key, item in spec.FIELDS.items():
        fields[key] = {
            "label": item["label"], "labelZh": LABELS_ZH[key],
            "maxChars": item["max_chars"], "nominalPt": item["nominal_pt"],
            "minPt": item["min_pt"], "maxLines": item["max_lines"],
            "font": item["font"], "tracking": item.get("tracking", 0.0),
            "fit": item.get("fit", "shrink"),
        }
    layouts = []
    derived = {scheme: {"fields": [], "variants": {}} for scheme in ("scheme-a", "scheme-b")}
    for scheme in ("scheme-a", "scheme-b"):
        for side in ("front", "back"):
            body = plan.build_plan(scheme, side, samples["p1"])
            texts = []
            for tx in body["texts"]:
                field = tx["field"]
                item = spec.FIELDS[field]
                x0, y0, x1, y1 = tx["box"]
                fitted_pt, fitted_lines, fitted_tracking = textfit.fit(
                    str(samples["p1"][field]), item, x1 - x0, y1 - y0,
                    "Han" if item["font"] == "han" else "Latin", pad_mm=plan.PAD)
                texts.append({
                    "field": field, "box": list(tx["box"]), "align": tx["align"], "color": tx["color"],
                    "tracking": tx.get("tracking", 0.0),
                    "defaultFontSizePt": fitted_pt, "defaultTrackingPt": fitted_tracking,
                    "defaultLines": fitted_lines,
                })
                if field not in derived[scheme]["fields"]:
                    derived[scheme]["fields"].append(field)
            layout_id = "%s-%s" % (scheme, side)
            derived[scheme]["variants"][layout_id] = len(texts)
            layouts.append({
                "id": layout_id, "scheme": scheme, "side": side, "sideLabel": side.title(),
                "shapes": body["shapes"], "texts": texts, "qr": _qr_payload(body.get("qr")),
            })
    for scheme, exp in EXPECTED.items():
        got_fields = len(derived[scheme]["fields"])
        assert got_fields == exp["textProperties"], (scheme, got_fields, exp)
        assert derived[scheme]["variants"] == exp["variants"], (scheme, derived[scheme]["variants"], exp)

    return {
        "schema": "clawhunt-2735-figma-component-spec/1",
        "order": 2735, "identity": "ClawForge",
        "pluginName": "ClawHunt 2735 · 名片组件生成器", "pluginVersion": "2.0.0",
        "pluginTag": "clawhunt2735", "pageName": "2735 · 名片组件",
        "pageWMm": spec.PAGE_W, "pageHMm": spec.PAGE_H, "trimMm": [spec.TRIM_W, spec.TRIM_H],
        "bleedMm": spec.BLEED, "safeMm": spec.SAFE, "leading": spec.LEADING,
        "rightAlignInsetMm": 0.45, "fontCandidates": FONT_CANDIDATES,
        "palette": spec.PALETTE_HEX,
        "fields": fields, "fieldLabelsZh": LABELS_ZH,
        "samples": samples,
        "schemes": [{"id": key, "name": meta["name"], "setName": SCHEME_META[key][0],
                     "description": SCHEME_META[key][1], "catalogDescription": meta["description"]}
                    for key, meta in spec.CATALOG.items()],
        "layouts": layouts,
        "expected": EXPECTED,
        "generatedBy": {"script": "tools/build_figma_plugin.py", "plan": "tools/cardkit/plan.py",
                        "fit": "tools/cardkit/textfit.py (p1 default sizes)", "qr": "tools/cardkit/qr.py"},
    }


def manifest_for(card: dict) -> dict:
    return {
        "name": card["pluginName"],
        "id": "clawhunt-2735-card-builder",
        "api": "1.0.0",
        "main": "code.js",
        "editorType": ["figma"],
    }


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=str(ROOT), help="project root holding data/, tools/ and figma/ sources")
    parser.add_argument("--out-root", default=None, help="optional separate output root (defaults to --root)")
    parser.add_argument("--print-spec", action="store_true")
    args = parser.parse_args(argv)
    root = Path(args.root).resolve()
    out_root = Path(args.out_root).resolve() if args.out_root else root
    card = build_card(root)
    model_source = (root / "tools" / "figma_plugin" / "card-model.js").read_text(encoding="utf-8").rstrip()
    template = (root / "tools" / "figma_plugin" / "code.template.js").read_text(encoding="utf-8")
    if template.count("__CARD_DATA__") != 1:
        raise SystemExit("code.template.js must contain exactly one __CARD_DATA__ placeholder")
    plugin_dir = out_root / "figma" / "plugin"
    plugin_dir.mkdir(parents=True, exist_ok=True)
    spec_dir = out_root / "specs"
    spec_dir.mkdir(parents=True, exist_ok=True)
    payload = template.replace("__CARD_DATA__", json.dumps(card, ensure_ascii=False))
    code = ("// Generated file: do not edit. Source: tools/figma_plugin/card-model.js + code.template.js + card data.\n"
            + model_source + "\n\n" + payload + "\n")
    (plugin_dir / "code.js").write_text(code, encoding="utf-8", newline="\n")
    (plugin_dir / "manifest.json").write_text(json.dumps(manifest_for(card), ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    (plugin_dir / "card-data.json").write_text(json.dumps(card, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    (spec_dir / "figma-component-spec.json").write_text(json.dumps(card, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    summary = {scheme: exp["textProperties"] for scheme, exp in EXPECTED.items()}
    print("figma plugin:", (plugin_dir / "code.js").relative_to(out_root), "bytes", len(code.encode("utf-8")))
    print("figma manifest:", (plugin_dir / "manifest.json").relative_to(out_root))
    print("figma spec:", (spec_dir / "figma-component-spec.json").relative_to(out_root), "TEXT properties", summary)
    if args.print_spec:
        print(json.dumps({"properties": summary, "variants": {k: v["variants"] for k, v in EXPECTED.items()}}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())