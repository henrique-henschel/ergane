import assert from 'node:assert/strict';
import test from 'node:test';
import { capturarLocalizacao, criarPermissaoLocalizacao } from '../src/services/localizacaoVenda.js';
import { criarRegistroVenda } from '../src/services/vendas.js';

const instante = '2026-01-10T12:30:00.000Z';
const posicao = { coords: { latitude: 10.123456, longitude: -20.654321, accuracy: 12.31 },
  timestamp: Date.parse(instante) };
const fontes = {
  temServico: async () => true,
  solicitarPermissao: async () => ({ granted: true }),
  obterPosicao: async () => posicao,
};

test('pede localização uma única vez, inclusive em chamadas simultâneas e após reinício', async () => {
  let jaPediu = false;
  let pedidos = 0;
  let resposta = { granted: false, canAskAgain: true, status: 'undetermined' };
  const adaptadores = {
    consultar: async () => resposta,
    solicitar: async () => { pedidos += 1; return resposta; },
    jaSolicitada: async () => jaPediu,
    registrarSolicitacao: async () => { jaPediu = true; },
  };
  const obter = criarPermissaoLocalizacao(adaptadores);
  await Promise.all([obter(), obter()]);
  const reiniciada = criarPermissaoLocalizacao(adaptadores);
  assert.equal((await reiniciada()).granted, false);
  resposta = { granted: true, canAskAgain: true, status: 'granted' };
  assert.equal((await reiniciada()).granted, true);
  assert.equal(pedidos, 1);
});

test('captura mediante permissão e minimiza os dados do dispositivo', async () => {
  assert.deepEqual(await capturarLocalizacao(fontes), {
    estado: 'obtida',
    localizacao: { latitude: 10.12346, longitude: -20.65432, precisaoMetros: 12.4, capturadaEm: instante },
  });
});

test('não acessa a posição sem permissão, serviço ou após cancelar', async () => {
  let leituras = 0;
  const obterPosicao = async () => { leituras += 1; return posicao; };
  assert.equal((await capturarLocalizacao({
    ...fontes, solicitarPermissao: async () => ({ granted: false }), obterPosicao,
  })).estado, 'recusada');
  assert.equal((await capturarLocalizacao({
    ...fontes, temServico: async () => false, obterPosicao,
  })).estado, 'indisponivel');
  assert.equal((await capturarLocalizacao({
    ...fontes, continua: () => false, obterPosicao,
  })).estado, 'cancelada');
  assert.equal(leituras, 0);
});

test('timeout, erro e leitura imprecisa não inventam coordenadas', async () => {
  assert.deepEqual(await capturarLocalizacao({ ...fontes, prazoMs: 5, obterPosicao: () => new Promise(() => {}) }),
    { estado: 'timeout' });
  assert.deepEqual(await capturarLocalizacao({ ...fontes, obterPosicao: async () => { throw new Error(); } }),
    { estado: 'indisponivel' });
  assert.deepEqual(await capturarLocalizacao({ ...fontes, obterPosicao: async () => ({
    ...posicao, coords: { ...posicao.coords, accuracy: 1200 },
  }) }), { estado: 'imprecisa' });
});

test('repete com a mesma localização congelada e não reaproveita posição em outra venda', async () => {
  const chamadas = [];
  const registro = criarRegistroVenda({
    novaChave: () => `chave-${chamadas.length}`,
    requisitar: async (_url, opcoes) => {
      chamadas.push(structuredClone(opcoes));
      if (chamadas.length === 1) throw new Error('Sem resposta');
      return { id: 'venda', totalRegistrado: 10, situacao: 'VALIDA', versao: 0 };
    },
  });
  const itens = [{ produtoId: 'produto', quantidade: 1, versaoProduto: 0 }];
  const { localizacao } = await capturarLocalizacao(fontes);
  await assert.rejects(registro.confirmar(itens, null, localizacao), /Sem resposta/);
  await registro.confirmar(itens, null);
  assert.deepEqual(chamadas[0], chamadas[1]);
  await registro.confirmar(itens, null);
  assert.equal(Object.hasOwn(chamadas[2].corpo, 'localizacao'), false);
});
