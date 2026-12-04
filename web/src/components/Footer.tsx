export function Footer() {
  return (
    <footer className="mt-12 border-t border-[#3E2002]/15 bg-[#3E2002] text-[#FCF8F0]">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-3 px-5 py-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-2 font-medium">
            <span className="h-2 w-2 rounded-full bg-[#C8FDAB]" />
            Stateless BYOK · Zero tokens logged or stored on server
          </span>
          <span className="hidden text-[#FCF8F0]/40 sm:inline">·</span>
          <span className="text-[#FCF8F0]/75">
            Templates: Minimalist Editorial · Vinyl Liner Notes · Studio Songbook
          </span>
        </div>

        <div className="font-mono text-[11px] text-[#FCF8F0]/75">
          CLI companion: <span className="text-[#C8FDAB]">python scraper.py</span>
        </div>
      </div>
    </footer>
  );
}
