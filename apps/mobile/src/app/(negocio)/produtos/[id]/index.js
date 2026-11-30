import { router, useLocalSearchParams } from 'expo-router';
import CarregandoRota from '../../../../components/CarregandoRota';
import { useChaveDeFoco } from '../../../../hooks/useChaveDeFoco';
import { useNegocio } from '../../../../negocio/ProvedorNegocio';
import { useProdutoDaRota } from '../../../../negocio/useProdutoDaRota';
import DetalhesProdutos from '../../../../screens/gestao/DetalhesProdutos';

export default function RotaDetalheProduto() {
  const { id } = useLocalSearchParams();
  const { setProdutoSelecionado } = useNegocio();
  const { produto, erro, tentarDeNovo } = useProdutoDaRota(id);
  // Ao voltar da edição, monta de novo com o produto salvo.
  const chave = useChaveDeFoco();

  if (!produto) {
    return <CarregandoRota erro={erro} onTentar={tentarDeNovo} onVoltar={() => router.dismissTo('/produtos')} />;
  }

  return (
    <DetalhesProdutos
      key={chave}
      produto={produto}
      onVoltar={() => router.back()}
      onEditar={(atual) => {
        setProdutoSelecionado(atual);
        router.push({ pathname: '/produtos/[id]/editar', params: { id: atual.id } });
      }}
      onArquivado={() => router.dismissTo('/produtos')}
    />
  );
}
