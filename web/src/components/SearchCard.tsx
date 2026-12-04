import { AlertCircle, Link2, Loader2, Search, Sparkles } from "lucide-react";
import type { FormEvent } from "react";
import type { ScrapeMode } from "../types/song";

interface SearchCardProps {
  mode: ScrapeMode;
  title: string;
  artist: string;
  url: string;
  clean: boolean;
  hasToken: boolean;
  isLoading: boolean;
  error: string | null;
  onModeChange: (mode: ScrapeMode) => void;
  onTitleChange: (value: string) => void;
  onArtistChange: (value: string) => void;
  onUrlChange: (value: string) => void;
  onCleanChange: (clean: boolean) => void;
  onSubmit: () => void;
  onOpenTokenDrawer: () => void;
}

export function SearchCard({
  mode,
  title,
  artist,
  url,
  clean,
  hasToken,
  isLoading,
  error,
  onModeChange,
  onTitleChange,
  onArtistChange,
  onUrlChange,
  onCleanChange,
  onSubmit,
  onOpenTokenDrawer,
}: SearchCardProps) {
  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const canSubmit =
    !isLoading && (mode === "search" ? title.trim().length > 0 : url.trim().length > 0);

  return (
    <section className="rounded-[8px] border border-[#3E2002]/15 bg-white p-4">
      {/* Segmented mode switch */}
      <div
        role="tablist"
        aria-label="Scrape input mode"
        className="mb-4 grid grid-cols-2 gap-1 rounded-[6px] border border-[#3E2002]/12 bg-[#FCF8F0] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "search"}
          onClick={() => onModeChange("search")}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
            mode === "search"
              ? "bg-[#3E2002] text-[#FCF8F0]"
              : "text-[#3E2002]/70 hover:text-[#3E2002]"
          }`}
        >
          <Search className="h-3.5 w-3.5" />
          <span>Title & Artist</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "url"}
          onClick={() => onModeChange("url")}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
            mode === "url"
              ? "bg-[#3E2002] text-[#FCF8F0]"
              : "text-[#3E2002]/70 hover:text-[#3E2002]"
          }`}
        >
          <Link2 className="h-3.5 w-3.5" />
          <span>Direct Genius URL</span>
        </button>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-3.5">
        {mode === "search" ? (
          <>
            <div className="space-y-1.5">
              <label
                htmlFor="song-title-input"
                className="block text-xs font-medium text-[#3E2002]"
              >
                Song Title
              </label>
              <input
                id="song-title-input"
                type="text"
                value={title}
                onChange={(e) => onTitleChange(e.target.value)}
                placeholder='e.g. Afterlife (or "Afterlife - Avenged Sevenfold")'
                className="w-full rounded-[6px] border border-[#3E2002]/20 bg-[#FCF8F0]/50 px-3 py-2 text-sm text-[#3E2002] placeholder:text-[#3E2002]/40 focus:border-[#3E2002] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="song-artist-input"
                className="block text-xs font-medium text-[#3E2002]"
              >
                Artist <span className="font-normal text-[#3E2002]/55">(optional)</span>
              </label>
              <input
                id="song-artist-input"
                type="text"
                value={artist}
                onChange={(e) => onArtistChange(e.target.value)}
                placeholder="e.g. Avenged Sevenfold"
                className="w-full rounded-[6px] border border-[#3E2002]/20 bg-[#FCF8F0]/50 px-3 py-2 text-sm text-[#3E2002] placeholder:text-[#3E2002]/40 focus:border-[#3E2002] focus:bg-white focus:outline-none"
              />
            </div>

            {!hasToken && (
              <div className="rounded-[6px] border border-[#FF9D69] bg-[#FF9D69]/20 px-3 py-2 text-xs text-[#3E2002]">
                Title/Artist search needs a Genius API token.{" "}
                <button
                  type="button"
                  onClick={onOpenTokenDrawer}
                  className="cursor-pointer font-semibold underline underline-offset-2"
                >
                  Add token
                </button>{" "}
                or switch to Direct URL.
              </div>
            )}
          </>
        ) : (
          <div className="space-y-1.5">
            <label
              htmlFor="genius-url-input"
              className="block text-xs font-medium text-[#3E2002]"
            >
              Genius Song URL
            </label>
            <input
              id="genius-url-input"
              type="url"
              value={url}
              onChange={(e) => onUrlChange(e.target.value)}
              placeholder="https://genius.com/Avenged-sevenfold-afterlife-lyrics"
              className="w-full rounded-[6px] border border-[#3E2002]/20 bg-[#FCF8F0]/50 px-3 py-2 font-mono text-xs text-[#3E2002] placeholder:text-[#3E2002]/40 focus:border-[#3E2002] focus:bg-white focus:outline-none"
            />
            <p className="text-[11px] text-[#3E2002]/65">
              Works with or without a token. Adding a token enriches album & release metadata.
            </p>
          </div>
        )}

        {/* Clean lyrics toggle */}
        <div className="flex items-center justify-between rounded-[6px] border border-[#3E2002]/12 bg-[#FCF8F0] px-3 py-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-[#3E2002]/80" />
            <span className="text-xs font-medium text-[#3E2002]">Clean Lyrics</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={clean}
            onClick={() => onCleanChange(!clean)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors duration-150 ${
              clean
                ? "border-[#3E2002]/20 bg-[#C8FDAB] text-[#3E2002]"
                : "border-[#3E2002]/20 bg-white text-[#3E2002]/65"
            }`}
          >
            <span>{clean ? "ON" : "RAW"}</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[6px] border border-[#B91C1C]/30 bg-[#B91C1C]/8 px-3 py-2.5 text-xs text-[#B91C1C]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-[#3E2002] px-4 py-2.5 text-sm font-medium text-[#FCF8F0] transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Scraping Genius...</span>
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              <span>Fetch Lyrics</span>
            </>
          )}
        </button>
      </form>
    </section>
  );
}
