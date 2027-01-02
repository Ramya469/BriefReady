import { analyzeRequestWithPrototypeEngine } from "./analyzer.js";
import { getServerConfig } from "./env.js";
import {
  callAnthropic,
  callGemini,
  callOpenAi,
  callSupabaseEdge,
  probeSupabaseEdge,
} from "./llm.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...CORS_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function readBody(req, maxBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function resolveActiveEngine(config) {
  if (config.openAiKey) return { id: "openai", label: `OpenAI (${config.openAiModel})` };
  if (config.anthropicKey) return { id: "anthropic", label: `Anthropic (${config.anthropicModel})` };
  if (config.geminiKey) return { id: "gemini", label: `Gemini (${config.geminiModel})` };
  if (config.supabaseFunctionUrl && config.supabaseAnonKey) {
    return { id: "auto-supabase-or-prototype", label: "Auto (Supabase → Built-in Prototype Engine)" };
  }
  return { id: "prototype-nlp", label: "Built-in Prototype Engine" };
}

/**
 * Shared HTTP API handler used by both the standalone Node server
 * (`server/index.js`) and the Vite dev server middleware (`vite.config.ts`).
 * Returns true if the request matched an `/api/*` route.
 */
export async function handleApiRequest(req, res) {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  if (!pathname.startsWith("/api/")) return false;

  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return true;
  }

  const config = getServerConfig();

  if (pathname === "/api/health" && req.method === "GET") {
    const probe = url.searchParams.get("probeSupabase") === "1";
    const supabaseStatus = probe
      ? await probeSupabaseEdge(config)
      : {
          configured: Boolean(config.supabaseFunctionUrl && config.supabaseAnonKey),
          reachable: null,
          hasProviderKey: null,
          code: config.supabaseFunctionUrl ? "NOT_PROBED" : "SUPABASE_NOT_CONFIGURED",
          message: config.supabaseFunctionUrl
            ? "Configured via .env (click re-check to probe live status)."
            : "No Supabase URL configured.",
        };

    const active = resolveActiveEngine(config);

    sendJson(res, 200, {
      ok: true,
      service: "briefready-backend",
      privacy: "in-memory-only",
      storage: "none",
      timestamp: new Date().toISOString(),
      activeEngine: active.id,
      activeEngineLabel: active.label,
      providers: {
        openai: { configured: Boolean(config.openAiKey), model: config.openAiModel },
        anthropic: { configured: Boolean(config.anthropicKey), model: config.anthropicModel },
        gemini: { configured: Boolean(config.geminiKey), model: config.geminiModel },
        supabaseEdge: {
          ...supabaseStatus,
          functionUrl: config.supabaseFunctionUrl || null,
        },
        prototypeNlp: { configured: true, available: true },
      },
    });
    return true;
  }

  if (pathname === "/api/generate-brief" && req.method === "POST") {
    let rawBody;
    try {
      rawBody = await readBody(req);
    } catch {
      sendJson(res, 413, { error: "Request body is too large." });
      return true;
    }

    let body = null;
    try {
      body = rawBody ? JSON.parse(rawBody) : null;
    } catch {
      sendJson(res, 400, { error: "Invalid JSON request body." });
      return true;
    }

    const request = typeof body?.request === "string" ? body.request.trim() : "";
    const mode = typeof body?.mode === "string" ? body.mode : "auto";

    if (!request) {
      sendJson(res, 400, { error: "Please provide a project request." });
      return true;
    }
    if (request.length > 20000) {
      sendJson(res, 400, { error: "Request is too long (max 20,000 characters)." });
      return true;
    }

    try {
      // Explicit prototype mode
      if (mode === "prototype") {
        const brief = analyzeRequestWithPrototypeEngine(request);
        sendJson(res, 200, brief);
        return true;
      }

      // Explicit Supabase Edge Function mode
      if (mode === "supabase") {
        const supa = await callSupabaseEdge(request, config);
        if (supa.payload) {
          sendJson(res, 200, supa.payload);
        } else {
          sendJson(res, supa.status || 502, {
            error: supa.error || "Supabase Edge Function request failed.",
            code: supa.code || "SUPABASE_ERROR",
          });
        }
        return true;
      }

      // Explicit local server AI key mode
      if (mode === "local-ai") {
        if (config.openAiKey) {
          const r = await callOpenAi(request, config);
          sendJson(res, r.payload ? 200 : r.status || 502, r.payload || { error: r.error });
          return true;
        }
        if (config.anthropicKey) {
          const r = await callAnthropic(request, config);
          sendJson(res, r.payload ? 200 : r.status || 502, r.payload || { error: r.error });
          return true;
        }
        if (config.geminiKey) {
          const r = await callGemini(request, config);
          sendJson(res, r.payload ? 200 : r.status || 502, r.payload || { error: r.error });
          return true;
        }
        sendJson(res, 503, {
          code: "NO_PROVIDER_KEY",
          error:
            "No AI provider key is set on the local server. Add OPENAI_API_KEY, ANTHROPIC_API_KEY, or GEMINI_API_KEY to .env.local (server-side) and restart, or switch to Auto / Built-in Prototype Engine.",
        });
        return true;
      }

      // Default: Auto mode (local AI -> Supabase Edge Function -> Built-in Prototype Engine)
      if (config.openAiKey) {
        const r = await callOpenAi(request, config);
        if (r.payload) {
          sendJson(res, 200, r.payload);
          return true;
        }
        const fallback = analyzeRequestWithPrototypeEngine(request, {
          fallbackFrom: "openai",
          fallbackReason: r.error,
        });
        sendJson(res, 200, fallback);
        return true;
      }

      if (config.anthropicKey) {
        const r = await callAnthropic(request, config);
        if (r.payload) {
          sendJson(res, 200, r.payload);
          return true;
        }
        const fallback = analyzeRequestWithPrototypeEngine(request, {
          fallbackFrom: "anthropic",
          fallbackReason: r.error,
        });
        sendJson(res, 200, fallback);
        return true;
      }

      if (config.geminiKey) {
        const r = await callGemini(request, config);
        if (r.payload) {
          sendJson(res, 200, r.payload);
          return true;
        }
        const fallback = analyzeRequestWithPrototypeEngine(request, {
          fallbackFrom: "gemini",
          fallbackReason: r.error,
        });
        sendJson(res, 200, fallback);
        return true;
      }

      if (config.supabaseFunctionUrl && config.supabaseAnonKey) {
        const supa = await callSupabaseEdge(request, config);
        if (supa.payload) {
          sendJson(res, 200, supa.payload);
          return true;
        }
        const fallback = analyzeRequestWithPrototypeEngine(request, {
          fallbackFrom: "supabase",
          fallbackCode: supa.code,
          fallbackReason:
            supa.code === "NO_PROVIDER_KEY"
              ? "Supabase Edge Function is connected but has no AI provider key configured yet — used the Built-in Prototype Engine instead."
              : supa.error,
        });
        sendJson(res, 200, fallback);
        return true;
      }

      sendJson(res, 200, analyzeRequestWithPrototypeEngine(request));
      return true;
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : "Unexpected server error.",
      });
      return true;
    }
  }

  sendJson(res, 404, { error: `API route not found: ${pathname}` });
  return true;
}
