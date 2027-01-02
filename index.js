import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getServerConfig, loadEnvFiles } from "./env.js";
import { handleApiRequest } from "./router.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");

loadEnvFiles(rootDir);
const config = getServerConfig();

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function serveStatic(req, res) {
  if (!fs.existsSync(distDir)) {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(
      JSON.stringify({
        ok: true,
        service: "briefready-backend",
        message: "API is running. Run `npm run build` to serve the frontend bundle from this server.",
      })
    );
    return;
  }

  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const requestedPath = decodeURIComponent(url.pathname);
  const safePath = path.normalize(requestedPath).replace(/^(\.\.(\/|\\|$))+/, "");
  let filePath = path.join(distDir, safePath);

  if (!filePath.startsWith(distDir)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, "index.html");
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const handled = await handleApiRequest(req, res);
    if (handled) return;
    serveStatic(req, res);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Internal server error",
      })
    );
  }
});

server.listen(config.port, "0.0.0.0", () => {
  const provider = config.openAiKey
    ? `OpenAI (${config.openAiModel})`
    : config.anthropicKey
      ? `Anthropic (${config.anthropicModel})`
      : config.geminiKey
        ? `Gemini (${config.geminiModel})`
        : config.supabaseFunctionUrl
          ? "Auto (Supabase Edge → Built-in Prototype Engine)"
          : "Built-in Prototype Engine";

  console.log(`BriefReady server listening on http://localhost:${config.port}`);
  console.log(`Active analysis engine: ${provider}`);
  console.log(`Privacy mode: in-memory only (no request text stored)`);
});
