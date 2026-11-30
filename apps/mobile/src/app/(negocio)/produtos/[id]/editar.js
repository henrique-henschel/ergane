import { router, useLocalSearchParams } from 'expo-router';
import CarregandoRota from '../../../../components/CarregandoRota';
import { useNegocio } from '../../../../negocio/ProvedorNegocio';
import { useProdutoDaRota } from '../../../../negocio/useProdutoDaRota';
import NovoProdutoScreen from '../../../../screens/NovoProdutoScreen';
import { paraProdutoDasTelas } from '../../../../utils/produtoExibicao';

export default function RotaEditarProduto() {
  const { id } = useLocalSearchParams();
  const { setProdutoSelecionado } = useNegocio();
  const { produto, erro, tentarDeNovo } = useProdutoDaRota(id);

  if (!produto) {
    return <CarregandoRota erro={erro} onTentar={tentarDeNovo} onVoltar={() => router.dismissTo('/produtos')} />;
  }

  return (
    <NovoProdutoScreen
      key={produto.id}
      produto={produto}
      onVoltar={() => router.back()}
      onProdutoSalvo={(produtoApi, nomeCategoria) => {
        setProdutoSelecionado(paraProdutoDasTelas(produtoApi, nomeCategoria));
        router.dismissTo({ pathname: '/produtos/[id]', params: { id: produtoApi.id } });
      }}
    />
  );
}
