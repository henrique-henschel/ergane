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
      onSelecionarProduto={(produto) => {
        setProdutoSelecionado(produto);
        router.push({ pathname: '/produtos/[id]', params: { id: produto.id } });
      }}
      onNovoProduto={() => router.push('/produtos/novo')}
      onAbrirCategorias={() => router.push('/categorias')}
      onNavegar={(aba) => {
        if (aba === 'vender') router.push('/vender');
        if (aba === 'ajustes') router.push('/ajustes');
        if (aba === 'historicoVendas') router.push('/historico');
      }}
    />
  );
}
