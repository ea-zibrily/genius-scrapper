import { PDFViewer, pdf } from "@react-pdf/renderer";
import { Download, Eye, FileText, Loader2, Music2 } from "lucide-react";
import { useState } from "react";
import { PREVIEW_CONFIG, type PreviewMode } from "../config/previewConfig";
import { downloadFile } from "../lib/exporters";
import { buildSongFilename } from "../lib/filename";
import { PdfDocument } from "../pdf/PdfDocument";
import { MinimalistPreview } from "../previews/MinimalistPreview";
import { StudioSongbookPreview } from "../previews/StudioSongbookPreview";
import { VinylLinerPreview } from "../previews/VinylLinerPreview";
import type { SongData, TemplateId } from "../types/song";

interface PreviewStageProps {
  song: SongData | null;
  template: TemplateId;
  isLoading: boolean;
  onTemplateChange: (template: TemplateId) => void;
}

const TEMPLATES: Array<{
  id: TemplateId;
  name: string;
  tagline: string;
}> = [
  {
    id: "minimalist",
    name: "Minimalist Editorial",
    tagline: "Crisp white low-ink sheet",
  },
  {
    id: "vinyl",
    name: "Vinyl Liner Notes",
    tagline: "High-contrast 2-col booklet",
  },
  {
    id: "songbook",
    name: "Studio Songbook",
    tagline: "Section pills + chord margin",
  },
];

export function PreviewStage({
  song,
  template,
  isLoading,
  onTemplateChange,
}: PreviewStageProps) {
  const initialMode: PreviewMode = PREVIEW_CONFIG.enableLiveHtmlPreview
    ? PREVIEW_CONFIG.defaultMode
    : "pdf";
  const [previewMode, setPreviewMode] = useState<PreviewMode>(initialMode);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const effectiveMode: PreviewMode = PREVIEW_CONFIG.enableLiveHtmlPreview
    ? previewMode
    : "pdf";

  const handleDownloadPdf = async () => {
    if (!song || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      const blob = await pdf(<PdfDocument song={song} template={template} />).toBlob();
      downloadFile(blob, buildSongFilename(song, "pdf"), "application/pdf");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <section className="space-y-4">
      {/* Template Switcher & Download Bar */}
      <div className="rounded-[8px] border border-[#3E2002]/15 bg-white p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* 3 Template Switcher Cards */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {TEMPLATES.map((item) => {
              const active = template === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTemplateChange(item.id)}
                  className={`relative flex cursor-pointer items-start gap-2.5 rounded-[6px] border px-3 py-2 text-left transition-colors duration-150 ease-out ${
                    active
                      ? "border-[#3E2002] bg-[#FF9D69]/25 text-[#3E2002]"
                      : "border-[#3E2002]/15 bg-[#FCF8F0]/60 text-[#3E2002]/80 hover:border-[#3E2002]/35 hover:bg-white"
                  }`}
                >
                  <span
                    className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                      active ? "bg-[#C8FDAB] ring-1 ring-[#3E2002]/40" : "bg-[#3E2002]/20"
                    }`}
                  />
                  <div>
                    <div className="text-xs font-semibold tracking-[-0.01em] text-[#3E2002]">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-[#3E2002]/65">{item.tagline}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Preview Mode Toggle + Primary Download PDF */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 xl:justify-end">
            {PREVIEW_CONFIG.enableLiveHtmlPreview && (
              <div
                role="tablist"
                aria-label="Preview renderer"
                className="inline-flex rounded-[6px] border border-[#3E2002]/15 bg-[#FCF8F0] p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveMode === "live"}
                  onClick={() => setPreviewMode("live")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    effectiveMode === "live"
                      ? "bg-white text-[#3E2002] shadow-2xs"
                      : "text-[#3E2002]/65 hover:text-[#3E2002]"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Live Preview</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveMode === "pdf"}
                  onClick={() => setPreviewMode("pdf")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    effectiveMode === "pdf"
                      ? "bg-white text-[#3E2002] shadow-2xs"
                      : "text-[#3E2002]/65 hover:text-[#3E2002]"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Real PDF</span>
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={!song || isGeneratingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[6px] bg-[#3E2002] px-4 py-2 text-xs font-semibold text-[#FCF8F0] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isGeneratingPdf ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Building PDF...</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5 text-[#C8FDAB]" />
                  <span>Download PDF</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Document Canvas */}
      <div className="min-h-[540px] rounded-[8px] border border-[#3E2002]/15 bg-[#F5EFE3] p-4 sm:p-6">
        {isLoading ? (
          <div className="mx-auto max-w-[720px] space-y-5 rounded-[6px] border border-[#3E2002]/12 bg-white p-8 sm:p-12">
            <div className="h-3 w-36 animate-pulse rounded bg-[#3E2002]/10" />
            <div className="h-8 w-64 animate-pulse rounded bg-[#3E2002]/15" />
            <div className="h-3 w-48 animate-pulse rounded bg-[#3E2002]/10" />
            <div className="space-y-2.5 pt-6">
              <div className="h-3 w-full animate-pulse rounded bg-[#3E2002]/8" />
              <div className="h-3 w-5/6 animate-pulse rounded bg-[#3E2002]/8" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-[#3E2002]/8" />
              <div className="h-3 w-3/4 animate-pulse rounded bg-[#3E2002]/8" />
            </div>
          </div>
        ) : !song ? (
          <div className="flex min-h-[480px] flex-col items-center justify-center rounded-[6px] border border-dashed border-[#3E2002]/20 bg-[#FCF8F0]/75 px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#3E2002]/15 bg-[#FF9D69]/30 text-[#3E2002]">
              <Music2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif text-2xl font-medium text-[#3E2002]">
              Ready to Press Your Lyric Sheet
            </h3>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#3E2002]/70">
              Search any song with your Genius token—or paste a direct{" "}
              <span className="font-mono">genius.com</span> URL—to preview and export across
              three print-ready PDF templates.
            </p>
            <div className="mt-6 grid max-w-lg grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
              {TEMPLATES.map((t) => (
                <div
                  key={t.id}
                  className="rounded-[6px] border border-[#3E2002]/12 bg-white px-3 py-2.5"
                >
                  <div className="text-xs font-semibold text-[#3E2002]">{t.name}</div>
                  <div className="mt-0.5 text-[11px] text-[#3E2002]/65">{t.tagline}</div>
                </div>
              ))}
            </div>
          </div>
        ) : effectiveMode === "live" ? (
          <div key={`${song.url}-${template}`}>
            {template === "minimalist" && (
              <MinimalistPreview
                song={song}
                enableMotion={PREVIEW_CONFIG.enableMotionEffects}
              />
            )}
            {template === "vinyl" && (
              <VinylLinerPreview
                song={song}
                enableMotion={PREVIEW_CONFIG.enableMotionEffects}
              />
            )}
            {template === "songbook" && (
              <StudioSongbookPreview
                song={song}
                enableMotion={PREVIEW_CONFIG.enableMotionEffects}
              />
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-[6px] border border-[#3E2002]/20 bg-white">
            <PDFViewer width="100%" height={720} showToolbar>
              <PdfDocument song={song} template={template} />
            </PDFViewer>
          </div>
        )}
      </div>
    </section>
  );
}
