import test from 'node:test';
import assert from 'node:assert/strict';
import { serviceInterests, normalizeServiceInterest, validateRequest, createRequestMessage } from '../lead-request.mjs';
import { createCommercialEvent, emitCommercialEvent, pageContext, COMMERCIAL_EVENT } from '../commercial-events.mjs';
import { whatsappUrl } from '../config.mjs';

const request = {
  name: 'Pessoa de Teste', city: 'Vitória da Conquista/BA', subject: 'fiscalizacao',
  propertyType: 'Edifício residencial', message: 'Avaliar a execução & os registros da obra.\nEtapa: estrutura.',
  deadline: '',
};

test('triagem WhatsApp valida os cinco campos necessários sem exigir contato redundante', () => {
  assert.deepEqual(validateRequest(request), {});
  assert.deepEqual(validateRequest({ ...request, deadline: 'Durante o próximo mês' }), {});
  assert.equal(Object.hasOwn(request, 'contact'), false);
});

test('validação acusa campos ausentes, cidade sem UF e serviços fora da lista', () => {
  assert.deepEqual(Object.keys(validateRequest({})), ['name', 'city', 'subject', 'propertyType', 'message']);
  assert.match(validateRequest({ ...request, city: 'Jequié' }).city, /cidade e a UF/);
  assert.ok(validateRequest({ ...request, subject: 'Serviço inventado' }).subject);
  assert.ok(validateRequest({ ...request, propertyType: ' ' }).propertyType);
  assert.ok(validateRequest({ ...request, message: '  ' }).message);
});

test('limites reduzem mensagem quebrada e mantêm prazo opcional', () => {
  assert.ok(validateRequest({ ...request, name: 'x'.repeat(121) }).name);
  assert.ok(validateRequest({ ...request, city: 'x'.repeat(121) + '/BA' }).city);
  assert.ok(validateRequest({ ...request, message: 'x'.repeat(3001) }).message);
  assert.ok(validateRequest({ ...request, deadline: 'x'.repeat(121) }).deadline);
  assert.deepEqual(validateRequest({ ...request, deadline: undefined }), {});
});

test('composição legível inclui contexto e necessidade, sem dados de retorno exigidos', () => {
  const message = createRequestMessage({ ...request, deadline: 'Sem data definida' }, 'Escritório de Teste');
  assert.match(message, /^Olá! Gostaria de avaliar um serviço da Escritório de Teste\./);
  assert.ok(message.includes('Cidade/UF: Vitória da Conquista/BA'));
  assert.ok(message.includes('Serviço de interesse: Fiscalização e acompanhamento de obras'));
  assert.ok(message.includes('Imóvel ou obra: Edifício residencial'));
  assert.ok(message.includes(request.message));
  assert.ok(message.includes('Prazo desejado: Sem data definida'));
  assert.doesNotMatch(message, /Contato:|CPF:|Endereço:/);
  assert.doesNotMatch(createRequestMessage(request), /Prazo desejado:/);
});

test('URL preserva acentos, quebras, símbolos e texto por codificação de parâmetro', () => {
  const message = createRequestMessage({ ...request, message: 'Infiltração + fissura & umidade? 50%\nVerificar área externa.' });
  const url = new URL(whatsappUrl(message));
  assert.equal(url.origin, 'https://wa.me');
  assert.equal(url.searchParams.get('text'), message);
  assert.equal([...url.searchParams.keys()].length, 1);
});

test('IDs estáveis aceitam contexto de serviços legados e rejeitam texto livre', () => {
  assert.equal(normalizeServiceInterest('estruturas'), 'recuperacao');
  assert.equal(normalizeServiceInterest('Perícias Judiciais'), 'laudos');
  for (const interest of serviceInterests) {
    assert.equal(normalizeServiceInterest(interest.id), interest.id);
    assert.equal(normalizeServiceInterest(interest.label), interest.id);
  }
  assert.equal(normalizeServiceInterest('Pessoa de Teste'), '');
});

test('eventos permitem somente evento, serviço e página, sem conteúdo pessoal', () => {
  const detail = createCommercialEvent('whatsapp_open', {
    service: 'laudos', page: '/empresa/laudos-tecnicos-e-pericias/?nome=Pessoa#mensagem',
    name: 'Pessoa de Teste', phone: '00000000000', message: 'Conteúdo privado',
  });
  assert.deepEqual(detail, { event: 'whatsapp_open', service: 'laudos', page: '/empresa/laudos-tecnicos-e-pericias/' });
  assert.equal(Object.isFrozen(detail), true);
  assert.equal(createCommercialEvent('sale_received', {}), null);
  assert.deepEqual(createCommercialEvent('form_open', { service: 'Nome privado', page: '/clientes/Pessoa/' }), {
    event: 'form_open', service: 'geral', page: 'outra',
  });
});

test('contexto da página descarta query/hash e reduz rotas não reconhecidas', () => {
  assert.equal(pageContext('/empresa/apresentacao/index.html?email=privado#x'), '/empresa/apresentacao/');
  assert.equal(pageContext('/projetos-prontos/casa-exemplo/'), '/projetos-prontos/modelo/');
  assert.equal(pageContext('/administracao/'), 'outra');
  assert.equal(pageContext('https://externo.example/?nome=privado'), 'outra');
});

test('interface local despacha um evento sem coletor externo', () => {
  const target = new EventTarget();
  const received = [];
  target.addEventListener(COMMERCIAL_EVENT, event => received.push(event.detail));
  assert.equal(emitCommercialEvent('service_select', { service: 'fiscalizacao', page: '/' }, target), true);
  assert.equal(emitCommercialEvent('evento_inexistente', { name: 'Pessoa de Teste' }, target), false);
  assert.deepEqual(received, [{ event: 'service_select', service: 'fiscalizacao', page: '/' }]);
});
