import { router, usePreventRemove } from 'expo-router';
import { useNegocio } from '../../../negocio/ProvedorNegocio';
import RevisarVenda from '../../../screens/venda/RevisarVenda';

export default function RotaRevisarVenda() {
  const negocio = useNegocio();
  // Com a confirmação em andamento ou pendente, nem o gesto nem o voltar do Android saem da revisão.
  const liberarSaida = usePreventRemove(negocio.processandoVenda || negocio.tentativaPendente);

  async function confirmar(localizacao) {
    const venda = await negocio.confirmarVenda(localizacao);
    if (!venda) return;
    liberarSaida();
    // Troca a revisão pelo sucesso: o "voltar" não leva de novo à venda já confirmada.
    router.replace('/vender/sucesso');
  }

  return (
    <RevisarVenda
      carrinho={negocio.carrinho}
      totalCentavos={negocio.totalCentavos}
      formaPagamento={negocio.formaPagamento}
      onFormaPagamento={negocio.setFormaPagamento}
      valorEntregue={negocio.valorEntregue}
      onValorEntregue={negocio.setValorEntregue}
      mensagem={negocio.mensagemVenda}
      processando={negocio.processandoVenda}
      tentativaPendente={negocio.tentativaPendente}
      revisaoDesatualizada={negocio.revisaoDesatualizada}
      onAtualizarRevisao={negocio.atualizarRevisao}
      onRemoverItem={negocio.removerItemCarrinho}
      onAlterarQuantidade={negocio.alterarQuantidade}
      onVoltar={() => {
        if (negocio.vendaTravada()) return;
        router.back();
      }}
      onConfirmarVenda={confirmar}
    />
  );
}
