import { useEffect, useState } from 'react';
import { useSessao } from '../auth/ProvedorSessao';
import { buscarProduto } from '../services/produtos';
import { paraProdutoDasTelas } from '../utils/produtoExibicao';
import { useNegocio } from './ProvedorNegocio';

/**
 * Produto de /produtos/[id]: usa o que a lista ou o detalhe já carregaram; se a rota foi aberta
 * direto (deep link), busca na API (UC04).
 */
export function useProdutoDaRota(id) {
  const { requisitar } = useSessao();
  const { produtoSelecionado, setProdutoSelecionado } = useNegocio();
  const produto = produtoSelecionado && String(produtoSelecionado.id) === String(id) ? produtoSelecionado : null;
  const [erro, definirErro] = useState(null);
  const [tentativa, definirTentativa] = useState(0);

  useEffect(() => {
    if (produto || !id) return undefined;
    let ativa = true;
    definirErro(null);
    buscarProduto(requisitar, id)
      .then((resposta) => {
        if (ativa) setProdutoSelecionado(paraProdutoDasTelas(resposta));
      })
      .catch((falha) => {
        if (ativa) definirErro(falha.status === 404 ? 'Erro! Produto não encontrado.' : falha.message);
      });
    return () => {
      ativa = false;
    };
  }, [id, produto, requisitar, setProdutoSelecionado, tentativa]);

  return { produto, erro, tentarDeNovo: () => definirTentativa((atual) => atual + 1) };
}
