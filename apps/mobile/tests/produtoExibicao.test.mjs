import assert from 'node:assert/strict';
import test from 'node:test';
import {
  NAO_INFORMADO,
  estadoEstoque,
  formatarSaldo,
  paraFormularioProduto,
  paraProdutoDasTelas,
  textoOuNaoInformado,
} from '../src/utils/produtoExibicao.js';

const produtoApi = {
  id: 'p-1',
  nome: 'Camiseta',
  diferenciador: 'P',
  descricao: null,
  precoVenda: 40,
  custoUnitario: null,
  categoriaId: 'c-1',
  validade: '2027-05-12',
  arquivadoEm: null,
  versao: 3,
  quantidade: { situacao: 'SALDO_DESCONHECIDO', saldoReferencia: null, dataReferencia: null, limiteMinimo: null },
};

test('mantém ausentes como null e mostra o diferenciador (UC04 CA4)', () => {
  const produto = paraProdutoDasTelas(produtoApi, 'Roupas');
  assert.equal(produto.nomeExibicao, 'Camiseta · P');
  assert.equal(produto.categoria, 'Roupas');
  assert.equal(produto.custo, null);
  assert.equal(produto.validade, '12/05/2027');
  assert.equal(produto.quantidade.saldo, null);
  assert.equal(textoOuNaoInformado(produto.descricao), NAO_INFORMADO);
  assert.equal(textoOuNaoInformado('  '), NAO_INFORMADO);
});

test('saldo desconhecido não vira zero', () => {
  assert.deepEqual(estadoEstoque({ situacao: 'SALDO_DESCONHECIDO', saldo: null }),
    { tipo: 'desconhecido', texto: 'Saldo desconhecido', saldo: null });
  assert.equal(estadoEstoque({ situacao: 'SEM_SALDO', saldo: 0 }).tipo, 'semEstoque');
  assert.equal(estadoEstoque(undefined).tipo, 'semControle');
});

test('estoque baixo só quando há limite mínimo informado', () => {
  assert.equal(estadoEstoque({ situacao: 'COM_SALDO', saldo: 3, limiteMinimo: 5 }).tipo, 'baixo');
  assert.equal(estadoEstoque({ situacao: 'COM_SALDO', saldo: 3, limiteMinimo: null }).tipo, 'normal');
  assert.equal(estadoEstoque({ situacao: 'COM_SALDO', saldo: 24, limiteMinimo: null }).texto, '24 em estoque');
  assert.equal(formatarSaldo(2.5), '2,5');
});

test('produto recém-cadastrado sem quantidade fica sem controle', () => {
  const { quantidade, ...semQuantidade } = produtoApi;
  assert.equal(paraProdutoDasTelas(semQuantidade).quantidade.situacao, 'SEM_ACOMPANHAMENTO');
});

test('mantém a versão para a edição (UC05)', () => {
  assert.equal(paraProdutoDasTelas(produtoApi).versao, 3);
});

test('preenche o formulário de edição sem transformar ausente em zero (UC05)', () => {
  const formulario = paraFormularioProduto(paraProdutoDasTelas({ ...produtoApi, precoVenda: 4.5 }));
  assert.deepEqual(formulario, {
    nome: 'Camiseta',
    corCard: null,
    preco: '4,50',
    custo: '',
    categoriaId: 'c-1',
    diferenciador: 'P',
    descricao: '',
    validade: '12/05/2027',
  });
  assert.equal(paraFormularioProduto({ nome: 'Brinde', preco: 0, custo: 0 }).custo, '0,00');
  assert.equal(paraFormularioProduto({ nome: 'Bolo', preco: 1234.5, custo: null }).preco, '1234,50');
});
