import { router, useLocalSearchParams } from 'expo-router';
import { useSessao } from '../../../../auth/ProvedorSessao';
import HistoricoVenda from '../../../../screens/venda/HistoricoVenda';

function navegarPara(aba) {
  if (aba === 'historicoVendas') {
    return;
  } else if (aba === 'produtos' || aba === 'inicio') {
    router.dismissTo('/produtos');
  } else if (aba === 'vender') {
    router.dismissTo('/vender');
  } else if (aba === 'ajustes') {
    router.navigate('/ajustes');
  }
}

export default function RotaHistoricoVendas() {
  const { consultarVendas, detalharVenda } = useSessao();
  const { de, ate } = useLocalSearchParams();
  const dataValida = (data) => typeof data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data);
  const periodoOrigem = dataValida(de) && dataValida(ate) && de <= ate ? { de, ate } : undefined;

  return (
    <HistoricoVenda
      key={periodoOrigem ? `${de}:${ate}` : 'historico'}
      periodoOrigem={periodoOrigem}
      estadoInicial={periodoOrigem ? { situacao: 'VALIDA' } : undefined}
      consultarVendas={consultarVendas}
      consultarDetalhe={detalharVenda}
      onVoltar={() => periodoOrigem && router.canGoBack() ? router.back() : router.dismissTo('/produtos')}
      onAbrirVenda={(vendaId) =>
        router.push({ pathname: '/historico/[id]', params: { id: vendaId } })
      }
      onNavegar={navegarPara}
    />
  );
}
