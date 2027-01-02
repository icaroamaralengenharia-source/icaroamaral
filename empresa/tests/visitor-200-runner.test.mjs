import test from 'node:test';
import assert from 'node:assert/strict';
import { assessAnswer, numericValues, providerStopReason, runBenchmark, validateEndpoint } from './run-visitor-200.mjs';

const item = (id, question, expectedRoute = 'provider', expectations = {}) => ({ id, question, expectedRoute, category: 'test', sourceRequired: expectedRoute === 'web', expectations: { mustCover: [], ...expectations } });

test('limite do serviço visitante interrompe chamadas sem contornar a proteção', () => {
  assert.equal(providerStopReason(503, { diagnostic: { category: 'visitor_limit' } }), 'visitor_service_limit');
});

test('números brasileiros e fração são avaliados numericamente', () => {
  assert.deepEqual(numericValues('R$ 2.490,00 e 0,00879 BTC'), [2490, 0.00879]);
  const sample = item('numeric', 'Quanto é 7 mais 5?', 'local', { number: 12, tolerance: 0.001, mustCover: ['Resultado aritmético'] });
  assert.equal(assessAnswer(sample, 'Resultado: 12.').automatedStatus, 'passed');
  assert.equal(assessAnswer(sample, 'Resultado: 13.').automatedStatus, 'failed');
  assert.equal(assessAnswer(sample, 'Quanto é 7 mais 5?').automatedStatus, 'failed');
  const fraction = item('fraction', 'Some três quartos e um oitavo.', 'local', { number: 0.875, mustCover: ['Fração ou decimal equivalente'] });
  assert.equal(assessAnswer(fraction, '7/8').automatedStatus, 'passed');
});

test('semântica de prosa exige revisão humana mesmo com proxies aprovados', () => {
  const sample = item('prose', 'O que a A91 faz?', 'local', { mustCover: ['Serviços confirmados'] });
  const result = assessAnswer(sample, 'Fiscalização, projetos e recuperação estrutural.');
  assert.equal(result.automatedStatus, 'passed');
  assert.equal(result.reviewRequired, true);
  const missing = assessAnswer(item('unknown', 'Pergunta', 'local', { mustCover: ['Critério sem proxy'] }), 'Resposta plausível.');
  assert.deepEqual(missing.unassessed, ['Critério sem proxy']);
  assert.equal(missing.reviewRequired, true);
});

test('ausência de respostas não é aprovação no modo local', async () => {
  const result = await runBenchmark([item('provider', 'Algo geral'), item('web', 'Algo atual', 'web')], { resolver: () => null, now: 0, fetchImpl: () => { throw new Error('must not run'); } });
  assert.deepEqual(result.counts, { blocked_provider: 1, blocked_web: 1 });
  assert.equal(result.calls, 0);
  assert.equal(result.handledLocally, 0);
});

test('referência de relógio e histórico explícito chegam ao motor sem misturar casos', async () => {
  const contexts = [];
  const cases = [item('a', 'Data'), { ...item('b', 'Seguimento'), history: [{ role: 'user', content: 'Data' }], pagePath: '/projetos-prontos/' }];
  const result = await runBenchmark(cases, { now: 1000, resolver: (question, history, pagePath) => { contexts.push({ history, pagePath, now: Date.now() }); return 'Resposta'; } });
  assert.deepEqual(contexts, [{ history: [], pagePath: '/empresa/', now: 1000 }, { history: cases[1].history, pagePath: '/projetos-prontos/', now: 1000 }]);
  assert.equal(result.mode, 'local_only');
});

test('modo live fake obedece cadência, concorrência única e nenhum retry', async () => {
  let time = 0, active = 0, maxActive = 0;
  const starts = [];
  const result = await runBenchmark([item('a', 'A'), item('b', 'B'), item('c', 'C')], {
    live: true, now: 0, resolver: () => null, monotonic: () => time, sleep: async delay => { time += delay; },
    fetchImpl: async (_url, options) => { assert.equal(options.headers.Origin, 'https://www.icaroamaral.com.br'); assert.equal(options.credentials, 'omit'); assert.equal(options.method, 'POST'); active++; maxActive = Math.max(maxActive, active); starts.push(time); active--; return new Response(JSON.stringify({ ok: true, answer: 'Resposta para revisão.' }), { headers: { 'content-type': 'application/json' } }); },
  });
  assert.deepEqual(starts, [0, 3000, 6000]);
  assert.equal(maxActive, 1);
  assert.equal(result.calls, 3);
  assert.equal(result.retries, 0);
  assert.equal(result.counts.needs_review_provider, 3);
});

test('429 interrompe só o provedor; as perguntas restantes ainda recebem avaliação local', async () => {
  let calls = 0;
  const cases = [item('a', 'A'), item('b', 'B'), item('c', 'local', 'local', { number: 12, mustCover: ['Resultado aritmético'] })];
  const result = await runBenchmark(cases, { live: true, resolver: question => question === 'local' ? 'Resultado: 12.' : null, fetchImpl: async () => { calls++; return new Response('{}', { status: 429, headers: { 'content-type': 'application/json' } }); } });
  assert.equal(calls, 1);
  assert.equal(result.stopReason, 'rate_limit_or_quota_429');
  assert.equal(result.results[1].status, 'blocked_provider_stopped');
  assert.equal(result.results[1].providerExecution, 'not_run_after_stop');
  assert.equal(result.results[1].providerDurationMs, null);
  assert.equal(result.locallyEvaluated, 3);
  assert.equal(result.results[2].status, 'passed_local_formal');
  assert.equal(result.handledLocally, 1);
});

test('limite cliente interrompe chamadas sem retry e autenticação/quota abre circuito', async () => {
  let calls = 0;
  const result = await runBenchmark([item('a', 'A'), item('b', 'B'), item('c', 'C')], { live: true, maxCalls: 1, resolver: () => null, fetchImpl: async () => { calls++; return new Response(JSON.stringify({ ok: true, answer: 'Resposta' }), { headers: { 'content-type': 'application/json' } }); } });
  assert.equal(calls, 1);
  assert.equal(result.stopReason, 'client_call_budget');
  assert.equal(result.results[1].status, 'blocked_provider_call_budget');
  assert.equal(result.results[2].providerExecution, 'not_run_after_stop');
  assert.equal(providerStopReason(401, {}), 'authentication_or_access_401');
  assert.equal(providerStopReason(200, { error: { code: 'insufficient_quota' } }), 'provider_auth_or_quota');
  assert.equal(providerStopReason(503, { diagnostic: { category: 'provider_limit', upstreamStatus: 429 } }), 'provider_limit_429');
});

test('endpoint não admite credenciais nem HTTP remoto', () => {
  assert.throws(() => validateEndpoint('https://user:password@example.com/chat'));
  assert.throws(() => validateEndpoint('http://example.com/chat'));
  assert.equal(validateEndpoint('http://127.0.0.1/chat'), 'http://127.0.0.1/chat');
});
