import { useCallback, useEffect, useState } from "react";
import { BackendStatusModal } from "@/components/BackendStatusModal";
import { BriefView } from "@/components/BriefView";
import { AppHeader, ErrorBanner } from "@/components/Chrome";
import { LoadingState } from "@/components/LoadingState";
import { RequestInput } from "@/components/RequestInput";
import { EMPTY_BRIEF } from "@/lib/brief";
import { fetchBackendHealth, generateBrief } from "@/lib/generate";
import type { AnalysisMode, BackendHealth, Brief } from "@/types";

type Stage = "input" | "loading" | "brief";

function App() {
  const [request, setRequest] = useState("");
  const [brief, setBrief] = useState<Brief | null>(null);
  const [stage, setStage] = useState<Stage>("input");
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<AnalysisMode>("auto");
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);

  const checkHealth = useCallback(async (probeSupabase = false) => {
    setCheckingHealth(true);
    setHealthError(null);
    try {
      const data = await fetchBackendHealth(probeSupabase);
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setHealthError(
        err instanceof Error ? err.message : "Could not reach backend health endpoint."
      );
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth(false);
  }, [checkHealth]);

  async function handleSubmit() {
    const trimmed = request.trim();
    if (!trimmed) return;
    setStage("loading");
    setError(null);
    try {
      const result = await generateBrief(trimmed, mode);
      setBrief({ ...EMPTY_BRIEF, ...result });
      setStage("brief");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The request failed. Check your connection and try again."
      );
      setStage(brief ? "brief" : "input");
    }
  }

  function handleReset() {
    setRequest("");
    setBrief(null);
    setError(null);
    setStage("input");
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800">
      <AppHeader
        health={health}
        healthError={healthError}
        mode={mode}
        onOpenStatus={() => {
          setStatusOpen(true);
          void checkHealth(true);
        }}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            Turn vague requests into a clear, structured brief
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            BriefReady classifies every detail as confirmed, unclear or missing — with the exact quote to prove it —
            then writes the questions you should ask your client.
          </p>
        </div>

        {error && (
          <div className="mb-6">
            <ErrorBanner message={error} onDismiss={() => setError(null)} />
          </div>
        )}

        {stage === "loading" ? (
          <LoadingState />
        ) : stage === "brief" && brief ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(320px,2fr)_3fr]">
            <div className="lg:sticky lg:top-6 lg:self-start">
              <RequestInput
                value={request}
                onChange={setRequest}
                onSubmit={handleSubmit}
                busy={false}
                submitLabel="Re-analyse Request"
              />
            </div>
            <BriefView
              brief={brief}
              originalRequest={request}
              onChange={setBrief}
              onReset={handleReset}
              onOpenStatus={() => {
                setStatusOpen(true);
                void checkHealth(true);
              }}
            />
          </div>
        ) : (
          <div className="mx-auto max-w-3xl">
            <RequestInput
              value={request}
              onChange={setRequest}
              onSubmit={handleSubmit}
              busy={false}
            />
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                {
                  title: "Classified, not guessed",
                  body: "Confirmed details come with an exact quote from the request. Anything else is marked unclear or missing.",
                },
                {
                  title: "Vague terms flagged",
                  body: "Words like \u201cmodern\u201d, \u201cquickly\u201d or \u201cuser-friendly\u201d are highlighted with why they need clarifying.",
                },
                {
                  title: "Ready-to-send questions",
                  body: "A prioritised list of client questions you can copy in one click and paste straight into a chat.",
                },
              ].map((c) => (
                <div key={c.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-navy-900">{c.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{c.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs text-slate-400 sm:flex-row sm:px-6">
          <span>BriefReady · Request text is analysed in memory and never stored.</span>
          <button
            type="button"
            onClick={() => {
              setStatusOpen(true);
              void checkHealth(true);
            }}
            className="font-medium text-slate-500 transition hover:text-teal-700"
          >
            {health ? `Connected: ${health.activeEngineLabel}` : "Check backend status"}
          </button>
        </div>
      </footer>

      <BackendStatusModal
        open={statusOpen}
        health={health}
        healthError={healthError}
        checking={checkingHealth}
        mode={mode}
        onModeChange={(nextMode) => setMode(nextMode)}
        onRecheck={() => void checkHealth(true)}
        onClose={() => setStatusOpen(false)}
      />
    </div>
  );
}

export default App;
