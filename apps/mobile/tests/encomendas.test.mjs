import assert from 'node:assert/strict';
import test from 'node:test';
import { listarEncomendas } from '../src/services/encomendas.js';

const pagina = (registros, numero, totalPaginas) => ({
  registros, pagina: numero, tamanho: 100, totalRegistros: registros.length, totalPaginas,
});

test('percorre todas as páginas da consulta paginada e devolve a lista na ordem da API', async () => {
  const chamadas = [];
  const respostas = [
    pagina([{ id: 'a' }, { id: 'b' }], 0, 2),
    pagina([{ id: 'c' }], 1, 2),
  ];
  const encomendas = await listarEncomendas(async (caminho) => {
    chamadas.push(caminho);
    return respostas[chamadas.length - 1];
  });

  assert.deepEqual(chamadas, [
    '/api/encomendas?tamanho=100&pagina=0',
    '/api/encomendas?tamanho=100&pagina=1',
  ]);
  assert.deepEqual(encomendas.map(({ id }) => id), ['a', 'b', 'c']);
});

test('sem encomendas devolve lista vazia com uma única chamada', async () => {
  let chamadas = 0;
  const encomendas = await listarEncomendas(async () => {
    chamadas += 1;
    return pagina([], 0, 0);
  });
  assert.equal(chamadas, 1);
  assert.deepEqual(encomendas, []);
});

test('recusa resposta fora do contrato paginado em vez de quebrar a tela', async () => {
  await assert.rejects(listarEncomendas(async () => [{ id: 'a' }]), /não chegaram completas/);
});

test('para de buscar páginas quando a tela cancela a consulta', async () => {
  const controle = new AbortController();
  let chamadas = 0;
  await listarEncomendas(async () => {
    chamadas += 1;
    controle.abort();
    return pagina([{ id: 'a' }], 0, 5);
  }, controle.signal);
  assert.equal(chamadas, 1);
});
