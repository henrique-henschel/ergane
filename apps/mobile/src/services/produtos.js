import * as Crypto from 'expo-crypto';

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

/** Atualiza o saldo de estoque do produto no negócio selecionado. */
export function ajustarQuantidadeProduto(requisitar, id, saldo) {
  return requisitar(`/api/produtos/${encodeURIComponent(id)}/quantidade`, {
    metodo: 'PUT',
    corpo: { saldo },
  });
}
