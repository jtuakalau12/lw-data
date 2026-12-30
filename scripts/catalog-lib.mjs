import { readdirSync, readFileSync, mkdirSync, writeFileSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";

export const SCHEMA = "taogint.songs.v1";
export const CATALOG_TITLE = "LIVING WATER TAOG SONGS";
export const LIBRARY_DIR = "library";
export const LYRICS_JSON = "songs/lyrics.json";

export const FOLDER_ORDER = [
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
  "V",
  "W",
  "X",
  "Y",
  "Z",
  "zHIMI",
];

export function normalizeNewlines(text) {
  return String(text || "")
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
}

export function slugify(title) {
  const slug = String(title || "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[‘’'`´]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "song";
}

export function uniqueSlug(title, used) {
  const base = slugify(title);
  let slug = base;
  let n = 2;
  while (used.has(slug)) {
    slug = `${base}-${n}`;
    n += 1;
  }
  used.add(slug);
  return slug;
}

export function folderForTitle(title) {
  const trimmed = String(title || "").normalize("NFC").trim();
  const letters = trimmed.replace(/^[^A-Za-z]+/, "");
  if (/^himi\b/i.test(letters)) {
    return "zHIMI";
  }
  const letter = letters.charAt(0).toUpperCase();
  if (letter === "U" || letter === "V") {
    return "UV";
  }
  if (letter >= "A" && letter <= "Z") {
    return letter;
  }
  return "A";
}

export function parseSongText(raw) {
  const text = normalizeNewlines(raw).trim();
  if (!text) {
    throw new Error("Song file is empty");
  }
  const newline = text.indexOf("\n");
  const title = (newline === -1 ? text : text.slice(0, newline)).trim();
  const body = newline === -1 ? "" : text.slice(newline + 1).trim();
  if (!title) {
    throw new Error("Song is missing a title");
  }
  const slides = (
    /^\s*---\s*$/m.test(body)
      ? body.split(/^\s*---\s*$/m).map((slide) => slide.replace(/^\n+|\n+$/g, ""))
      : body.split(/\n[ \t]*\n/).map((slide) => slide.trim())
  ).filter((slide) => slide.trim());
  if (!slides.length) {
    throw new Error(`Song "${title}" has no slides`);
  }
  return { title, slides };
}

export function serializeSongText(song) {
  const slides = (song.slides || [])
    .map((slide) => String(slide || "").replace(/^\n+|\n+$/g, ""))
    .filter((slide) => slide.trim());
  // Always start the body with --- so a one-slide song can keep blank lines inside it.
  return `${song.title}\n\n---\n\n${slides.join("\n\n---\n\n")}\n`;
}

function compareFolders(a, b) {
  const ia = FOLDER_ORDER.indexOf(a);
  const ib = FOLDER_ORDER.indexOf(b);
  if (ia !== -1 || ib !== -1) {
    return (ia === -1 ? FOLDER_ORDER.length : ia) - (ib === -1 ? FOLDER_ORDER.length : ib);
  }
  return a.localeCompare(b, "en");
}

function foldTitle(title) {
  return String(title || "").normalize("NFC").toLocaleLowerCase("en");
}

function compareSongs(a, b) {
  const fa = foldTitle(a.title);
  const fb = foldTitle(b.title);
  if (fa < fb) {
    return -1;
  }
  if (fa > fb) {
    return 1;
  }
  return String(a.slug || "").localeCompare(String(b.slug || ""), "en", { numeric: true });
}

export function sortSongs(songs) {
  return [...songs].sort(compareSongs);
}

export function catalogFromSongs(folderMap) {
  const folders = [...folderMap.keys()].sort(compareFolders).map((name) => ({
    name,
    songs: sortSongs(folderMap.get(name)).map((song) => ({
      title: song.title,
      slides: song.slides,
    })),
  }));
  return {
    schema: SCHEMA,
    title: CATALOG_TITLE,
    folders,
  };
}

export function writeCatalogFiles(rootDir, catalog) {
  writeJson(join(rootDir, LYRICS_JSON), catalog);
  writeJson(join(rootDir, "songs/catalog.json"), {
    schema: catalog.schema,
    title: catalog.title,
    catalog: "./lyrics.json",
    url: "https://jtuakalau12.github.io/taogint-song-lyrics/songs/lyrics.json",
    raw: "https://raw.githubusercontent.com/jtuakalau12/taogint-song-lyrics/main/songs/lyrics.json",
    folders: (catalog.folders || []).length,
    songs: countSongs(catalog),
  });
}

export function readLibrary(rootDir) {
  const libraryDir = join(rootDir, LIBRARY_DIR);
  const folderMap = new Map();
  let entries;
  try {
    entries = readdirSync(libraryDir, { withFileTypes: true });
  } catch (error) {
    throw new Error(`Cannot read ${LIBRARY_DIR}/: ${error.message}`);
  }
  for (const folder of entries) {
    if (!folder.isDirectory() || folder.name.startsWith("_") || folder.name.startsWith(".")) {
      continue;
    }
    const songs = [];
    const files = readdirSync(join(libraryDir, folder.name), { withFileTypes: true })
      .filter((file) => file.isFile() && file.name.endsWith(".txt") && !file.name.startsWith("_"))
      .map((file) => file.name)
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    for (const name of files) {
      const path = join(libraryDir, folder.name, name);
      try {
        const song = parseSongText(readFileSync(path, "utf8"));
        song.slug = name.replace(/\.txt$/i, "");
        song.file = `${LIBRARY_DIR}/${folder.name}/${name}`;
        songs.push(song);
      } catch (error) {
        throw new Error(`${path}: ${error.message}`);
      }
    }
    if (songs.length) {
      folderMap.set(folder.name, songs);
    }
  }
  return folderMap;
}

export function writeJson(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
}

export function writeLibrary(rootDir, catalog) {
  const libraryDir = join(rootDir, LIBRARY_DIR);
  const keep = new Set();
  for (const folder of catalog.folders || []) {
    const used = new Set();
    const dir = join(libraryDir, folder.name);
    mkdirSync(dir, { recursive: true });
    for (const song of folder.songs || []) {
      const slug = uniqueSlug(song.title, used);
      const file = `${slug}.txt`;
      keep.add(`${folder.name}/${file}`);
      writeFileSync(join(dir, file), serializeSongText(song));
    }
  }
  let entries = [];
  try {
    entries = readdirSync(libraryDir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const folder of entries) {
    if (!folder.isDirectory() || folder.name.startsWith("_") || folder.name.startsWith(".")) {
      continue;
    }
    const dir = join(libraryDir, folder.name);
    for (const file of readdirSync(dir, { withFileTypes: true })) {
      if (!file.isFile() || !file.name.endsWith(".txt") || file.name.startsWith("_")) {
        continue;
      }
      if (!keep.has(`${folder.name}/${file.name}`)) {
        unlinkSync(join(dir, file.name));
      }
    }
  }
}

export function countSongs(catalog) {
  return (catalog.folders || []).reduce((sum, folder) => sum + (folder.songs || []).length, 0);
}

export function songFingerprint(catalog) {
  return (catalog.folders || []).map((folder) => ({
    name: folder.name,
    songs: (folder.songs || []).map((song) => ({
      title: typeof song === "string" ? song : song.title,
      slides: typeof song === "string" ? [] : song.slides || [],
    })),
  }));
}
