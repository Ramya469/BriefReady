import { Sparkles } from "lucide-react";

export function LoadingState() {
  const steps = [
    "Reading the request…",
    "Classifying confirmed, unclear and missing details…",
    "Detecting vague terms…",
    "Writing clarification questions…",
    "Assembling your brief…",
  ];

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 shadow-sm">
      <div className="relative">
        <div className="h-14 w-14 animate-spin rounded-full border-4 border-teal-100 border-t-teal-600" />
        <Sparkles className="absolute inset-0 m-auto h-6 w-6 text-teal-600" />
      </div>
      <p className="mt-6 text-sm font-semibold text-navy-900">Analysing your project request</p>
      <ul className="mt-4 space-y-1.5 text-center">
        {steps.map((s, i) => (
          <li
            key={s}
            className="text-xs text-slate-500"
            style={{ animation: `fadeStep 0.4s ease ${i * 0.7}s both` }}
          >
            {s}
          </li>
        ))}
      </ul>
      <style>{`@keyframes fadeStep { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }`}</style>
    </div>
  );
}
