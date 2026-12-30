"""Shared cleaning and checks for songs/lyrics.json."""

from __future__ import annotations

import difflib
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LYRICS_PATH = ROOT / "songs" / "lyrics.json"
CATALOG_TITLE = "LIVING WATER TAOG SONGS"
FOLDER_ORDER = [
    "A",
    "B",
    "C",
    "D",
    "E",
    "F",
    "G",
    "H",
    "I",
    "J",
    "K",
    "L",
    "M",
    "N",
    "O",
    "P",
    "Q",
    "R",
    "S",
    "T",
    "UV",
    "W",
    "X",
    "Y",
    "zHIMI",
]
SONG_KEYS = ("title", "slides")
PPT_JUNK_LINE = re.compile(
    r"^(edit master text styles|click to edit(?: the text)?|second level|third level|fourth level|fifth level)$",
    re.I,
)
CURLY = re.compile(r"[‘’“”]")
TITLE_CANON = {
    "all thee earth": "ALL THE EARTH",
    "annoint me": "ANOINT ME",
    "eiki oku ou hao pe hoo ofa": "'EIKI OKU OU HAO PE HO'O 'OFA",
    "eiki oku ou hao pe hoo ofaa": "'EIKI OKU OU HAO PE HO'O 'OFA",
    "gloroy glory lord we give you glory lord": "GLORY GLORY LORD",
    "i am a c": "I AM A C",
    "i am c": "I AM A C",
    "i dont know why": "I DON'T KNOW WHY",
    "im gonna walk on water with jesus": "I'M GONNA WALK ON WATER WITH JESUS",
    "majesty": "MAJESTY WORSHIP HIS MAJESTY",
    "sweet sweet annointing": "SWEET, SWEET ANOINTING",
    "theres a race": "THERE'S A RACE THAT I MUST RUN",
    "this is the air i breathe": "BREATHE",
    "without you where would i be now unfinished": "WITHOUT YOU WHERE WOULD I BE NOW",
    "yaweh": "YAHWEH",
    "yawehh": "YAHWEH",
}


def load_catalog(path: Path = LYRICS_PATH) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def dump_catalog(catalog: dict) -> str:
    return json.dumps(catalog, indent=2, ensure_ascii=False) + "\n"


def fold_search_text(text: str) -> str:
    folded = unicodedata.normalize("NFKD", str(text or "").lower())
    folded = "".join(ch for ch in folded if not unicodedata.combining(ch))
    folded = re.sub(r"['‘’ʻʼ`]", "", folded)
    folded = re.sub(r"[^a-z0-9\s]+", " ", folded)
    return re.sub(r"\s+", " ", folded).strip()


def normalize_marks(text: str) -> str:
    text = str(text or "").replace("\u00a0", " ")
    text = re.sub(r"[\u200b\u200c\u200d]", "", text)
    text = re.sub(r"[‘’ʻʼ`]", "'", text)
    text = re.sub(r"[“”]", '"', text)
    text = "".join(
        {
            "á": "'a",
            "Á": "'A",
            "é": "'e",
            "É": "'E",
            "í": "'i",
            "Í": "'I",
            "ó": "'o",
            "Ó": "'O",
            "ú": "'u",
            "Ú": "'U",
        }.get(ch, ch)
        for ch in text
    )
    text = re.sub(r"\bAngle's hovering", "Angels hovering", text, flags=re.I)
    text = re.sub(r"\bdrighteousness", "righteousness", text, flags=re.I)
    text = text.replace("ANNOINT", "ANOINT").replace("Annoint", "Anoint").replace("annoint", "anoint")
    text = re.sub(r"\bRain Jesus rain\b", "Reign Jesus reign", text, flags=re.I)
    text = re.sub(r"\bLion of Juda\b", "Lion of Judah", text)
    text = re.sub(r" +([,.;:!?])", r"\1", text)
    text = re.sub(r",(?=\S)", ", ", text)
    return text


def clean_line(text: str) -> str:
    text = normalize_marks(text)
    text = re.sub(r"^\s*[–—-]{2,}\s*", "", text)
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()


def is_junk_line(line: str) -> bool:
    text = clean_line(line)
    return (not text) or bool(PPT_JUNK_LINE.match(text)) or bool(re.match(r"^[.…]+$", text))


def clean_slide(slide: str) -> str:
    lines = []
    for line in str(slide or "").replace("\r\n", "\n").split("\n"):
        cleaned = clean_line(line)
        if cleaned and not is_junk_line(cleaned):
            lines.append(cleaned)
    return "\n".join(lines)


