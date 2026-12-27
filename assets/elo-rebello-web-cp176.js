(function (root) {
  "use strict";

  if (root.location.origin !== "https://www.icaroamaral.com.br" || root.location.pathname !== "/elo.html") return;

  const endpoint = "https://elo-obras-oficial-cp176.onrender.com/api/elo/workspace/references/";
  const scopeHeading = "O que a fonte sustenta";
  const unrelated = /\b(?:sinapi|stockfull|stock full|rdo|emitir|orcar|orcamento|custo|comprar|cotacao|capital|pix)\b/;
  const continuation = /^(?:e\b|entao\b|como\b|qual\b|quais\b|o que\b|que\b|continue\b)/;
  const sameTopic = /\b(?:em campo|de campo|hipotes\w*|disting\w*|diferenc\w*|essa causa|a ficha|a pagina|as duas paginas|da fonte|categorias?|divergencia|esse criterio|adotar um criterio)\b/;
  const briefFollowUp = /^(?:e |entao )?(?:o que (?:devo )?medir|como (?:posso )?confirmar|como (?:posso )?monitorar)(?: isso)?$/;
  const citationRequest = /([?!.])\s+(?:cite|informe|indique|mostre|mantenha a refer[êe]ncia)\b(?=[^?!]*\b(?:fichas?|p[áa]ginas?|fontes?|refer[êe]ncias?|se[çc][ãa]o)\b)[^.?!]*[.?!]?$/i;

  const documents = {
    rebello: {
      key: "rebello/recalque-diferencial",
      id: "FUND-010",
      pages: [62],
      edition: 4,
      year: 2008,
      sha256: "522c74e349cda07307762f1819a3be65d1b5d5c0061a8732204bad64318023a0",
      name: /\b(?:rebello|fund 010)\b/,
      opening: /^(?:segundo|conforme|de acordo com)\s+(?:o\s+)?(?:livro\s+)?(?:funda[çc][õo]es,\s*(?:de\s+)?(?:yopanan\s+)?rebello|(?:yopanan\s+)?rebello)\s*[,;]\s*/i,
      fallbackQuestion: "Explique o mecanismo de recalque diferencial em termos didáticos.",
      coreInstructions: "Responda com análise técnica independente e verificações sugeridas. Uma fissura isolada não confirma a causa. Mencione a outra hipótese quando houver no cenário ou no histórico. As verificações de campo são sugestões do assistente. A interface já apresenta uma seção documental própria. Entregue somente a análise, com linguagem condicional e sem citação bibliográfica. Mantenha a causa em aberto quando faltarem medições; sem diagnóstico conclusivo, dimensionamento ou declaração normativa.",
      unsupported: /\b(?:rebello|fund 010|pagina (?:fisica )?(?:pdf )?62|o livro|na ficha|o autor|segundo a fonte|na pagina)\b/
    },
    dnit: {
      key: "dnit/conservacao-rodoviaria",
      id: "DNIT-710-001",
      document: "IPR-710",
      section: "2.4",
      pages: [32],
      edition: 2,
      year: 2005,
      sha256: "4efc15efd59f676f51b75c7b194b6c3d741fd972aa790af0001994764f2b3370",
      name: /\b(?:dnit|ipr 710|manual de conservacao rodoviaria)\b/,
      opening: /^(?:no|segundo o|conforme o|de acordo com o)\s+manual de conserva[çc][ãa]o rodovi[áa]ria(?:\s+do DNIT)?(?:\s*\(IPR[\s-]*710\))?[,\s]*(?:na se[çc][ãa]o aspectos gerais da conserva[çc][ãa]o rodovi[áa]ria[,\s]*)?/i,
      fallbackQuestion: "Compare o objetivo da conservação corretiva rotineira com o da preventiva periódica.",
      coreInstructions: "Compare as duas categorias pelo objetivo, usando a síntese recuperada e a conversa atual. A corretiva trata o defeito existente; a preventiva periódica também evita o agravamento. Evite estabelecer urgência, periodicidade ou técnica de campo sem os dados do caso. Entregue somente a análise em linguagem natural. A interface exibe a citação em bloco próprio. Não inclua nome de manual, número de publicação, seção ou página no texto da análise.",
      unsupported: /\b(?:dnit|ipr 710|manual de conservacao rodoviaria|na secao (?:2 4|3 1 1)|pagina (?:fisica )?(?:pdf )?\d+)\b/
    },
    tigre: {
      key: "tigre/pressao-ensaio-agua-fria",
      id: "VAL-001",
      document: "TIGRE-MT-2025-7ED",
      pages: [45, 95],
      edition: 7,
      year: 2025,
      sha256: "6027f95a3f490fcf6c9e86b28f5783b2ed1704842bf082827e47d8947f49650d",
      name: /\btigre\b/,
      opening: /^(?:o\s+)?manual t[ée]cnico tigre(?: de instala[çc][õo]es hidr[áa]ulicas prediais)?(?:,\s*7[ªa]\s*edi[çc][ãa]o de julho de 2025)?,?\s*/i,
      fallbackQuestion: "Compare a divergência verificada no critério de ensaio de água fria.",
      coreInstructions: "Explique a divergência entre adotar o menor e adotar o maior dos critérios e o que precisa ser conferido. Trate a fonte como orientação de fabricante; o parâmetro fica em aberto até consultar a norma vigente aplicável e o responsável técnico. Não forneça valores, limites, unidades de pressão, multiplicadores ou procedimento executivo. Não atribua a divergência a residências, comércio, indústria, material ou intenção do autor. A interface exibe a citação separadamente. Não inclua nome do manual, identificador ou página no texto da análise.",
      unsupported: /\b(?:tigre|val 001|pagina (?:fisica )?(?:pdf )?\d+|kpa|mpa|psi|bar|m c a|mca|kgf|residencia\w*|comercia\w*|industria\w*|a norma (?:manda|exige|determina))\b/
    }
  };

  function fold(text) {
    return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, " ").trim();
  }

  function direct(text) {
    if (unrelated.test(text)) return null;
    if (documents.dnit.name.test(text) && /\b(?:rotineira|preventiva periodica|categorias de conservacao|classificacao dos servicos de conservacao)\b/.test(text)) return "dnit";
    if (documents.tigre.name.test(text) && /\b(?:ensaio|estanqueidade)\b/.test(text) && /\b(?:pressao|agua fria)\b/.test(text)) return "tigre";
    if (!documents.dnit.name.test(text) && !documents.tigre.name.test(text) &&
        (/\bfund 010\b|\brecalques? diferencia(?:l|is)\b/.test(text) ||
         (/\brecalques?\b/.test(text) && /\b(?:rebello|fundac(?:ao|oes)|alicerces?|sapatas?)\b/.test(text)))) return "rebello";
    return null;
  }

  function isFollowUp(text) {
    return !unrelated.test(text) && ((continuation.test(text) && sameTopic.test(text)) || briefFollowUp.test(text));
  }

  function select(question, history) {
    const text = fold(question);
    if (!text || text.length > 1800) return null;
    const immediate = direct(text);
    if (immediate) return scopes[immediate];
    if (!isFollowUp(text) || !Array.isArray(history)) return null;
    const named = Object.values(documents).find(item => item.name.test(text));
    const recent = history.filter(turn => turn && turn.role === "user").slice(-3).reverse();
    for (const turn of recent) {
      const previous = fold(turn.content);
      const topic = direct(previous);
      if (topic) return !named || named === documents[topic] ? scopes[topic] : null;
      if (!isFollowUp(previous)) return null;
    }
    return null;
  }

  function cleanQuestion(question, document) {
    const text = String(question || "").trim().replace(document.opening, "").replace(citationRequest, "$1").trim();
    if (!text || /^fund\s*-\s*010[.?]?$/i.test(text)) return document.fallbackQuestion;
    return document.id === "VAL-001" ? text.replace(/^traz\b/i, "Os trechos comparados trazem") : text;
  }

  function cleanHistory(history, document) {
    return history.map(turn => {
      if (turn.role === "user") return { ...turn, content: cleanQuestion(turn.content, document) };
      const end = turn.content.lastIndexOf(scopeHeading);
      return end >= 0 ? { ...turn, content: turn.content.slice(0, end).trimEnd() } : turn;
    });
  }

  async function retrieve(authenticatedFetch, document) {
    const response = await authenticatedFetch(endpoint + document.key, {
      method: "GET", cache: "no-store", credentials: "omit", redirect: "error",
      signal: AbortSignal.timeout(28000)
    });
    if (!response.ok) {
      const error = new Error("referencia_tecnica_indisponivel");
      error.status = response.status;
      throw error;
    }
    const { ok, reference } = await response.json();
    const pages = reference?.pdfPages || [reference?.pdfPage];
    if (ok !== true || reference?.key !== document.key || reference.id !== document.id ||
        !Array.isArray(pages) || pages.length !== document.pages.length ||
        pages.some((page, index) => page !== document.pages[index]) ||
        reference.sourceSha256 !== document.sha256 || reference.edition !== document.edition ||
        reference.year !== document.year || reference.document !== document.document || reference.section !== document.section ||
        ![reference.author, reference.title, reference.type, reference.summary].every(
          field => typeof field === "string" && field.trim() && field.length <= 250 && !/[\r\n<>]/.test(field)
        )) throw new Error("referencia_tecnica_nao_confirmada");
    return reference;
  }

  function withReference(answer, reference, document) {
    const analysis = document.unsupported.test(fold(answer))
      ? "A análise gerada misturou as verificações com a fonte. A referência verificada sustenta a síntese abaixo."
      : answer;
    const pages = reference.pdfPages || [reference.pdfPage];
    const edition = reference.editionDate || reference.year;
    const code = [reference.document, reference.id, reference.section ? "seção " + reference.section : ""].filter(Boolean).join(" · ");
    const pagination = pages.length === 1 ? "Página PDF " + pages[0] : "Páginas PDF " + pages.join(" e ");
    return analysis + "\n\n" + scopeHeading + "\n" + reference.summary + "\n" + reference.author + ", " + reference.title +
      ", " + reference.edition + "ª edição (" + edition + ") · " + code + " · " + pagination + " · " + reference.type + ".";
  }

  const scopes = Object.fromEntries(Object.entries(documents).map(([topic, document]) => [topic, Object.freeze({
    matches: (question, history) => select(question, history) === scopes[topic],
    forAnalysis: question => cleanQuestion(question, document),
    forHistory: history => cleanHistory(history, document),
    retrieve: authenticatedFetch => retrieve(authenticatedFetch, document),
    forCore: reference => ["Síntese conferida pelo catálogo técnico do ELO.", reference.summary, document.coreInstructions].join("\n"),
    withReference: (answer, reference) => withReference(answer, reference, document),
    allowGeneralFallback: topic === "rebello"
  })]));

  root.EloTechnicalReferencesWeb = Object.freeze({ select });
  root.EloRebelloWeb = scopes.rebello;
})(window);
