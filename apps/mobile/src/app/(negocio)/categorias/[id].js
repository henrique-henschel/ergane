import { router, useLocalSearchParams } from 'expo-router';
import CategoriaFormulario from '../../../screens/gestao/CategoriaFormulario';

export default function RotaEditarCategoria() {
  const { id, nome, versao, quantidadeProdutos } = useLocalSearchParams();
  // A lista de Categorias passa o que leu da API; a versão vai no PUT para detectar edição concorrente (RT03).
  const categoria = { id, nome, versao: Number(versao), quantidadeProdutos: Number(quantidadeProdutos) || 0 };

  return (
    <CategoriaFormulario
      key={id}
      categoria={categoria}
      onVoltar={() => router.back()}
      onSalva={() => router.back()}
      onExcluida={() => router.back()}
    />
  );
}
