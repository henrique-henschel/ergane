import { router } from 'expo-router';
import Produtos from '../../../../screens/gestao/Produtos';
import { useChaveDeFoco } from '../../../../hooks/useChaveDeFoco';
import { useNegocio } from '../../../../negocio/ProvedorNegocio';

export default function RotaProdutos() {
  const { filtrosProdutos, atualizarFiltrosProdutos, setProdutoSelecionado } = useNegocio();
  const chave = useChaveDeFoco();

  return (
    <Produtos
      key={chave}
      filtros={filtrosProdutos}
      onAlterarFiltros={atualizarFiltrosProdutos}
      onSelecionarProduto={(produto, ajustarEstoque) => {
        setProdutoSelecionado(produto);
        router.push({
          pathname: '/produtos/[id]',
          params: ajustarEstoque ? { id: produto.id, estoque: '1' } : { id: produto.id },
        });
      }}
      onNovoProduto={() => router.push('/produtos/novo')}
      onAbrirCategorias={() => router.push('/categorias')}
      onVoltarVazio={() => router.dismissTo('/inicio')}
      onVenderPorValor={() => router.push({ pathname: '/vender', params: { avulso: '1' } })}
    />
  );
}
