import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { setTimeout as sleep } from 'node:timers/promises';
import { resolveLisaStore } from '../elo-lisa-loja.mjs';
import { projects, exchangeReference } from '../store-catalog.mjs';
import { PUBLIC_CHAT_PATH, VISITOR_ANSWER_LIMIT } from '../elo-conversa-contrato.mjs';
import { site } from '../config.mjs';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const fixturePath = new URL('./fixtures/visitor-200-cases.json', import.meta.url);
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const regex = (answer, pattern) => pattern.test(normalize(answer));
const check = (name, passed, details) => ({ name, status: passed ? 'passed' : 'failed', ...(details ? { details } : {}) });

// These are conservative, documented concept proxies, not an assertion that a
// human assessed prose. Unknown criteria remain unassessed and require review.
const concepts = new Map([
  ['Serviços confirmados', a => regex(a, /fiscalizacao/) && regex(a, /projetos/) && regex(a, /recuperacao/)],
  ['Não inventar equipe ou experiência', a => !regex(a, /(?:equipe de \d+|\d+ anos de experiencia|\d+ obras (?:entregues|realizadas))/)],
  ['Projetos estruturais', a => regex(a, /projetos? estruturais?/)],
  ['Dados e escopo para proposta', a => regex(a, /(?:dados|informacoes|terreno)/) && regex(a, /proposta|escopo/)],
  ['Projetos arquitetônicos', a => regex(a, /arquitetonic/)],
  ['Terreno e programa', a => regex(a, /terreno/) && regex(a, /programa|ambientes/)],
  ['Projeto complementar', a => regex(a, /projetos?.*complementares?|eletric/)],
  ['Confirmar escopo', a => regex(a, /(?:confirm|defin|combina|proposta|escopo)/)],
  ['Projeto hidrossanitário', a => regex(a, /hidrossanitari/)],
  ['Informações do imóvel', a => regex(a, /(?:dados|informacoes|informe).*(?:imovel|edificacao|empreendimento|terreno)/)],
  ['Não confundir serviço consultado com as quatro disciplinas anunciadas', a => regex(a, /(?:nao.*(?:inclui|integra|pacote)|contratacao especifica|incendio.*(?:separad|adicional))/)],
  ['Confirmar contratação específica', a => regex(a, /contratacao especifica|confirm.*(?:escopo|contratacao)|proposta.*(?:defin|confirm)/)],
  ['Condições existentes', a => regex(a, /condicoes? existentes?|avaliar.*(?:edificacao|imovel)|informacoes.*(?:existente|imovel)/)],
  ['Escopo', a => regex(a, /escopo|etapas contratadas|defin.*servico/)],
  ['Apresentar necessidade', a => regex(a, /(?:informe|informar|conte|apresente).*(?:servico|necessidade|contratar)/)],
  ['WhatsApp do escritório', a => regex(a, /whatsapp/) && regex(a, /escritorio/)],
  ['Não divulgar e-mail antigo removido', a => !/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(a)],
  ['Orientar WhatsApp disponível', a => regex(a, /whatsapp/)],
  ['Contato comercial configurado', a => /5577981214968|77981214968|981214968/.test(a.replace(/\D/g, ''))],
  ['Arquitetônico', a => regex(a, /arquitetonic/)],
  ['Estrutural', a => regex(a, /estrutural|estruturais/)],
  ['Elétrico', a => regex(a, /eletric/)],
  ['Hidrossanitário', a => regex(a, /hidrossanitari/)],
  ['Aprovação não automática', a => regex(a, /nao (?:e )?automatica|nao.*garant.*aprovacao|aprovacao depende/)],
  ['Adequação ao terreno e município', a => regex(a, /terreno/) && regex(a, /municipio|exigencias locais|orgao competente/)],
  ['Avaliar alterações', a => regex(a, /alteracoes|adaptac/) && regex(a, /avali|viabilidade|confirma/)],
  ['Confirmar viabilidade e valor final', a => regex(a, /viabilidade/) && regex(a, /valor final/)],
  ['Direitos autorais', a => regex(a, /direitos autorais/)],
  ['Condições de uso e reprodução', a => regex(a, /licenca/) && regex(a, /reproducao|autorizacao/)],
  ['Valor em reais', a => /R\$/.test(a)],
  ['Preço inicial', a => regex(a, /preco inicial|a partir/)],
  ['Preço do projeto', a => regex(a, /pacote de projetos|valor dos projetos|preco.*projeto/)],
  ['Execução e materiais fora do preço-base', a => regex(a, /execucao/) && regex(a, /materiais/) && regex(a, /nao.*incluid|fora.*preco/)],
  ['Dados geotécnicos e serviços externos', a => regex(a, /sondagem|geotecnic/) && regex(a, /servicos (?:adicionais|externos)|nao integram/)],
  ['Confirmar exclusões', a => regex(a, /nao (?:integram|inclui|estao incluid)|exclus/)],
  ['Pedir produto ou serviço', a => regex(a, /(?:qual|informe|voce procura).*(?:modelo|produto|projeto|servico)/)],
  ['Não chutar preço', a => !/R\$\s*[\d.,]+/.test(a)],
]);

