import { createServer } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createPublicConversation, json } from "./conversa-publica.mjs";
import { loadVisitorCore } from "./core-visitante.mjs";
import { PUBLIC_CHAT_PATH } from "./elo-conversa-contrato.mjs";

const siteOrigin = "https://www.icaroamaral.com.br";
const oneDay = 24 * 60 * 60 * 1000;

function limitProviderCalls(providerFetch) {
  let calls = [];
  let active = 0;
  return async (url, options) => {
    const now = Date.now();
    calls = calls.filter(at => at > now - oneDay);
    const recent = calls.filter(at => at > now - 60000).length;
    if (active >= 4 || recent >= 24 || calls.length >= 300) {
      const error = new Error("Limite do serviço de conversa atingido.");
      error.code = "ELO_VISITOR_PROVIDER_LIMIT";
      throw error;
    }
    calls.push(now);
    active += 1;
    try {
      return await providerFetch(url, options);
    } finally {
      active -= 1;
    }
  };
}

export function createVisitorServer({ coreAnswer, apiKey, providerFetch = fetch, coreHash }) {
  const conversation = createPublicConversation({
    coreAnswer, apiKey, providerFetch: limitProviderCalls(providerFetch)
  });

  return createServer({ requestTimeout: 15000, headersTimeout: 8000 }, async (request, response) => {
    try {
      if (request.url === "/api/health" && request.method === "GET") {
        const headers = { Vary: "Origin" };
        if (request.headers.origin === siteOrigin) headers["Access-Control-Allow-Origin"] = siteOrigin;
        return json(response, 200, { ok: true, service: "elo-visitante", coreHash }, headers);
      }
      if (request.url !== PUBLIC_CHAT_PATH) return json(response, 404, { ok: false });
      response.setHeader("Vary", "Origin");
      if (request.headers.origin !== siteOrigin) return json(response, 403, { ok: false });

      response.setHeader("Access-Control-Allow-Origin", siteOrigin);
      if (request.method === "OPTIONS") {
        const method = request.headers["access-control-request-method"];
        const headers = request.headers["access-control-request-headers"]?.trim().toLowerCase();
        if (method !== "POST" || headers !== "content-type") {
          return json(response, 403, { ok: false });
        }
        response.writeHead(204, {
          "Access-Control-Allow-Methods": "POST",
          "Access-Control-Allow-Headers": "Content-Type",
          "Vary": "Origin, Access-Control-Request-Method, Access-Control-Request-Headers",
          "Cache-Control": "no-store"
        });
        return response.end();
      }

      if (request.headers.authorization || request.headers.cookie) {
        return json(response, 400, { ok: false, error: "Use a sessão de visitante." });
      }
      response.setHeader("Access-Control-Expose-Headers", "X-Elo-Profile");
      return await conversation(request, response, siteOrigin);
    } catch {
      if (!response.headersSent) return json(response, 503, { ok: false });
      response.end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 10000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT inválida.");
  const { answer, sha256CoreVisitante } = await loadVisitorCore();
  const server = createVisitorServer({
    coreAnswer: answer, apiKey: process.env.OPENAI_API_KEY, coreHash: sha256CoreVisitante
  });
  server.listen(port, "0.0.0.0", () => console.log("Conversa de visitante pronta."));
}
