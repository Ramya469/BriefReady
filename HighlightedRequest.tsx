import { useMemo } from "react";
import type { VagueTerm } from "@/types";

interface HighlightedRequestProps {
  text: string;
  vagueTerms: VagueTerm[];
}

/**
 * Safely renders the original client request with detected vague terms highlighted
 * in amber using React elements (no innerHTML).
 */
export function HighlightedRequest({ text, vagueTerms }: HighlightedRequestProps) {
  const segments = useMemo(() => {
    const terms = Array.from(
      new Set(
        vagueTerms
          .map((v) => v.term.trim())
          .filter((t) => t.length > 0)
      )
    ).sort((a, b) => b.length - a.length);

    if (terms.length === 0) {
      return [{ text, vague: false, why: "" }];
    }

    const whyMap = new Map(vagueTerms.map((v) => [v.term.trim().toLowerCase(), v.why]));
    const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const regex = new RegExp(`(${escaped.join("|")})`, "gi");

    const parts: { text: string; vague: boolean; why: string }[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ text: text.slice(lastIndex, match.index), vague: false, why: "" });
      }
      const matchedText = match[0];
      parts.push({
        text: matchedText,
        vague: true,
        why: whyMap.get(matchedText.toLowerCase()) || "Vague term requiring clarification",
      });
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push({ text: text.slice(lastIndex), vague: false, why: "" });
    }

    return parts;
  }, [text, vagueTerms]);

  return (
    <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
      {segments.map((seg, i) =>
        seg.vague ? (
          <mark
            key={i}
            title={seg.why}
            className="rounded bg-amber-100 px-1 py-0.5 font-medium text-amber-900 ring-1 ring-amber-300/70"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </p>
  );
}
