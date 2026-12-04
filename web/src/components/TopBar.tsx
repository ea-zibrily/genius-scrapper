import { useEffect, useState } from "react";
import { ArrowUpRight, CheckCircle2, Disc3, KeyRound, Loader2, AlertCircle } from "lucide-react";
import type { TokenStatus } from "../types/song";

interface TopBarProps {
  tokenStatus: TokenStatus;
  onToggleTokenDrawer: () => void;
}

export function TopBar({ tokenStatus, onToggleTokenDrawer }: TopBarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const pillConfig: Record<
    TokenStatus,
    { label: string; className: string; icon: typeof KeyRound }
  > = {
    empty: {
      label: "Token: Not Set",
      className: "bg-white text-[#3E2002]/75 border-[#3E2002]/15 hover:border-[#3E2002]/35",
      icon: KeyRound,
    },
    unchecked: {
      label: "Token: Ready (Unverified)",
      className: "bg-[#FEB891]/45 text-[#3E2002] border-[#3E2002]/20 hover:bg-[#FEB891]/70",
      icon: KeyRound,
    },
    validating: {
      label: "Validating Token...",
      className: "bg-white text-[#3E2002] border-[#3E2002]/20",
      icon: Loader2,
    },
    valid: {
      label: "Token: Verified",
      className: "bg-[#C8FDAB] text-[#3E2002] border-[#3E2002]/20",
      icon: CheckCircle2,
    },
    invalid: {
      label: "Token: Invalid",
      className: "bg-[#B91C1C]/10 text-[#B91C1C] border-[#B91C1C]/30",
      icon: AlertCircle,
    },
  };

  const pill = pillConfig[tokenStatus];
  const Icon = pill.icon;

  return (
    <header
      className={`sticky top-0 z-30 transition-[height,border-color,background-color] duration-180 ease-out ${
        scrolled
          ? "h-14 border-b border-[#3E2002]/15 bg-[#FCF8F0]/95 backdrop-blur-sm"
          : "h-16 border-b border-[#3E2002]/10 bg-[#FCF8F0]"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#3E2002] text-[#FCF8F0]">
            <Disc3 className="h-4 w-4" />
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="text-base font-semibold tracking-[-0.03em] text-[#3E2002] sm:text-lg">
              Genius Scraper
            </span>
            <span className="hidden rounded-full border border-[#3E2002]/15 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#3E2002]/70 sm:inline-block">
              Print Studio
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={onToggleTokenDrawer}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 ${pill.className}`}
          >
            <Icon
              className={`h-3.5 w-3.5 ${
                tokenStatus === "validating" ? "animate-spin" : ""
              }`}
            />
            <span>{pill.label}</span>
          </button>

          <a
            href="https://genius.com/api-clients"
            target="_blank"
            rel="noopener noreferrer"
            className="editorial-link hidden text-xs font-medium text-[#3E2002] sm:inline-flex"
          >
            <span>API Setup</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </header>
  );
}
