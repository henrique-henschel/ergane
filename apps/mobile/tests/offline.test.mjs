import assert from 'node:assert/strict';
import test from 'node:test';
import { PRAZO_OFFLINE_MS, podeEnfileirarVenda, saldoProjetado, sessaoOfflineValida } from '../src/offline/logica.js';

test('libera sessão offline somente até sete dias da validação da conta', () => {
  const validadaEm = 1_000_000;
  const cache = { conta: { contaId: 'conta-a' }, validadaEm };
  assert.equal(sessaoOfflineValida(cache, validadaEm + PRAZO_OFFLINE_MS), true);
  assert.equal(sessaoOfflineValida(cache, validadaEm + PRAZO_OFFLINE_MS + 1), false);
  assert.equal(sessaoOfflineValida({ conta: { contaId: 'conta-a' }, validadaEm: NaN }), false);
});

test('só enfileira falha de transporte ou de servidor, nunca rejeição de regra/autorização', () => {
  assert.equal(podeEnfileirarVenda(new Error('Não foi possível conectar. Verifique sua internet.')), true);
  assert.equal(podeEnfileirarVenda(Object.assign(new Error('API indisponível'), { status: 503 })), true);
  assert.equal(podeEnfileirarVenda(Object.assign(new Error('Sem autorização'), { status: 403 })), false);
  assert.equal(podeEnfileirarVenda(Object.assign(new Error('Catálogo mudou'), { status: 409 })), false);
  assert.equal(podeEnfileirarVenda(new Error('Carrinho vazio')), false);
});

test('saldo projetado soma movimentos ao saldo sincronizado conhecido', () => {
  assert.equal(saldoProjetado(20, [{ delta: -2 }, { delta: 5 }]), 23);
  assert.equal(saldoProjetado(null, [{ delta: 5 }]), null);
});
