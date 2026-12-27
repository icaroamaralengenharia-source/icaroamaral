"use strict";

(() => {
  const byId = (id) => document.getElementById(id);
  const numbers = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 6 });
  const workIdPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
  const documentPattern = /^opdoc_[A-Za-z0-9_-]{1,126}$/;
  const shaPattern = /^[a-f0-9]{64}$/;
  const tokenPattern = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
  const movementLabels = {
    entrada: "Entrada", saida: "Saída", devolucao: "Devolução", estorno: "Estorno",
    transferencia: "Transferência", ajuste: "Ajuste"
  };
  const maxPdfBytes = 8 * 1024 * 1024;
  const coreSessionKey = "sb-elo-core-auth-token";
  let token = "";
  let workspace;

  function status(id, text, error = false) {
    const element = byId(id);
    element.textContent = text;
    element.classList.toggle("erro", error);
  }

  function configuredWorkspace() {
    const value = window.ELO_WORKSPACE_API_BASE_URL;
    if (typeof value !== "string" || !value.trim()) throw new Error("A consulta de obras ainda não está disponível.");
    const raw = value.trim();
    if (!/^\/(?!\/)|^https:\/\//i.test(raw) || /[?#\\%]/.test(raw) || /(?:^|\/)\.{1,2}(?:\/|$)/.test(raw)) {
      throw new Error("O endereço da consulta de obras é inválido.");
    }
    const url = new URL(raw, location.origin);
    if (url.username || url.password || (url.origin !== location.origin && url.protocol !== "https:") ||
        !/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\/?$/.test(url.pathname)) {
      throw new Error("O endereço da consulta de obras é inválido.");
    }
    url.pathname = url.pathname.replace(/\/$/, "");
    return url;
  }

  function storedToken() {
    for (const storage of [localStorage, sessionStorage]) {
      try {
        const saved = JSON.parse(storage.getItem(coreSessionKey));
        const value = saved?.access_token || saved?.currentSession?.access_token || saved?.session?.access_token;
        if (typeof value === "string" && value.length <= 4000 && tokenPattern.test(value)) return value;
      } catch (_) {
        // A malformed entry cannot establish a session.
      }
    }
    return "";
  }

  function unauthenticated() {
    return new Error("Entre no ELO para consultar as obras autorizadas.");
  }

  function discardChangedSession() {
    if (!token || storedToken() === token) return;
    token = "";
    byId("obras-lista").hidden = true;
    byId("obras-itens").replaceChildren();
    byId("obra-conteudo").hidden = true;
    byId("obra-conteudo").replaceChildren();
    byId("obra-titulo").textContent = "Projetos";
    status("status", unauthenticated().message, true);
  }

  async function validateSession() {
    token = storedToken();
    if (!token) throw unauthenticated();
    const authOrigin = new URL(String(window.ELO_SUPABASE_URL || ""), location.origin);
    const publicKey = window.ELO_SUPABASE_ANON_KEY;
    if (!publicKey || authOrigin.username || authOrigin.password || authOrigin.search || authOrigin.hash ||
        authOrigin.pathname !== "/" || authOrigin.protocol !== "https:") throw unauthenticated();
    const encoded = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    let claims;
    try {
      claims = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "=")));
    } catch (_) {
      throw unauthenticated();
    }
    const issuer = authOrigin.origin + "/auth/v1";
    if (claims?.iss !== issuer || typeof claims.sub !== "string" || !claims.sub ||
        !Number.isFinite(claims.exp) || claims.exp <= Date.now() / 1000) throw unauthenticated();
    const response = await fetch(issuer + "/user", {
      headers: { apikey: publicKey, Authorization: "Bearer " + token },
      credentials: "omit", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000)
    });
    if (!response.ok || (await response.json()).id !== claims.sub || storedToken() !== token) throw unauthenticated();
  }

  function endpoint(path) {
    const url = new URL(workspace.href);
    url.pathname += path;
    return url.href;
  }

  async function request(path, body) {
    if (!token || storedToken() !== token) throw unauthenticated();
    const headers = { Authorization: "Bearer " + token };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(endpoint(path), {
      headers, credentials: "omit", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(30000),
      ...(body === undefined ? {} : { method: "POST", body: JSON.stringify(body) })
    });
    if (response.status === 401 || !token || storedToken() !== token) throw unauthenticated();
    if (response.status === 403 || response.status === 404) throw new Error("Este registro não está disponível para sua conta.");
    if (!response.ok) throw new Error("A consulta não pôde ser concluída. Tente novamente.");
    return response;
  }

  async function readData(path, body) {
    const data = await (await request(path, body)).json();
    if (!token || storedToken() !== token) throw unauthenticated();
    if (data?.ok !== true) throw new Error("O serviço não confirmou a consulta.");
    return data;
  }

  function q(value, unit = "") {
    const parsed = Number(value);
    if (value === null || value === undefined || value === "" || !Number.isFinite(parsed)) return "—";
    return numbers.format(parsed) + (unit ? " " + (unit === "m2" ? "m²" : unit) : "");
  }

  function difference(value, unit) {
    return (Number(value) > 0 ? "+" : "") + q(value, unit);
  }

  function date(value) {
    const parts = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
    return parts ? parts[3] + "/" + parts[2] + "/" + parts[1] : "—";
  }

  function link(href, label) {
    const element = document.createElement("a");
    element.href = href;
    element.textContent = label;
    return element;
  }

  function cells(rowId, values) {
    const row = document.createElement("tr");
    if (rowId) row.id = rowId;
    for (const value of values) row.appendChild(document.createElement("td")).append(value);
    return row;
  }

  function listItem(content) {
    const item = document.createElement("li");
    item.append(content);
    return item;
  }

  function renderCatalogue(works) {
    byId("obras-itens").replaceChildren(...works.map((work) => {
      const target = location.hash === "#stock" ? "#stock" : "";
      const item = link("/obras/?" + new URLSearchParams({ workId: work.id }) + target, work.label);
      item.dataset.workId = work.id;
      return listItem(item);
    }));
    byId("obras-lista").hidden = works.length === 0;
    status("status", works.length ? "Selecione a obra que deseja consultar." : "Nenhuma obra disponível para sua conta.");
  }

  function showRdo(state) {
    const current = new Map(state.rdos.map((row) => [row.rdoId, row]));
    const main = current.size === 1 ? current.values().next().value : null;
    byId("rdo-vigente").textContent = main ? "R" + main.revision + " · " + q(main.quantity, main.unit) : (current.size || "—");
    byId("rdo-id").textContent = main?.rdoId || "—";
    byId("rdo-referencia").textContent = main?.serviceCode ? "SINAPI " + main.serviceCode : "";
    byId("rdo-revisions").tBodies[0].replaceChildren(...state.rdoRevisions.map((row) => cells(null, [
      String(row.revision), date(row.date), q(row.quantity, row.unit),
      current.get(row.rdoId)?.revision === row.revision ? "Vigente" : "Histórica"
    ])));
    return { current, main };
  }

  function showStock(state, receipt, activeRdos, stock) {
    const current = !receipt && stock?.coverage === "movimentos_recentes";
    const items = current ? stock.items : receipt?.sourceAudit?.stock?.items || [];
    const balance = item => current ? item.balance : item.closing;
    const balanceLabel = current ? "Saldo atual" : "Saldo no fechamento";
    byId("saldo-rotulo").textContent = balanceLabel;
    byId("stock-cobertura").textContent = current ?
      "Saldos atuais e movimentos recentes do StockFull." : "Saldos do período registrado no semanal.";
    byId("stock-movements").setAttribute("aria-label", current ?
      "Movimentos recentes do StockFull" : "Movimentos do StockFull na semana");
    byId("movimento-referencia").textContent = current ? "Material" : "Vínculo";
    const one = items.length === 1 ? items[0] : null;
    byId("saldo-resumo").textContent = one ? q(balance(one), one.unit) : (items.length ? items.length + " itens" : "—");
    byId("stock-balance").textContent = one ? balanceLabel + " " + q(balance(one), one.unit)
      : items.length ? balanceLabel + " por material" : balanceLabel + " indisponível.";
    byId("stock-balances").replaceChildren(...items.map((item) =>
      listItem((item.material || item.sku) + " · " + q(balance(item), item.unit))));

    const confirmed = new Set((receipt?.sourceAudit?.stock?.movements || []).map((row) => row.movementId));
    const movements = current ? state.movements : state.movements.filter((row) => confirmed.has(row.movementId));
    const known = new Set(movements.map((row) => row.movementId));
    byId("stock-movements").tBodies[0].replaceChildren(...movements.map((row) => {
      let reference = "—";
      if (current) reference = row.material || "—";
      else if (known.has(row.sourceMovementId)) reference = link("#" + encodeURIComponent(row.sourceMovementId), "Saída de origem");
      else if (activeRdos.has(row.rdoId)) reference = link("#rdo", "Diário de obra");
      return cells(row.movementId, [movementLabels[row.type] || "Movimento", date(row.date), q(row.quantity, row.unit), reference]);
    }));
    return one?.unit || "";
  }

  function readHistory(workId, history) {
    const kept = new Set();
    return history.map((row) => {
      const period = row?.period || { start: row?.startDate, end: row?.endDate };
      const key = row?.documentId + "/" + row?.revision;
      if (row?.workId !== workId || !documentPattern.test(row.documentId) || !shaPattern.test(row.sha256) ||
          !Number.isSafeInteger(row.revision) || row.revision < 1 || row.revision > 999999 ||
          !Number.isSafeInteger(row.bytes) || row.bytes < 5 || row.bytes > maxPdfBytes ||
          !/^\d{4}-\d{2}-\d{2}$/.test(period.start) || !/^\d{4}-\d{2}-\d{2}$/.test(period.end) || period.start > period.end || kept.has(key)) {
        throw new Error("O serviço devolveu uma referência inválida do Histórico.");
      }
      kept.add(key);
      return { ...row, period };
    }).sort((left, right) => right.period.end.localeCompare(left.period.end) || right.revision - left.revision);
  }

  function pdfPath(workPath, receipt) {
    return [workPath, "pdf", receipt.documentId, receipt.revision, receipt.sha256].join("/");
  }

  async function reopenPdf(workPath, receipt) {
    const response = await request(pdfPath(workPath, receipt));
    const length = response.headers.get("Content-Length");
    if (!/^application\/pdf(?:;|$)/i.test(response.headers.get("Content-Type") || "") ||
        (length && Number(length) !== receipt.bytes)) throw new Error("O Histórico devolveu um PDF incompatível.");
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== receipt.bytes || new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") {
      throw new Error("O tamanho ou formato do PDF original divergiu.");
    }
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const sha = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
    if (sha !== receipt.sha256 || !token || storedToken() !== token) throw new Error("Não foi possível comprovar a revisão original.");
    const original = link(URL.createObjectURL(new Blob([bytes], { type: "application/pdf" })), "");
    original.download = "semanal-revisao-" + receipt.revision + ".pdf";
    original.click();
    setTimeout(() => URL.revokeObjectURL(original.href), 60_000);
    status("historico-status", "Revisão " + receipt.revision + " reaberta. SHA-256 conferido.");
  }

  function showHistory(workPath, history, unit) {
    const latest = history[0];
    const period = latest ? date(latest.period.start) + " a " + date(latest.period.end) : "—";
    const summary = latest?.summary;
    byId("semana-periodo").textContent = period;
    byId("semana-estado").textContent = latest ? "Encerrada · R" + latest.revision : "Sem revisão emitida";
    byId("desvio-resumo").textContent = difference(summary?.difference, unit);
    byId("desvio-destaque").classList.toggle("resumo-metrica--excesso", Number(summary?.difference) > 0);
    byId("semanal-id").textContent = latest?.documentId || "—";
    byId("weekly-summary").textContent = summary
      ? "Previsto " + q(summary.expected, unit) + " · Saída líquida " + q(summary.actual, unit)
      : latest ? "" : "Nenhuma revisão aprovada disponível para esta obra.";
    let opening = false;
    byId("weekly-history").replaceChildren(...history.map((receipt) => {
      const open = link(endpoint(pdfPath(workPath, receipt)), "Abrir PDF · revisão " + receipt.revision);
      const period = document.createElement("span");
      period.textContent = date(receipt.period.start) + " a " + date(receipt.period.end);
      open.addEventListener("click", async (event) => {
        event.preventDefault();
        if (opening) return;
        opening = true;
        status("historico-status", "Recuperando o original…");
        try { await reopenPdf(workPath, receipt); }
        catch (error) { status("historico-status", error.message, true); }
        finally { opening = false; }
      });
      const row = listItem(open);
      row.append(period);
      return row;
    }));
  }

  function showPedido(result, workPath, workId, receipt, current, unit) {
    if (result.capabilities?.pedido !== true || result.weeklySnapshotMatches !== true || !receipt || !current) return;
    const catalogue = receipt.sourceAudit?.catalogue;
    byId("pedido").hidden = false;
    byId("pedido-nav").hidden = false;
    byId("etapas-execucao").classList.add("com-pedido");
    byId("pedido-base").textContent = [current.serviceCode && "SINAPI " + current.serviceCode,
      catalogue?.region, catalogue?.referenceMonth].filter(Boolean).join(" · ");
    const button = byId("pedido-conferir");
    byId("pedido-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      status("pedido-resultado", "Conferindo o pedido…");
      try {
        const { pedido } = await readData(workPath + "/pedido", { quantity: byId("pedido-input").value });
        if (pedido?.workId !== workId || pedido.weekly?.documentId !== receipt.documentId || pedido.weekly.sha256 !== receipt.sha256) {
          throw new Error("A referência do pedido mudou. Reabra a obra para conferir.");
        }
        status("pedido-resultado", "Pedido " + q(pedido.order.quantity, unit) + " · Referência SINAPI " +
          q(pedido.reference.expected, unit) + " · Diferença " + difference(pedido.comparison.difference, unit));
      } catch (error) { status("pedido-resultado", error.message, true); }
      finally { button.disabled = false; }
    });
  }

  async function load() {
    workspace = configuredWorkspace();
    await validateSession();
    const { works } = await readData("/works");
    if (!Array.isArray(works) || works.length > 500 || works.some((work) => typeof work?.id !== "string" ||
        !workIdPattern.test(work.id) || typeof work.label !== "string" || !work.label.trim()) ||
        new Set(works.map((work) => work.id)).size !== works.length) throw new Error("O serviço devolveu uma lista inválida de obras.");

    const workId = new URLSearchParams(location.search).get("workId");
    if (!workId) return renderCatalogue(works);
    byId("voltar-obras").hidden = false;
    if (!works.some((work) => work.id === workId)) throw new Error("A obra não está disponível para sua conta.");
    const workPath = "/works/" + encodeURIComponent(workId);
    const result = await readData(workPath);
    const { work, state, history } = result;
    if (work?.id !== workId || typeof work.label !== "string" || !work.label.trim() || state?.workId !== workId ||
        !Array.isArray(state.rdos) || !Array.isArray(state.movements) || !Array.isArray(state.rdoRevisions) ||
        !Array.isArray(history) || history.length > 100 ||
        [...state.rdos, ...state.rdoRevisions, ...state.movements, ...history].some((row) => row?.workId !== workId ||
          (state.clientId && row.clientId !== state.clientId))) throw new Error("O serviço retornou dados fora do escopo da obra.");

    const current = readHistory(workId, history);
    byId("obra-titulo").textContent = work.label;
    byId("obra-id").textContent = work.id;
    const rdo = showRdo(state);
    const unit = showStock(state, current[0], rdo.current, result.stock);
    showHistory(workPath, current, unit);
    showPedido(result, workPath, workId, current[0], rdo.main, unit);
    const stale = current.length && result.weeklySnapshotMatches === false;
    status("status", stale ? "A captura atual diverge do semanal arquivado. Consulte a revisão original no Histórico."
      : "Dados da obra carregados.", Boolean(stale));
    byId("obra-conteudo").hidden = false;
    if (location.hash === "#stock") {
      byId("stock-titulo").focus({ preventScroll: true });
      byId("stock").scrollIntoView();
    }
  }

  window.addEventListener("storage", (event) => {
    if (event.key === coreSessionKey || event.key === null) discardChangedSession();
  });
  window.addEventListener("pageshow", discardChangedSession);
  document.addEventListener("visibilitychange", discardChangedSession);
  load().catch((error) => status("status", error.message, true));
})();
