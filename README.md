# taogint-song-lyrics

This repository is the **LIVING WATER TAOG SONGS** library: one text file per song, a generated JSON catalog, and a small static site for browsing it.

- Browse: [`songs/index.html`](songs/index.html)
- Add a song: [`songs/ADDING.md`](songs/ADDING.md)
- Presenter contract: [`songs/CATALOG.md`](songs/CATALOG.md)
- Catalog JSON: [`songs/lyrics.json`](songs/lyrics.json)

## Public URLs

| What | URL |
| --- | --- |
| Songs page | https://jtuakalau12.github.io/taogint-song-lyrics/songs/ |
| Catalog (presenter should fetch this) | https://jtuakalau12.github.io/taogint-song-lyrics/songs/lyrics.json |
| Catalog fallback | https://raw.githubusercontent.com/jtuakalau12/taogint-song-lyrics/main/songs/lyrics.json |

Both catalog URLs send `Access-Control-Allow-Origin: *`.

## Add a song

1. Save lyrics as `library/<folder>/<slug>.txt` (title on the first line, blank line or `---` between slides).
2. Run `node scripts/build-catalog.mjs` (or `node scripts/add-song.mjs path/to/song.txt`).
3. Clean and check the catalog, then rebuild the text files if cleaning changed anything:

```bash
python3 scripts/clean_songs.py
node scripts/build-catalog.mjs --from-json
node scripts/build-catalog.mjs
python3 scripts/check_songs.py
```

4. Commit the text files and the generated `songs/lyrics.json`.

Details: [`songs/ADDING.md`](songs/ADDING.md). New lyrics are reviewed in **livingwatertaog@gmail.com**.

## Preview locally

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080/songs/
