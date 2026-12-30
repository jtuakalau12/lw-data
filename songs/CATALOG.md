# Presenter catalog

The worship presenter (lyric-flow / presentation app) and the church Songs page both read one CORS-friendly JSON file. ministry_lw already fetches this path.

## URL to fetch

Use GitHub Pages (JSON content type, `Access-Control-Allow-Origin: *`):

https://jtuakalau12.github.io/taogint-song-lyrics/songs/lyrics.json

Fallback (also CORS `*`):

https://raw.githubusercontent.com/jtuakalau12/taogint-song-lyrics/main/songs/lyrics.json

Discovery (counts and URLs only, not the songs):

https://jtuakalau12.github.io/taogint-song-lyrics/songs/catalog.json

JSON Schema: [`catalog.schema.json`](catalog.schema.json)

Do not fetch individual `library/*.txt` files from the presenter. Those are the edit format; `lyrics.json` is the contract.

## Schema (`taogint.songs.v1`)

```json
{
  "schema": "taogint.songs.v1",
  "title": "LIVING WATER TAOG SONGS",
  "folders": [
    {
      "name": "A",
      "songs": [
        {
          "title": "ABOVE ALL",
          "slides": [
            "Above all powers\nAbove all Kings",
            "Crucified, Laid behind the stone"
          ]
        }
      ]
    }
  ]
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `schema` | string | `"taogint.songs.v1"`. Ignore if missing (older files). |
| `title` | string | Library name. |
| `folders` | array | Letter folders plus `UV` and `zHIMI` (hymns). |
| `folders[].name` | string | Folder id. |
| `folders[].songs` | array | Songs in that folder. |
| `songs[].title` | string | Display title. |
| `songs[].slides` | string[] | One string per projector slide. Lines on the same slide are separated by `\n`. |

Unknown fields may appear later; ignore them.

`schema` is additive. ministry_lw and this repo’s Songs page only read `folders`, `name`, `title`, and `slides`.

## Mapping to lyric-flow / presentation-app songs

No presenter code change is required for this catalog to be readable. Fetch the Pages URL and walk `folders[].songs[]`.

Prefer the `slides` array as the projector pages. Each string is one slide; split that string on `\n` for lines. Do not re-parse a joined `body` if you can avoid it: a few songs keep a blank line *inside* one slide, and lyric-flow’s blank-line splitter would turn those into extra slides.

If you must store `{ id, title, artist, body }`:

```js
const id = `${folder.name}/${song.title}`;
const body = song.slides.join("\n\n");
```
