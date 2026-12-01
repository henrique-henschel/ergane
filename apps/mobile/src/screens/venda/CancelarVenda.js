import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { espaco, tipo } from '../../../theme';
import { FileiraChips } from '../../components/Controles';
import { FolhaV4, NotaV4 } from '../../components/TelaV4';
import { useTema } from '../../hooks/useTema';
import { formatarCentavos } from '../../utils/dinheiro';
import { Botao } from '../acesso/componentes';

const MOTIVOS = [
  { id: 'erro', rotulo: 'Registrei errado' },
  { id: 'desistiu', rotulo: 'Cliente desistiu' },
  { id: 'outro', rotulo: 'Outro' },
];

/**
 * Sheet "Cancelar venda" (CancelarVenda.png). O cancelamento de venda ainda não existe na API:
 * a folha mostra o fluxo completo do design, com a ação de risco desabilitada e o motivo explicado.
 */
export default function CancelarVenda({ numeroVenda, recebidoCentavos, onFechar, visivel = true }) {
  const tema = useTema();
  const [motivo, setMotivo] = useState('erro');
  const semRecebimento = recebidoCentavos === 0;
  const mensagemRecebimento = recebidoCentavos == null
    ? 'O valor recebido ainda não foi informado.'
    : recebidoCentavos > 0
      ? `${formatarCentavos(recebidoCentavos)} já foram recebidos; combine a devolução com o cliente.`
      : 'Nenhum valor foi recebido nesta venda, então não há nada a devolver.';

  return (
    <FolhaV4
      visivel={visivel}
      onFechar={onFechar}
      titulo={`Cancelar a venda #${numeroVenda}?`}
      subtitulo="Ela sai do total vendido e da meta. O registro continua no histórico, marcado como cancelado."
      rodape={(
        <>
          <Botao variante="risco" desabilitado rotulo="Cancelar venda, indisponível">Cancelar venda</Botao>
          <Botao variante="texto" onPress={onFechar}>Manter venda</Botao>
        </>
      )}
    >
      <View style={styles.grupo}>
        <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Motivo</Text>
        <FileiraChips quebrar rotulo="Motivo do cancelamento" valor={motivo} onChange={setMotivo} opcoes={MOTIVOS} />
      </View>
      <NotaV4 tema={tema} cor={semRecebimento ? tema.sucesso : tema.info} icone={semRecebimento ? 'check' : 'info'}>
        {mensagemRecebimento}
      </NotaV4>
      <NotaV4 tema={tema} cor={tema.atencao} icone="alert">O cancelamento ainda não está disponível no serviço.</NotaV4>
    </FolhaV4>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: espaco.x2 },
});
