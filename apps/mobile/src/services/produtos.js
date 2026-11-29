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

/**
 * UC05: substitui o cadastro do produto (todos os campos do formulário; opcional null remove o valor).
 * Envia a versão lida (`produto.versao`); se outra pessoa editou antes, a API responde 409 e nada é
 * sobrescrito (RT03). Quantidade não é editada aqui (UC08).
 */
export function editarProduto(requisitar, produto, dados) {
  return requisitar(`/api/produtos/${encodeURIComponent(produto.id)}`, {
    metodo: 'PUT',
    corpo: { ...dados, versao: produto.versao },
  });
}

/**
 * UC06: retira o produto da lista e de novas vendas; o histórico continua. Envia a versão lida e o
 * identificador da operação: repetir com a mesma chave (ou com o produto já arquivado) não gera novo efeito.
 */
export function arquivarProduto(requisitar, produto, chaveOperacao) {
  return requisitar(`/api/produtos/${encodeURIComponent(produto.id)}/arquivamento`, {
    metodo: 'POST',
    corpo: { versao: produto.versao },
    cabecalhos: { 'Idempotency-Key': chaveOperacao },
  });
}

/** Atualiza o saldo de estoque do produto no negócio selecionado. */
export function ajustarQuantidadeProduto(requisitar, id, saldo) {
  return requisitar(`/api/produtos/${encodeURIComponent(id)}/quantidade`, {
    metodo: 'PUT',
    corpo: { saldo },
  });
}
