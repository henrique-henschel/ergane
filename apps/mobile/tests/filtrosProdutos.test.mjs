import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FILTROS_PRODUTOS_INICIAIS,
  filtrosProdutosAtivos,
  montarConsultaProdutos,
} from '../src/utils/filtrosProdutos.js';

function parametros(caminho) {
  const url = new URL(caminho, 'https://ergane.example');
  assert.equal(url.pathname, '/api/produtos');
  return Object.fromEntries(url.searchParams);
}

test('filtros iniciais enviam só a paginação', () => {
  assert.deepEqual(parametros(montarConsultaProdutos()), { pagina: '0', tamanho: '20' });
  assert.equal(filtrosProdutosAtivos(FILTROS_PRODUTOS_INICIAIS), false);
});

test('combina nome, categoria, situação e ordem (UC04)', () => {
  const filtros = { nome: '  pão de queijo ', categoria: 'cat-1', situacaoQuantidade: 'SEM_SALDO', ordem: 'za' };
  assert.deepEqual(parametros(montarConsultaProdutos(filtros, 2, 10)), {
    nome: 'pão de queijo',
    categoriaId: 'cat-1',
    situacaoQuantidade: 'SEM_SALDO',
    ordem: 'za',
    pagina: '2',
    tamanho: '10',
  });
  assert.equal(filtrosProdutosAtivos(filtros), true);
});

test('Sem categoria vira semCategoria=true, sem categoriaId', () => {
  const consulta = parametros(montarConsultaProdutos({ ...FILTROS_PRODUTOS_INICIAIS, categoria: 'sem' }));
  assert.equal(consulta.semCategoria, 'true');
  assert.equal(consulta.categoriaId, undefined);
});

test('busca com caracteres especiais é codificada', () => {
  const caminho = montarConsultaProdutos({ ...FILTROS_PRODUTOS_INICIAIS, nome: 'Desconto 10% & cia' });
  assert.equal(parametros(caminho).nome, 'Desconto 10% & cia');
});
