import { paraCentavos } from '../utils/dinheiro';
import { paraProdutoDasTelas } from '../utils/produtoExibicao';
import { buscarProduto } from './produtos';

export function paraProdutoDaVenda(produto) {
  const { id, nomeExibicao, categoriaId, arquivado, corCard } = paraProdutoDasTelas(produto);
  return {
    id,
    nome: nomeExibicao,
    categoriaId,
    corCard,
    precoCentavos: paraCentavos(produto.precoVenda),
    versao: produto.versao,
    indisponivel: arquivado,
  };
}

export async function atualizarItensDaVenda(requisitar, itens) {
  return Promise.all(itens.map(async (item) => {
    try {
      const produto = paraProdutoDaVenda(await buscarProduto(requisitar, item.produto.id));
      if (produto.indisponivel) return { ...item, produto: { ...item.produto, indisponivel: true } };
      const precoAnterior = produto.precoCentavos === item.produto.precoCentavos
        ? item.precoAnterior : item.produto.precoCentavos;
      return { ...item, produto, precoAnterior };
    } catch (erro) {
      if (erro.status !== 404) throw erro;
      return { ...item, produto: { ...item.produto, indisponivel: true } };
    }
  }));
}

export function calcularTotalVenda(itens) {
  return itens.reduce((total, { produto, quantidade }) =>
    total + produto.precoCentavos * quantidade, 0);
}
