import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSessao } from '../../../../auth/ProvedorSessao';
import DetalheVenda from '../../../../screens/venda/DetalheVenda';
import CarregandoRota from '../../../../components/CarregandoRota';

export default function RotaDetalheVenda() {
  const { id } = useLocalSearchParams();
  const vendaId = Array.isArray(id) ? id[0] : id;
  const { detalharVenda } = useSessao();
  const [venda, setVenda] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useFocusEffect(
    useCallback(() => {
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
    }, [detalharVenda, vendaId, tentativa])
  );

  if (carregando || !venda) {
    return (
      <CarregandoRota
        erro={carregando ? null : erro || 'Venda não encontrada.'}
        onTentar={() => setTentativa((valor) => valor + 1)}
        onVoltar={() => router.dismissTo('/historico')}
        rotuloVoltar="Voltar ao histórico"
      />
    );
  }

  return (
    <DetalheVenda
      venda={venda}
      onVoltar={() => router.back()}
      onInformarRecebimento={() =>
        router.push({ pathname: '/historico/[id]/recebimento', params: { id: vendaId } })
      }
    />
  );
}

