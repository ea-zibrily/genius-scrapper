import assert from "node:assert/strict";
import test from "node:test";
import { formatJson, formatMarkdown, formatText, splitLyricsStanzas } from "./exporters.ts";
import { buildSongFilename, sanitizeFilename } from "./filename.ts";
import type { SongData } from "../types/song.ts";

const sampleSong: SongData = {
  id: 68657,
  title: "M.I.A.",
  artist: "Avenged Sevenfold",
  album: "City of Evil",
  release_date: "June 6, 2005",
  url: "https://genius.com/Avenged-sevenfold-mia-lyrics",
  featured_artists: ["Guest Vocalist"],
  lyrics: "[Verse 1]\nStaring at the carnage\n\n[Chorus]\nWatching the sun go down",
};

test("sanitizeFilename and buildSongFilename match Python CLI", () => {
  assert.equal(sanitizeFilename("M.I.A."), "M.I.A");
  assert.equal(sanitizeFilename("A / B : C? *"), "A_B_C");
  assert.equal(sanitizeFilename("   ...   "), "untitled");
  assert.equal(buildSongFilename(sampleSong, "pdf"), "Avenged_Sevenfold_M.I.A.pdf");
});

test("splitLyricsStanzas extracts section headers and lines", () => {
  const stanzas = splitLyricsStanzas(sampleSong.lyrics);
  assert.equal(stanzas.length, 2);
  assert.equal(stanzas[0].section, "[Verse 1]");
  assert.deepEqual(stanzas[0].lines, ["Staring at the carnage"]);
  assert.equal(stanzas[1].section, "[Chorus]");
});

test("formatMarkdown, formatText, and formatJson match CLI schemas", () => {
  const md = formatMarkdown(sampleSong);
  assert.ok(md.includes("# M.I.A."));
  assert.ok(md.includes("- **Featured Artists:** Guest Vocalist"));

  const txt = formatText(sampleSong);
  assert.ok(txt.includes("Title:        M.I.A."));
  assert.ok(txt.includes("Staring at the carnage"));

  const parsed = JSON.parse(formatJson(sampleSong)) as SongData;
  assert.equal(parsed.id, 68657);
  assert.equal(parsed.release_date, "June 6, 2005");
});
