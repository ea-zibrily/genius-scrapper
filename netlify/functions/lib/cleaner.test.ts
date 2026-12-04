import assert from "node:assert/strict";
import test from "node:test";
import { cleanLyrics, extractLyricsFromHtml } from "./cleaner.ts";
import { GeniusApiError, normalizeToken, parseSongQuery, validateGeniusUrl } from "./genius.ts";

test("cleanLyrics returns empty string on empty input", () => {
  assert.equal(cleanLyrics(""), "");
});

test("cleanLyrics strips contributors header and embed footer", () => {
  const raw = "17 ContributorsAfterlife Lyrics\n[Verse 1]\nLike walkin' into a dream123Embed";
  assert.equal(cleanLyrics(raw, "Afterlife"), "[Verse 1]\nLike walkin' into a dream");
});

test("cleanLyrics strips title prefix without contributors", () => {
  const raw = "Afterlife Lyrics\n[Chorus]\nI don't belong hereEmbed";
  assert.equal(cleanLyrics(raw, "Afterlife"), "[Chorus]\nI don't belong here");
});

test("cleanLyrics strips You might also like and live promo banners", () => {
  const raw = [
    "[Verse 1]\r",
    "See Avenged Sevenfold Live\r",
    "Get tickets as low as $45\r",
    "Hello world\r",
    "You might also like\r",
    "\r\n\r",
    "[Chorus]\r",
    "Goodbye",
  ].join("\n");
  const cleaned = cleanLyrics(raw, "Test");
  assert.ok(!cleaned.includes("Get tickets"));
  assert.ok(!cleaned.includes("You might also like"));
  assert.ok(!cleaned.includes("\r"));
  assert.ok(!cleaned.includes("\n\n\n"));
  assert.ok(cleaned.includes("[Verse 1]"));
  assert.ok(cleaned.includes("[Chorus]"));
});

test("cleanLyrics falls back when cleaning empties text", () => {
  assert.equal(cleanLyrics("42Embed"), "42Embed");
});

test("extractLyricsFromHtml parses data-lyrics-container blocks with br tags", () => {
  const html = `
    <html><body>
      <div data-lyrics-container="true">
        <div data-exclude-from-selection="true">12 Contributors</div>
        [Verse 1]<br>Line one<br/>Line two
      </div>
      <div data-lyrics-container="true">
        [Chorus]<br>Line three
      </div>
    </body></html>
  `;
  const extracted = extractLyricsFromHtml(html, true);
  assert.equal(extracted, "[Verse 1]\nLine one\nLine two\n[Chorus]\nLine three");
});

test("parseSongQuery handles dash, by, and default artist", () => {
  assert.deepEqual(parseSongQuery("Afterlife - Avenged Sevenfold"), [
    "Afterlife",
    "Avenged Sevenfold",
  ]);
  assert.deepEqual(parseSongQuery("Bohemian Rhapsody by Queen"), [
    "Bohemian Rhapsody",
    "Queen",
  ]);
  assert.deepEqual(parseSongQuery("Yellow", "Coldplay"), ["Yellow", "Coldplay"]);
});

test("validateGeniusUrl accepts genius.com and rejects external hosts", () => {
  const valid = validateGeniusUrl("https://genius.com/Avenged-sevenfold-afterlife-lyrics");
  assert.equal(valid.hostname, "genius.com");
  assert.throws(
    () => validateGeniusUrl("https://example.com/song"),
    (err: unknown) => err instanceof GeniusApiError && err.code === "INVALID_INPUT"
  );
});

test("normalizeToken strips Bearer prefix, quotes, and whitespace", () => {
  assert.equal(normalizeToken('  "Bearer abc123"  '), "abc123");
  assert.equal(normalizeToken("bearer xyz_789"), "xyz_789");
});
