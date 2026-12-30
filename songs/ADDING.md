# Adding a song to the chart

This repository is the song library. A text does not appear on Songs until someone reviews it and writes it into `lyrics.json`, then commits to `main`.

Inbound SMS is forwarded to **livingwatertaog@gmail.com**. Check that inbox, review the lyrics, then paste into `lyrics.json`.

Do not put the inbound number, vendor logins, or allowlisted phone numbers in this repository. There is no public 04xx yet — do not invent one, and do not list a number on the Songs page.

## What senders type

From an **approved worship-team number** only:

```
SONG TITLE

First slide line
First slide line

Second slide line
Second slide line
```

- First line = title.
- A blank line starts a new slide.
- Use a plain apostrophe (`'`) in Tongan if you can — fancy quotes eat SMS length.
- If the message cuts off, send a second text starting with the same title and `part 2`.
- Photos of handwritten lyrics: the volunteer types the words. Do not paste an image into the catalog.

Hymns can start with `HIMI` in the title (they go in the `zHIMI` folder).

## What the volunteer does

1. Open **livingwatertaog@gmail.com**. Ignore anything that did not come from an allowlisted worship-team number.
2. Read the lyrics. Fix spelling, slide breaks, and duplicate titles.
3. Open `songs/lyrics.json`.
4. Put the song in the folder that matches the first letter of the title (`A`–`Y`, `UV` for U/V). Hymns go in `zHIMI`.
5. Add an object next to the other songs in that folder, title in ALL CAPS. Prefer a plain apostrophe (`'`) in titles and lyrics:

```json
{
  "title": "SONG TITLE",
  "slides": [
    "First slide line\nFirst slide line",
    "Second slide line\nSecond slide line"
  ]
}
```

6. Keep valid JSON (comma after the previous song).
7. From the repository root, clean and check the catalog:

```bash
python3 scripts/clean_songs.py
python3 scripts/check_songs.py
```

`clean_songs.py` rewrites `songs/lyrics.json`: straight quotes, ALL CAPS titles, no PowerPoint leftovers, songs in the matching folder, and duplicate copies merged. `check_songs.py` must print `ok` before you commit.
8. Commit to `main`. GitHub Pages publishes the chart. Installed phones may need a refresh if they still show the old list.

## Inbox setup (outside this repo)

Do these once. Keep the number off the public Songs page.

1. Rent an Australian mobile-format (04xx) number that **forwards inbound SMS to livingwatertaog@gmail.com**.
2. **Allowlist** worship-team numbers at that provider so only those senders reach the inbox.
3. In **livingwatertaog@gmail.com**, add a Gmail filter on that forwarder (for example label `Songs`, skip the main inbox or star it) so submissions are easy to find.
