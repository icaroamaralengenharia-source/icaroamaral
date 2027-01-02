import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveLisaStore } from '../elo-lisa-loja.mjs';
import { packageDisciplines } from '../store-catalog.mjs';

function excludesAutomaticFire(answer) {
  assert.equal(typeof answer, 'string');
  for (const discipline of packageDisciplines) assert.ok(answer.toLocaleLowerCase('pt-BR').includes(discipline.title.toLocaleLowerCase('pt-BR')));
  assert.match(answer, /incêndio/);
  assert.match(answer, /não está incluído automaticamente/);
  assert.match(answer, /proposta|contratação específica/);
}

test('caso 017 distingue oferta de incêndio das disciplinas incluídas no pacote', () => {
  excludesAutomaticFire(resolveLisaStore('Projeto de combate a incêndio está incluído em todo pacote da loja?'));
});

test('incêndio pode ser consultado como serviço sem afirmar inclusão universal', () => {
  const answer = resolveLisaStore('Vocês fazem projeto de combate a incêndio?');
  assert.match(answer, /Sim\./);
  assert.match(answer, /combate a incêndio/);
  assert.match(answer, /proposta|contratação/);
  assert.doesNotMatch(answer, /incluído em todo|sempre incluído/);
});

test('caso 013 explica projeto estrutural e pergunta a modalidade de contratação', () => {
  const answer = resolveLisaStore('Vocês fazem projetos estruturais?');
  assert.match(answer, /projetos estruturais/);
  assert.match(answer, /dados do solo|fundações/);
  assert.match(answer, /cidade, o tipo de imóvel/);
  assert.doesNotMatch(answer, /4 disciplinas|pacote padrão/);
});

test('caso 015 identifica elétrica no pacote sem incluir incêndio por associação', () => {
  const answer = resolveLisaStore('O projeto elétrico pode fazer parte da contratação?');
  assert.match(answer, /projetos elétricos/);
  assert.match(answer, /inclusão na sua contratação depende do escopo/);
  assert.match(answer, /proposta/);
  assert.doesNotMatch(answer, /incêndio/);
});

test('caso 016 dá escopo hidrossanitário pertinente e próximo passo', () => {
  const answer = resolveLisaStore('Vocês trabalham com projeto hidrossanitário?');
  assert.match(answer, /Água, esgoto e águas pluviais/);
  assert.match(answer, /cidade, o tipo de imóvel/);
  assert.doesNotMatch(answer, /incêndio/);
});

test('caso 019 responde reformas e retrofit sem despejar a descrição de todos os serviços', () => {
  const answer = resolveLisaStore('Vocês atendem reformas e retrofit?');
  assert.match(answer, /Sim\./);
  assert.match(answer, /reformas e retrofit/);
  assert.match(answer, /cidade, o tipo de imóvel/);
  assert.match(answer, /condições existentes no imóvel/);
  assert.match(answer, /escopo das intervenções será definido na proposta/);
  assert.doesNotMatch(answer, /habite-se|combate a incêndio/);
});

test('nome do modelo não transforma incêndio em item incluído', () => {
  excludesAutomaticFire(resolveLisaStore('O pacote da Casa Compacta inclui combate a incêndio?'));
});

test('pergunta sobre elétrica e incêndio distingue a disciplina incluída da oferta separada', () => {
  excludesAutomaticFire(resolveLisaStore('O pacote inclui elétrico e combate a incêndio?'));
});

test('seguimento após pergunta de pacote conserva o escopo correto', () => {
  const question = 'O projeto elétrico faz parte do pacote?';
  const answer = resolveLisaStore(question);
  excludesAutomaticFire(resolveLisaStore('E incêndio?', [{ role: 'user', content: question }, { role: 'assistant', content: answer }]));
});

