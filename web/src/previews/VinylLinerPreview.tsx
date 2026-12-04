import { splitLyricsStanzas } from "../lib/exporters";
import type { SongData } from "../types/song";

interface PreviewProps {
  song: SongData;
  enableMotion: boolean;
}

export function VinylLinerPreview({ song, enableMotion }: PreviewProps) {
  const stanzas = splitLyricsStanzas(song.lyrics);

  return (
    <article className="mx-auto max-w-[780px] overflow-hidden rounded-[6px] border border-[#3E2002]/25 bg-[#FCF8F0] shadow-[0_14px_36px_-20px_rgba(62,32,2,0.4)]">
      {/* Typographic Header Band */}
      <header className="bg-[#3E2002] px-7 py-7 text-[#FCF8F0] sm:px-10 sm:py-8">
        <div className="h-1.5 w-14 rounded-full bg-[#FF9D69]" />
        <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#FF9D69]">
              Vinyl Liner Notes
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-[#FCF8F0] sm:text-3xl">
              {song.title}
            </h2>
            <p className="mt-1 text-sm font-medium text-[#FCF8F0]/85">{song.artist}</p>
          </div>

          <div className="rounded-[6px] border border-[#FCF8F0]/15 bg-[#FCF8F0]/8 px-3.5 py-2.5 font-mono text-[11px] text-[#FCF8F0]/85">
            <div>ALBUM: {song.album || "Single / Unknown"}</div>
            <div className="mt-0.5">DATE: {song.release_date || "N/A"}</div>
            {song.featured_artists.length > 0 && (
              <div className="mt-0.5 text-[#C8FDAB]">
                FEAT: {song.featured_artists.join(", ")}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Compact 2-Column Lyric Flow */}
      <div className="px-7 py-8 sm:px-10">
        <div className="space-y-5 md:columns-2 md:gap-8">
          {stanzas.map((stanza, idx) => (
            <div
              key={`${stanza.section ?? "stanza"}-${idx}`}
              style={
                enableMotion
                  ? ({ "--stagger-index": Math.min(idx, 12) } as React.CSSProperties)
                  : undefined
              }
              className={`break-inside-avoid pb-1 ${enableMotion ? "stanza-reveal" : ""}`}
            >
              {stanza.section && (
                <p className="mb-1 inline-block rounded bg-[#FF9D69]/25 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3E2002]">
                  {stanza.section.replace(/^\[|\]$/g, "")}
                </p>
              )}
              <div className="space-y-0.5 text-[13.5px] leading-[1.55] text-[#3E2002]">
                {stanza.lines.map((line, lineIdx) => (
                  <p key={lineIdx} className="whitespace-pre-wrap">
                    {line || "\u00A0"}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3E2002]/15 bg-white px-7 py-3.5 font-mono text-[10px] text-[#3E2002]/65 sm:px-10">
        <span>LINER EDITION · {song.artist.toUpperCase()}</span>
        {song.url && <span className="truncate max-w-[340px]">{song.url}</span>}
      </footer>
    </article>
  );
}
