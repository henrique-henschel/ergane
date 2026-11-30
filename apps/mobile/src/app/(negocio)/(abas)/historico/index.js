import { router } from 'expo-router';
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

  return (
    <HistoricoVenda
      consultarVendas={consultarVendas}
      consultarDetalhe={detalharVenda}
      onVoltar={() => router.dismissTo('/produtos')}
      onAbrirVenda={(vendaId) =>
        router.push({ pathname: '/historico/[id]', params: { id: vendaId } })
      }
      onNavegar={navegarPara}
    />
  );
}
