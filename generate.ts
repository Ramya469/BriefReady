import type { AnalysisMode, BackendHealth, Brief } from "@/types";
import { analyzeRequestWithPrototypeEngine } from "../../server/analyzer.js";

function apiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  return typeof configured === "string" && configured.trim()
    ? configured.trim().replace(/\/$/, "")
    : "";
}

function isStandaloneDocument(): boolean {
  if (typeof window === "undefined") return false;
  const proto = window.location.protocol;
  return proto === "file:" || proto === "about:" || proto === "data:" || proto === "blob:";
}

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get("content-type") || "";
  return ct.toLowerCase().includes("application/json");
}

function getBrowserSupabaseConfig(): { url: string; anonKey: string; functionUrl: string } {
  const rawUrl = import.meta.env.VITE_SUPABASE_URL;
  const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const url = typeof rawUrl === "string" ? rawUrl.trim().replace(/\/$/, "") : "";
  const anonKey = typeof rawKey === "string" ? rawKey.trim() : "";
  return {
    url,
    anonKey,
    functionUrl: url && anonKey ? `${url}/functions/v1/generate-brief` : "",
  };
}

function buildBrowserHealth(): BackendHealth {
  const supa = getBrowserSupabaseConfig();
  return {
    ok: true,
    service: "briefready-browser",
    privacy: "in-memory-only",
    storage: "none",
    timestamp: new Date().toISOString(),
    activeEngine: "prototype-nlp",
    activeEngineLabel: "Built-in Prototype Engine (Browser)",
    providers: {
      openai: { configured: false, model: "gpt-4o-mini" },
      anthropic: { configured: false, model: "claude-3-5-haiku-latest" },
      gemini: { configured: false, model: "gemini-2.5-flash" },
      supabaseEdge: {
        configured: Boolean(supa.functionUrl),
        reachable: null,
        hasProviderKey: null,
        code: supa.functionUrl ? "NOT_PROBED" : "STATIC_HOST",
        message: supa.functionUrl
          ? "Running in browser-only static mode."
          : "Static host detected — running the Built-in Prototype Engine locally in your browser.",
        functionUrl: supa.functionUrl || null,
      },
      prototypeNlp: { configured: true, available: true },
    },
  };
}

export async function fetchBackendHealth(probeSupabase = false): Promise<BackendHealth> {
  if (isStandaloneDocument() && !apiBaseUrl()) {
    return buildBrowserHealth();
  }

  try {
    const query = probeSupabase ? "?probeSupabase=1" : "";
    const res = await fetch(`${apiBaseUrl()}/api/health${query}`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    if (!res.ok || !isJsonResponse(res)) {
      return buildBrowserHealth();
    }

    const data = (await res.json()) as BackendHealth;
    if (!data || typeof data !== "object" || !data.providers) {
      return buildBrowserHealth();
    }
    return data;
  } catch {
    return buildBrowserHealth();
  }
}

function runPrototypeInBrowser(
  request: string,
  options?: { fallbackFrom?: string; fallbackCode?: string; fallbackReason?: string }
): Brief {
  const result = analyzeRequestWithPrototypeEngine(request, options);
  return {
    ...result,
    meta: {
      engine: result.meta?.engine ?? "prototype-nlp",
      engineLabel: options?.fallbackFrom
        ? "Built-in Prototype Engine (Browser fallback)"
        : "Built-in Prototype Engine (Browser)",
      providerConfigured: false,
      quoteVerification: result.meta?.quoteVerification ?? "strict",
      analysedAt: result.meta?.analysedAt ?? new Date().toISOString(),
      fallbackFrom: options?.fallbackFrom,
      fallbackCode: options?.fallbackCode,
      fallbackReason: options?.fallbackReason,
    },
  };
}

export async function generateBrief(
  request: string,
  mode: AnalysisMode = "auto"
): Promise<Brief> {
  if (isStandaloneDocument() && !apiBaseUrl()) {
    if (mode === "local-ai") {
      throw new Error(
        "No server backend is attached in standalone browser mode. Switch to Auto or Built-in Prototype Engine."
      );
    }
    if (mode === "supabase") {
      throw new Error(
        "Supabase Edge Function is not configured in standalone browser mode. Switch to Auto or Built-in Prototype Engine."
      );
    }
    return runPrototypeInBrowser(request);
  }

  let res: Response;
  try {
    res = await fetch(`${apiBaseUrl()}/api/generate-brief`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ request, mode }),
    });
  } catch {
    if (mode === "auto" || mode === "prototype") {
      return runPrototypeInBrowser(request);
    }
    throw new Error("Could not reach the backend server. Switch to Auto or Built-in Prototype Engine.");
  }

  // Static hosts (GitHub Pages, Netlify Drop, etc.) return 404/405 or HTML instead of JSON API responses.
  const isJson = isJsonResponse(res);
  if (!isJson && (mode === "auto" || mode === "prototype")) {
    return runPrototypeInBrowser(request);
  }
  if ((res.status === 404 || res.status === 405) && (mode === "auto" || mode === "prototype")) {
    return runPrototypeInBrowser(request);
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    if (mode === "auto" || mode === "prototype") {
      return runPrototypeInBrowser(request);
    }
  }

  if (!res.ok) {
    const message =
      body &&
      typeof body === "object" &&
      "error" in body &&
      typeof (body as { error: unknown }).error === "string"
        ? (body as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("title" in (body as Record<string, unknown>))
  ) {
    if (mode === "auto" || mode === "prototype") {
      return runPrototypeInBrowser(request);
    }
    throw new Error("The backend returned an unexpected response. Please try again.");
  }

  return body as Brief;
}
