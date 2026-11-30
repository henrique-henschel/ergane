import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useTema } from '../ajustes/ProvedorAparencia';
import { useAjustes } from '../ajustes/useAjustes';
import { useSessao } from '../auth/ProvedorSessao';
import Ajustes, { DetalheAjuste } from '../screens/ajustes/Ajustes';

function navegar(destino) {
  if (destino === 'inicio' || destino === 'produtos') router.dismissTo('/' + destino);
  else if (destino !== 'ajustes') router.push('/' + destino);
}

function AjustesDoNegocio({ sessao }) {
  const { tela, detalhe, tema } = useAjustes(sessao, navegar);
  return (
    <>
      <Ajustes {...tela} acoes={{
        ...tela.acoes,
        desenvolvedor: () => navegar('desenvolvedor'),
        trocarNegocio: sessao.contas.length > 1 ? () => navegar('trocar-negocio') : undefined,
        avanca: () => navegar('avanca'),
        sincronizacao: () => navegar('sincronizacao'),
      }} />
      {detalhe && <DetalheAjuste tema={tema} {...detalhe} />}
    </>
  );
}

export default function RotaAjustes() {
  const sessao = useSessao();
  const tema = useTema();

  if (sessao.revalidando || !sessao.conta) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: tema.fundo }}>
        <ActivityIndicator color={tema.tinta} accessibilityLabel="Verificando acesso" />
      </View>
    );
  }

  return <AjustesDoNegocio key={sessao.conta.contaId} sessao={sessao} />;
}
