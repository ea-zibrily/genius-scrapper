import type { SongData, TemplateId } from "../types/song";
import { MinimalistPdf } from "./MinimalistPdf";
import { StudioSongbookPdf } from "./StudioSongbookPdf";
import { VinylLinerPdf } from "./VinylLinerPdf";

interface PdfDocumentProps {
  song: SongData;
  template: TemplateId;
}

export function PdfDocument({ song, template }: PdfDocumentProps) {
  switch (template) {
    case "minimalist":
      return <MinimalistPdf song={song} />;
    case "vinyl":
      return <VinylLinerPdf song={song} />;
    case "songbook":
      return <StudioSongbookPdf song={song} />;
  }
}
