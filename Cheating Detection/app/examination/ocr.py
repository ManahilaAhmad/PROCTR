"""Offline OCR abstraction with RapidOCR primary and optional Tesseract fallback."""

from __future__ import annotations

import io
import logging
from dataclasses import dataclass
from functools import lru_cache

from PIL import Image

from app.core.config import get_settings

logger = logging.getLogger(__name__)


@dataclass
class OcrResult:
    text: str
    status: str  # "OK" | "EMPTY" | "ERROR"
    engine: str
    error: str | None = None


@lru_cache(maxsize=1)
def _get_rapidocr_engine():
    from rapidocr_onnxruntime import RapidOCR

    return RapidOCR()


def ocr_image_bytes(image_bytes: bytes, preferred_engine: str | None = None) -> OcrResult:
    """Run offline OCR on raw image bytes without crashing on missing binaries."""
    settings = get_settings()
    engine = (preferred_engine or settings.ocr_engine or "rapidocr").lower()

    if engine == "rapidocr":
        try:
            import numpy as np

            img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
            arr = np.array(img)
            ocr = _get_rapidocr_engine()
            result, _elapse = ocr(arr)
            if not result:
                return OcrResult(text="", status="EMPTY", engine="rapidocr")
            lines = [item[1].strip() for item in result if len(item) >= 2 and item[1].strip()]
            text = "\n".join(lines)
            return OcrResult(
                text=text,
                status="OK" if text else "EMPTY",
                engine="rapidocr",
            )
        except Exception as exc:
            logger.warning("RapidOCR failed: %s", exc)
            return OcrResult(text="", status="ERROR", engine="rapidocr", error=str(exc))

    if engine == "tesseract":
        try:
            import pytesseract

            if settings.tesseract_cmd:
                pytesseract.pytesseract.tesseract_cmd = settings.tesseract_cmd
            img = Image.open(io.BytesIO(image_bytes))
            text = pytesseract.image_to_string(img).strip()
            return OcrResult(
                text=text,
                status="OK" if text else "EMPTY",
                engine="tesseract",
            )
        except Exception as exc:
            logger.warning("Tesseract OCR failed: %s", exc)
            return OcrResult(text="", status="ERROR", engine="tesseract", error=str(exc))

    return OcrResult(
        text="",
        status="ERROR",
        engine=engine,
        error=f"Unsupported OCR engine '{engine}'",
    )
