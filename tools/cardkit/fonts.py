"""Font discovery and registration shared by the renderers and the checks."""
from __future__ import annotations

import os
import sys

from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

FONT_ENV = "CARD_FONT_DIR"

CJK_CANDIDATES = [
    ("SourceHanSansCN-Normal.ttf", 0),
    ("SourceHanSansCN-Regular.ttf", 0),
    ("NotoSansSC-VF.ttf", 0),
    ("PingFang.ttc", 0),
]
LATIN_CANDIDATES = [
    ("NotoSans-Regular.ttf", 0),
    ("DejaVuSans.ttf", 0),
    ("Arial.ttf", 0),
]
LATIN_BOLD_CANDIDATES = [
    ("NotoSans-Bold.ttf", 0),
    ("DejaVuSans-Bold.ttf", 0),
]


def _search_dirs():
    dirs = []
    env = os.environ.get(FONT_ENV)
    if env:
        dirs.append(env)
    if sys.platform.startswith("win"):
        dirs.append(os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts"))
    dirs += [
        "/usr/share/fonts/opentype/noto",
        "/usr/share/fonts/truetype/noto",
        "/usr/share/fonts/opentype/source-han-sans",
        "/Library/Fonts",
        "/System/Library/Fonts",
    ]
    return [d for d in dirs if d and os.path.isdir(d)]


def _find(candidates):
    for directory in _search_dirs():
        for name, index in candidates:
            path = os.path.join(directory, name)
            if os.path.isfile(path):
                return path, index
    return None, None


def resolve():
    """Return the paths of the CJK, Latin and Latin-bold fonts used by the build."""
    cjk, cjk_index = _find(CJK_CANDIDATES)
    if not cjk:
        raise SystemExit(
            "No CJK font found. Install Noto Sans SC / Source Han Sans, or point "
            f"{FONT_ENV} at a directory that contains one of {[n for n, _ in CJK_CANDIDATES]}."
        )
    latin, latin_index = _find(LATIN_CANDIDATES)
    if not latin:
        latin, latin_index = cjk, cjk_index
    bold, bold_index = _find(LATIN_BOLD_CANDIDATES)
    if not bold:
        bold, bold_index = latin, latin_index
    return {
        "cjk": (cjk, cjk_index),
        "latin": (latin, latin_index),
        "latin_bold": (bold, bold_index),
    }


_REGISTERED = False


def register():
    """Register Han, Latin and LatinBold with reportlab (idempotent)."""
    global _REGISTERED
    if _REGISTERED:
        return resolve()
    paths = resolve()
    for name, key in (("Han", "cjk"), ("Latin", "latin"), ("LatinBold", "latin_bold")):
        path, index = paths[key]
        if name in pdfmetrics.getRegisteredFontNames():
            continue
        pdfmetrics.registerFont(TTFont(name, path, subfontIndex=index))
    _REGISTERED = True
    return paths