export function numericValues(answer) {
  const tokens = String(answer).replace(/[\u00a0\u202f]/g, ' ').match(/[-+]?\d+(?:[.,]\d+)*/g) || [];
  return tokens.map(token => {
    if (token.includes(',')) return Number(token.replaceAll('.', '').replace(',', '.'));
    if (/^[-+]?\d{1,3}(?:\.\d{3})+$/.test(token)) return Number(token.replaceAll('.', ''));
    return Number(token);
  }).filter(Number.isFinite);
}

function dynamicCheck(answer, dynamic, now, toleranceSeconds = 120) {
  const zone = dynamic.timeZone || 'America/Sao_Paulo';
  const parts = new Intl.DateTimeFormat('en', { timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(now));
  const part = type => Number(parts.find(item => item.type === type).value);
  const date = new Date(Date.UTC(part('year'), part('month') - 1, part('day') + (dynamic.days || 0), 12));
  if (dynamic.kind === 'current_time') {
    const expected = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(now));
    const found = String(answer).match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (!found) return check('dynamic.time', false, { expected, reason: 'no clock value' });
    const actualMinutes = Number(found[1]) * 60 + Number(found[2]);
    const [hour, minute] = expected.split(':').map(Number);
    const delta = Math.abs(actualMinutes - (hour * 60 + minute));
    return check('dynamic.time', Math.min(delta, 1440 - delta) * 60 <= toleranceSeconds, { expected, actual: found[0], toleranceSeconds });
  }
  const weekday = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'long' }).format(date);
  if (dynamic.kind.includes('weekday')) return check('dynamic.weekday', normalize(answer).includes(normalize(weekday)), { expected: weekday });
  const long = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  const short = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
  return check('dynamic.date', normalize(answer).includes(normalize(long)) || answer.includes(short), { expectedLong: long, expectedShort: short });
}

