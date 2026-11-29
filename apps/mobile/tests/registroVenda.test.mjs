import assert from 'node:assert/strict';
import test from 'node:test';
import { criarRegistroVenda } from '../src/services/vendas.js';

const produto = { produtoId: 'produto-1', quantidade: 2, versaoProduto: 3 };
const vendaConfirmada = {
  id: 'venda-confirmada-na-api',
  totalRegistrado: '9.00',
  situacao: 'VALIDA',
  versao: 0,
};

test('falha de rede mantém a mesma chave e o mesmo conteúdo até receber o resultado da API', async () => {
  const chamadas = [];
  const carrinho = [{ ...produto }];
  let dia = 25;
  let chavesGeradas = 0;
  const registro = criarRegistroVenda({
    novaChave: () => `chave-${++chavesGeradas}`,
    agora: () => new Date(2026, 10, dia, 23, 59),
    requisitar: async (caminho, opcoes) => {
      chamadas.push({ caminho, opcoes: structuredClone(opcoes) });
      if (chamadas.length === 1) throw new Error('Resposta perdida');
      return vendaConfirmada;
    },
  });

  await assert.rejects(registro.confirmar(carrinho, 'PIX'), /Resposta perdida/);
  assert.deepEqual(carrinho, [produto]);
  assert.equal(registro.temTentativaPendente(), true);

  dia = 26;
  carrinho[0].quantidade = 3;
  const confirmacao = await registro.confirmar(carrinho, 'DINHEIRO');

  assert.deepEqual(confirmacao, vendaConfirmada);
  assert.equal(registro.temTentativaPendente(), false);
  assert.equal(chavesGeradas, 1);
  assert.equal(chamadas.length, 2);
  assert.deepEqual(chamadas[0], {
    caminho: '/api/vendas',
    opcoes: {
      metodo: 'POST',
      corpo: {
        ocorrencia: { data: '2026-11-25' },
        itens: [produto],
        formaPagamentoInformada: 'PIX',
      },
      cabecalhos: { 'Idempotency-Key': 'chave-1' },
    },
  });
  assert.deepEqual(chamadas[1], chamadas[0]);
});

test('duplo toque não envia de novo e a confirmação depende da resposta do servidor', async () => {
  let responder;
  const resposta = new Promise((resolve) => { responder = resolve; });
  let envios = 0;
  const registro = criarRegistroVenda({
    novaChave: () => 'chave-1',
    requisitar: () => {
      envios += 1;
      return resposta;
    },
  });

  const primeiroToque = registro.confirmar([produto]);
  assert.equal(await registro.confirmar([produto]), null);
  assert.equal(envios, 1);
  assert.equal(registro.temTentativaPendente(), true);

  responder(vendaConfirmada);
  assert.deepEqual(await primeiroToque, vendaConfirmada);
  assert.equal(registro.temTentativaPendente(), false);
});

test('resposta incompleta mantém a tentativa pendente e não confirma a venda', async () => {
  const registro = criarRegistroVenda({
    novaChave: () => 'chave-1',
    requisitar: async () => ({ id: 'venda-confirmada-na-api' }),
  });

  await assert.rejects(registro.confirmar([produto]), /confirmação da venda não chegou completa/);
  assert.equal(registro.temTentativaPendente(), true);
});

test('catálogo alterado exige nova confirmação, com outra chave e a versão revisada', async () => {
  const chamadas = [];
  let chavesGeradas = 0;
  const registro = criarRegistroVenda({
    novaChave: () => `chave-${++chavesGeradas}`,
    requisitar: async (_caminho, opcoes) => {
      chamadas.push(opcoes);
      if (chamadas.length === 1) {
        throw Object.assign(new Error('Confira o novo preço'), {
          status: 409,
          codigo: 'CATALOGO_ALTERADO',
        });
      }
      return { ...vendaConfirmada, totalRegistrado: 10 };
    },
  });

  await assert.rejects(registro.confirmar([produto]), { codigo: 'CATALOGO_ALTERADO' });
  assert.equal(registro.temTentativaPendente(), false);
  assert.equal(chamadas.length, 1);

  const resultado = await registro.confirmar([{ ...produto, versaoProduto: 4 }]);
  assert.equal(resultado.totalRegistrado, 10);
  assert.equal(chamadas[0].cabecalhos['Idempotency-Key'], 'chave-1');
  assert.equal(chamadas[1].cabecalhos['Idempotency-Key'], 'chave-2');
  assert.equal(chamadas[1].corpo.itens[0].versaoProduto, 4);
});
