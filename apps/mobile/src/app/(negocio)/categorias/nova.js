import { router } from 'expo-router';
import CategoriaFormulario from '../../../screens/gestao/CategoriaFormulario';

export default function RotaNovaCategoria() {
  return (
    <CategoriaFormulario
      onVoltar={() => router.back()}
      onSalva={() => router.back()}
      onExcluida={() => router.back()}
    />
  );
}
