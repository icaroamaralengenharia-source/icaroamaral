(function (root) {
  "use strict";

  if (root.location.origin !== "https://www.icaroamaral.com.br" || root.location.pathname !== "/elo.html") return;

  const endpoint = "https://elo-obras-oficial-cp176.onrender.com/api/elo/workspace/references/rebello/recalque-diferencial";
  const originalSha = "522c74e349cda07307762f1819a3be65d1b5d5c0061a8732204bad64318023a0";
  const explicit = /\bfund 010\b|\brecalques? diferencia(?:l|is)\b/;
  const settlement = /\brecalques?\b/;
  const bookOrFoundation = /\b(?:rebello|fundac(?:ao|oes)|alicerces?|sapatas?)\b/;
  const unrelated = /\b(?:sinapi|stockfull|stock full|rdo|emitir|orcar|orcamento|custo|comprar|dnit|tigre|cotacao|capital|pix)\b/;
  const continuation = /^(?:e\b|entao\b|como\b|qual\b|quais\b|o que\b|que\b|continue\b)/;
  const sameTopic = /\b(?:em campo|de campo|hipotes\w*|disting\w*|diferenc\w*|essa\s+causa|a ficha|a pagina|da fonte)\b/;
  const briefFollowUp = /^(?:e |entao )?(?:o que (?:devo )?medir|como (?:posso )?confirmar|como (?:posso )?monitorar)(?: isso)?$/;
  const scopeHeading = "O que a fonte sustenta";

  function fold(text) {
    return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, " ").trim();
  }

  function isDirect(text) {
    return !unrelated.test(text) && (explicit.test(text) || (settlement.test(text) && bookOrFoundation.test(text)));
  }

  function isFollowUp(text) {
    return !unrelated.test(text) && ((continuation.test(text) && sameTopic.test(text)) || briefFollowUp.test(text));
  }

  function matches(question, history) {
    const text = fold(question);
    if (!text || text.length > 1800) return false;
    if (isDirect(text)) return true;
    if (!isFollowUp(text) || !Array.isArray(history)) return false;
    const recent = history.filter(turn => turn && turn.role === "user").slice(-3).reverse();
    for (const turn of recent) {
      const previous = fold(turn.content);
      if (isDirect(previous)) return true;
      if (!isFollowUp(previous)) return false;
    }
    return false;
  }

  async function retrieve(authenticatedFetch) {
    const response = await authenticatedFetch(endpoint, {
      method: "GET", cache: "no-store", credentials: "omit", redirect: "error",
      signal: AbortSignal.timeout(28000)
    });
    if (!response.ok) {
      const error = new Error("referencia_rebello_indisponivel");
      error.status = response.status;
      throw error;
    }
    const { ok, reference } = await response.json();
    if (ok !== true || reference?.key !== "rebello/recalque-diferencial" || reference.id !== "FUND-010" ||
        reference.pdfPage !== 62 || reference.sourceSha256 !== originalSha || reference.edition !== 4 ||
        reference.year !== 2008 || ![reference.author, reference.title, reference.type, reference.summary].every(
          field => typeof field === "string" && field.trim() && field.length <= 250 && !/[\r\n<>]/.test(field)
        )) throw new Error("referencia_rebello_nao_confirmada");
    return reference;
  }

  function forAnalysis(question) {
    const text = String(question || "").trim();
    const opening = /^(?:segundo|conforme|de acordo com)\s+(?:o\s+)?(?:livro\s+)?(?:funda[çc][õo]es,\s*(?:de\s+)?(?:yopanan\s+)?rebello|(?:yopanan\s+)?rebello)\s*[,;]\s*/i;
    const citationRequest = /([?!.])\s+(?:cite|informe|indique|mostre)\b(?=[^?!]*\b(?:ficha|p[áa]gina|fonte|refer[êe]ncia)\b)[^.?!]*[.?!]?$/i;
    const analysis = text.replace(opening, "").replace(citationRequest, "$1").trim();
    if (!analysis || /^fund\s*-\s*010[.?]?$/i.test(analysis)) return "Explique o mecanismo de recalque diferencial em termos didáticos.";
    return analysis;
  }

  function forHistory(history) {
    return history.map(turn => {
      if (turn.role === "user") return { ...turn, content: forAnalysis(turn.content) };
      const end = turn.content.lastIndexOf(scopeHeading);
      return end >= 0 ? { ...turn, content: turn.content.slice(0, end).trimEnd() } : turn;
    });
  }

  function forCore(reference) {
    return [
      "Síntese conferida pelo catálogo técnico do ELO.",
      reference.summary,
      "Responda com análise técnica independente e verificações sugeridas. Uma fissura isolada não confirma a causa. Mencione a outra hipótese quando houver no cenário ou no histórico. As verificações de campo são sugestões do assistente. A interface já apresenta uma seção documental própria. Entregue somente a análise, com linguagem condicional e sem citação bibliográfica. Mantenha a causa em aberto quando faltarem medições; sem diagnóstico conclusivo, dimensionamento ou declaração normativa."
    ].join("\n");
  }

  function sourceIsSeparate(answer) {
    return !/\b(?:rebello|fund 010|pagina (?:fisica )?(?:pdf )?62|o livro|na ficha|o autor|segundo a fonte|na pagina)\b/.test(fold(answer));
  }

  function withReference(answer, reference) {
    const analysis = sourceIsSeparate(answer) ? answer : "A análise gerada misturou as verificações com a fonte. A ficha verificada sustenta o mecanismo abaixo.";
    return analysis + "\n\n" + scopeHeading + "\n" + reference.summary +
      "\n" + reference.author + ", " + reference.title + ", " + reference.edition + "ª edição (" + reference.year +
      ") · " + reference.id + " · Página PDF " + reference.pdfPage + " · " + reference.type + ".";
  }

  root.EloRebelloWeb = Object.freeze({ matches, retrieve, forAnalysis, forHistory, forCore, withReference });
})(window);
