import * as cheerio from "cheerio";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Clean artifacts commonly introduced by Genius scraping.
 * Mirrors src/genius_scraper/cleaner.py for exact CLI/Web parity.
 */
export function cleanLyrics(rawLyrics: string, songTitle = ""): string {
  if (!rawLyrics) {
    return "";
  }

  let text = rawLyrics.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();

  // Strip contributor and header lines (e.g. '17 Contributors', 'Translations... Lyrics')
  text = text.replace(/^\d+\s*Contributors?[\s\S]*?[Ll]yrics\n?/, "");

  // In case title was at start before lyrics
  if (songTitle) {
    const escapedTitle = escapeRegExp(songTitle);
    text = text.replace(new RegExp(`^${escapedTitle}\\s*[Ll]yrics\\n?`, "i"), "");
  }

  // Strip trailing embed numbers (e.g. '123Embed', 'Embed')
  text = text.replace(/\d*Embed$/, "");

  // Strip "You might also like" snippets
  text = text.replace(/You might also like/g, "");

  // Strip "See <Artist> Live\nGet tickets as low as $..." promo snippets
  text = text.replace(/See .+? Live\nGet tickets as low as \$\d+\n?/g, "");

  // Collapse excessive blank lines
  text = text.replace(/\n{3,}/g, "\n\n");

  const cleaned = text.trim();
  return cleaned || rawLyrics.trim();
}

/**
 * Extract raw lyrics text from a Genius song HTML document using cheerio.
 */
export function extractLyricsFromHtml(html: string, clean = true): string {
  const $ = cheerio.load(html);
  const containers = $('[data-lyrics-container="true"]');

  if (containers.length > 0) {
    const blocks: string[] = [];
    containers.each((_, el) => {
      const clone = $(el).clone();
      clone.find("script, style").remove();
      if (clean) {
        clone.find('[data-exclude-from-selection="true"]').remove();
      }
      clone.find("br").replaceWith("\n");
      const blockText = clone.text().trim();
      if (blockText) {
        blocks.push(blockText);
      }
    });
    return blocks.join("\n").trim();
  }

  // Fallback for legacy Genius pages
  const legacy = $(".lyrics").first();
  if (legacy.length > 0) {
    const clone = legacy.clone();
    clone.find("script, style").remove();
    clone.find("br").replaceWith("\n");
    return clone.text().trim();
  }

  return "";
}
