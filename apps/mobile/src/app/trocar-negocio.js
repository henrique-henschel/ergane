import { router } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { useSessao } from '../auth/ProvedorSessao';
import { EscolherNegocio } from '../screens/acesso';

export default function RotaTrocarNegocio() {
  const { contas, selecionar, atualizar, sair, revalidando } = useSessao();
  if (revalidando) return <ActivityIndicator accessibilityLabel="Verificando acesso" style={{ flex: 1 }} />;
  return (
    <EscolherNegocio
      contas={contas}
      onSelecionar={async (contaId) => {
        await selecionar(contaId);
        router.dismissTo('/produtos');
      }}
      onAtualizar={atualizar}
      onSair={sair}
      onVoltar={() => router.dismissTo('/produtos')}
    />
  );
}
