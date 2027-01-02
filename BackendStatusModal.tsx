import { CheckCircle2, Cloud, Cpu, RefreshCw, Server, ShieldCheck, X, AlertTriangle, XCircle } from "lucide-react";
import type { AnalysisMode, BackendHealth } from "@/types";

interface BackendStatusModalProps {
  open: boolean;
  health: BackendHealth | null;
  healthError: string | null;
  checking: boolean;
  mode: AnalysisMode;
  onModeChange: (mode: AnalysisMode) => void;
  onRecheck: () => void;
  onClose: () => void;
}

const MODE_OPTIONS: { id: AnalysisMode; label: string; description: string }[] = [
  {
    id: "auto",
    label: "Auto (recommended)",
    description: "Uses a server AI key if set, then Supabase Edge Function, and falls back to the Built-in Prototype Engine.",
  },
  {
    id: "prototype",
    label: "Built-in Prototype Engine",
    description: "Runs locally on the backend with zero API keys — exact verbatim quotes, vague-term checks, and smart questions.",
  },
  {
    id: "supabase",
    label: "Supabase Edge Function",
    description: "Proxies directly to the deployed generate-brief function. Returns live provider errors if no secret key is set.",
  },
  {
    id: "local-ai",
    label: "Local Server AI Key",
    description: "Uses OPENAI_API_KEY, ANTHROPIC_API_KEY, or GEMINI_API_KEY from server-side .env.local.",
  },
];

function StatusBadge({ ok, warn, label }: { ok?: boolean; warn?: boolean; label: string }) {
  if (ok) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200">
        <CheckCircle2 className="h-3 w-3" />
        {label}
      </span>
    );
  }
  if (warn) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
        <AlertTriangle className="h-3 w-3" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
      <XCircle className="h-3 w-3" />
      {label}
    </span>
  );
}

export function BackendStatusModal({
  open,
  health,
  healthError,
  checking,
  mode,
  onModeChange,
  onRecheck,
  onClose,
}: BackendStatusModalProps) {
  if (!open) return null;

  const supa = health?.providers.supabaseEdge;
  const anyLocalKey = Boolean(
    health?.providers.openai.configured ||
      health?.providers.anthropic.configured ||
      health?.providers.gemini.configured
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Backend status and engine settings"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Server className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-navy-900">Backend &amp; Engine Status</h2>
              <p className="text-xs text-slate-500">Live diagnostics · Keys stay strictly server-side</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close backend status modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Health cards */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Connections</p>
              <button
                type="button"
                onClick={onRecheck}
                disabled={checking}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-teal-300 hover:text-teal-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${checking ? "animate-spin" : ""}`} />
                {checking ? "Checking…" : "Probe live status"}
              </button>
            </div>

            {healthError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {healthError}
              </div>
            )}

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Server className="h-4 w-4 shrink-0 text-navy-700" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-900">
                      Backend API (<code className="text-xs font-semibold text-teal-700">/api</code>)
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {health ? "Connected · In-memory only (no storage)" : "Unable to reach /api/health"}
                    </p>
                  </div>
                </div>
                <StatusBadge ok={Boolean(health?.ok)} label={health?.ok ? "Online" : "Offline"} />
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Cloud className="h-4 w-4 shrink-0 text-navy-700" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-900">Supabase Edge Function</p>
                    <p className="text-xs text-slate-500">
                      {supa?.message || "Not configured in .env"}
                    </p>
                  </div>
                </div>
                <StatusBadge
                  ok={Boolean(supa?.hasProviderKey)}
                  warn={Boolean(supa?.reachable && !supa?.hasProviderKey)}
                  label={
                    supa?.hasProviderKey
                      ? "Key ready"
                      : supa?.reachable
                        ? "No AI key"
                        : supa?.configured
                          ? "Configured"
                          : "Unlinked"
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-navy-700" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-900">Server-side AI keys</p>
                    <p className="text-xs text-slate-500">
                      {anyLocalKey
                        ? [
                            health?.providers.openai.configured && `OpenAI (${health.providers.openai.model})`,
                            health?.providers.anthropic.configured && `Anthropic (${health.providers.anthropic.model})`,
                            health?.providers.gemini.configured && `Gemini (${health.providers.gemini.model})`,
                          ]
                            .filter(Boolean)
                            .join(", ")
                        : "None set in .env.local (optional)"}
                    </p>
                  </div>
                </div>
                <StatusBadge ok={anyLocalKey} label={anyLocalKey ? "Configured" : "Not set"} />
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Cpu className="h-4 w-4 shrink-0 text-navy-700" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-900">Built-in Prototype Engine</p>
                    <p className="text-xs text-slate-500">
                      Strict quote verification &amp; rule-based extraction (no API key required)
                    </p>
                  </div>
                </div>
                <StatusBadge ok label="Ready" />
              </div>
            </div>
          </div>

          {/* Engine selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Analysis mode</p>
            <div className="space-y-2">
              {MODE_OPTIONS.map((opt) => {
                const selected = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onModeChange(opt.id)}
                    className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                      selected
                        ? "border-teal-400 bg-teal-50/70 ring-1 ring-teal-300"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-navy-900">{opt.label}</span>
                      {selected && (
                        <span className="rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">{opt.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upgrade guide */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
            <p className="font-semibold text-navy-900">Enable a live LLM provider anytime</p>
            <p className="mt-1">
              Add <code className="rounded bg-white px-1 py-0.5 text-[11px] font-semibold text-navy-800 ring-1 ring-slate-200">OPENAI_API_KEY</code>,{" "}
              <code className="rounded bg-white px-1 py-0.5 text-[11px] font-semibold text-navy-800 ring-1 ring-slate-200">ANTHROPIC_API_KEY</code>, or{" "}
              <code className="rounded bg-white px-1 py-0.5 text-[11px] font-semibold text-navy-800 ring-1 ring-slate-200">GEMINI_API_KEY</code>{" "}
              to <code className="rounded bg-white px-1 py-0.5 text-[11px] text-navy-800 ring-1 ring-slate-200">.env.local</code> (or your Supabase project&apos;s Secrets) and restart.
              The frontend never sees API keys.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
