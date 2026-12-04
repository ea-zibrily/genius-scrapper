import {
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import type { TokenStatus } from "../types/song";

interface TokenDrawerProps {
  token: string;
  rememberToken: boolean;
  isOpen: boolean;
  status: TokenStatus;
  validationMessage: string | null;
  onToggleOpen: () => void;
  onTokenChange: (value: string) => void;
  onRememberChange: (remember: boolean) => void;
  onValidate: () => void;
  onClear: () => void;
}

export function TokenDrawer({
  token,
  rememberToken,
  isOpen,
  status,
  validationMessage,
  onToggleOpen,
  onTokenChange,
  onRememberChange,
  onValidate,
  onClear,
}: TokenDrawerProps) {
  const [showToken, setShowToken] = useState(false);

  return (
    <section
      className={`group relative overflow-hidden rounded-[8px] border border-[#3E2002]/15 transition-colors duration-180 ease-in-out ${
        isOpen ? "bg-[#FF9D69]" : "bg-white hover:border-[#3E2002]/30"
      }`}
    >
      {/* Header / Toggle */}
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
      >
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-[6px] border transition-colors duration-150 ${
              isOpen
                ? "border-[#3E2002]/25 bg-[#3E2002] text-[#FCF8F0]"
                : "border-[#3E2002]/15 bg-[#FCF8F0] text-[#3E2002]"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold tracking-[-0.02em] text-[#3E2002]">
              Genius API Token
            </h2>
            <p className="text-xs text-[#3E2002]/75">
              {token
                ? status === "valid"
                  ? "Verified & ready for search"
                  : "Token entered (client-only)"
                : "Required for search · optional for URL"}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#3E2002]/20 text-[#3E2002] transition-colors ${
            isOpen ? "bg-[#FEB891]" : "bg-[#FCF8F0]"
          }`}
          aria-hidden="true"
        >
          {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
        </span>
      </button>

      {/* Peeking semi-circle pull tab when collapsed */}
      {!isOpen && (
        <div
          aria-hidden="true"
          className="peeking-tab pointer-events-none absolute right-4 bottom-0 flex h-5 w-10 items-center justify-center bg-[#FF9D69] text-[#3E2002] shadow-xs"
        >
          <Plus className="h-3 w-3" />
        </div>
      )}

      {/* Accordion content */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-180 ease-in-out ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-3 border-t border-[#3E2002]/15 px-4 pt-3.5 pb-4">
            <div className="space-y-1.5">
              <label
                htmlFor="genius-token-input"
                className="block text-xs font-medium text-[#3E2002]"
              >
                Client Access Token (BYOK)
              </label>
              <div className="relative flex items-center">
                <input
                  id="genius-token-input"
                  type={showToken ? "text" : "password"}
                  value={token}
                  onChange={(e) => onTokenChange(e.target.value)}
                  placeholder="Paste Genius access token..."
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-[6px] border border-[#3E2002]/20 bg-white py-2 pr-10 pl-3 font-mono text-xs text-[#3E2002] placeholder:text-[#3E2002]/40 focus:border-[#3E2002] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  aria-label={showToken ? "Hide token" : "Show token"}
                  className="absolute right-2 cursor-pointer rounded p-1 text-[#3E2002]/70 hover:text-[#3E2002]"
                >
                  {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#3E2002]">
                <input
                  type="checkbox"
                  checked={rememberToken}
                  onChange={(e) => onRememberChange(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#3E2002]/30 accent-[#3E2002]"
                />
                <span>Remember in this browser</span>
              </label>

              <a
                href="https://genius.com/api-clients"
                target="_blank"
                rel="noopener noreferrer"
                className="editorial-link text-xs font-medium text-[#3E2002]"
              >
                <span>Get a free token</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>

            {validationMessage && (
              <div
                className={`flex items-start gap-2 rounded-[6px] border px-2.5 py-2 text-xs ${
                  status === "valid"
                    ? "border-[#3E2002]/20 bg-[#C8FDAB] text-[#3E2002]"
                    : "border-[#B91C1C]/30 bg-white text-[#B91C1C]"
                }`}
              >
                {status === "valid" && <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                <span>{validationMessage}</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={onValidate}
                disabled={!token.trim() || status === "validating"}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[#3E2002] px-3 py-2 text-xs font-medium text-[#FCF8F0] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {status === "validating" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Validating...</span>
                  </>
                ) : (
                  <span>Validate Token</span>
                )}
              </button>

              <button
                type="button"
                onClick={onClear}
                disabled={!token}
                title="Clear token"
                className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-[6px] border border-[#3E2002]/25 bg-[#FEB891]/70 px-3 py-2 text-xs font-medium text-[#3E2002] transition-colors hover:bg-[#FEB891] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
