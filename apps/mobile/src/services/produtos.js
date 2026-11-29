import * as Crypto from 'expo-crypto';

import { formatarDataApi } from '../utils/data';
import { requisitarAutenticado } from './sessaoDev';

/** Identificador da operação (RT03): reusar ao repetir o mesmo conteúdo; gerar outro se o conteúdo mudar. */
export function novaChaveOperacao() {
  return Crypto.randomUUID();
}

/**
 * UC03: cadastra o produto. `dados` segue o ProdutoRequest da API:
 * { nome, precoVenda, diferenciador?, descricao?, custoUnitario?, categoriaId?, validade? (AAAA-MM-DD) }.
 */
export function cadastrarProduto(dados, chaveOperacao) {
  return requisitarAutenticado('/api/produtos', {
    metodo: 'POST',
    corpo: dados,
    cabecalhos: { 'Idempotency-Key': chaveOperacao },
  });
}

/**
 * TEMPORÁRIO até o UC04: converte o ProdutoResponse da API para o formato dos mocks
 * usado por CatalogoScreen/DetalhesScreen (src/mocks/produtos.js).
 */
export function paraProdutoDoCatalogo(produto, nomeCategoria = null) {
  return {
    id: produto.id,
    nome: produto.diferenciador ? `${produto.nome} · ${produto.diferenciador}` : produto.nome,
    categoria: nomeCategoria,
    preco: Number(produto.precoVenda),
    custo: produto.custoUnitario === null ? null : Number(produto.custoUnitario),
    quantidade: null,
    controlaEstoque: false,
    arquivado: Boolean(produto.arquivadoEm),
    validade: formatarDataApi(produto.validade),
    descricao: produto.descricao,
  };
}
