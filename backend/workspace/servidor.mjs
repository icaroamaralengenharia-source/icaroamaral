import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { rebelloFoundations } from "./rebello-fundacoes.mjs";
import { dnitConservation, tigreWaterTest } from "./dnit-tigre.mjs";

const officialSite = "https://www.icaroamaral.com.br";
const officialIssuer = "https://mplpzyalcxhhinuvjthx.supabase.co/auth/v1";
const custodyOrigin = new URL(officialIssuer).origin;
const coreOrigin = "https://obrareport-backend.onrender.com";
const routePrefix = "/api/elo/workspace/works";
const referenceRoutes = new Map([rebelloFoundations, dnitConservation, tigreWaterTest].map(entry =>
  ["/api/elo/workspace/references/" + entry.key, entry]));
const identifier = "[A-Za-z0-9][A-Za-z0-9._-]{0,127}";
const isId = new RegExp("^" + identifier + "$");
const workRoute = new RegExp("^" + routePrefix + "/(" + identifier + ")$");
const pdfRoute = new RegExp("^" + routePrefix + "/(" + identifier +
  ")/pdf/(" + identifier + ")/([1-9][0-9]{0,5})/([0-9a-f]{64})$");
const maxJsonBytes = 2 * 1024 * 1024;
const maxPdfBytes = 10 * 1024 * 1024;

class RequestError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

function fail(status, code) {
  throw new RequestError(status, code);
}

function json(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    Vary: "Origin"
  });
  response.end(JSON.stringify(value));
}