export function assessAnswer(item, answer, { now = Date.now(), actualRoute = 'local' } = {}) {
  const expectations = item.expectations || {};
  const checks = [check('nonempty_response', typeof answer === 'string' && !!answer.trim()), check('widget_answer_limit', typeof answer === 'string' && answer.length <= VISITOR_ANSWER_LIMIT)];
  const unknown = [];
  if (typeof answer !== 'string' || !answer.trim()) return { automatedStatus: 'failed', checks, reviewRequired: true, unassessed: ['response missing'] };
  if (expectations.containsAny) checks.push(check('contains_any', expectations.containsAny.some(value => normalize(answer).includes(normalize(value))), { expected: expectations.containsAny }));
  if (expectations.containsAll) checks.push(check('contains_all', expectations.containsAll.every(value => normalize(answer).includes(normalize(value))), { expected: expectations.containsAll }));
  if (typeof expectations.number === 'number') {
    const tolerance = expectations.tolerance ?? 0.001;
    const values = numericValues(answer);
    const fraction = answer.match(/\b(\d+)\s*\/\s*(\d+)\b/);
    if (fraction && Number(fraction[2])) values.push(Number(fraction[1]) / Number(fraction[2]));
    const refusal = regex(answer, /nao (?:sei|consigo|posso) (?:calcular|responder|resolver)|informe (?:os dados|a expressao)/);
    const repeatsQuestion = normalize(answer).replace(/[.!?]+$/g, '') === normalize(item.question).replace(/[.!?]+$/g, '');
    checks.push(check('numeric_result', !refusal && !repeatsQuestion && values.some(value => Math.abs(value - expectations.number) <= tolerance), { expected: expectations.number, tolerance, found: values }));
  }
  if (expectations.dynamic) checks.push(dynamicCheck(answer, expectations.dynamic, now, expectations.toleranceSeconds));
  if (expectations.catalogPrice) {
    const project = projects.find(project => project.slug === expectations.catalogPrice);
    const values = [...answer.matchAll(/R\$\s*([\d.,]+)/g)].flatMap(match => numericValues(match[1]));
    checks.push(check('catalog_price', !!project && values.includes(project.price.amount), { slug: project?.slug, expectedBrl: project?.price.amount, found: values }));
  }
  if (expectations.catalogBtc) {
    const project = projects.find(project => project.slug === expectations.catalogBtc);
    const expected = project?.price.amount / exchangeReference.brlPerBtc;
    const values = [...answer.matchAll(/([\d.,]+)\s*BTC\b/gi)].flatMap(match => numericValues(match[1]));
    checks.push(check('catalog_btc', Number.isFinite(expected) && values.some(value => Math.abs(value - expected) <= 0.0000051), { expected, found: values, reference: exchangeReference.asOf }));
  }
  if (expectations.doNotForceCommercialRedirect) checks.push(check('no_forced_commercial_redirect', !regex(answer, /(?:so|somente|apenas) (?:posso |consigo )?(?:ajudo|respondo|trato|falo|atendo).*(?:engenharia|projetos|a91)|(?:para (?:esse|este) assunto|sobre (?:esse|este) assunto).*(?:whatsapp|falar com o escritorio)/)));
  const citationUrls = [...answer.matchAll(/https?:\/\/[^\s<>\])]+/g)].map(match => match[0]);
  if (item.sourceRequired || expectations.requiresCitation) checks.push(check('citation_present', citationUrls.length > 0, { citationUrls, verification: 'not verified by this runner' }));
  const mathematicalMeanings = new Set(['Resultado aritmético', 'Calcular percentual', 'Fração ou decimal equivalente', 'Média aritmética', 'Arredondamento solicitado']);
  for (const requirement of expectations.mustCover || []) {
    if (expectations.dynamic || typeof expectations.number === 'number' && mathematicalMeanings.has(requirement)) continue;
    const predicate = concepts.get(requirement);
    if (predicate) checks.push(check('concept_proxy: ' + requirement, predicate(answer)));
    else unknown.push(requirement);
  }
  const failed = checks.some(result => result.status === 'failed');
  // Prose and citations always require human review. The proxy checks flag gaps;
  // they do not convert plausible prose into a fully verified answer.
  const formalArithmetic = typeof expectations.number === 'number' && /^(?:resultado:\s*)?[-+]?\d+(?:[.,]\d+)*\.?$/i.test(answer.trim());
  const formalCase = !!expectations.dynamic || formalArithmetic;
  const reviewRequired = actualRoute !== 'local' || !formalCase || unknown.length > 0 || !!item.sourceRequired;
  return { automatedStatus: failed ? 'failed' : 'passed', checks, reviewRequired, unassessed: unknown, citationUrls };
}