def clean_slides(slides) -> list[str]:
    cleaned = []
    for slide in slides if isinstance(slides, list) else []:
        text = clean_slide(slide)
        if text:
            cleaned.append(text)
    return cleaned


def canonical_title(title: str) -> str:
    text = clean_line(title)
    text = re.sub(r"\s*\(unfinished\)\s*", " ", text, flags=re.I)
    text = re.sub(r"\s+", " ", text).strip()
    text = re.sub(r"[.]+$", "", text).strip()
    if not text:
        return ""
    folded = fold_search_text(text)
    if folded in TITLE_CANON:
        return TITLE_CANON[folded]
    stripped = re.sub(r"[,_]\s*new$", "", text, flags=re.I).strip()
    if stripped and stripped != text:
        folded = fold_search_text(stripped)
        if folded in TITLE_CANON:
            return TITLE_CANON[folded]
        return stripped.upper()
    return text.upper()


def folder_for_title(title: str) -> str:
    text = str(title or "").strip()
    if re.match(r"^himi\b", fold_search_text(text)):
        return "zHIMI"
    letters = re.sub(r"^['\"ʻʼ‘’]+", "", text)
    first = (letters[:1] or "").upper()
    if first in {"U", "V"}:
        return "UV"
    if "A" <= first <= "Z":
        return first
    return ""


def lyric_key(song: dict) -> str:
    return fold_search_text("\n".join(song.get("slides") or []))


def title_key(song: dict) -> str:
    return fold_search_text(song.get("title") or "")


def score_song(song: dict) -> int:
    lyrics = lyric_key(song)
    score = len(song.get("slides") or []) * 20 + len(lyrics)
    letter = (re.sub(r"^['\"]+", "", song.get("title") or "")[:1] or "").upper()
    folder = song.get("folder") or ""
    if folder == letter or (folder == "UV" and letter in "UV"):
        score += 15
    if folder == "zHIMI":
        score += 10
    if re.search(r"\b(tongan|new|unfinished)\b", song.get("title") or "", re.I):
        score -= 40
    return score


def title_quality(title: str) -> int:
    score = len(str(title or ""))
    if re.search(r"\b(tongan|new|unfinished)\b", title or "", re.I):
        score -= 80
    return score


def titles_related(left: dict, right: dict) -> bool:
    a = title_key(left)
    b = title_key(right)
    if not a or not b:
        return False
    if a == b:
        return True

    def strip_junk(value: str) -> str:
        return re.sub(r"\s+", " ", re.sub(r"\b(new|unfinished)\b", " ", value)).strip()

    return bool(strip_junk(a)) and strip_junk(a) == strip_junk(b)


def titles_prefix_related(left: dict, right: dict) -> bool:
    a = title_key(left)
    b = title_key(right)
    if not a or not b or a == b:
        return False
    shorter, longer = (a, b) if len(a) <= len(b) else (b, a)
    return len(shorter) >= 12 and longer.startswith(shorter + " ")


def compact_lyrics(song: dict) -> str:
    return lyric_key(song).replace(" ", "")


def compact_first_line(song: dict) -> str:
    slides = song.get("slides") or []
    first = slides[0].split("\n")[0] if slides else ""
    return fold_search_text(first).replace(" ", "")


def compact_similarity(left: dict, right: dict) -> float:
    a = compact_lyrics(left)
    b = compact_lyrics(right)
    if not a or not b:
        return 0.0
    return difflib.SequenceMatcher(None, a, b).ratio()


def lyrics_contained(short_key: str, long_key: str) -> bool:
    if not short_key or not long_key or len(short_key) > len(long_key):
        return False
    if short_key in long_key:
        return True
    if len(long_key) > len(short_key) * 1.25:
        return False
    short_words = [word for word in short_key.split(" ") if word]
    if len(short_words) < 8:
        return False
    long_words = set(long_key.split(" "))
    hits = sum(1 for word in short_words if word in long_words)
    return hits / len(short_words) >= 0.92


def lyrics_loosely_overlap(left: str, right: str) -> bool:
    short_key, long_key = (left, right) if len(left) <= len(right) else (right, left)
    short_words = [word for word in short_key.split(" ") if len(word) > 2]
    if len(short_words) < 8:
        return False
    long_words = set(long_key.split(" "))
    hits = sum(1 for word in short_words if word in long_words)
    return hits / len(short_words) >= 0.86


