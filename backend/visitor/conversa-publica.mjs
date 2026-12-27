import { Buffer } from "node:buffer";
import { presentation, services, site } from "./config.mjs";
import {
  VISITOR_ANSWER_LIMIT, VISITOR_MESSAGE_LIMIT, isVisitorHistory
} from "./elo-conversa-contrato.mjs";

const providerUrl = "https://api.openai.com/v1/responses";
const maxBodyBytes = 64 * 1024;
const visitorPolicy = [
  "PERFIL DE VISITANTE DO SITE PÚBLICO DA " + site.shortName + ".",
  "Converse em português com clareza e naturalidade. Use o histórico desta conversa para interpretar perguntas de continuação e referências implícitas.",
  "Este perfil oferece conversa em texto e orientação geral. Para operações de obra, conta ou documentos, indique o aplicativo oficial ou o escritório.",
  "Para informações institucionais, use os dados públicos abaixo e encaminhe perguntas específicas ao escritório.",
  "Área de atendimento informada pelo escritório: " + presentation.serviceArea,
  "Serviços divulgados: " + services.map(service => service.title || service.name).filter(Boolean).join(", ") + ".",
  "O encaminhamento ao escritório depende da iniciativa do visitante. Preserve a privacidade e peça esclarecimento quando a referência estiver ambígua."
].join("\n");

export function json(response, status, data, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers
  });
  response.end(JSON.stringify(data));
}

async function readMessage(request) {
  let count = 0;
  const chunks = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    count += chunk.length;
    if (count > maxBodyBytes) {
      request.resume();
      return { status: 413, error: "O texto e o histórico excederam o tamanho permitido." };
    }
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (body && typeof body === "object" && Object.keys(body).length === 2 &&
        typeof body.message === "string" && body.message.length <= VISITOR_MESSAGE_LIMIT &&
        body.message.trim() && isVisitorHistory(body.history)) {
      return { message: body.message.trim(), history: body.history };
    }
  } catch {
    // The reply below covers both invalid JSON and unsupported conversation input.
  }
  return { status: 400, error: "Envie somente a mensagem e o histórico desta conversa." };
}

export function createPublicConversation({ coreAnswer, apiKey, providerFetch = fetch }) {
  if (typeof coreAnswer !== "function" || typeof apiKey !== "string" || !apiKey.trim()) {
    throw new Error("Configure o Core e a credencial do provedor no servidor de conversa.");
  }
  const env = { OPENAI_API_KEY: apiKey.trim() };
  return async (request, response, expectedOrigin) => {
    if (request.method !== "POST") {
      return json(response, 405, { ok: false, error: "Use o campo de conversa." }, { Allow: "POST" });
    }
    if (request.headers.origin !== expectedOrigin) {
      return json(response, 403, { ok: false, error: "Abra a conversa pelo site." });
    }
    if (request.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json") {
      return json(response, 415, { ok: false, error: "Use o formato de conversa em texto." });
    }
    if (Number(request.headers["content-length"]) > maxBodyBytes) {
      request.resume();
      return json(response, 413, { ok: false, error: "O texto e o histórico excederam o tamanho permitido." });
    }
    const input = await readMessage(request);
    if (input.status) return json(response, input.status, { ok: false, error: input.error });
    try {
      let remote = false;
      const answer = await coreAnswer(input, env, {
        visitorPolicy,
        signal: AbortSignal.timeout(35000),
        fetchImpl: async (url, options) => {
          if (url !== providerUrl || options.method !== "POST") throw new Error("Destino fora da conversa pública.");
          const result = await providerFetch(url, { ...options, redirect: "error" });
          remote ||= result.ok;
          return result;
        }
      });
      if (typeof answer !== "string" || !answer.trim()) throw new Error("Resposta vazia.");
      return json(response, 200, {
        ok: true, answer: answer.trim().slice(0, VISITOR_ANSWER_LIMIT).toWellFormed(),
        mode: remote ? "remote" : "policy"
      }, { "X-Elo-Profile": "visitante" });
    } catch {
      return json(response, 503, { ok: false, error: "O ELO está indisponível agora. Tente novamente." });
    }
  };
}
