const VALID_STATUSES = new Set(["CONFIRMED", "UNCLEAR", "MISSING"]);

/**
 * Finds an exact verbatim substring inside `source` matching `candidate`.
 * Normalizes straight/curly quotes and internal whitespace so minor formatting
 * differences from an LLM do not drop valid verbatim quotes.
 * Always returns the exact slice from `source`, or null if not found.
 */
export function findVerbatimQuote(source, candidate) {
  if (!source || !candidate || typeof candidate !== "string") return null;
  const trimmed = candidate.trim().replace(/^["""'']+|["""'']+$/g, "").trim();
  if (!trimmed) return null;

  // Fast path: direct case-insensitive substring match
  const directIdx = source.toLowerCase().indexOf(trimmed.toLowerCase());
  if (directIdx !== -1) {
    return source.slice(directIdx, directIdx + trimmed.length);
  }

  // Fallback: flexible whitespace and quote matching mapped back to original chars
  const escaped = trimmed
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/['’‘]/g, "['’‘]")
    .replace(/["“”]/g, '["“”]')
    .replace(/\s+/g, "\\s+");

  try {
    const match = source.match(new RegExp(escaped, "i"));
    return match ? match[0] : null;
  } catch {
    return null;
  }
}

/**
 * Normalizes an array of classified items and strictly enforces BriefReady's
 * core rule: CONFIRMED items must carry a verified verbatim quote from `request`.
 */
export function asItems(value, request = "") {
  if (!Array.isArray(value)) return [];
  const valid = [];

  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const rawContent = typeof raw.content === "string" ? raw.content.trim() : "";
    if (!rawContent) continue;

    let status = "MISSING";
    const s = String(raw.status ?? "").toUpperCase();
    if (VALID_STATUSES.has(s)) status = s;

    let quote = typeof raw.quote === "string" && raw.quote.trim() ? raw.quote.trim() : null;
    let note = typeof raw.note === "string" && raw.note.trim() ? raw.note.trim() : null;

    if (status === "CONFIRMED") {
      const verified = findVerbatimQuote(request, quote);
      if (verified) {
        quote = verified;
      } else if (request) {
        // Never allow an unverified quote to pass as CONFIRMED
        status = "UNCLEAR";
        quote = null;
        note = note
          ? `${note} (Downgraded: could not match an exact supporting quote in the request.)`
          : "Could not verify an exact supporting quote from the original request — please double-check.";
      }
    } else if (status === "UNCLEAR" && quote && request) {
      quote = findVerbatimQuote(request, quote);
    } else {
      quote = null;
    }

    const content = status === "MISSING" ? "To be confirmed" : rawContent;
    const field =
      typeof raw.field === "string" && raw.field.trim() ? raw.field.trim() : "Detail";

    valid.push({ field, content, status, quote, note });
  }

  return valid;
}

/**
 * Normalizes a raw LLM or analyzer payload into the exact BriefReady API contract.
 */
export function normalizeBrief(raw, request, meta) {
  const arr = (v) => (Array.isArray(v) ? v : []);

  const vagueTerms = [];
  const seenTerms = new Set();
  for (const v of arr(raw.vagueTerms)) {
    if (!v || typeof v !== "object") continue;
    const termRaw = typeof v.term === "string" ? v.term.trim() : "";
    const why = typeof v.why === "string" ? v.why.trim() : "";
    if (!termRaw) continue;
    const verifiedTerm = request ? findVerbatimQuote(request, termRaw) || termRaw : termRaw;
    const key = verifiedTerm.toLowerCase();
    if (seenTerms.has(key)) continue;
    seenTerms.add(key);
    vagueTerms.push({
      term: verifiedTerm,
      why: why || "This phrase is subjective and needs concrete criteria agreed with the client.",
    });
  }

  const questions = [];
  const seenQuestions = new Set();
  for (const v of arr(raw.questions)) {
    if (!v || typeof v !== "object") continue;
    const question = typeof v.question === "string" ? v.question.trim() : "";
    if (!question) continue;
    const qKey = question.toLowerCase();
    if (seenQuestions.has(qKey)) continue;
    seenQuestions.add(qKey);
    const p = String(v.priority ?? "medium").toLowerCase();
    const priority = p === "high" ? "high" : p === "low" ? "low" : "medium";
    questions.push({
      priority,
      question,
      reason: typeof v.reason === "string" ? v.reason.trim() : "",
    });
  }

  // Ensure highest priority questions appear first
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  questions.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  const ensureSection = (items, fallbackField, fallbackNote) => {
    const parsed = asItems(items, request);
    if (parsed.length > 0) return parsed;
    return [
      {
        field: fallbackField,
        content: "To be confirmed",
        status: "MISSING",
        quote: null,
        note: fallbackNote,
      },
    ];
  };

  return {
    ok: true,
    title:
      typeof raw.title === "string" && raw.title.trim() ? raw.title.trim() : "Project brief",
    overview: ensureSection(
      raw.overview,
      "Project goal",
      "Clarify the core objective and target audience for this project."
    ),
    deliverables: ensureSection(
      raw.deliverables,
      "Deliverables & scope",
      "Specify exact outputs, quantities, formats, or number of pages/screens."
    ),
    features: ensureSection(
      raw.features,
      "Required features",
      "List the specific functionality or sections the project must include."
    ),
    constraints: ensureSection(
      raw.constraints,
      "Budget & technical constraints",
      "Confirm budget range, platform/browser targets, brand guidelines, or technical limits."
    ),
    deadlines: ensureSection(
      raw.deadlines,
      "Target deadline",
      "Agree on a concrete launch/delivery date and any intermediate milestones."
    ),
    responsibilities: ensureSection(
      raw.responsibilities,
      "Roles & client inputs",
      "Clarify who supplies copy, assets, hosting, access, and feedback."
    ),
    ownership: ensureSection(
      raw.ownership,
      "Content & IP ownership",
      "Confirm who owns source files, code, copy, and usage rights after completion."
    ),
    definitionOfDone: ensureSection(
      raw.definitionOfDone,
      "Acceptance criteria",
      "Define how completion is approved (rounds of revisions, testing, sign-off, handover)."
    ),
    vagueTerms,
    questions,
    meta: meta || undefined,
  };
}

export function extractJson(text) {
  if (!text || typeof text !== "string") return null;
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}
