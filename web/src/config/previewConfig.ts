export type PreviewMode = "live" | "pdf";

export const PREVIEW_CONFIG = {
  /** Switch to "pdf" to default directly to @react-pdf/renderer <PDFViewer> */
  defaultMode: "live" as PreviewMode,
  /** Set false to remove the live HTML preview completely and only show Real PDF */
  enableLiveHtmlPreview: true,
  /** Set false to disable staggered lyric reveal animations */
  enableMotionEffects: true,
} as const;
