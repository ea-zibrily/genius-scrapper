import { Check, Copy, FileCode2, FileJson, FileText } from "lucide-react";
import { useState } from "react";
import { downloadFile, formatJson, formatMarkdown, formatText } from "../lib/exporters";
import { buildSongFilename } from "../lib/filename";
import type { SongData } from "../types/song";

interface ExportBarProps {
  song: SongData | null;
}

export function ExportBar({ song }: ExportBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!song) return;
    try {
      await navigator.clipboard.writeText(song.lyrics);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API fallback ignored if denied
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#3E2002]/15 bg-white px-4 py-3">
      <span className="text-xs font-medium text-[#3E2002]/70">
        Raw Formats & Clipboard
      </span>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!song}
          onClick={() =>
            song &&
            downloadFile(
              formatMarkdown(song),
              buildSongFilename(song, "md"),
              "text/markdown;charset=utf-8"
            )
          }
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#3E2002]/20 bg-[#FCF8F0] px-2.5 py-1.5 font-mono text-xs font-medium text-[#3E2002] transition-colors hover:bg-[#FF9D69]/30 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FileCode2 className="h-3.5 w-3.5" />
          <span>.md</span>
        </button>

        <button
          type="button"
          disabled={!song}
          onClick={() =>
            song &&
            downloadFile(
              formatText(song),
              buildSongFilename(song, "txt"),
              "text/plain;charset=utf-8"
            )
          }
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#3E2002]/20 bg-[#FCF8F0] px-2.5 py-1.5 font-mono text-xs font-medium text-[#3E2002] transition-colors hover:bg-[#FF9D69]/30 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FileText className="h-3.5 w-3.5" />
          <span>.txt</span>
        </button>

        <button
          type="button"
          disabled={!song}
          onClick={() =>
            song &&
            downloadFile(
              formatJson(song),
              buildSongFilename(song, "json"),
              "application/json;charset=utf-8"
            )
          }
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#3E2002]/20 bg-[#FCF8F0] px-2.5 py-1.5 font-mono text-xs font-medium text-[#3E2002] transition-colors hover:bg-[#FF9D69]/30 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FileJson className="h-3.5 w-3.5" />
          <span>.json</span>
        </button>

        <button
          type="button"
          disabled={!song}
          onClick={handleCopy}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            copied
              ? "border-[#3E2002]/20 bg-[#C8FDAB] text-[#3E2002]"
              : "border-[#3E2002]/20 bg-[#3E2002] text-[#FCF8F0] hover:opacity-90"
          }`}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? "Copied!" : "Copy Lyrics"}</span>
        </button>
      </div>
    </div>
  );
}
