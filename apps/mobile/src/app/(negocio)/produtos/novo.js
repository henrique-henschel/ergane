import { router } from 'expo-router';
import { useNegocio } from '../../../negocio/ProvedorNegocio';
import NovoProdutoScreen from '../../../screens/NovoProdutoScreen';
import { paraProdutoDasTelas } from '../../../utils/produtoExibicao';
import { Platform } from 'react-native';

export default function RotaNovoProduto() {
  const { setProdutoSelecionado } = useNegocio();

  return (
    <NovoProdutoScreen
      animarEntrada={Platform.OS === 'web'}
      onVoltar={() => router.back()}
      onProdutoSalvo={(produtoApi, nomeCategoria) => {
        // Depois de salvar, o detalhe do produto real devolvido pela API toma o lugar do formulário.
        setProdutoSelecionado(paraProdutoDasTelas(produtoApi, nomeCategoria));
        router.replace({ pathname: '/produtos/[id]', params: { id: produtoApi.id } });
      }}
    />
  );
}
