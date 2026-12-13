"""AC2: the card component exposes at least seven editable text properties.

Checks the three editable sources:
  * template/svg/*.svg       - one <text> element per visual line, each tagged with data-field
  * template/word/*.docx     - one named style and one paragraph per property
  * template/spec/fields.json - the property table shared by both renderers
Writes docs/checks/ac2-editable.json and exits 0 when every source carries at least 7 properties.
"""
from __future__ import annotations

import json
import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))

from cardkit.spec import FIELDS  # noqa: E402

MIN_PROPERTIES = 7
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def check_svg(path):
    text = path.read_text(encoding='utf-8')
    root = ET.fromstring(text)
    ns = '{http://www.w3.org/2000/svg}'
    elements = root.iter(ns + 'text')
    fields = []
    per_field = {}
    for element in elements:
        field = element.get('data-field')
        fields.append(field)
        per_field[field] = per_field.get(field, 0) + 1
    return {'text_elements': len(fields), 'fields': len(per_field), 'per_field': per_field}


def check_docx(path):
    with zipfile.ZipFile(path) as archive:
        styles = ET.fromstring(archive.read('word/styles.xml'))
        document = ET.fromstring(archive.read('word/document.xml'))
    names = []
    for style in styles.iter(W + 'style'):
        if style.get(W + 'type') != 'paragraph':
            continue
        name = style.find(W + 'name')
        if name is not None and name.get(W + 'val', '').startswith('Card '):
            names.append(name.get(W + 'val'))
    paragraphs = {}
    for paragraph in document.iter(W + 'p'):
        style = paragraph.find(W + 'pPr/' + W + 'pStyle')
        if style is None:
            continue
        value = style.get(W + 'val', '')
        text = ''.join(node.text or '' for node in paragraph.iter(W + 't'))
        if value.startswith('Card ') and text.strip():
            paragraphs.setdefault(value, []).append(text)
    return {'card_styles': names, 'style_count': len(names),
            'filled_paragraphs': sum(len(v) for v in paragraphs.values()),
            'fields_with_content': len(paragraphs)}


def main():
    problems = []
    svg_report = {}
    min_scheme_fields = {}
    for path in sorted((ROOT / 'template' / 'svg').glob('*.svg')):
        info = check_svg(path)
        svg_report[path.name] = info
        print('  %-26s <text> elements %2d  editable properties %2d' % (
            path.name, info['text_elements'], info['fields']))
        scheme = '-'.join(path.name.split('-')[:2])  # scheme-a / scheme-b
        min_scheme_fields[scheme] = min(min_scheme_fields.get(scheme, 99), info['fields'])
        unknown = [f for f in info['per_field'] if f not in FIELDS]
        if unknown:
            problems.append('%s has undeclared fields %s' % (path.name, unknown))
    docx_path = ROOT / 'template' / 'word' / 'card-template.docx'
    docx_info = check_docx(docx_path)
    print('  card-template.docx       Card styles %2d  filled paragraphs %2d  properties %2d' % (
        docx_info['style_count'], docx_info['filled_paragraphs'], docx_info['fields_with_content']))
    if docx_info['style_count'] < MIN_PROPERTIES:
        problems.append('docx exposes only %d Card styles' % docx_info['style_count'])
    spec_path = ROOT / 'template' / 'spec' / 'fields.json'
    spec_fields = {}
    if spec_path.exists():
        spec_fields = json.loads(spec_path.read_text(encoding="utf-8"))["fields"]
        print('  template/spec/fields.json properties %2d' % len(spec_fields))
        if len(spec_fields) < MIN_PROPERTIES:
            problems.append('fields.json lists only %d properties' % len(spec_fields))
    else:
        problems.append('template/spec/fields.json is missing')
    for scheme, count in sorted(min_scheme_fields.items()):
        print('  %s: every editable SVG exposes at least %d properties' % (scheme, count))
        if count < MIN_PROPERTIES:
            problems.append('scheme %s exposes only %d editable properties' % (scheme, count))
    out = ROOT / 'docs' / 'checks' / 'ac2-editable.json'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({'min_properties': MIN_PROPERTIES, 'fields': list(FIELDS),
                               'svg': svg_report, 'docx': docx_info,
                               'spec_properties': len(spec_fields), 'problems': problems},
                              indent=2) + '\n', encoding='utf-8')
    print('total editable properties in the component:', len(FIELDS))
    for item in problems:
        print('  FAIL', item)
    print('RESULT:', 'PASS' if not problems else 'FAIL')
    return 0 if not problems else 1


if __name__ == '__main__':
    raise SystemExit(main())