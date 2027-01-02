import type { Brief, ClassifiedItem, ItemStatus } from "@/types";

export const EMPTY_BRIEF: Brief = {
  title: "",
  overview: [],
  deliverables: [],
  features: [],
  constraints: [],
  deadlines: [],
  responsibilities: [],
  ownership: [],
  definitionOfDone: [],
  vagueTerms: [],
  questions: [],
};

export const STATUS_META: Record<ItemStatus, { label: string; dot: string; chip: string; hint: string }> = {
  CONFIRMED: {
    label: "Confirmed",
    dot: "bg-teal-500",
    chip: "bg-teal-50 text-teal-700 ring-teal-200",
    hint: "Explicitly stated in the original request",
  },
  UNCLEAR: {
    label: "Unclear",
    dot: "bg-amber-500",
    chip: "bg-amber-50 text-amber-700 ring-amber-200",
    hint: "Mentioned but lacking specific details",
  },
  MISSING: {
    label: "Missing",
    dot: "bg-rose-500",
    chip: "bg-rose-50 text-rose-700 ring-rose-200",
    hint: "Not provided in the request",
  },
};

export function statusLabel(status: ItemStatus): string {
  if (status === "CONFIRMED") return "Confirmed";
  if (status === "UNCLEAR") return "Unclear";
  return "Missing";
}

export function itemDisplayContent(item: ClassifiedItem): string {
  return item.status === "MISSING" ? "To be confirmed" : item.content;
}

export function briefToPlainText(brief: Brief): string {
  const lines: string[] = [];
  lines.push(`PROJECT BRIEF — ${brief.title || "Untitled project"}`);
  lines.push("=".repeat(60));
  lines.push("");

  const sections: { label: string; items: ClassifiedItem[] }[] = [
    { label: "PROJECT OVERVIEW", items: brief.overview },
    { label: "SCOPE & DELIVERABLES", items: brief.deliverables },
    { label: "FEATURES", items: brief.features },
    { label: "CONSTRAINTS", items: brief.constraints },
    { label: "TIMELINE & DEADLINES", items: brief.deadlines },
    { label: "RESPONSIBILITIES", items: brief.responsibilities },
    { label: "CONTENT OWNERSHIP", items: brief.ownership },
    { label: "DEFINITION OF DONE", items: brief.definitionOfDone },
  ];

  for (const section of sections) {
    lines.push(section.label);
    if (section.items.length === 0) {
      lines.push("  (nothing identified)");
    }
    for (const item of section.items) {
      lines.push(`  - [${statusLabel(item.status)}] ${item.field}: ${itemDisplayContent(item)}`);
      if (item.quote) lines.push(`      Quote: "${item.quote}"`);
      if (item.note) lines.push(`      Note: ${item.note}`);
    }
    lines.push("");
  }

  if (brief.vagueTerms.length) {
    lines.push("VAGUE TERMS REQUIRING CLARIFICATION");
    for (const v of brief.vagueTerms) {
      lines.push(`  - "${v.term}": ${v.why}`);
    }
    lines.push("");
  }

  if (brief.questions.length) {
    lines.push("CLIENT CLARIFICATION QUESTIONS");
    brief.questions.forEach((q, i) => {
      lines.push(`  ${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`);
      if (q.reason) lines.push(`     Why: ${q.reason}`);
    });
    lines.push("");
  }

  return lines.join("\n");
}

export function questionsToPlainText(questions: Brief["questions"]): string {
  const header = "Hi! To get started I need to clarify a few things about the project:\n";
  const body = questions
    .map((q, i) => `${i + 1}. ${q.question}${q.reason ? `\n   (${q.reason})` : ""}`)
    .join("\n\n");
  return `${header}\n${body}`;
}
