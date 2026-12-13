"""Vector QR code generation (no raster image is ever placed in the print PDF)."""
from __future__ import annotations

import qrcode
from qrcode.constants import ERROR_CORRECT_M


def matrix(payload, border_modules=4):
    """Return a square module matrix for payload, including the quiet zone."""
    code = qrcode.QRCode(
        version=None,
        error_correction=ERROR_CORRECT_M,
        box_size=1,
        border=border_modules,
    )
    code.add_data(payload)
    code.make(fit=True)
    grid = code.get_matrix()
    size = len(grid)
    if any(len(row) != size for row in grid):
        raise ValueError("QR matrix is not square")
    return grid


def module_count(payload, border_modules=4):
    return len(matrix(payload, border_modules))
