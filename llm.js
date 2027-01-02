import { extractJson, normalizeBrief } from "./normalize.js";

export const SYSTEM_PROMPT = `You are BriefReady, an expert project analyst. You convert vague client project requests into structured, editable project briefs WITHOUT inventing information.

You receive a raw client request. You analyse it and return STRICT JSON only (no markdown fences, no commentary).

Classification rules — apply to every field:
- CONFIRMED: the detail is explicitly stated in the request. Every CONFIRMED item MUST include "quote": an EXACT verbatim substring copied from the original request (trim whitespace, keep original wording; may be a short phrase). If you cannot quote the request exactly, the item is NOT confirmed.
- UNCLEAR: the topic is mentioned but lacks specifics (e.g. "modern", "quickly", "simple", "user-friendly", "ASAP"). Set "note" to one sentence explaining exactly what detail is missing.
- MISSING: the topic is not addressed at all. Use content "To be confirmed", no quote, "note" describing what a good answer would specify.

NEVER fabricate. If the request says nothing about a deadline, the deadline is MISSING — do not guess. Do not infer technology, budget, audience or scope unless stated.

Return JSON with exactly this shape:
{
  "title": "short factual project title derived only from the request",
  "overview": [{ "field": "...", "content": "...", "status": "CONFIRMED|UNCLEAR|MISSING", "quote": "exact text or null", "note": "..." }],
  "deliverables": [...],
  "features": [...],
  "constraints": [...],
  "deadlines": [...],
  "responsibilities": [...],
  "ownership": [...],
  "definitionOfDone": [...],
  "vagueTerms": [{ "term": "the vague word from the request", "why": "why clarification is required" }],
  "questions": [{ "priority": "high|medium|low", "question": "...", "reason": "what missing/unclear detail it resolves" }]
}

Rules for the other sections:
- "vagueTerms": list EVERY vague or subjective term actually present in the request (e.g. modern, simple, quickly, ASAP, user-friendly, clean, professional, intuitive, flexible, scalable, nice, better). If none, empty array. Quote the term exactly as written.
- "questions": prioritised client clarification questions covering every UNCLEAR and MISSING item, highest priority first (usually: deliverables/scope, deadline, then features, ownership, definition of done). Make each question something a freelancer could paste directly into a chat with the client.
- Break multi-part content into separate items rather than one giant item.
- Always include at least one item per section; use MISSING items for anything unaddressed.`;

export async function callOpenAi(request, config) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.openAiKey}`,
    },
    body: JSON.stringify({
      model: config.openAiModel,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Client request:\n\n${request}` },
      ],
      temperature: 0.2,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    return {
      payload: null,
      status: 502,
      error: `OpenAI error (${res.status}): ${body.slice(0, 300)}`,
    };
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content ?? "";
  const parsed = extractJson(text);
  if (!parsed) {
    return {
      payload: null,
      status: 502,
      error: "The AI response could not be parsed as valid JSON. Please try again.",
    };
  }

  return {
    payload: normalizeBrief(parsed, request, {
      engine: "openai",
      engineLabel: `OpenAI (${config.openAiModel})`,
      model: config.openAiModel,
      providerConfigured: true,
      quoteVerification: "strict",
      analysedAt: new Date().toISOString(),
    }),
  };
}

export async function callAnthropic(request, config) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.anthropicKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: config.anthropicModel,
      max_tokens: 4000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: `Client request:\n\n${request}` }],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    return {
      payload: null,
      status: 502,
      error: `Anthropic error (${res.status}): ${body.slice(0, 300)}`,
    };
  }

  const data = await res.json();
  const blocks = Array.isArray(data?.content) ? data.content : [];
  const text = blocks
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("");
  const parsed = extractJson(text);
  if (!parsed) {
    return {
      payload: null,
      status: 502,
      error: "The AI response could not be parsed as valid JSON. Please try again.",
    };
  }

  return {
    payload: normalizeBrief(parsed, request, {
      engine: "anthropic",
      engineLabel: `Anthropic (${config.anthropicModel})`,
      model: config.anthropicModel,
      providerConfigured: true,
      quoteVerification: "strict",
      analysedAt: new Date().toISOString(),
    }),
  };
}