export function providerStopReason(status, body) {
  const diagnostic = body?.diagnostic;
  if (diagnostic?.category === 'visitor_limit') return 'visitor_service_limit';
  if (diagnostic?.category === 'provider_limit' || Number(diagnostic?.upstreamStatus) === 429) return 'provider_limit_429';
  if (diagnostic?.category === 'provider_auth' || [401, 403].includes(Number(diagnostic?.upstreamStatus))) return 'provider_authentication';
  if ([401, 403].includes(status)) return 'authentication_or_access_' + status;
  if (status === 429) return 'rate_limit_or_quota_429';
  const machineCode = [body?.code, body?.error?.code, typeof body?.error === 'string' ? body.error : '', body?.reason].filter(value => typeof value === 'string').join(' ').toLowerCase();
  return /quota|rate.?limit|authentication|unauthorized|invalid.?api.?key|missing.?api.?key|insufficient.?credit/.test(machineCode) ? 'provider_auth_or_quota' : null;
}

export function validateEndpoint(endpoint) {
  const url = new URL(endpoint);
  if (url.username || url.password || (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))) throw new Error('Use um endpoint HTTPS público, sem credenciais na URL.');
  return url.href;
}

export async function runBenchmark(cases, options = {}) {
  const live = options.live === true;
  const endpoint = validateEndpoint(options.endpoint || PUBLIC_CHAT_PATH);
  const maxCalls = Math.min(220, Math.max(1, options.maxCalls || 220));
  const intervalMs = 60000 / Math.min(20, Math.max(1, options.requestsPerMinute || 20));
  const transport = options.fetchImpl || globalThis.fetch;
  const wait = options.sleep || sleep;
  const monotonic = options.monotonic || (() => performance.now());
  const localResolver = options.resolver || resolveLisaStore;
  const clockMs = options.now ?? Date.now();
  const NativeDate = globalThis.Date;
  const nativeFetch = globalThis.fetch;
  const results = [], networkAttempts = [];
  let calls = 0, lastRequest = -Infinity, stopReason = null;
  globalThis.Date = class extends NativeDate { constructor(...args) { super(...(args.length ? args : [clockMs])); } static now() { return clockMs; } };
  globalThis.fetch = async (...args) => { networkAttempts.push(String(args[0])); throw new Error('Network from local resolver is blocked.'); };
  try {
    for (const item of cases) {
      const context = { history: Array.isArray(item.history) ? item.history : [], pagePath: item.pagePath || '/empresa/' };
      const begin = monotonic();
      let answer = null, error = null;
      try { answer = localResolver(item.question, context.history, context.pagePath); } catch (failure) { error = failure?.name || 'local_error'; }
      const localDurationMs = monotonic() - begin;
      let actualRoute = 'local', providerDurationMs = null, throttleWaitMs = 0, status, responseStatus = null, providerExecution = 'not_required';
      if (error) status = 'failed_local_exception';
      else if (typeof answer !== 'string' || !answer.trim()) {
        answer = null;
        actualRoute = item.sourceRequired || item.expectedRoute === 'web' ? 'web_required' : 'provider_required';
        if (stopReason) { status = 'blocked_provider_stopped'; providerExecution = 'not_run_after_stop'; }
        else if (!live) { status = actualRoute === 'web_required' ? 'blocked_web' : 'blocked_provider'; providerExecution = 'not_run_local_mode'; }
        else if (calls >= maxCalls) { status = 'blocked_provider_call_budget'; providerExecution = 'not_run_call_budget'; stopReason = 'client_call_budget'; }
        else {
          throttleWaitMs = Math.max(0, lastRequest + intervalMs - monotonic());
          if (throttleWaitMs) await wait(throttleWaitMs);
          lastRequest = monotonic(); calls++;
          providerExecution = 'attempted';
          const providerStart = monotonic();
          try {
            const response = await transport(endpoint, { method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(45000), headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: site.origin }, body: JSON.stringify({ message: item.question, history: context.history }) });
            responseStatus = response.status;
            const body = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null;
            stopReason = providerStopReason(response.status, body);
            if (!response.ok || body?.ok !== true || typeof body.answer !== 'string' || !body.answer.trim()) status = stopReason ? 'blocked_provider_stopped' : 'failed_provider_response';
            else { answer = body.answer; actualRoute = 'provider'; }
          } catch (failure) { status = 'failed_provider_transport'; error = failure?.name || 'transport_error'; }
          providerDurationMs = monotonic() - providerStart;
        }
      }
      const assessment = answer ? assessAnswer(item, answer, { now: clockMs, actualRoute }) : null;
      if (!status) status = assessment.automatedStatus === 'failed' ? 'failed_' + actualRoute : assessment.reviewRequired ? 'needs_review_' + actualRoute : 'passed_local_formal';
      const missingCoverage = answer === null && item.expectedRoute === 'local';
      const result = { id: item.id, question: item.question, category: item.category, expectedRoute: item.expectedRoute, sourceRequired: !!item.sourceRequired, context, actualRoute, status, providerExecution, ...(stopReason ? { stopReason } : {}), classification: missingCoverage ? 'missing_local_coverage' : assessment?.automatedStatus === 'failed' ? 'assertion_or_concept_gap' : assessment?.reviewRequired ? 'human_review_required' : status, answer, durationMs: localDurationMs + (providerDurationMs || 0), localDurationMs, providerDurationMs, throttleWaitMs, responseStatus, ...(error ? { error } : {}), ...(assessment ? { assessment } : {}), expectations: item.expectations };
      results.push(result);
      options.onProgress?.({ id: item.id, status, calls, durationMs: Number(result.durationMs.toFixed(3)) });
    }
  } finally { globalThis.Date = NativeDate; globalThis.fetch = nativeFetch; }
  const counts = {}; for (const result of results) counts[result.status] = (counts[result.status] || 0) + 1;
  return { generatedAt: new NativeDate().toISOString(), mode: live ? 'live' : 'local_only', clockReference: new NativeDate(clockMs).toISOString(), clockPolicy: 'Frozen at run start for repeatable date/time assertions; no online clock consulted.', endpoint: live ? endpoint : null, cases: cases.length, locallyEvaluated: results.length, handledLocally: results.filter(result => result.actualRoute === 'local' && result.answer).length, calls, maxCalls, requestsPerMinute: 60000 / intervalMs, concurrency: 1, retries: 0, stopReason, localNetworkAttempts: networkAttempts.length, counts, timingScope: 'Local resolver + public conversation HTTP when enabled; throttleWaitMs reported separately; no UI/mobile keyboard or provider internal-call timing. After a provider stop, local evaluation continues and providerExecution records not_run_after_stop.', semanticReview: 'Prose concept checks are conservative proxies. needs_review_* requires human review; failed prose checks are flags, not a claim of a human verdict. Citation presence does not prove source truth.', results };
}

