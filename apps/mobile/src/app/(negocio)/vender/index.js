import { router, useLocalSearchParams } from 'expo-router';
import { useChaveDeFoco } from '../../../hooks/useChaveDeFoco';
import { useNegocio } from '../../../negocio/ProvedorNegocio';
import Vender from '../../../screens/venda/Vender';

export default function RotaVender() {
  const negocio = useNegocio();
  const { avulso } = useLocalSearchParams();
  // Recarrega o catálogo ao voltar da revisão ou de uma venda registrada; o carrinho fica no provedor.
  const chave = useChaveDeFoco();

  return (
    <Vender
      key={chave}
      requisitar={negocio.requisitar}
      contaId={negocio.contaId}
      filtros={negocio.filtrosVenda}
      onAlterarFiltros={negocio.atualizarFiltrosVenda}
      carrinho={negocio.carrinho}
      totalCentavos={negocio.totalCentavos}
      onAdicionarProduto={negocio.adicionarProduto}
      onRemoverProduto={negocio.removerProduto}
      onAlterarQuantidade={negocio.alterarQuantidade}
      onRevisarVenda={() => router.push('/vender/revisar')}
      onVoltar={() => router.canGoBack() ? router.back() : router.replace('/inicio')}
      abrirValorAvulso={avulso === '1'}
    />
  );
}
