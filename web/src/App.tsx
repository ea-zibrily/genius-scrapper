import { useState } from "react";
import { ExportBar } from "./components/ExportBar";
import { Footer } from "./components/Footer";
import { MetadataCard } from "./components/MetadataCard";
import { PreviewStage } from "./components/PreviewStage";
import { SearchCard } from "./components/SearchCard";
import { TokenDrawer } from "./components/TokenDrawer";
import { TopBar } from "./components/TopBar";
import { ScrapeClientError, scrapeSong, validateGeniusToken } from "./lib/api";
import type { ScrapeMode, SongData, TemplateId, TokenStatus } from "./types/song";

const TOKEN_STORAGE_KEY = "genius_scraper_token";

function loadInitialToken(): { token: string; remembered: boolean } {
  try {
    const saved = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (saved) {
      return { token: saved, remembered: true };
    }
  } catch {
    // Ignore storage access errors
  }
  return { token: "", remembered: false };
}

export function App() {
  const initial = loadInitialToken();
  const [token, setToken] = useState(initial.token);
  const [rememberToken, setRememberToken] = useState(initial.remembered);
  const [tokenDrawerOpen, setTokenDrawerOpen] = useState(!initial.token);
  const [tokenStatus, setTokenStatus] = useState<TokenStatus>(
    initial.token ? "unchecked" : "empty"
  );
  const [validationMessage, setValidationMessage] = useState<string | null>(null);

  const [mode, setMode] = useState<ScrapeMode>("search");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [url, setUrl] = useState("");
  const [clean, setClean] = useState(true);

  const [isScraping, setIsScraping] = useState(false);
  const [scrapeError, setScrapeError] = useState<string | null>(null);
  const [song, setSong] = useState<SongData | null>(null);
  const [template, setTemplate] = useState<TemplateId>("minimalist");

  const persistToken = (value: string, shouldRemember: boolean) => {
    try {
      if (shouldRemember && value.trim()) {
        localStorage.setItem(TOKEN_STORAGE_KEY, value.trim());
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  };

  const handleTokenChange = (value: string) => {
    setToken(value);
    setValidationMessage(null);
    setTokenStatus(value.trim() ? "unchecked" : "empty");
    persistToken(value, rememberToken);
  };

  const handleRememberChange = (remember: boolean) => {
    setRememberToken(remember);
    persistToken(token, remember);
  };

  const handleValidateToken = async () => {
    if (!token.trim()) return;
    setTokenStatus("validating");
    setValidationMessage(null);

    const res = await validateGeniusToken(token);
    if (res.valid) {
      setTokenStatus("valid");
      setValidationMessage("Token verified with Genius API.");
      persistToken(token, rememberToken);
    } else {
      setTokenStatus("invalid");
      setValidationMessage(
        res.error || "Token rejected by Genius API. Please check or regenerate it."
      );
    }
  };

  const handleClearToken = () => {
    setToken("");
    setTokenStatus("empty");
    setValidationMessage(null);
    persistToken("", false);
  };

  const handleScrape = async () => {
    setScrapeError(null);
    setIsScraping(true);
    try {
      const result = await scrapeSong({
        mode,
        title,
        artist,
        url,
        clean,
        token,
      });
      setSong(result);
      if (token.trim() && tokenStatus === "unchecked") {
        setTokenStatus("valid");
      }
    } catch (err) {
      if (err instanceof ScrapeClientError) {
        setScrapeError(err.message);
        if (err.code === "INVALID_TOKEN") {
          setTokenStatus("invalid");
          setTokenDrawerOpen(true);
        }
      } else {
        setScrapeError("An unexpected error occurred while fetching lyrics.");
      }
    } finally {
      setIsScraping(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FCF8F0] text-[#3E2002]">
      <TopBar
        tokenStatus={tokenStatus}
        onToggleTokenDrawer={() => setTokenDrawerOpen((prev) => !prev)}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-5 py-6 sm:px-8 sm:py-8 lg:px-12">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
          {/* Left Control Rail */}
          <aside className="space-y-4">
            <TokenDrawer
              token={token}
              rememberToken={rememberToken}
              isOpen={tokenDrawerOpen}
              status={tokenStatus}
              validationMessage={validationMessage}
              onToggleOpen={() => setTokenDrawerOpen((prev) => !prev)}
              onTokenChange={handleTokenChange}
              onRememberChange={handleRememberChange}
              onValidate={handleValidateToken}
              onClear={handleClearToken}
            />

            <SearchCard
              mode={mode}
              title={title}
              artist={artist}
              url={url}
              clean={clean}
              hasToken={Boolean(token.trim())}
              isLoading={isScraping}
              error={scrapeError}
              onModeChange={(nextMode) => {
                setMode(nextMode);
                setScrapeError(null);
              }}
              onTitleChange={setTitle}
              onArtistChange={setArtist}
              onUrlChange={setUrl}
              onCleanChange={setClean}
              onSubmit={handleScrape}
              onOpenTokenDrawer={() => setTokenDrawerOpen(true)}
            />

            <MetadataCard song={song} />
          </aside>

          {/* Right Preview & Export Stage */}
          <div className="space-y-4">
            <PreviewStage
              song={song}
              template={template}
              isLoading={isScraping}
              onTemplateChange={setTemplate}
            />
            <ExportBar song={song} />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default App;
