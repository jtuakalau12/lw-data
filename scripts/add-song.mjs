#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  LIBRARY_DIR,
  LYRICS_JSON,
  catalogFromSongs,
  countSongs,
  folderForTitle,
  parseSongText,
  readLibrary,
  serializeSongText,
  uniqueSlug,
  writeCatalogFiles,
} from "./catalog-lib.mjs";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
let folderArg = "";
const files = [];

for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--folder") {
    folderArg = args[i + 1] || "";
    i += 1;
  } else if (!args[i].startsWith("-")) {
    files.push(args[i]);
  } else {
    console.error(`Unknown option: ${args[i]}`);
    console.error("Usage: node scripts/add-song.mjs [--folder A] song.txt");
    process.exit(1);
  }
}

if (!files.length) {
  console.error("Usage: node scripts/add-song.mjs [--folder A] song.txt");
  console.error("The file is the SMS layout: title on the first line, a blank line between slides.");
  process.exit(1);
}

const folderMap = readLibrary(rootDir);

for (const file of files) {
  const song = parseSongText(readFileSync(file, "utf8"));
  const folder = folderArg || folderForTitle(song.title);
  const used = new Set((folderMap.get(folder) || []).map((item) => item.slug));
  const slug = uniqueSlug(song.title, used);
  const dir = join(rootDir, LIBRARY_DIR, folder);
  mkdirSync(dir, { recursive: true });
  const dest = join(dir, `${slug}.txt`);
  writeFileSync(dest, serializeSongText(song));
  const list = folderMap.get(folder) || [];
  list.push({ ...song, slug });
  folderMap.set(folder, list);
  console.log(`Wrote ${LIBRARY_DIR}/${folder}/${slug}.txt`);
}

const catalog = catalogFromSongs(folderMap);
writeCatalogFiles(rootDir, catalog);
console.log(`Updated ${LYRICS_JSON} (${countSongs(catalog)} songs)`);
