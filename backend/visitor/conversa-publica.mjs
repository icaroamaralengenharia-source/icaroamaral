import { Buffer } from "node:buffer";
import { presentation, services, site } from "./config.mjs";
import {
  VISITOR_ANSWER_LIMIT, VISITOR_MESSAGE_LIMIT, isVisitorHistory
} from "./elo-conversa-contrato.mjs";

const providerUrl = "https://api.openai.com/v1/responses";
const maxBodyBytes = 64 * 1024;
const providerErrorCodes = new Set([
  "invalid_api_key", "insufficient_quota", "rate_limit_exceeded",
  "model_not_found", "unsupported_parameter", "unsupported_value",
  "invalid_request_error", "context_length_exceeded",
  "billing_not_active", "credit_balance_exhausted", "api_key_spend_limit_exceeded",
  "project_spend_limit_exceeded", "organization_spend_limit_exceeded",
  "organization_usage_limit_exceeded", "slow_down", "flex_unavailable"
]);

// Public diagnostics contain only fixed categories, numeric HTTP status and
// enumerated provider codes. Never include error messages, inputs or credentials.
function safeDiagnostic(category, upstreamStatus, providerCode, retryAfterSeconds) {
  const result = { category };
  if (Number.isInteger(upstreamStatus) && upstreamStatus >= 100 && upstreamStatus <= 599) {
    result.upstreamStatus = upstreamStatus;
  }
  if (typeof providerCode === "string" && providerErrorCodes.has(providerCode)) {
    result.providerCode = providerCode;
  }
  if (Number.isInteger(retryAfterSeconds) && retryAfterSeconds >= 0 && retryAfterSeconds <= 86400) {
    result.retryAfterSeconds = retryAfterSeconds;
  }
  return result;
}

async function providerFailure(response) {
  let code;
  try {
    if (typeof response.clone === "function") {
      const body = await response.clone().json();
      if (typeof body?.error?.code === "string" && providerErrorCodes.has(body.error.code)) {
        code = body.error.code;
      }
    }
  } catch {
    // A non-JSON or unreadable provider error must not replace its HTTP status.
  }
  const status = response.status;
  const quotaCodes = ["insufficient_quota", "credit_balance_exhausted", "api_key_spend_limit_exceeded",
    "project_spend_limit_exceeded", "organization_spend_limit_exceeded", "organization_usage_limit_exceeded"];
  const category = status === 401 || status === 403 ? "provider_auth"
    : status === 429 ? code === "billing_not_active" ? "provider_billing"
      : quotaCodes.includes(code) ? "provider_quota"
      : ["rate_limit_exceeded", "slow_down"].includes(code) ? "provider_rate_limit"
      : code === "flex_unavailable" ? "provider_capacity" : "provider_limit"
    : [400, 404, 422].includes(status) ? "provider_request"
    : status >= 500 ? "provider_unavailable" : "provider_http";
  let retryAfterSeconds;
  const milliseconds = response.headers?.get?.("retry-after-ms");
  const seconds = response.headers?.get?.("retry-after");
  if (typeof milliseconds === "string" && /^\d+(?:\.\d+)?$/.test(milliseconds.trim())) {
    retryAfterSeconds = Math.ceil(Number(milliseconds) / 1000);
  } else if (typeof seconds === "string" && /^\d+(?:\.\d+)?$/.test(seconds.trim())) {
    retryAfterSeconds = Math.ceil(Number(seconds));
  }
  return safeDiagnostic(category, status, code, retryAfterSeconds);
}

function transportFailure(error) {
  if (error?.code === "ELO_VISITOR_PROVIDER_LIMIT") return safeDiagnostic("visitor_limit");
  if (["AbortError", "TimeoutError"].includes(error?.name) ||
      ["ETIMEDOUT", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_HEADERS_TIMEOUT", "UND_ERR_BODY_TIMEOUT"].includes(error?.cause?.code)) {
    return safeDiagnostic("provider_timeout");
  }
  if (["ENOTFOUND", "EAI_AGAIN", "ECONNRESET", "ECONNREFUSED", "UND_ERR_SOCKET"].includes(error?.cause?.code)) {
    return safeDiagnostic("provider_network");
  }
  return safeDiagnostic("provider_transport");
}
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
    let failure = null;
    let upstreamStatus;
    try {
      let remote = false;
      const answer = await coreAnswer(input, env, {
        visitorPolicy,
        signal: AbortSignal.timeout(35000),
        fetchImpl: async (url, options) => {
          if (url !== providerUrl || options.method !== "POST") throw new Error("Destino fora da conversa pública.");
          let result;
          try {
            result = await providerFetch(url, { ...options, redirect: "error" });
          } catch (error) {
            failure = transportFailure(error);
            throw error;
          }
          upstreamStatus = result.status;
          failure = result.ok ? null : await providerFailure(result);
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
      const diagnostic = failure || safeDiagnostic("core_response", upstreamStatus);
      console.error("ELO_VISITOR_DIAGNOSTIC", JSON.stringify(diagnostic));
      return json(response, 503, {
        ok: false,
        error: "O ELO está indisponível agora. Tente novamente.",
        diagnostic
      });
    }
  };
}
