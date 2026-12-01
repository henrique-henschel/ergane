import assert from 'node:assert/strict';
import test from 'node:test';
import { calcularTroco, calcularTrocoCentavos, textoOuNumeroParaCentavos } from '../src/utils/troco.js';

test('CA1: devido R$ 9,00 e entregue R$ 10,00 calcula troco de R$ 1,00', () => {
  const resultado = calcularTroco('9,00', '10,00');

  assert.equal(resultado.status, 'troco');
  assert.equal(resultado.diferencaCentavos, 100);
  assert.equal(resultado.valorCentavos, 100);
  assert.match(resultado.mensagem, /1,00/);
});

test('CA2: devido R$ 9,00 e entregue R$ 8,00 indica insuficiência de R$ 1,00 sem troco negativo válido', () => {
  const resultado = calcularTroco('9,00', '8,00');

  assert.equal(resultado.status, 'insuficiente');
  assert.equal(resultado.diferencaCentavos, -100);
  assert.equal(resultado.valorCentavos, 100);
  assert.match(resultado.mensagem, /Falta.*1,00/);
});

test('igualdade: devido R$ 9,00 e entregue R$ 9,00 retorna valor exato', () => {
  const resultado = calcularTroco(9, 9);

  assert.equal(resultado.status, 'exato');
  assert.equal(resultado.diferencaCentavos, 0);
  assert.equal(resultado.valorCentavos, 0);
});

test('precisão em centavos: devido R$ 12,35 e entregue R$ 20,00 calcula troco exato de R$ 7,65', () => {
  const resultado = calcularTroco('12,35', '20,00');

  assert.equal(resultado.status, 'troco');
  assert.equal(resultado.valorCentavos, 765);
});

test('alteração do total recalculando corretamente com calcularTrocoCentavos', () => {
  const primeiro = calcularTrocoCentavos(1000, 2000);
  assert.equal(primeiro.status, 'troco');
  assert.equal(primeiro.valorCentavos, 1000);

  const atualizado = calcularTrocoCentavos(2500, 2000);
  assert.equal(atualizado.status, 'insuficiente');
  assert.equal(atualizado.valorCentavos, 500);
});

test('rejeita valores inválidos, vazios ou negativos', () => {
  assert.equal(calcularTroco('', '10,00').status, 'invalido');
  assert.equal(calcularTroco('10,00', '').status, 'invalido');
  assert.equal(calcularTroco(-5, 10).status, 'invalido');
  assert.equal(calcularTroco('10,005', '20,00').status, 'invalido');
  assert.equal(textoOuNumeroParaCentavos('abc'), null);
});
