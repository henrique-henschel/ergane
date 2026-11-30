import { router } from 'expo-router';
import { useChaveDeFoco } from '../../../hooks/useChaveDeFoco';
import { useNegocio } from '../../../negocio/ProvedorNegocio';
import Categorias from '../../../screens/gestao/Categorias';

export default function RotaCategorias() {
  const { atualizarFiltrosProdutos } = useNegocio();
  // Recarrega a lista ao voltar do formulário (categoria criada, renomeada ou excluída).
  const chave = useChaveDeFoco();

  return (
    <Categorias
      key={chave}
      onVoltar={() => router.back()}
      onNovaCategoria={() => router.push('/categorias/nova')}
      onSelecionarCategoria={(categoria) => router.push({
        pathname: '/categorias/[id]',
        params: {
          id: categoria.id,
          nome: categoria.nome,
          versao: String(categoria.versao),
          quantidadeProdutos: String(categoria.quantidadeProdutos ?? 0),
        },
      })}
      onAbrirSemCategoria={() => {
        atualizarFiltrosProdutos({ categoria: 'sem' });
        router.dismissTo('/produtos');
      }}
    />
  );
}