function session(request) {
  const header = request.headers.authorization;
  const match = typeof header === "string" && header.length < 8000 &&
    /^Bearer ([A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+)$/i.exec(header);
  if (!match) fail(401, "sessao_necessaria");

  let claims;
  try {
    claims = JSON.parse(Buffer.from(match[2], "base64url").toString("utf8"));
  } catch {
    fail(401, "sessao_invalida");
  }
  if (claims?.iss !== officialIssuer || claims.role !== "authenticated" ||
      typeof claims.sub !== "string" || !isId.test(claims.sub) ||
      !Number.isFinite(claims.exp) || claims.exp <= Date.now() / 1000) {
    fail(401, "sessao_invalida");
  }
  // A fonte StockFull valida o token e confirma a identidade em cada consulta.
  return { bearer: "Bearer " + match[1], user: claims.sub };
}

async function readSourceJson(url, actor, upstreamFetch, { key, byteLimit = maxJsonBytes } = {}) {
  const remote = await upstreamFetch(url, {
    headers: { Accept: "application/json", Authorization: actor.bearer, ...(key ? { apikey: key } : {}) },
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(23000)
  });
  if (remote.status === 401) fail(401, "sessao_invalida");
  if (remote.status === 403) fail(403, "consulta_fora_da_permissao");
  if (!remote.ok || !remote.body ||
      !/^application\/json(?:;|$)/i.test(remote.headers.get("Content-Type") || "")) {
    fail(502, "fonte_oficial_indisponivel");
  }
  if (Number(remote.headers.get("Content-Length") || 0) > byteLimit) {
    await remote.body.cancel();
    fail(502, "resposta_oficial_acima_do_limite");
  }
  let bytes = 0;
  const chunks = [];
  const reader = remote.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > byteLimit) {
        await reader.cancel();
        fail(502, "resposta_oficial_acima_do_limite");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  let data;
  try {
    data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    fail(502, "resposta_oficial_invalida");
  }
  if (key && data === null) return null;
  if (data?.ok !== true) fail(502, "consulta_oficial_nao_confirmada");
  return data;
}

function readOfficialJson(path, actor, upstreamFetch) {
  return readSourceJson(new URL(path, coreOrigin), actor, upstreamFetch);
}

function acceptsCustodyKey(value) {
  if (typeof value !== "string" || value.length > 8000) return false;
  if (/^sb_publishable_[A-Za-z0-9_-]{16,}$/.test(value)) return true;
  try {
    const claims = JSON.parse(Buffer.from(value.split(".")[1] || "", "base64url").toString("utf8"));
    return claims.role === "anon" && claims.ref === new URL(custodyOrigin).hostname.split(".")[0];
  } catch {
    return false;
  }
}

async function readCustody(name, query, actor, upstreamFetch, key, byteLimit) {
  const url = new URL("/rest/v1/rpc/" + name, custodyOrigin);
  url.search = new URLSearchParams(query);
  return readSourceJson(url, actor, upstreamFetch, { key, byteLimit });
}

function archivedWorks(data) {
  const works = data?.works;
  if (!Array.isArray(works) || works.length > 100 ||
      new Set(works.map(work => work?.id)).size !== works.length ||
      works.some(work => typeof work?.id !== "string" || !isId.test(work.id) ||
        typeof work.label !== "string" || !work.label.trim() || work.label.length > 200)) {
    fail(502, "catalogo_custodia_inconsistente");
  }
  return works.map(work => ({ id: work.id, label: work.label }));
}

async function serveArchivedPdf(response, match, actor, upstreamFetch, key) {
  const [, workId, documentId, revision, sha256] = match;
  const archive = await readCustody("elo_workspace_custody_pdf", {
    p_work_id: workId, p_document_id: documentId, p_revision: revision, p_sha256: sha256
  }, actor, upstreamFetch, key, 15 * 1024 * 1024);
  if (!archive) fail(404, "revisao_original_indisponivel");
  if (archive.workId !== workId || archive.documentId !== documentId ||
      archive.revision !== Number(revision) || archive.sha256 !== sha256 ||
      !Number.isSafeInteger(archive.bytes) || archive.bytes < 5 || archive.bytes > maxPdfBytes ||
      typeof archive.pdfBase64 !== "string") {
    fail(502, "recibo_custodia_divergente");
  }
  const pdf = Buffer.from(archive.pdfBase64, "base64");
  if (pdf.byteLength !== archive.bytes || pdf.subarray(0, 5).toString("ascii") !== "%PDF-" ||
      createHash("sha256").update(pdf).digest("hex") !== sha256) {
    fail(502, "integridade_pdf_divergente");
  }
  response.writeHead(200, {
    "Content-Type": "application/pdf",
    "Content-Length": pdf.byteLength,
    "Content-Disposition": 'inline; filename="semanal-revisao-' + revision + '.pdf"',
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Document-SHA256": sha256,
    "Access-Control-Expose-Headers": "X-Document-SHA256",
    Vary: "Origin"
  });
  response.end(pdf);
}

async function catalogue(actor, upstreamFetch) {
  const [profile, records] = await Promise.all([
    readOfficialJson("/api/stock-full/me", actor, upstreamFetch),
    readOfficialJson("/api/stock-full/works", actor, upstreamFetch)
  ]);
  const institution = profile.profile?.institution_id;
  if (profile.user?.id !== actor.user || typeof institution !== "string" || !institution) {
    fail(403, "vinculo_de_estoque_nao_confirmado");
  }
  const works = records.works;
  if (!Array.isArray(works) || works.length > 500 || new Set(works.map(work => work?.id)).size !== works.length ||
      works.some(work => typeof work?.id !== "string" || !isId.test(work.id) || work.institutionId !== institution ||
        work.workId !== work.id || typeof work.name !== "string" || !work.name.trim() || work.name.length > 200)) {
    fail(502, "catalogo_stockfull_inconsistente");
  }
  return { institution, works: works.map(work => ({ id: work.id, label: work.name })) };
}

function currentStock(data, workId, institution) {
  const { items, lastMovements, generatedAt } = data;
  if (data.version !== "stock-full-live/v1" || !Array.isArray(items) || !Array.isArray(lastMovements) ||
      typeof generatedAt !== "string" || !Number.isFinite(Date.parse(generatedAt)) ||
      items.length > 1000 || lastMovements.length > 20 ||
      items.some(item => item?.workId !== workId || item.institution_id !== institution ||
        typeof item.id !== "string" || !isId.test(item.id) || typeof item.name !== "string" ||
        typeof item.unit !== "string" || !Number.isFinite(item.currentQuantity)) ||
      lastMovements.some(move => move?.workId !== workId || typeof move.id !== "string" || !isId.test(move.id) ||
        !["entrada", "saida"].includes(move.type) || typeof move.createdAt !== "string" ||
        !Number.isFinite(Date.parse(move.createdAt)) || !Number.isFinite(move.quantity) || move.quantity < 0 ||
        typeof move.unit !== "string")) {
    fail(502, "stockfull_fora_do_escopo_ou_inconsistente");
  }
  return {
    coverage: "movimentos_recentes",
    capturedAt: generatedAt,
    items: items.map(item => ({
      sku: item.id, material: item.name, unit: item.unit, balance: item.currentQuantity
    })),
    movements: lastMovements.map(move => ({
      workId, movementId: move.id, type: move.type, date: move.createdAt,
      quantity: move.quantity, unit: move.unit, material: typeof move.itemName === "string" ? move.itemName : ""
    }))
  };
}

export function createWorkspaceServer({ upstreamFetch = fetch, custodyKey = process.env.ELO_CUSTODIA_ANON_KEY } = {}) {
  const custodyEnabled = acceptsCustodyKey(custodyKey);
  return createServer({ requestTimeout: 12000, headersTimeout: 8000 }, async (request, response) => {
    const path = request.url;
    const origin = request.headers.origin;
    if (origin === officialSite) response.setHeader("Access-Control-Allow-Origin", officialSite);
    try {
      if (path === "/api/health" && request.method === "GET") {
        return json(response, 200, { ok: true, service: "elo-obras-oficial", stockFull: true, weeklyArchive: custodyEnabled });
      }
      const workMatch = workRoute.exec(path);
      const pdfMatch = pdfRoute.exec(path);
      const reference = referenceRoutes.get(path);
      if (path !== routePrefix && !reference && !workMatch && !pdfMatch) fail(404, "rota_indisponivel");
      if (origin && origin !== officialSite) fail(403, "origem_nao_autorizada");
      if (request.method === "OPTIONS") {
        if (origin !== officialSite || request.headers["access-control-request-method"] !== "GET" ||
            request.headers["access-control-request-headers"]?.trim().toLowerCase() !== "authorization") {
          fail(403, "preflight_nao_autorizado");
        }
        response.writeHead(204, {
          "Access-Control-Allow-Methods": "GET",
          "Access-Control-Allow-Headers": "Authorization",
          "Cache-Control": "private, no-store",
          Vary: "Origin, Access-Control-Request-Method, Access-Control-Request-Headers"
        });
        return response.end();
      }
      if (request.method !== "GET") {
        response.setHeader("Allow", "GET, OPTIONS");
        fail(405, "somente_leitura");
      }

      const actor = session(request);
      if (reference) {
        const profile = await readOfficialJson("/api/elo/me", actor, upstreamFetch);
        if (profile.user_id !== actor.user) fail(403, "sessao_fora_do_escopo");
        return json(response, 200, { ok: true, reference });
      }
      const [stockCatalogue, archiveCatalogue] = await Promise.all([
        catalogue(actor, upstreamFetch),
        custodyEnabled
          ? readCustody("elo_workspace_custody_catalogue", {}, actor, upstreamFetch, custodyKey)
          : { works: [] }
      ]);
      const { institution, works } = stockCatalogue;
      const archived = archivedWorks(archiveCatalogue);
      const liveIds = new Set(works.map(work => work.id));
      if (archived.some(work => liveIds.has(work.id))) fail(502, "obra_custodia_colide_com_catalogo_operacional");
      if (path === routePrefix) return json(response, 200, { ok: true, works: [...works, ...archived] });
      const workId = (workMatch || pdfMatch)[1];
      if (archived.some(work => work.id === workId)) {
        if (pdfMatch) return await serveArchivedPdf(response, pdfMatch, actor, upstreamFetch, custodyKey);
        const archive = await readCustody("elo_workspace_custody_work", { p_work_id: workId },
          actor, upstreamFetch, custodyKey);
        if (!archive) fail(404, "obra_indisponivel");
        if (archive.work?.id !== workId || archive.state?.workId !== workId ||
            !Array.isArray(archive.history) || archive.history.length === 0) {
          fail(502, "obra_custodia_inconsistente");
        }
        return json(response, 200, archive);
      }
      const work = works.find(candidate => candidate.id === workId);
      if (!work) fail(404, "obra_indisponivel");
      if (pdfMatch) fail(503, "custodia_semanal_oficial_indisponivel");

      const query = new URLSearchParams({ projectId: workId });
      const data = await readOfficialJson("/api/stock-full/live?" + query, actor, upstreamFetch);
      const stock = currentStock(data, workId, institution);
      return json(response, 200, {
        ok: true, work, stock,
        state: { workId, rdos: [], rdoRevisions: [], movements: stock.movements },
        capabilities: { stockFull: true, weeklyHistory: false, rdoHistory: false, pedido: false },
        history: [], archiveStatus: "custodia_semanal_oficial_indisponivel"
      });
    } catch (error) {
      if (response.headersSent) return response.end();
      const allowed = error instanceof RequestError;
      return json(response, allowed ? error.status : 503, {
        ok: false, error: allowed ? error.message : "servico_oficial_temporariamente_indisponivel"
      });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 10000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT inválida.");
  createWorkspaceServer().listen(port, "0.0.0.0", () => console.log("Rota oficial de obras pronta."));
}
