import { router, useLocalSearchParams } from 'expo-router';
import { useSessao } from '../auth/ProvedorSessao';
import { Entrar } from '../screens/acesso';

export default function RotaEntrar() {
  const { entrar } = useSessao();
  const { cadastro } = useLocalSearchParams();
  return (
    <Entrar
      onEntrar={entrar}
      onVoltar={() => router.dismissTo('/')}
      mensagem={cadastro === 'concluido' ? 'Conta criada. Entre com seu e-mail e senha.' : undefined}
    />
  );
}
