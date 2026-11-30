import assert from 'node:assert/strict';
import test from 'node:test';
import { criarEntregaNotificacoes } from '../src/notificacoes/entrega.js';

function cenario(alteracoes = {}) {
  const chamadas = [];
  const entrega = criarEntregaNotificacoes({
    disponivel: true,
    prepararCanal: async ({ id }) => { chamadas.push(id); return true; },
    consultarPermissao: async () => ({ granted: false, canAskAgain: true }),
    solicitarPermissao: async () => { chamadas.push('pedir'); return { granted: true }; },
    agendar: async (aviso) => { chamadas.push(aviso); },
    ...alteracoes,
  });
  return { entrega, chamadas };
}

test('um aviso solicitado cria o canal antes da permissão e publica texto genérico', async () => {
  const { entrega, chamadas } = cenario();
  assert.equal(await entrega.publicarAviso('aviso-1'), 'publicada');
  assert.deepEqual(chamadas.slice(0, 2), ['avisos', 'pedir']);
  assert.deepEqual(chamadas[2], {
    identifier: 'aviso:aviso-1',
    content: { title: 'Aviso da Ergane', body: 'Abra a Ergane para consultar a justificativa.', sound: false },
    trigger: { channelId: 'avisos' },
  });
});

test('a confirmação offline não pede permissão e exige venda e operação confirmadas', async () => {
  const { entrega, chamadas } = cenario();
  assert.equal(await entrega.notificarVendaOfflineSincronizada({ operacaoId: 'op-1' }), 'invalida');
  assert.equal(await entrega.notificarVendaOfflineSincronizada({ operacaoId: 'op-1', vendaId: 'v-1' }), 'bloqueada');
  assert.deepEqual(chamadas, ['sincronizacao-vendas']);
});

test('a simulação de desenvolvedor usa canal próprio e permite o banner nativo', async () => {
  const { entrega, chamadas } = cenario();
  assert.equal(await entrega.publicarTeste('teste-1'), 'publicada');
  assert.deepEqual(chamadas.slice(0, 2), ['teste-desenvolvedor', 'pedir']);
  assert.equal(chamadas[2].trigger.channelId, 'teste-desenvolvedor');
  assert.equal(chamadas[2].content.sound, 'default');
  assert.equal(chamadas[2].content.data.testeDesenvolvedor, true);
});

test('consolida tentativas simultâneas e usa canal próprio para a venda sincronizada', async () => {
  const { entrega, chamadas } = cenario({ consultarPermissao: async () => ({ granted: true }) });
  const confirmacao = { operacaoId: 'op-1', vendaId: 'v-1' };
  assert.deepEqual(await Promise.all([
    entrega.notificarVendaOfflineSincronizada(confirmacao), entrega.notificarVendaOfflineSincronizada(confirmacao),
  ]), ['publicada', 'publicada']);
  assert.equal(chamadas.length, 2);
  assert.equal(chamadas[1].content.title, 'Venda sincronizada');
  assert.equal(chamadas[1].identifier, 'vendaOfflineSincronizada:op-1');
  assert.equal(chamadas[1].trigger.channelId, 'sincronizacao-vendas');
});

test('falha de entrega não rejeita chamadas simultâneas nem bloqueia a operação de origem', async () => {
  const { entrega } = cenario({ agendar: async () => { throw new Error(); } });
  assert.deepEqual(await Promise.all([entrega.publicarAviso('aviso-1'), entrega.publicarAviso('aviso-1')]),
    ['falhou', 'falhou']);
});
