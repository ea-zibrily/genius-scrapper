import { splitLyricsStanzas } from "../lib/exporters";
import type { SongData } from "../types/song";

interface PreviewProps {
  song: SongData;
  enableMotion: boolean;
}

export function StudioSongbookPreview({ song, enableMotion }: PreviewProps) {
  const stanzas = splitLyricsStanzas(song.lyrics);

  return (
    <article className="mx-auto max-w-[780px] rounded-[6px] border border-[#3E2002]/20 bg-white px-6 py-8 shadow-[0_12px_32px_-20px_rgba(62,32,2,0.35)] sm:px-10 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#3E2002] pb-5">
        <div>
          <span className="inline-flex items-center rounded-full border border-[#3E2002]/20 bg-[#C8FDAB] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3E2002]">
            Studio Songbook · Performance Sheet
          </span>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#3E2002] sm:text-3xl">
            {song.title}
          </h2>
          <p className="mt-0.5 text-sm font-medium text-[#3E2002]/75">
            {song.artist}
            {song.album ? ` · ${song.album}` : ""}
          </p>
        </div>

        <div className="rounded-[6px] border border-[#3E2002]/15 bg-[#FCF8F0] px-3 py-2 font-mono text-[11px] text-[#3E2002]/75">
          <div>KEY / BPM: ______</div>
          <div className="mt-1">CAPO / TUNING: ______</div>
        </div>
      </header>

      <div className="mt-4 hidden grid-cols-[1fr_200px] gap-6 border-b border-[#3E2002]/12 pb-2 font-mono text-[10px] uppercase tracking-wider text-[#3E2002]/50 sm:grid">
        <span>Vocals & Lyrics</span>
        <span>Chords / Cues</span>
      </div>

      <div className="mt-4 divide-y divide-[#3E2002]/10">
        {stanzas.map((stanza, idx) => (
          <div
            key={`${stanza.section ?? "stanza"}-${idx}`}
            style={
              enableMotion
                ? ({ "--stagger-index": Math.min(idx, 12) } as React.CSSProperties)
                : undefined
            }
            className={`grid gap-4 py-4 sm:grid-cols-[1fr_200px] sm:gap-6 ${
              enableMotion ? "stanza-reveal" : ""
            }`}
          >
            <div>
              {stanza.section && (
                <span className="mb-2 inline-block rounded-full border border-[#3E2002]/15 bg-[#C8FDAB] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#3E2002]">
                  {stanza.section}
                </span>
              )}
              <div className="space-y-1 text-[14.5px] leading-[1.7] text-[#3E2002]">
                {stanza.lines.map((line, lineIdx) => (
                  <p key={lineIdx} className="whitespace-pre-wrap">
                    {line || "\u00A0"}
                  </p>
                ))}
              </div>
            </div>

            {/* Handwritten chord / cue margin column */}
            <div className="hidden flex-col justify-between rounded-[6px] border border-dashed border-[#3E2002]/20 bg-[#FCF8F0]/65 p-3 sm:flex">
              <span className="font-mono text-[10px] text-[#3E2002]/40">NOTES</span>
              <div className="space-y-4 py-2">
                <div className="border-b border-[#3E2002]/12" />
                <div className="border-b border-[#3E2002]/12" />
                <div className="border-b border-[#3E2002]/12" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