def should_merge(left: dict, right: dict) -> bool:
    related = titles_related(left, right)
    prefix = titles_prefix_related(left, right)
    if not related and not prefix:
        return False
    a = lyric_key(left)
    b = lyric_key(right)
    if related and (a == b or lyrics_contained(a, b) or lyrics_contained(b, a)):
        return True
    if related and title_key(left) == title_key(right) and lyrics_loosely_overlap(a, b):
        return True
    if prefix and compact_similarity(left, right) >= 0.95:
        return True
    same_first = bool(compact_first_line(left)) and compact_first_line(left) == compact_first_line(right)
    if prefix and same_first and compact_similarity(left, right) >= 0.75:
        return True
    return False


def without_tongan_suffix(title: str) -> str:
    return re.sub(r"\s+TONGAN$", "", title or "", flags=re.I).strip()


def merge_song_pair(left: dict, right: dict) -> dict:
    winner = left if score_song(left) >= score_song(right) else right
    left_title = without_tongan_suffix(left["title"])
    right_title = without_tongan_suffix(right["title"])
    title = left_title if title_quality(left_title) >= title_quality(right_title) else right_title
    merged = {
        "title": title,
        "slides": list(winner["slides"]),
        "folder": folder_for_title(title),
    }
    return merged


def normalize_song(raw, folder_name: str) -> dict | None:
    if isinstance(raw, str):
        raw = {"title": raw, "slides": []}
    if not isinstance(raw, dict):
        return None
    slides = clean_slides(raw.get("slides"))
    title = canonical_title(raw.get("title") or "")
    if not title or not slides:
        return None
    folder = folder_for_title(title) or folder_name
    return {"title": title, "slides": slides, "folder": folder}


def dedupe_songs(songs: list[dict]) -> tuple[list[dict], list[str]]:
    kept: list[dict] = []
    notes: list[str] = []
    for song in songs:
        index = next((i for i, other in enumerate(kept) if should_merge(song, other)), -1)
        if index >= 0:
            winner = merge_song_pair(kept[index], song)
            notes.append(
                f"merged {kept[index]['title']!r} + {song['title']!r} -> {winner['title']!r}"
            )
            kept[index] = winner
        else:
            kept.append(song)
    return kept, notes


def distinguisher(song: dict) -> str:
    title_fold = fold_search_text(song.get("title") or "")
    for slide in song.get("slides") or []:
        for line in str(slide).split("\n"):
            folded = fold_search_text(line)
            if folded and folded != title_fold:
                return canonical_title(line)
    return ""


def disambiguate_titles(songs: list[dict]) -> tuple[list[dict], list[str]]:
    groups: dict[str, list[dict]] = {}
    for song in songs:
        groups.setdefault(title_key(song), []).append(song)

    notes: list[str] = []
    used = {title_key(song) for song in songs}
    result: list[dict] = []
    for group in groups.values():
        if len(group) == 1:
            result.append(group[0])
            continue
        ranked = sorted(group, key=score_song, reverse=True)
        result.append(ranked[0])
        for song in ranked[1:]:
            extra = distinguisher(song)
            new_title = f"{song['title']} ({extra})" if extra else song["title"]
            suffix = 2
            candidate = new_title
            while title_key({"title": candidate}) in used:
                candidate = f"{new_title} {suffix}"
                suffix += 1
            used.add(title_key({"title": candidate}))
            renamed = {
                "title": candidate,
                "slides": song["slides"],
                "folder": folder_for_title(candidate),
            }
            notes.append(f"{song['title']!r} -> {candidate!r}")
            result.append(renamed)
    return result, notes