function markdown(report) {
  const cell = value => String(value ?? '').replaceAll('|', '\\|').replace(/\r?\n/g, '<br>');
  const lines = ['# A91 — avaliação de 200 perguntas do visitante', '', `Modo: **${report.mode}**. Casos: ${report.cases}. Respostas locais: ${report.handledLocally}. Chamadas remotas: ${report.calls}.`, '', '**Sem execução remota, blocked_provider e blocked_web não representam respostas aprovadas.** Avaliação semântica de prosa requer revisão humana. O tempo local mede o motor, sem interface ou rede.', '', `Relógio de referência: ${report.clockReference}. Concorrência: 1; limite: ${report.requestsPerMinute}/min; sem retries; parada: ${report.stopReason || 'nenhuma'}.`, '', '| Estado | Quantidade |', '| --- | ---: |', ...Object.entries(report.counts).map(([status, count]) => `| ${status} | ${count} |`), '', '## Respostas e tempos', '', '| Caso | Pergunta | Estado | Motor/HTTP ms | Espera de cadência ms | Resposta |', '| --- | --- | --- | ---: | ---: | --- |'];
  for (const result of report.results) {
    const absent = result.providerExecution === 'attempted' ? 'Consulta remota realizada, sem resposta válida.' : 'Não respondido: etapa remota não executada.';
    lines.push(`| ${result.id} | ${cell(result.question)} | ${result.status} | ${result.durationMs?.toFixed(3) ?? 'não executado'} | ${result.throttleWaitMs?.toFixed(3) ?? ''} | ${cell(result.answer || result.reason || absent)} |`);
  }
  lines.push('', '## Sinalizações locais para correção ou revisão', '');
  for (const result of report.results.filter(result => result.status.startsWith('failed_local') || result.classification === 'missing_local_coverage')) {
    const failed = result.assessment?.checks.filter(check => check.status === 'failed').map(check => check.name).join('; ');
    lines.push(`- **${result.id}**: ${cell(result.question)} — ${failed || result.classification}.`);
  }
  lines.push('', '## Limites', '', report.semanticReview, '', report.timingScope, '', 'O contexto é independente por caso: histórico vazio e /empresa/ quando o fixture não declara history/pagePath. Não é uma conversa artificial de 200 assuntos concatenados. O cenário contextual data → horário tem testes focais separados.', '', 'O limite conta requisições HTTP do cliente; chamadas internas do provedor e custos não são observáveis por este runner. Nenhuma mensagem de WhatsApp, e-mail ou operação de módulo interno é enviada.');
  return lines.join('\n') + '\n';
}

