#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  LYRICS_JSON,
  catalogFromSongs,
  countSongs,
  readLibrary,
  songFingerprint,
  writeCatalogFiles,
  writeLibrary,
} from "./catalog-lib.mjs";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = new Set(process.argv.slice(2));

if (args.has("--from-json")) {
  const catalog = JSON.parse(readFileSync(join(rootDir, LYRICS_JSON), "utf8"));
  writeLibrary(rootDir, catalog);
  const n = countSongs(catalog);
  console.log(`Wrote ${n} song files under library/`);
  process.exit(0);
}

const catalog = catalogFromSongs(readLibrary(rootDir));
const outPath = join(rootDir, LYRICS_JSON);

if (args.has("--check")) {
  const existing = JSON.parse(readFileSync(outPath, "utf8"));
  const got = JSON.stringify(songFingerprint(catalog));
  const want = JSON.stringify(songFingerprint(existing));
  if (got !== want) {
    console.error(`${LYRICS_JSON} is out of date. Run: node scripts/build-catalog.mjs`);
    process.exit(1);
  }
  if (existing.schema !== catalog.schema) {
    console.error(`${LYRICS_JSON} is missing schema ${catalog.schema}. Run: node scripts/build-catalog.mjs`);
    process.exit(1);
  }
  console.log(`Catalog OK: ${countSongs(catalog)} songs, ${catalog.folders.length} folders`);
  process.exit(0);
}

writeCatalogFiles(rootDir, catalog);
console.log(`Wrote ${LYRICS_JSON} (${countSongs(catalog)} songs, ${catalog.folders.length} folders)`);
