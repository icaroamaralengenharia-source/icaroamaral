import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveVisitorUtility } from '../elo-visitante-motor.mjs';

test('percentual genérico com números brasileiros e ponto de milhar',()=>{
 assert.equal(resolveVisitorUtility('Qual é 13 por cento de 850?'),'13% de 850 = 110,5.');
 assert.equal(resolveVisitorUtility('Calcule 12,5% de 1.200,00.'),'12,5% de 1.200 = 150.');
 assert.equal(resolveVisitorUtility('por favor, 10% de 2.500'),'10% de 2.500 = 250.');
});
test('conversão mantém dimensões de comprimento, área, volume, massa e tempo',()=>{
 assert.equal(resolveVisitorUtility('Converta 2,7 metros em centímetros.'),'2,7 m = 270 cm.');
 assert.equal(resolveVisitorUtility('Converta 2 m² para cm².'),'2 m² = 20.000 cm².');
 assert.equal(resolveVisitorUtility('1 litro em centímetros cúbicos'),'1 L = 1.000 cm³.');
 assert.equal(resolveVisitorUtility('2500 gramas para quilos'),'2.500 g = 2,5 kg.');
 assert.equal(resolveVisitorUtility('2 horas em minutos'),'2 h = 120 min.');
 assert.equal(resolveVisitorUtility('1 mm³ em m³'),'1 mm³ = 0,000000001 m³.');
});
test('dimensões incompatíveis nunca recebem um fator inventado',()=>{
 assert.equal(resolveVisitorUtility('Converta 2 m² para mm.'),'Não há conversão direta entre área e comprimento.');
 assert.equal(resolveVisitorUtility('1 kg em litros'),'Não há conversão direta entre massa e volume.');
 assert.equal(resolveVisitorUtility('2 metros em litros'),'Não há conversão direta entre comprimento e volume.');
});
test('média exige lista explícita e preserva vírgulas decimais',()=>{
 assert.equal(resolveVisitorUtility('Qual é a média dos números 8, 6 e 10?'),'A média é 8.');
 assert.equal(resolveVisitorUtility('Calcule a média de 2,5; 3,5.'),'A média é 3.');
 assert.equal(resolveVisitorUtility('Qual a média de 1.000,50 e 2.000,50?'),'A média é 1.500,5.');
 assert.equal(resolveVisitorUtility('Calcule a média de 8,6,10.'),null);
});
test('duração de horas e minutos usa quantidade, não horário ou agenda',()=>{
 assert.equal(resolveVisitorUtility('Duas horas e 35 minutos correspondem a quantos minutos?'),'2 h e 35 min = 155 minutos.');
 assert.equal(resolveVisitorUtility('Converta 1 h e 75 min para minutos.'),'1 h e 75 min = 135 minutos.');
 assert.equal(resolveVisitorUtility('Converta 1,5 horas e 30 minutos para minutos.'),'1,5 h e 30 min = 120 minutos.');
 assert.equal(resolveVisitorUtility('Vocês atendem às duas horas e 35 minutos?'),null);
});
test('pedidos compostos, financeiros, técnicos e código ficam fora da gramática',()=>{
 for(const text of ['Calcule 13% de 850 e dimensione uma viga.','Calcule a taxa de um financiamento de 12,5% de R$ 1.200.','2 metros de concreto em litros','Converta 1 mês em dias.','Converta 2 kg em kN.','eval(1+1)','Calcule a média dos meus clientes.','Converta 0.125 m em cm.','Converta -2 horas e 30 minutos para minutos.'])assert.equal(resolveVisitorUtility(text),null,text);
});
test('utilitários são locais e sem rede',()=>{
 const previous=globalThis.fetch;let calls=0;globalThis.fetch=()=>{calls++;throw new Error('network blocked');};
 try{assert.equal(resolveVisitorUtility('50% de 80'),'50% de 80 = 40.');assert.equal(calls,0);}finally{globalThis.fetch=previous;}
});
