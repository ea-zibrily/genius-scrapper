"""Utility helpers for filename sanitization and logging configuration."""

from __future__ import annotations

import logging
import re


def sanitize_filename(filename: str, max_length: int = 180) -> str:
    """Remove invalid characters for file systems across Windows, Linux, and macOS."""
    clean = re.sub(r'[\\/*?:"<>|]', "", filename)
    clean = clean.strip().strip(".")
    clean = re.sub(r"\s+", "_", clean)
    clean = re.sub(r"_+", "_", clean).strip("_.")
    if max_length and len(clean) > max_length:
        clean = clean[:max_length].rstrip("_.")
    return clean or "untitled"


def setup_logging(verbose: bool = False, quiet: bool = False) -> logging.Logger:
    """Configure root logger for the genius_scraper package."""
    if quiet:
        level = logging.WARNING
    elif verbose:
        level = logging.DEBUG
    else:
        level = logging.INFO

    logger = logging.getLogger("genius_scraper")
    logger.setLevel(level)

    if not logger.handlers:
        handler = logging.StreamHandler()
        formatter = logging.Formatter("%(message)s")
        handler.setFormatter(formatter)
        logger.addHandler(handler)
    else:
        for handler in logger.handlers:
            handler.setLevel(level)

    return logger
