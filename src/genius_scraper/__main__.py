"""Allow running the package via `python -m genius_scraper`."""

import sys

from genius_scraper.cli import main

if __name__ == "__main__":
    sys.exit(main())
