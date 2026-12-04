import { splitLyricsStanzas } from "../lib/exporters";
import type { SongData } from "../types/song";

interface PreviewProps {
  song: SongData;
  enableMotion: boolean;
}

export function MinimalistPreview({ song, enableMotion }: PreviewProps) {
  const stanzas = splitLyricsStanzas(song.lyrics);
  const metaParts = [
    song.artist,
    song.album || "Single / Unknown",
    song.release_date || "N/A",
  ];

  return (
    <article className="mx-auto max-w-[720px] rounded-[4px] border border-[#3E2002]/15 bg-white px-7 py-9 shadow-[0_12px_32px_-20px_rgba(62,32,2,0.35)] sm:px-12 sm:py-12">
      <header className="border-b border-[#3E2002]/15 pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#3E2002]/55">
          Minimalist Editorial · Lyric Sheet
        </p>
        <h2 className="mt-2 font-serif text-3xl font-medium tracking-[-0.02em] text-[#3E2002] sm:text-4xl">
          {song.title}
        </h2>
        <p className="mt-2.5 text-sm text-[#3E2002]/75">{metaParts.join(" · ")}</p>
        {song.featured_artists.length > 0 && (
          <p className="mt-1 text-xs text-[#3E2002]/60">
            Featuring {song.featured_artists.join(", ")}
          </p>
        )}
      </header>

      <div className="mt-7 space-y-5">
        {stanzas.map((stanza, idx) => (
          <div
            key={`${stanza.section ?? "stanza"}-${idx}`}
            style={
              enableMotion
                ? ({ "--stagger-index": Math.min(idx, 12) } as React.CSSProperties)
                : undefined
            }
            className={enableMotion ? "stanza-reveal" : undefined}
          >
            {stanza.section && (
              <p className="mb-1.5 font-mono text-[11px] font-medium tracking-wide text-[#3E2002]/60">
                {stanza.section}
              </p>
            )}
            <div className="space-y-1 text-[15px] leading-[1.65] text-[#3E2002]">
              {stanza.lines.map((line, lineIdx) => (
                <p key={lineIdx} className="whitespace-pre-wrap">
                  {line || "\u00A0"}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>

      <footer className="mt-10 flex items-center justify-between border-t border-[#3E2002]/12 pt-4 font-mono text-[10px] text-[#3E2002]/50">
        <span>{song.artist} — {song.title}</span>
        <span>Genius Lyrics Archive</span>
      </footer>
    </article>
  );
}