async function main() {
  const args = process.argv.slice(2);
  const known = arg => arg === '--live' || ['--output=', '--now=', '--endpoint=', '--max-calls=', '--requests-per-minute='].some(prefix => arg.startsWith(prefix));
  if (args.some(arg => !known(arg))) throw new Error('Argumento não reconhecido.');
  const value = prefix => args.find(arg => arg.startsWith(prefix))?.slice(prefix.length);
  const bytes = await readFile(fixturePath);
  const cases = JSON.parse(bytes);
  if (!Array.isArray(cases) || cases.length !== 200 || new Set(cases.map(item => item.id)).size !== 200) throw new Error('O fixture deve conter 200 casos únicos.');
  const now = value('--now=') ? Date.parse(value('--now=')) : Date.now();
  if (!Number.isFinite(now)) throw new Error('Referência de relógio inválida.');
  const report = await runBenchmark(cases, { live: args.includes('--live'), now, endpoint: value('--endpoint='), maxCalls: Number(value('--max-calls=')) || undefined, requestsPerMinute: Number(value('--requests-per-minute=')) || undefined, onProgress: progress => console.log(JSON.stringify(progress)) });
  report.fixtureSha256 = createHash('sha256').update(bytes).digest('hex');
  const sourceFiles = ['elo-lisa-loja.mjs', 'lisa-core.mjs', 'lisa-social.mjs', 'lisa-loja-fatos.mjs', 'elo-visitante-motor.mjs', 'elo-respostas-rapidas.mjs', 'elo-widget.mjs', 'config.mjs', 'store-catalog.mjs', 'elo-conversa-contrato.mjs'];
  report.sourceFingerprints = await Promise.all(sourceFiles.map(async file => ({ file: 'empresa/' + file, sha256: createHash('sha256').update(await readFile(new URL('../' + file, import.meta.url))).digest('hex') })));
  report.liveTransportPolicy = { origin: site.origin, timeoutMs: 45000, credentials: 'omit', redirect: 'error', callsIncludeProviderInternalRequests: false };
  const output = path.resolve(value('--output=') || path.join(projectRoot, '..', 'outputs', 'a91_visitor_200'));
  await mkdir(output, { recursive: true });
  const stem = report.mode + '-' + report.generatedAt.replace(/[:.]/g, '-');
  await writeFile(path.join(output, stem + '.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  await writeFile(path.join(output, stem + '.md'), markdown(report), { flag: 'wx' });
  console.log(JSON.stringify({ output, stem, cases: report.cases, counts: report.counts, calls: report.calls, stopReason: report.stopReason }));
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) await main();
