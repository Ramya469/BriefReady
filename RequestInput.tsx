import { FileQuestion, RotateCcw, Sparkles, Wand2 } from "lucide-react";
import { EXAMPLE_REQUESTS } from "@/lib/examples";

interface RequestInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
  submitLabel?: string;
}

export function RequestInput({
  value,
  onChange,
  onSubmit,
  busy,
  submitLabel = "Generate Brief",
}: RequestInputProps) {
  const maxLength = 20000;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileQuestion className="h-5 w-5 text-teal-600" />
          <h2 className="text-base font-bold text-navy-900">Paste the client&apos;s project request</h2>
        </div>
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange("")}
            disabled={busy}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <RotateCcw className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>
      <p className="mt-1 text-sm leading-relaxed text-slate-500">
        Copy the email, chat message or voice memo transcript exactly as the client wrote it. BriefReady never invents
        details — anything not stated is flagged for you to confirm.
      </p>

      <textarea
        id="project-request-input"
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !busy && value.trim()) {
            e.preventDefault();
            onSubmit();
          }
        }}
        rows={7}
        placeholder={`e.g. "Build a modern website quickly."`}
        className="mt-4 w-full resize-y rounded-xl border border-slate-300 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 transition focus:border-teal-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-200"
      />
      <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
        <span>Tip: press Ctrl/⌘ + Enter to analyse</span>
        <span>
          {value.length.toLocaleString()} / {maxLength.toLocaleString()}
        </span>
      </div>

      <button
        id="generate-brief-button"
        type="button"
        onClick={onSubmit}
        disabled={busy || value.trim().length === 0}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-teal-600/20 transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none sm:w-auto"
      >
        <Wand2 className="h-4 w-4" />
        {submitLabel}
      </button>

      <div className="mt-6 border-t border-slate-100 pt-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Try an example request</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {EXAMPLE_REQUESTS.map((ex) => (
            <button
              key={ex.title}
              type="button"
              disabled={busy}
              onClick={() => onChange(ex.text)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3" />
              {ex.title}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