test('seguimento de modelo selecionado não presume serviço adicional', () => {
  excludesAutomaticFire(resolveLisaStore('E incêndio?', [{ role: 'user', content: 'Quero a Casa Compacta.' }, { role: 'assistant', content: 'É um modelo do catálogo.' }]));
});

test('seguimento de oferta elétrica reconhece hidrossanitário sem misturar incêndio', () => {
  const answer = resolveLisaStore('E hidrossanitário?', [{ role: 'user', content: 'Vocês fazem elétrico?' }, { role: 'assistant', content: 'A A91 anuncia projetos elétricos.' }]);
  assert.match(answer, /projetos hidrossanitários/);
  assert.doesNotMatch(answer, /incêndio/);
});

test('reforma não se torna inclusão automática em todo pacote do catálogo', () => {
  const answer = resolveLisaStore('O pacote inclui reformas e retrofit?');
  assert.match(answer, /reformas e retrofit/);
  assert.match(answer, /não está incluído automaticamente/);
});

test('pedido de preço de disciplina isolada conserva o limite publicado', () => {
  const answer = resolveLisaStore('Qual o preço só do elétrico da Casa Compacta?');
  assert.match(answer, /Não há preço de disciplina isolada publicado/);
});

test('serviço não confirmado continua fora do atalho local', () => {
  assert.equal(resolveLisaStore('Vocês fazem projeto de gás?'), null);
});

test('negação e pedido técnico específico não recebem confirmação genérica de serviço', () => {
  assert.equal(resolveLisaStore('Não quero projeto elétrico, só estrutural.'), null);
  assert.equal(resolveLisaStore('Calcule o diâmetro do circuito no projeto elétrico.'), null);
});

test('seguimento ambíguo sem assunto anterior não atribui o contexto do catálogo', () => {
  assert.equal(resolveLisaStore('E incêndio?'), null);
});

test('troca de assunto vale também dentro de uma página de modelo', () => {
  const history = [{ role: 'user', content: 'O que é um email?' }, { role: 'assistant', content: 'É uma forma de comunicação eletrônica.' }];
  assert.equal(resolveLisaStore('E incêndio?', history, '/projetos-prontos/casa-compacta/'), null);
});

test('consulta arquitetônica do escritório não impõe pacote completo da loja', () => {
  const question = 'Posso conversar sobre um projeto arquitetônico?';
  for (const pathname of ['/', '/empresa/']) {
    const answer = resolveLisaStore(question, [], pathname);
    assert.match(answer, /projetos arquitetônicos/);
    assert.match(answer, /proposta|contratação/);
    assert.doesNotMatch(answer, /4 disciplinas|pacote padrão|reúne arquitetônico, estrutural/);
  }
});

test('consulta de duas disciplinas para imóvel próprio não vira compra de quatro', () => {
  const answer = resolveLisaStore('Posso conversar sobre projetos arquitetônicos e hidrossanitários?');
  assert.match(answer, /arquitetônicos/);
  assert.match(answer, /hidrossanitários/);
  assert.match(answer, /proposta/);
  assert.doesNotMatch(answer, /4 disciplinas|pacote padrão/);
});

test('arquitetônico do modelo selecionado continua pertencendo ao pacote publicado', () => {
  const answer = resolveLisaStore('O pacote da Casa Compacta inclui arquitetônico?');
  assert.match(answer, /4 disciplinas/);
  for (const discipline of packageDisciplines) assert.ok(answer.includes(discipline.title.toLocaleLowerCase('pt-BR')));
});

test('praças e prefeituras usam a FAQ publicada sem inventar habilitação', () => {
  for (const question of ['Vocês têm projetos para praças e prefeituras?', 'Os modelos de praça podem interessar a prefeituras?']) {
    const answer = resolveLisaStore(question);
    assert.match(answer, /catálogo|paisagismo|espaços públicos/);
    assert.match(answer, /procedimento|contratação/);
    assert.doesNotMatch(answer, /habilitada em qualquer|aprovação garantida/);
  }
});
