# Adding a song

Each song is a **plain text file** in `library/<folder>/`. The volunteer does not edit `songs/lyrics.json` by hand.

To change an existing song, open [`edit.html`](edit.html). Saving writes the library file. On `main`, the Catalog workflow rebuilds `songs/lyrics.json`.

Inbound SMS is forwarded to **livingwatertaog@gmail.com**. Review it, then add a text file and rebuild the catalog.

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

## File layout

```
library/
  A/above-all.txt
  B/be-glorified.txt
  UV/victory-is-mine.txt
  zHIMI/himi-360.txt
```

Folder names match the first letter of the title (`A`–`Y`, `UV` for U/V). Hymns go in `zHIMI`.

## What the volunteer does

1. Open **livingwatertaog@gmail.com**. Ignore anything that did not come from an allowlisted worship-team number.
2. Read the lyrics. Fix spelling, slide breaks, and duplicate titles. Title in ALL CAPS.
3. Create `library/<folder>/<slug>.txt`. The slug is the title in lowercase with hyphens (`ABOVE ALL` → `above-all.txt`). GitHub: **Add file** in that folder.
4. Paste the SMS layout (title on the first line, blank line between slides). If a slide itself needs a blank line, put `---` on its own line between slides instead:

```
SONG TITLE

First slide line
First slide line

---

Second slide line
Second slide line
```

5. Rebuild the public catalog (this writes `songs/lyrics.json`):

```bash
node scripts/add-song.mjs library/A/above-all.txt
```

Or, if you already saved the file in `library/`:

```bash
node scripts/build-catalog.mjs
```

6. From the repository root, clean and check the catalog, then rewrite the text files if cleaning changed anything:

```bash
python3 scripts/clean_songs.py
node scripts/build-catalog.mjs --from-json
node scripts/build-catalog.mjs
python3 scripts/check_songs.py
```

`clean_songs.py` rewrites `songs/lyrics.json`: straight quotes, ALL CAPS titles, no PowerPoint leftovers, songs in the matching folder, and duplicate copies merged. `--from-json` writes those cleaned songs back into `library/`. `check_songs.py` must print `ok` before you commit.

7. Commit the new `.txt` file **and** the updated `songs/lyrics.json` (and `songs/catalog.json` if it changed). GitHub Pages publishes the chart. Installed phones may need a refresh if they still show the old list.

`node scripts/add-song.mjs --folder zHIMI himi.txt` puts a hymn in `zHIMI` even if the title does not start with `HIMI`.

## Inbox setup (outside this repo)

Do these once. Keep the number off the public Songs page.

1. Rent an Australian mobile-format (04xx) number that **forwards inbound SMS to livingwatertaog@gmail.com**.
2. **Allowlist** worship-team numbers at that provider so only those senders reach the inbox.
3. In **livingwatertaog@gmail.com**, add a Gmail filter on that forwarder (for example label `Songs`, skip the main inbox or star it) so submissions are easy to find.
