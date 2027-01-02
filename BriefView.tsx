import { AlertTriangle, CheckCircle2, Cpu, FileDown, Info, RotateCcw } from "lucide-react";
import { useState } from "react";
import { BriefSection } from "@/components/BriefSection";
import { CopyButton } from "@/components/CopyButton";
import { HighlightedRequest } from "@/components/HighlightedRequest";
import { briefToPlainText, questionsToPlainText } from "@/lib/brief";
import { downloadBriefAsPdf, downloadBriefAsTxt } from "@/lib/pdf";
import type { Brief } from "@/types";

interface BriefViewProps {
  brief: Brief;
  originalRequest: string;
  onChange: (brief: Brief) => void;
  onReset: () => void;
  onOpenStatus: () => void;
}

const PRIORITY_STYLES: Record<string, string> = {
  high: "bg-rose-50 text-rose-700 ring-rose-200",
  medium: "bg-amber-50 text-amber-700 ring-amber-200",
  low: "bg-sky-50 text-sky-700 ring-sky-200",
};

export function BriefView({
  brief,
  originalRequest,
  onChange,
  onReset,
  onOpenStatus,
}: BriefViewProps) {
  const [answeredIndexes, setAnsweredIndexes] = useState<Set<number>>(() => new Set());

  const allItems = [
    ...brief.overview,
    ...brief.deliverables,
    ...brief.features,
    ...brief.constraints,
    ...brief.deadlines,
    ...brief.responsibilities,
    ...brief.ownership,
    ...brief.definitionOfDone,
  ];
  const confirmedCount = allItems.filter((i) => i.status === "CONFIRMED").length;
  const unclearCount = allItems.filter((i) => i.status === "UNCLEAR").length;
  const missingCount = allItems.filter((i) => i.status === "MISSING").length;
  const unresolved = unclearCount + missingCount;
  const readinessPct = allItems.length ? Math.round((confirmedCount / allItems.length) * 100) : 0;

  const remainingQuestions = brief.questions.filter((_, i) => !answeredIndexes.has(i));

  const sections = [
    { key: "overview" as const, label: "Project Overview", description: "What the project is at a glance" },
    { key: "deliverables" as const, label: "Scope & Deliverables", description: "What will actually be handed over" },
    { key: "features" as const, label: "Features", description: "Functionality the project must include" },
    { key: "constraints" as const, label: "Constraints", description: "Budget, tech, brand or legal limits" },
    { key: "deadlines" as const, label: "Timeline", description: "Deadlines and milestones" },
    { key: "responsibilities" as const, label: "Responsibilities", description: "Who does what" },
    { key: "ownership" as const, label: "Content Ownership", description: "Who owns content, code and assets" },
    { key: "definitionOfDone" as const, label: "Definition of Done", description: "How everyone agrees it is finished" },
  ];

  function toggleAnswered(idx: number) {
    setAnsweredIndexes((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  return (
    <div className="space-y-6">
      {/* Header & Summary Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-600">Generated brief</p>
              {brief.meta?.engineLabel && (
                <button
                  type="button"
                  onClick={onOpenStatus}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-teal-50 hover:text-teal-700 hover:ring-teal-200"
                  title="Click to view backend engine details"
                >
                  <Cpu className="h-3 w-3" />
                  {brief.meta.engineLabel}
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <CopyButton text={briefToPlainText(brief)} label="Copy brief" />
              <button
                type="button"
                onClick={() => downloadBriefAsTxt(brief)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-teal-300 hover:text-teal-700"
              >
                <FileDown className="h-3.5 w-3.5" />
                TXT
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    downloadBriefAsPdf(brief);
                  } catch (err) {
                    alert(err instanceof Error ? err.message : "Could not open the print window.");
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-teal-300 hover:text-teal-700"
              >
                <FileDown className="h-3.5 w-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-navy-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New
              </button>
            </div>
          </div>

          <div>
            <input
              value={brief.title}
              onChange={(e) => onChange({ ...brief, title: e.target.value })}
              className="w-full rounded-lg border border-transparent bg-transparent px-1 -mx-1 text-xl font-bold text-navy-900 transition hover:border-slate-200 focus:border-teal-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-200"
              placeholder="Project title"
              aria-label="Project title"
            />
            <p className="mt-1 text-xs text-slate-500">
              {unresolved > 0
                ? `${unresolved} item${unresolved === 1 ? "" : "s"} still need confirmation from the client.`
                : "Everything in this brief is confirmed."}
            </p>
          </div>
        </div>

        {/* Readiness Progress Strip */}
        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-medium text-teal-700">
                <span className="h-2 w-2 rounded-full bg-teal-500" aria-hidden />
                {confirmedCount} confirmed
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden />
                {unclearCount} unclear
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-rose-700">
                <span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden />
                {missingCount} missing
              </span>
            </div>
            <span className="font-semibold text-navy-900">{readinessPct}% quote-backed</span>
          </div>
          <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
            {allItems.length > 0 && (
              <>
                <div
                  className="bg-teal-500 transition-all duration-300"
                  style={{ width: `${(confirmedCount / allItems.length) * 100}%` }}
                />
                <div
                  className="bg-amber-400 transition-all duration-300"
                  style={{ width: `${(unclearCount / allItems.length) * 100}%` }}
                />
                <div
                  className="bg-rose-400 transition-all duration-300"
                  style={{ width: `${(missingCount / allItems.length) * 100}%` }}
                />
              </>
            )}
          </div>
        </div>

        {/* Transparent fallback note when Supabase/LLM key is not yet configured */}
        {brief.meta?.fallbackReason && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
            <p className="leading-relaxed">
              {brief.meta.fallbackReason}{" "}
              <button
                type="button"
                onClick={onOpenStatus}
                className="font-semibold text-teal-700 underline underline-offset-2 hover:text-teal-800"
              >
                Engine settings
              </button>
            </p>
          </div>
        )}
      </div>

      {/* Original request with highlighted vague terms */}
      <details open className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <summary className="flex cursor-pointer items-center justify-between text-sm font-bold uppercase tracking-wide text-navy-900">
          <span>Original request</span>
          {brief.vagueTerms.length > 0 && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold normal-case tracking-normal text-amber-800">
              {brief.vagueTerms.length} vague {brief.vagueTerms.length === 1 ? "term" : "terms"} highlighted
            </span>
          )}
        </summary>
        <div className="mt-3">
          <HighlightedRequest text={originalRequest} vagueTerms={brief.vagueTerms} />
        </div>
      </details>

      {/* Vague Terms Warning Panel */}
      {brief.vagueTerms.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-bold uppercase tracking-wide text-amber-800">
              Vague terms detected ({brief.vagueTerms.length})
            </h3>
          </div>
          <p className="mt-1 text-xs text-amber-700">
            These words mean different things to different people. Ask the client what they mean before quoting.
          </p>
          <ul className="mt-3 space-y-2">
            {brief.vagueTerms.map((v, i) => (
              <li key={`${v.term}-${i}`} className="rounded-xl border border-amber-200 bg-white p-3">
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  &ldquo;{v.term}&rdquo;
                </span>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{v.why}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Client Clarification Questions */}
      {brief.questions.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wide text-navy-900">
                Client clarification questions ({remainingQuestions.length} open / {brief.questions.length})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Prioritised from most to least important. Copy individually or send all remaining questions to your client.
              </p>
            </div>
            <CopyButton
              text={questionsToPlainText(remainingQuestions.length ? remainingQuestions : brief.questions)}
              label={
                answeredIndexes.size > 0 && remainingQuestions.length > 0
                  ? `Copy open (${remainingQuestions.length})`
                  : "Copy all questions"
              }
            />
          </div>
          <ol className="mt-4 space-y-3">
            {brief.questions.map((q, i) => {
              const answered = answeredIndexes.has(i);
              return (
                <li
                  key={i}
                  className={`flex gap-3 rounded-xl border p-3.5 transition ${
                    answered
                      ? "border-teal-200/70 bg-teal-50/40 opacity-75"
                      : "border-slate-100 bg-slate-50/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleAnswered(i)}
                    title={answered ? "Mark question as open" : "Mark question as answered"}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                      answered
                        ? "bg-teal-600 text-white"
                        : "bg-navy-900 text-white hover:bg-teal-600"
                    }`}
                  >
                    {answered ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium leading-relaxed ${
                        answered ? "text-slate-500 line-through" : "text-slate-800"
                      }`}
                    >
                      {q.question}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ${
                          PRIORITY_STYLES[q.priority] ?? PRIORITY_STYLES.medium
                        }`}
                      >
                        {q.priority} priority
                      </span>
                      {q.reason && <span className="text-xs text-slate-500">{q.reason}</span>}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <CopyButton text={q.question} label="Copy" className="!px-2.5 !py-1 !text-[11px]" />
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Structured Sections */}
      <div className="grid gap-4 lg:grid-cols-2">
        {sections.map((s) => (
          <BriefSection
            key={s.key}
            label={s.label}
            description={s.description}
            items={brief[s.key]}
            onChange={(items) => onChange({ ...brief, [s.key]: items })}
          />
        ))}
      </div>
    </div>
  );
}
