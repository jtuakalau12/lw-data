#!/usr/bin/env node
import { parseSongText, serializeSongText, folderForTitle, slugify } from "./catalog-lib.mjs";

function assert(cond, message) {
  if (!cond) {
    throw new Error(message);
  }
}

const sms = parseSongText("TITLE\n\nLine one\nLine two\n\nLine three\n");
assert(sms.title === "TITLE", "SMS title");
assert(sms.slides.length === 2, "SMS slides");
assert(sms.slides[0] === "Line one\nLine two", "SMS slide 1");
assert(sms.slides[1] === "Line three", "SMS slide 2");

const withBlank = {
  title: "PSALM",
  slides: ["How good\n\nIt is like oil\n\nDew of Hermon"],
};
const round = parseSongText(serializeSongText(withBlank));
assert(round.title === "PSALM", "roundtrip title");
assert(round.slides.length === 1, `roundtrip kept one slide, got ${round.slides.length}`);
assert(round.slides[0] === withBlank.slides[0], "roundtrip blank lines inside slide");

assert(folderForTitle("ABOVE ALL") === "A", "folder A");
assert(folderForTitle("'UFI'UFI AU") === "UV", "folder UV");
assert(folderForTitle("'E OTUA") === "E", "folder skips quote");
assert(folderForTitle("HIMI 360") === "zHIMI", "folder hymns");
assert(slugify("LION OF JUDAH") === "lion-of-judah", "slug");

console.log("catalog tests OK");
