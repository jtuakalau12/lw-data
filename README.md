# taogint-song-lyrics

This repository is the **LIVING WATER TAOG SONGS** library: the lyric catalog and a small static site for browsing it.

- Browse: [`songs/index.html`](songs/index.html) (the library UI)
- Catalog: [`songs/lyrics.json`](songs/lyrics.json)

On GitHub Pages the library is served from `/songs/`. Preview locally with:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080/songs/

## Add a song

Follow [`songs/ADDING.md`](songs/ADDING.md). New lyrics are reviewed in **livingwatertaog@gmail.com**, then written into `songs/lyrics.json` and committed to `main`.

After editing the catalog, clean and check it:

```bash
python3 scripts/clean_songs.py
python3 scripts/check_songs.py
```
