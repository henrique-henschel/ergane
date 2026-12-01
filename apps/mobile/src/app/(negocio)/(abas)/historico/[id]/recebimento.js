import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useSessao } from '../../../../../auth/ProvedorSessao';
import InformarRecebimento from '../../../../../screens/venda/InformarRecebimento';
import CarregandoRota from '../../../../../components/CarregandoRota';

export default function RotaInformarRecebimento() {
  const { id } = useLocalSearchParams();
  const vendaId = Array.isArray(id) ? id[0] : id;
  const { detalharVenda, registrarRecebimento } = useSessao();
  const [venda, setVenda] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    setVenda(null);
    setCarregando(true);
    setErro('');

    if (!vendaId) {
      setErro('Venda não encontrada.');
      setCarregando(false);
      return () => {
        ativo = false;
      };
    }

    detalharVenda(vendaId)
      .then((dados) => {
        if (ativo) setVenda(dados);
      })
      .catch((falha) => {
        if (ativo) setErro(falha.message || 'Não foi possível carregar esta venda.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [detalharVenda, vendaId, tentativa]);

  if (carregando || !venda) {
    return (
      <CarregandoRota
        titulo="Informar recebimento"
        erro={carregando ? null : erro || 'Venda não encontrada.'}
        onTentar={() => setTentativa((valor) => valor + 1)}
        onVoltar={() => router.back()}
      />
    );
  }

  if (venda.situacao === 'CANCELADA') {
    return (
      <CarregandoRota
        titulo="Informar recebimento"
        aviso="Não é possível informar recebimento de uma venda cancelada."
        onVoltar={() => router.back()}
        rotuloVoltar="Voltar à venda"
      />
    );
  }

  return (
    <InformarRecebimento
      venda={venda}
      onVoltar={() => router.back()}
      onConfirmarRecebimento={registrarRecebimento}
      onRecebimentoRegistrado={() => router.back()}
    />
  );
}

