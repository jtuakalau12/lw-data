#!/usr/bin/env python3
"""Rewrite songs/lyrics.json into the canonical cleaned catalog."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from catalog import LYRICS_PATH, check_catalog, clean_catalog, dump_catalog, load_catalog


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "path",
        nargs="?",
        default=str(LYRICS_PATH),
        help="catalog JSON to clean (default: songs/lyrics.json)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="print the cleaning report without writing the file",
    )
    args = parser.parse_args()
    path = Path(args.path)
    catalog = load_catalog(path)
    cleaned, report = clean_catalog(catalog)

    print(f"input songs {report['input_songs']}")
    print(f"output songs {report['output_songs']}")
    print(f"renamed {len(report['renamed'])}")
    print(f"moved {len(report['moved'])}")
    print(f"merged {len(report['merged'])}")
    print(f"dropped {len(report['dropped'])}")
    for label in ("renamed", "moved", "merged", "dropped"):
        for item in report[label]:
            print(f"  {label}: {item}")

    errors = check_catalog(cleaned)
    if errors:
        print("cleaned catalog still fails checks:", file=sys.stderr)
        print("\n".join(errors), file=sys.stderr)
        return 1

    if args.dry_run:
        print("dry run: no file written")
        return 0

    path.write_text(dump_catalog(cleaned), encoding="utf-8")
    print(f"wrote {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
