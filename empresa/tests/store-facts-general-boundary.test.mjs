import test from 'node:test';
import assert from 'node:assert/strict';
import { getQuickReply } from '../elo-respostas-rapidas.mjs';
import { resolveStoreFacts } from '../lisa-loja-fatos.mjs';
import { resolveLisaStore } from '../elo-lisa-loja.mjs';

const generalQuestions = [
  'O que são disciplinas?',
  'O que é um email?',
  'O que é WhatsApp?',
  'O que são direitos autorais?',
  'Posso usar minhas imagens na internet?',
  'Posso usar meu projeto em dois terrenos?',
  'Como alterar minha planta?',
  'Qual é o custo de construção de uma casa?',
  'Qual é o valor final de um terreno?',
  'Como é uma praça?',
  'Como funciona uma licença de uso?',
  'Explique o conceito de projeto.',
  'O que é um pacote?',
  'Qual é o preço do meu terreno?',
];

for (const question of generalQuestions) {
  test('pergunta geral não recebe condição comercial: ' + question, () => {
    assert.equal(getQuickReply(question), null);
    assert.equal(resolveStoreFacts(question), null);
    assert.equal(resolveLisaStore(question), null);
  });
}

const storeQuestions = [
  'O que inclui o pacote completo?',
  'Quais são as quatro disciplinas do pacote completo?',
  'Qual é o WhatsApp do escritório?',
  'Qual é o e-mail da A91?',
  'Posso usar as imagens do catálogo na internet?',
  'Posso usar o projeto Casa Compacta em dois terrenos?',
  'O preço do pacote inclui construção?',
  'Qual é o valor final do pacote?',
  'Como é o projeto de praça da loja?',
  'Posso alterar a planta do modelo Casa Compacta?',
  'Quais são os direitos autorais dos projetos da A91?',
  'Quanto custa a Casa Compacta?',
];

for (const question of storeQuestions) {
  test('referência comercial continua local: ' + question, () => {
    assert.ok(resolveStoreFacts(question), question);
    assert.ok(resolveLisaStore(question), question);
  });
}

const history = [
  { role: 'user', content: 'Quero a Casa Compacta.' },
  { role: 'assistant', content: 'Casa Compacta é um modelo do catálogo da A91.' },
];

test('preço em seguimento mantém o último modelo identificado', () => {
  assert.match(resolveLisaStore('Qual o preço?', history), /2\.490/);
});

test('par social completo não apaga o contexto do modelo', () => {
  const previous = [...history, { role: 'user', content: 'obrigado' }, { role: 'assistant', content: 'Por nada!' }];
  assert.match(resolveLisaStore('Quanto custa?', previous), /2\.490/);
});

test('licença do projeto selecionado continua local mesmo com possessivo', () => {
  assert.match(resolveLisaStore('Posso usar meu projeto em dois terrenos?', history), /implanta|licen|autoriza/i);
});

test('página de produto mantém consultas contextuais ao preço e à licença', () => {
  const pathname = '/projetos-prontos/residencia-jardim/';
  assert.match(resolveLisaStore('Qual o preço?', [], pathname), /4\.990/);
  assert.match(resolveLisaStore('Posso usar meu projeto em dois terrenos?', [], pathname), /implanta|licen|autoriza/i);
});

test('contexto de produto não muda uma definição geral em pedido de contato', () => {
  for (const question of ['O que é email?', 'O que são disciplinas?']) {
    assert.equal(resolveLisaStore(question, history, '/projetos-prontos/casa-compacta/'), null);
  }
});

test('mudança real de assunto impede impor licença ao projeto próprio do usuário', () => {
  const previous = [...history, { role: 'user', content: 'O que é um email?' }, { role: 'assistant', content: 'É uma forma de comunicação eletrônica.' }];
  assert.equal(resolveLisaStore('Posso usar meu projeto em dois terrenos?', previous), null);
});
