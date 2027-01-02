import { AlertCircle, ScrollText, Server, X } from "lucide-react";
import type { AnalysisMode, BackendHealth } from "@/types";

interface ErrorBannerProps {
  message: string;
  onDismiss: () => void;
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-rose-800">Something went wrong</p>
        <p className="mt-0.5 break-words text-sm leading-relaxed text-rose-700">{message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="rounded-lg p-1 text-rose-400 transition hover:bg-rose-100 hover:text-rose-700"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

interface AppHeaderProps {
  health: BackendHealth | null;
  healthError: string | null;
  mode: AnalysisMode;
  onOpenStatus: () => void;
}

function statusPillLabel(
  health: BackendHealth | null,
  healthError: string | null,
  mode: AnalysisMode
): string {
  if (!health) return healthError ? "Backend offline" : "Checking backend…";
  if (mode === "prototype") return "Prototype Engine";
  if (mode === "supabase") return "Supabase Edge";
  if (mode === "local-ai") return "Server AI mode";
  if (
    health.providers.openai.configured ||
    health.providers.anthropic.configured ||
    health.providers.gemini.configured
  ) {
    return "Live AI connected";
  }
  return "Backend live · Auto";
}

export function AppHeader({ health, healthError, mode, onOpenStatus }: AppHeaderProps) {
  const isOnline = Boolean(health?.ok);

  return (
    <header className="border-b border-white/10 bg-navy-950">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/15 ring-1 ring-teal-400/40">
            <ScrollText className="h-5 w-5 text-teal-300" />
          </span>
          <div>
            <p className="text-lg font-extrabold tracking-tight text-white">
              Brief<span className="text-teal-300">Ready</span>
            </p>
            <p className="text-xs text-slate-400">Vague requests in. Clear briefs out.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenStatus}
          className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1.5 text-xs font-medium text-teal-200 transition hover:border-teal-300/60 hover:bg-teal-400/20 focus:outline-none focus:ring-2 focus:ring-teal-400/50"
          title="Inspect backend connection and switch analysis engine"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isOnline ? "bg-teal-300" : "bg-amber-300"
            }`}
            aria-hidden
          />
          <Server className="hidden h-3.5 w-3.5 sm:inline" />
          <span className="hidden sm:inline">{statusPillLabel(health, healthError, mode)}</span>
          <span className="sm:hidden">{isOnline ? "API" : "Offline"}</span>
        </button>
      </div>
    </header>
  );
}
