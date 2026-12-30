#!/usr/bin/env python3
"""Fail if songs/lyrics.json is not the cleaned catalog."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from catalog import LYRICS_PATH, check_catalog, load_catalog


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "path",
        nargs="?",
        default=str(LYRICS_PATH),
        help="catalog JSON to check (default: songs/lyrics.json)",
    )
    args = parser.parse_args()
    path = Path(args.path)
    try:
        catalog = load_catalog(path)
    except Exception as error:  # noqa: BLE001 - report any load failure
        print(f"could not read {path}: {error}", file=sys.stderr)
        return 1

    errors = check_catalog(catalog)
    folders = catalog.get("folders") if isinstance(catalog, dict) else []
    song_count = 0
    if isinstance(folders, list):
        song_count = sum(len(folder.get("songs") or []) for folder in folders if isinstance(folder, dict))
        print(f"songs {song_count}")
        print(
            "folders",
            {
                folder.get("name"): len(folder.get("songs") or [])
                for folder in folders
                if isinstance(folder, dict)
            },
        )
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print("ok")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
