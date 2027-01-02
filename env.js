import fs from "node:fs";
import path from "node:path";

/**
 * Loads key=value pairs from .env and .env.local into process.env without
 * overriding variables that are already set in the environment.
 * Works across Node versions without adding a dotenv dependency.
 */
export function loadEnvFiles(rootDir = process.cwd()) {
  const candidates = [".env", ".env.local"];
  for (const filename of candidates) {
    const filePath = path.join(rootDir, filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIndex = trimmed.indexOf("=");
      if (eqIndex <= 0) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      let value = trimmed.slice(eqIndex + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
}

export function getServerConfig() {
  const openAiKey = process.env.OPENAI_API_KEY?.trim() || "";
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim() || "";
  const geminiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim().replace(/\/$/, "");
  const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim();

  return {
    port: Number(process.env.PORT || 3001),
    openAiKey,
    openAiModel: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    anthropicKey,
    anthropicModel: process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest",
    geminiKey,
    geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
    supabaseUrl,
    supabaseAnonKey,
    supabaseFunctionUrl: supabaseUrl ? `${supabaseUrl}/functions/v1/generate-brief` : "",
  };
}
