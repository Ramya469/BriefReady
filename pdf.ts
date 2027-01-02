import { briefToPlainText } from "@/lib/brief";
import type { Brief, ClassifiedItem } from "@/types";

type ClassifiedItemLite = ClassifiedItem;

export function downloadBriefAsPdf(brief: Brief): void {
  const html = buildPrintHtml(brief);
  const win = window.open("", "_blank", "width=800,height=900");
  if (!win) {
    throw new Error("Your browser blocked the print window. Please allow pop-ups and try again.");
  }
  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
}

function statusLabel(status: ClassifiedItem["status"]): string {
  if (status === "CONFIRMED") return "Confirmed";
  if (status === "UNCLEAR") return "Unclear";
  return "Missing";
}

function itemDisplayContent(item: ClassifiedItem): string {
  return item.status === "MISSING" ? "To be confirmed" : item.content;
}

export function downloadBriefAsTxt(brief: Brief): void {
  const blob = new Blob([briefToPlainText(brief)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${brief.title ? brief.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase() : "project-brief"}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildPrintHtml(brief: Brief): string {
  const sections: { label: string; items: ClassifiedItemLite[] }[] = [
    { label: "Project Overview", items: brief.overview },
    { label: "Scope & Deliverables", items: brief.deliverables },
    { label: "Features", items: brief.features },
    { label: "Constraints", items: brief.constraints },
    { label: "Timeline & Deadlines", items: brief.deadlines },
    { label: "Responsibilities", items: brief.responsibilities },
    { label: "Content Ownership", items: brief.ownership },
    { label: "Definition of Done", items: brief.definitionOfDone },
  ];

  const itemsHtml = (items: ClassifiedItemLite[]) =>
    items.length
      ? items
          .map(
            (item) => `
              <div class="item">
                <div class="item-head">
                  <span class="badge badge-${item.status.toLowerCase()}">${escapeHtml(statusLabel(item.status))}</span>
                  <strong>${escapeHtml(item.field)}</strong>
                </div>
                <p>${escapeHtml(itemDisplayContent(item))}</p>
                ${item.quote ? `<p class="quote">&ldquo;${escapeHtml(item.quote)}&rdquo;</p>` : ""}
                ${item.note ? `<p class="note">${escapeHtml(item.note)}</p>` : ""}
              </div>`
          )
          .join("")
      : '<p class="none">Nothing identified</p>';

  const vagueHtml = brief.vagueTerms.length
    ? `<h2>Vague Terms Requiring Clarification</h2>
       ${brief.vagueTerms
         .map((v) => `<div class="item"><p><strong>&ldquo;${escapeHtml(v.term)}&rdquo;</strong> — ${escapeHtml(v.why)}</p></div>`)
         .join("")}`
    : "";

  const questionsHtml = brief.questions.length
    ? `<h2>Client Clarification Questions</h2>
       <ol class="questions">${brief.questions
         .map(
           (q) =>
             `<li><span class="badge badge-priority-${q.priority}">${escapeHtml(q.priority)}</span> ${escapeHtml(q.question)}${
               q.reason ? `<p class="note">${escapeHtml(q.reason)}</p>` : ""
             }</li>`
         )
         .join("")}</ol>`
    : "";

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Project Brief — ${escapeHtml(brief.title || "Untitled project")}</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; color: #1e293b; margin: 48px; line-height: 1.5; }
  h1 { color: #0f2a43; font-size: 26px; border-bottom: 3px solid #0d9488; padding-bottom: 8px; margin-bottom: 4px; }
  .meta { color: #64748b; font-size: 12px; margin-bottom: 28px; }
  h2 { color: #0f2a43; font-size: 16px; text-transform: uppercase; letter-spacing: 0.08em; margin-top: 28px; margin-bottom: 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  .item { margin-bottom: 12px; page-break-inside: avoid; }
  .item-head { display: flex; align-items: center; gap: 8px; }
  .badge { font-family: Helvetica, Arial, sans-serif; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; padding: 2px 7px; border-radius: 999px; }
  .badge-confirmed { background: #ccfbf1; color: #0f766e; }
  .badge-unclear { background: #fef3c7; color: #b45309; }
  .badge-missing { background: #ffe4e6; color: #be123c; }
  .badge-priority-high { background: #ffe4e6; color: #be123c; }
  .badge-priority-medium { background: #fef3c7; color: #b45309; }
  .badge-priority-low { background: #e0f2fe; color: #0369a1; }
  p { margin: 4px 0 0; font-size: 13px; }
  .quote { color: #0f766e; font-style: italic; font-size: 12px; margin-left: 12px; }
  .note { color: #64748b; font-size: 11px; margin-left: 12px; }
  .none { color: #94a3b8; font-style: italic; }
  .questions li { margin-bottom: 10px; font-size: 13px; }
</style>
</head>
<body>
  <h1>Project Brief — ${escapeHtml(brief.title || "Untitled project")}</h1>
  <div class="meta">Generated with BriefReady · ${new Date().toLocaleDateString()}</div>
  ${sections.map((s) => `<h2>${escapeHtml(s.label)}</h2>${itemsHtml(s.items)}`).join("")}
  ${vagueHtml}
  ${questionsHtml}
</body>
</html>`;
}