def clean_catalog(catalog: dict) -> tuple[dict, dict]:
    report = {
        "input_songs": 0,
        "dropped": [],
        "moved": [],
        "merged": [],
        "renamed": [],
    }
    songs: list[dict] = []
    for folder in catalog.get("folders") or []:
        folder_name = str(folder.get("name") or "")
        for raw in folder.get("songs") or []:
            report["input_songs"] += 1
            original_title = raw.get("title") if isinstance(raw, dict) else raw
            song = normalize_song(raw, folder_name)
            if not song:
                report["dropped"].append(f"{folder_name}/{original_title}")
                continue
            if str(original_title) != song["title"]:
                report["renamed"].append(f"{original_title!r} -> {song['title']!r}")
            if folder_name != song["folder"]:
                report["moved"].append(f"{song['title']}: {folder_name} -> {song['folder']}")
            songs.append(song)

    songs, merge_notes = dedupe_songs(songs)
    report["merged"] = merge_notes
    songs, rename_notes = disambiguate_titles(songs)
    report["renamed"].extend(rename_notes)

    by_folder: dict[str, list[dict]] = {name: [] for name in FOLDER_ORDER}
    extras: dict[str, list[dict]] = {}
    for song in songs:
        folder = song["folder"]
        record = {"title": song["title"], "slides": song["slides"]}
        if folder in by_folder:
            by_folder[folder].append(record)
        else:
            extras.setdefault(folder, []).append(record)

    folders = []
    for name in FOLDER_ORDER:
        items = sorted(by_folder[name], key=lambda item: item["title"])
        if items:
            folders.append({"name": name, "songs": items})
    for name in sorted(extras):
        items = sorted(extras[name], key=lambda item: item["title"])
        folders.append({"name": name, "songs": items})

    cleaned = {"title": CATALOG_TITLE, "folders": folders}
    schema = catalog.get("schema") if isinstance(catalog, dict) else None
    if schema:
        cleaned = {"schema": schema, "title": CATALOG_TITLE, "folders": folders}
    report["output_songs"] = sum(len(folder["songs"]) for folder in folders)
    return cleaned, report


def check_catalog(catalog: dict) -> list[str]:
    errors: list[str] = []

    def fail(message: str) -> None:
        errors.append(message)

    if not isinstance(catalog, dict):
        return ["catalog is not an object"]
    if catalog.get("title") != CATALOG_TITLE:
        fail(f"title is {catalog.get('title')!r}, expected {CATALOG_TITLE!r}")
    folders = catalog.get("folders")
    if not isinstance(folders, list) or not folders:
        fail("folders must be a non-empty list")
        return errors

    seen_folders: list[str] = []
    titles: dict[str, str] = {}
    song_count = 0

    for folder in folders:
        if not isinstance(folder, dict):
            fail("folder is not an object")
            continue
        name = folder.get("name")
        songs = folder.get("songs")
        if name not in FOLDER_ORDER:
            fail(f"unknown folder {name!r}")
        if name in seen_folders:
            fail(f"duplicate folder {name!r}")
        seen_folders.append(name)
        if not isinstance(songs, list) or not songs:
            fail(f"folder {name!r} has no songs")
            continue

        previous_title = ""
        for song in songs:
            song_count += 1
            if not isinstance(song, dict):
                fail(f"{name}: song is not an object")
                continue
            extra = [key for key in song.keys() if key not in SONG_KEYS]
            missing = [key for key in SONG_KEYS if key not in song]
            if extra or missing or list(song.keys()) != list(SONG_KEYS):
                fail(f"{name}/{song.get('title')}: keys must be title, slides")
            title = song.get("title")
            slides = song.get("slides")
            if not isinstance(title, str) or not title.strip():
                fail(f"{name}: missing title")
                continue
            if title != canonical_title(title):
                fail(f"{name}/{title}: title is not canonical ({canonical_title(title)!r})")
            expected_folder = folder_for_title(title)
            if expected_folder and name != expected_folder:
                fail(f"{title}: in folder {name}, expected {expected_folder}")
            if previous_title and title < previous_title:
                fail(f"{name}: songs are not sorted ({previous_title!r} then {title!r})")
            previous_title = title
            folded = fold_search_text(title)
            if folded in titles:
                fail(f"duplicate title {title!r} and {titles[folded]!r}")
            else:
                titles[folded] = title
            if CURLY.search(title):
                fail(f"{title}: curly quotes in title")
            if not isinstance(slides, list) or not slides:
                fail(f"{title}: missing slides")
                continue
            for index, slide in enumerate(slides, 1):
                if not isinstance(slide, str) or not slide.strip():
                    fail(f"{title}: empty slide {index}")
                    continue
                if slide != clean_slide(slide):
                    fail(f"{title}: slide {index} is not cleaned")
                if CURLY.search(slide):
                    fail(f"{title}: curly quotes in slide {index}")
                if any(PPT_JUNK_LINE.match(line.strip()) for line in slide.split("\n")):
                    fail(f"{title}: PowerPoint leftover in slide {index}")

    expected_order = [name for name in FOLDER_ORDER if name in seen_folders]
    if seen_folders != expected_order:
        fail(f"folder order is {seen_folders}, expected {expected_order}")

    cleaned, _report = clean_catalog(catalog)
    if dump_catalog(cleaned) != dump_catalog(catalog):
        fail("catalog is not in cleaned form; run python3 scripts/clean_songs.py")

    if song_count == 0:
        fail("catalog has no songs")
    return errors
