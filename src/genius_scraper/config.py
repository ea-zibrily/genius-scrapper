"""Configuration and Genius API token resolution."""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv


def load_environment() -> None:
    """Load environment variables from a local .env file if present."""
    load_dotenv()


def resolve_token(cli_token: str | None = None) -> str | None:
    """Resolve Genius token using precedence: CLI flag > env var / .env."""
    load_environment()
    token = (cli_token or os.getenv("GENIUS_ACCESS_TOKEN") or "").strip()
    return token or None


def save_token_to_env(token: str, env_path: Path = Path(".env")) -> None:
    """Persist GENIUS_ACCESS_TOKEN to a local .env file."""
    with open(env_path, "w", encoding="utf-8") as f:
        f.write(f"GENIUS_ACCESS_TOKEN={token.strip()}\n")
