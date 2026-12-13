"""Word template writer: nine character styles, one editable paragraph per property."""
from __future__ import annotations

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor

from .spec import FIELDS, PALETTE_HEX, PAGE_H, PAGE_W

# Paragraph order used on every template page.
PAGE_FIELDS = {
    "front-a": ("wordmark", "brand_zh", "name_zh", "title_zh", "dept_zh",
                "mobile", "landline", "email", "address_zh"),
    "back-a": ("wordmark", "name_en", "title_en", "dept_en",
               "mobile", "landline", "email", "address_en"),
    "front-b": ("wordmark", "brand_zh", "tagline"),
    "back-b": ("name_zh", "title_zh", "dept_zh", "name_en", "title_en", "dept_en",
               "mobile", "landline", "email", "address_zh"),
}
ALIGN = {
    "front-b": {"wordmark": WD_ALIGN_PARAGRAPH.CENTER, "brand_zh": WD_ALIGN_PARAGRAPH.CENTER,
                "tagline": WD_ALIGN_PARAGRAPH.CENTER},
}


def style_name(field):
    return "Card " + field.replace("_", " ").title()


def style_id(field):
    """Style ids may not contain spaces, so the docx uses CardNameZh etc."""
    return "Card" + "".join(part.capitalize() for part in field.split("_"))


def _set_page_borders(section):
    """Mark the 94 x 58 mm page with a thin guide border inside the safe margin."""
    sect_pr = section._sectPr
    borders = OxmlElement("w:pgBorders")
    borders.set(qn("w:offsetFrom"), "page")
    for edge in ("top", "left", "bottom", "right"):
        element = OxmlElement(f"w:{edge}")
        element.set(qn("w:val"), "dashed")
        element.set(qn("w:sz"), "4")
        element.set(qn("w:space"), "2")
        element.set(qn("w:color"), "BFBFBF")
        borders.append(element)
    sect_pr.append(borders)


def write_template(path, people):
    """Write the editable Word template. Returns the list of (page, field) pairs."""
    document = Document()
    for name in ("Normal",):
        document.styles[name].font.name = "Noto Sans"
        document.styles[name].font.size = Pt(6)
    for field, spec in FIELDS.items():
        style = document.styles.add_style(style_name(field), 1)
        # python-docx derives the w:styleId from the name; pin it to an ASCII id.
        style.element.set(qn("w:styleId"), style_id(field))
        style.base_style = document.styles["Normal"]
        style.font.name = "Noto Sans SC" if spec["font"] == "han" else "Noto Sans"
        style.font.size = Pt(spec["nominal_pt"])
        style.font.color.rgb = RGBColor.from_string(PALETTE_HEX["ink"].lstrip("#"))
        style.paragraph_format.space_before = Pt(0)
        style.paragraph_format.space_after = Pt(1)
        style.paragraph_format.line_spacing = 1.0
        run = style.element.get_or_add_rPr()
        fonts = OxmlElement("w:rFonts")
        fonts.set(qn("w:eastAsia"), "Noto Sans SC")
        fonts.set(qn("w:ascii"), "Noto Sans")
        fonts.set(qn("w:hAnsi"), "Noto Sans")
        run.append(fonts)
    pairs = []
    for page, fields in PAGE_FIELDS.items():
        scheme, side = page.rsplit("-", 1)
        section = document.sections[-1] if pairs else document.sections[0]
        section.page_width = Mm(PAGE_W)
        section.page_height = Mm(PAGE_H)
        section.left_margin = section.right_margin = Mm(4.0)
        section.top_margin = section.bottom_margin = Mm(3.0)
        _set_page_borders(section)
        heading = document.add_paragraph(f"Scheme {'A' if scheme.endswith('a') else 'B'} {side}".upper())
        heading.style = document.styles["Normal"]
        for field in fields:
            paragraph = document.add_paragraph()
            paragraph.style = document.styles[style_name(field)]
            if field in ALIGN.get(page, {}):
                paragraph.alignment = ALIGN[page][field]
            run = paragraph.add_run(people["values"][field])
            run.font.size = Pt(FIELDS[field]["nominal_pt"])
            pairs.append((page, field))
    document.save(path)
    return pairs