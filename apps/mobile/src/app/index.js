import { Redirect, router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSessao } from '../auth/ProvedorSessao';
import { BoasVindas, Desbloquear, EscolherNegocio } from '../screens/acesso';
import StatusAcesso from '../components/StatusAcesso';

export default function Inicio() {
  const sessao = useSessao();
  const pedirSenha = useRef(false);

  useEffect(() => {
    if (pedirSenha.current && sessao.estado === 'visitante') {
      pedirSenha.current = false;
      router.push('/entrar');
    }
  }, [sessao.estado]);

  const estado = sessao.revalidando && sessao.estado === 'escolher' ? 'inicial' : sessao.estado;

  switch (estado) {
    case 'inicial':
      return <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator accessibilityLabel="Verificando sessão" />
      </View>;
    case 'autorizado':
      return <Redirect href="/inicio" />;
    case 'bloqueado':
      return (
        <Desbloquear
          nomeConta={sessao.nomeConta}
          mensagem={sessao.erro?.message}
          onDesbloquear={sessao.desbloquear}
          onSenha={async () => {
            pedirSenha.current = true;
            await sessao.usarSenha().catch(() => {});
          }}
        />
      );
    case 'escolher':
      return (
        <EscolherNegocio
          contas={sessao.contas}
          onSelecionar={sessao.selecionar}
          onAtualizar={sessao.atualizar}
          onSair={sessao.sair}
        />
      );
    case 'indisponivel':
      return <StatusAcesso erro={sessao.erro} onTentar={sessao.atualizar} onSair={sessao.sair} />;
    default:
      return (
        <BoasVindas
          mensagem={sessao.erro?.message}
          onEntrar={() => router.push('/entrar')}
          onCriarConta={() => router.push('/cadastro')}
        />
      );
  }
}
