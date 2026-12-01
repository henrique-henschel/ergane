// UC04: converte o ProdutoResponse da API para o formato das telas de produtos.
// Campo ausente continua null (ex.: custo ausente ≠ custo zero; saldo desconhecido ≠ saldo zero, RT04).

import { formatarDataApi } from './data.js';
import { formatarEntradaDinheiro } from './dinheiro.js';

export const NAO_INFORMADO = 'Não informado';

function numeroOuNull(valor) {
  return valor === null || valor === undefined ? null : Number(valor);
}

export function paraProdutoDasTelas(produto, nomeCategoria = null) {
  const quantidade = produto.quantidade || { situacao: 'SEM_ACOMPANHAMENTO' };
  return {
    id: produto.id,
    corCard: produto.corCard || null,
    nome: produto.nome,
    diferenciador: produto.diferenciador || null,
    nomeExibicao: produto.diferenciador ? `${produto.nome} · ${produto.diferenciador}` : produto.nome,
    categoriaId: produto.categoriaId || null,
    categoria: nomeCategoria,
    preco: Number(produto.precoVenda),
    custo: numeroOuNull(produto.custoUnitario),
    descricao: produto.descricao || null,
    validade: formatarDataApi(produto.validade),
    arquivado: Boolean(produto.arquivadoEm),
    // UC05: enviada na edição para não sobrescrever alteração de outra pessoa (RT03)
    versao: produto.versao ?? null,
    quantidade: {
      situacao: quantidade.situacao,
      saldo: numeroOuNull(quantidade.saldoReferencia),
      limiteMinimo: numeroOuNull(quantidade.limiteMinimo),
      dataReferencia: formatarDataApi(quantidade.dataReferencia),
    },
  };
}

function dinheiroParaFormulario(valor) {
  return valor === null || valor === undefined ? '' : formatarEntradaDinheiro(Number(valor).toFixed(2));
}

/**
 * UC05: produto das telas → campos do formulário de produto (mesmo formato do cadastro).
 * Ausente vira campo vazio, nunca "0,00" (custo ausente ≠ custo zero, RT04).
 */
export function paraFormularioProduto(produto) {
  return {
    nome: produto.nome ?? '',
    corCard: produto.corCard ?? null,
    preco: dinheiroParaFormulario(produto.preco),
    custo: dinheiroParaFormulario(produto.custo),
    categoriaId: produto.categoriaId ?? null,
    diferenciador: produto.diferenciador ?? '',
    descricao: produto.descricao ?? '',
    validade: produto.validade ?? '',
  };
}

/** 24 → "24"; 2.5 → "2,5" (saldo pode ser fracionado, D02). */
export function formatarSaldo(saldo) {
  return String(Number(saldo)).replace('.', ',');
}

/** Estado do estoque para badges e textos; desconhecido nunca vira zero. */
export function estadoEstoque(quantidade) {
  const { situacao, saldo, limiteMinimo } = quantidade || {};
  if (situacao === 'SEM_SALDO') {
    return { tipo: 'semEstoque', texto: 'Sem estoque', saldo };
  }
  if (situacao === 'COM_SALDO') {
    const baixo = limiteMinimo !== null && limiteMinimo !== undefined && saldo <= limiteMinimo;
    return { tipo: baixo ? 'baixo' : 'normal', texto: `${formatarSaldo(saldo)} em estoque`, saldo };
  }
  if (situacao === 'SALDO_DESCONHECIDO') {
    return { tipo: 'desconhecido', texto: 'Saldo desconhecido', saldo: null };
  }
  return { tipo: 'semControle', texto: 'Sem controle de estoque', saldo: null };
}

export function textoOuNaoInformado(valor) {
  return valor === null || valor === undefined || String(valor).trim() === '' ? NAO_INFORMADO : String(valor);
}
