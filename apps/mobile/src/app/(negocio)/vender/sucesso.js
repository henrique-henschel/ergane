import { Redirect, router } from 'expo-router';
import { useNegocio } from '../../../negocio/ProvedorNegocio';
import VendaRegistrada from '../../../screens/venda/VendaRegistrada';
import { paraCentavos } from '../../../utils/dinheiro';

export default function RotaVendaRegistrada() {
  const { vendaRegistrada, iniciarNovaVenda } = useNegocio();

  if (!vendaRegistrada) return <Redirect href="/vender" />;

  return (
    <VendaRegistrada
      totalCentavos={paraCentavos(vendaRegistrada.totalRegistrado)}
      registro={vendaRegistrada.id}
      onNovaVenda={() => {
        iniciarNovaVenda();
        router.dismissTo('/vender');
      }}
      onVoltar={() => router.dismissTo('/produtos')}
    />
  );
}
