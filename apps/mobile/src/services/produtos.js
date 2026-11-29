import * as Crypto from 'expo-crypto';

import { formatarDataApi } from '../utils/data';
import { montarConsultaProdutos } from '../utils/filtrosProdutos';

/** Identificador da operação (RT03): reusar ao repetir o mesmo conteúdo; gerar outro se o conteúdo mudar. */
export function novaChaveOperacao() {
  return Crypto.randomUUID();
}

/**
 * UC03: cadastra o produto no negócio selecionado. `requisitar` é o da sessão do UC01
 * (useSessao().requisitar). `dados` segue o ProdutoRequest da API:
 * { nome, precoVenda, diferenciador?, descricao?, custoUnitario?, categoriaId?, validade? (AAAA-MM-DD) }.
 */
export function cadastrarProduto(requisitar, dados, chaveOperacao) {
  return requisitar('/api/produtos', {
    metodo: 'POST',
    corpo: dados,
    cabecalhos: { 'Idempotency-Key': chaveOperacao },
  });
}

/**
 * UC04: uma página dos produtos ativos do negócio selecionado.
 * Devolve { registros: ProdutoResponse[], pagina, tamanho, totalRegistros, totalPaginas }.
 */
export function listarProdutos(requisitar, filtros, pagina = 0) {
  return requisitar(montarConsultaProdutos(filtros, pagina));
}

/** UC04: detalhe do produto (inclui arquivados); 404 se não for do negócio selecionado. */
export function buscarProduto(requisitar, id) {
  return requisitar(`/api/produtos/${encodeURIComponent(id)}`);
}

/** Converte o ProdutoResponse da API para o formato usado pelas telas de produtos (ex.: DetalhesProdutos). */
export function paraProdutoDasTelas(produto, nomeCategoria = null) {
  return {
    id: produto.id,
    nome: produto.diferenciador ? `${produto.nome} · ${produto.diferenciador}` : produto.nome,
    categoria: nomeCategoria,
    preco: Number(produto.precoVenda),
    custo: produto.custoUnitario === null ? null : Number(produto.custoUnitario),
    // Acompanhamento de quantidade é o UC08: produto recém-cadastrado não tem saldo conhecido
    quantidade: null,
    controlaEstoque: false,
    arquivado: Boolean(produto.arquivadoEm),
    validade: formatarDataApi(produto.validade),
    descricao: produto.descricao,
  };
}