export async function callGemini(request, config) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.geminiModel
  )}:generateContent?key=${encodeURIComponent(config.geminiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: `Client request:\n\n${request}` }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    return {
      payload: null,
      status: 502,
      error: `Gemini error (${res.status}): ${body.slice(0, 300)}`,
    };
  }

  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.map((p) => p.text ?? "").join("");
  const parsed = extractJson(text);
  if (!parsed) {
    return {
      payload: null,
      status: 502,
      error: "The AI response could not be parsed as valid JSON. Please try again.",
    };
  }

  return {
    payload: normalizeBrief(parsed, request, {
      engine: "gemini",
      engineLabel: `Gemini (${config.geminiModel})`,
      model: config.geminiModel,
      providerConfigured: true,
      quoteVerification: "strict",
      analysedAt: new Date().toISOString(),
    }),
  };
}

export async function callSupabaseEdge(request, config) {
  if (!config.supabaseFunctionUrl || !config.supabaseAnonKey) {
    return {
      payload: null,
      status: 503,
      code: "SUPABASE_NOT_CONFIGURED",
      error: "Supabase URL or anon key is not configured in .env.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(config.supabaseFunctionUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.supabaseAnonKey}`,
      },
      body: JSON.stringify({ request }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        payload: null,
        status: res.status,
        code: data?.code || "SUPABASE_ERROR",
        error: data?.error || `Supabase Edge Function returned HTTP ${res.status}.`,
      };
    }

    if (!data || typeof data !== "object" || !("title" in data)) {
      return {
        payload: null,
        status: 502,
        code: "SUPABASE_INVALID_RESPONSE",
        error: "Supabase Edge Function returned an unexpected payload.",
      };
    }

    return {
      payload: normalizeBrief(data, request, {
        engine: "supabase",
        engineLabel: "Supabase Edge Function",
        providerConfigured: true,
        quoteVerification: "strict",
        analysedAt: new Date().toISOString(),
        ...(data.meta || {}),
      }),
    };
  } catch (err) {
    return {
      payload: null,
      status: 502,
      code: "SUPABASE_UNREACHABLE",
      error:
        err instanceof Error
          ? `Could not reach Supabase Edge Function: ${err.message}`
          : "Could not reach Supabase Edge Function.",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function probeSupabaseEdge(config) {
  if (!config.supabaseFunctionUrl || !config.supabaseAnonKey) {
    return {
      configured: false,
      reachable: false,
      status: null,
      code: "SUPABASE_NOT_CONFIGURED",
      message: "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    // Try GET health check first (supported by our upgraded edge function)
    const getRes = await fetch(config.supabaseFunctionUrl, {
      method: "GET",
      headers: { Authorization: `Bearer ${config.supabaseAnonKey}` },
      signal: controller.signal,
    });
    if (getRes.ok) {
      const data = await getRes.json().catch(() => ({}));
      return {
        configured: true,
        reachable: true,
        status: getRes.status,
        hasProviderKey: Boolean(data?.providerConfigured),
        provider: data?.provider || null,
        code: data?.providerConfigured ? "READY" : "NO_PROVIDER_KEY",
        message: data?.providerConfigured
          ? `Connected (${data.provider || "AI provider configured"}).`
          : "Reachable, but no AI provider key is configured in Supabase Secrets.",
      };
    }

    // Legacy deployed function returns 405 on GET — probe with POST minimal check
    const postRes = await fetch(config.supabaseFunctionUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.supabaseAnonKey}`,
      },
      body: JSON.stringify({ request: "ping" }),
      signal: controller.signal,
    });
    const data = await postRes.json().catch(() => null);
    if (postRes.status === 503 && data?.code === "NO_PROVIDER_KEY") {
      return {
        configured: true,
        reachable: true,
        status: 503,
        hasProviderKey: false,
        provider: null,
        code: "NO_PROVIDER_KEY",
        message: "Deployed & reachable, but no AI provider key is set in Supabase Secrets yet.",
      };
    }
    if (postRes.ok) {
      return {
        configured: true,
        reachable: true,
        status: postRes.status,
        hasProviderKey: true,
        provider: data?.meta?.engine || "configured",
        code: "READY",
        message: "Deployed, reachable, and ready with an AI provider key.",
      };
    }
    return {
      configured: true,
      reachable: true,
      status: postRes.status,
      hasProviderKey: false,
      provider: null,
      code: data?.code || `HTTP_${postRes.status}`,
      message: data?.error || `Supabase Edge Function returned HTTP ${postRes.status}.`,
    };
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      status: null,
      hasProviderKey: false,
      provider: null,
      code: "UNREACHABLE",
      message: err instanceof Error ? err.message : "Network error reaching Supabase.",
    };
  } finally {
    clearTimeout(timer);
  }
}
