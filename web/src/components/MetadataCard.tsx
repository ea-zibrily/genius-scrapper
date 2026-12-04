import { ArrowUpRight, Calendar, Disc, Users } from "lucide-react";
import type { SongData } from "../types/song";

interface MetadataCardProps {
  song: SongData | null;
}

export function MetadataCard({ song }: MetadataCardProps) {
  if (!song) {
    return (
      <section className="rounded-[8px] border border-dashed border-[#3E2002]/20 bg-[#FCF8F0]/60 p-4">
        <p className="text-xs font-medium text-[#3E2002]/70">Song Metadata</p>
        <p className="mt-1 text-xs leading-relaxed text-[#3E2002]/55">
          Scrape a song by Title & Artist or paste a Genius URL to inspect track metadata, featured
          credits, and formatted exports.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-[8px] border border-[#3E2002]/15 bg-white p-4">
      <div className="flex items-start justify-between gap-3 border-b border-[#3E2002]/10 pb-3">
        <div>
          <span className="inline-block rounded-full bg-[#C8FDAB] px-2 py-0.5 font-mono text-[10px] font-medium text-[#3E2002]">
            {song.id ? `ID #${song.id}` : "HTML SCRAPE"}
          </span>
          <h3 className="mt-1.5 text-base font-semibold tracking-[-0.02em] text-[#3E2002]">
            {song.title}
          </h3>
          <p className="text-xs font-medium text-[#3E2002]/75">{song.artist}</p>
        </div>
      </div>

      <dl className="mt-3 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <dt className="flex items-center gap-1.5 text-[#3E2002]/65">
            <Disc className="h-3.5 w-3.5" />
            <span>Album</span>
          </dt>
          <dd className="text-right font-medium text-[#3E2002]">
            {song.album || "Single / Unknown"}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="flex items-center gap-1.5 text-[#3E2002]/65">
            <Calendar className="h-3.5 w-3.5" />
            <span>Release Date</span>
          </dt>
          <dd className="text-right font-medium text-[#3E2002]">
            {song.release_date || "N/A"}
          </dd>
        </div>

        {song.featured_artists.length > 0 && (
          <div className="flex items-start justify-between gap-2">
            <dt className="flex items-center gap-1.5 text-[#3E2002]/65">
              <Users className="h-3.5 w-3.5" />
              <span>Featured</span>
            </dt>
            <dd className="text-right font-medium text-[#3E2002]">
              {song.featured_artists.join(", ")}
            </dd>
          </div>
        )}
      </dl>

      {song.url && (
        <div className="mt-3.5 border-t border-[#3E2002]/10 pt-3">
          <a
            href={song.url}
            target="_blank"
            rel="noopener noreferrer"
            className="editorial-link text-xs font-medium text-[#3E2002]"
          >
            <span>Open on Genius</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </section>
  );
}
