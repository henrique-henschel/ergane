import { useState } from 'react';
import { Redirect, router } from 'expo-router';
import { useNegocio } from '../../../negocio/ProvedorNegocio';
import CancelarVenda from '../../../screens/venda/CancelarVenda';
import VendaRegistrada from '../../../screens/venda/VendaRegistrada';

export default function RotaVendaRegistrada() {
  const { vendaRegistrada, iniciarNovaVenda } = useNegocio();
  const [cancelando, setCancelando] = useState(false);

  if (!vendaRegistrada) return <Redirect href="/vender" />;

  return (
    <>
      <VendaRegistrada
        venda={vendaRegistrada}
        onNovaVenda={() => {
          router.dismissTo('/vender');
          iniciarNovaVenda();
        }}
        onVoltar={() => {
          router.dismissTo('/inicio');
          iniciarNovaVenda();
        }}
        onDesfazer={() => setCancelando(true)}
      />
      {cancelando && (
        <CancelarVenda
          numeroVenda={vendaRegistrada.id.slice(-4)}
          recebidoCentavos={0}
          onFechar={() => setCancelando(false)}
        />
      )}
    </>
  );
}
