import { router, useLocalSearchParams } from 'expo-router';
import { useSessao } from '../../../../auth/ProvedorSessao';
import HistoricoVenda from '../../../../screens/venda/HistoricoVenda';

export default function RotaHistoricoVendas() {
  const { consultarVendas } = useSessao();
  const { de, ate, produtoId, produtoNome } = useLocalSearchParams();
  const produto = typeof produtoId === 'string' && produtoId ? { id: produtoId, nome: produtoNome } : undefined;
  const dataValida = (data) => typeof data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data);
  const periodoOrigem = dataValida(de) && dataValida(ate) && de <= ate ? { de, ate } : undefined;

  return (
    <HistoricoVenda
      key={periodoOrigem ? `${de}:${ate}` : produto ? `produto:${produto.id}` : 'historico'}
      produto={produto}
      periodoOrigem={periodoOrigem}
      estadoInicial={periodoOrigem ? { situacao: 'VALIDA' } : undefined}
      consultarVendas={consultarVendas}
      onVoltar={() => router.canGoBack() ? router.back() : router.replace('/inicio')}
      onAbrirVenda={(vendaId) =>
        router.push({ pathname: '/historico/[id]', params: { id: vendaId } })
      }
      onExportar={(_registros, _resultado, filtros) => router.push({
        pathname: '/exportar',
        params: { historico: 'true', ...filtros },
      })}
    />
  );
}
