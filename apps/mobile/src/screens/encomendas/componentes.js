import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { espaco, grade, numero, raio } from '../../../theme';
import { Chip as ChipV4, Selo } from '../../components/Controles';
import { BotaoIcone, CabecalhoV4 } from '../../components/TelaV4';
import { etapasEncomenda } from '../../services/encomendas';
import { formatarCentavos, paraCentavos } from '../../utils/dinheiro';

const dias = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' });
const nomesSituacao = Object.fromEntries([...etapasEncomenda, ['CANCELADA', 'Cancelada']]);

export function dataLocal(diasAdicionais = 0) {
  const data = new Date();
  data.setDate(data.getDate() + diasAdicionais);
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

export function dataPedido(dataISO, hoje = dataLocal()) {
  if (!dataISO) return 'Sem data de entrega';
  const [, mes, dia] = dataISO.split('-');
  const diaDaSemana = dataISO === hoje ? 'Hoje' : dias.format(new Date(`${dataISO}T12:00:00Z`));
  return `${diaDaSemana[0].toUpperCase()}${diaDaSemana.slice(1)}, ${dia}/${mes}`;
}

export function dinheiroPedido(valor) {
  const centavos = paraCentavos(valor);
  return centavos === null ? '—' : formatarCentavos(centavos);
}

/** Cabeçalho das telas de encomenda: CabecalhoV4 com ação opcional à direita. */
export function CabecalhoPedido({ titulo, tema, retorno, acao, onVoltar, bloqueado }) {
  const voltar = onVoltar ?? (() => router.canGoBack() ? router.back() : router.replace(retorno));
  return (
    <CabecalhoV4 titulo={titulo} tema={tema} onVoltar={voltar} desabilitado={Boolean(bloqueado)}
      direita={acao ? <BotaoIcone nome={acao.icone} rotulo={acao.rotulo} tema={tema} onPress={acao.onPress} /> : undefined} />
  );
}

export function Chip({ children, selecionado, tema, onPress }) {
  return <ChipV4 selecionado={selecionado} tema={tema} onPress={onPress}>{children}</ChipV4>;
}

export function SeloPedido({ situacao, tema }) {
  return <Selo texto={nomesSituacao[situacao] ?? 'Situação não informada'} tema={tema} />;
}

export const styles = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { paddingHorizontal: grade.margem },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
  flexivel: { flex: 1, minWidth: 0 },
  cartao: { borderRadius: raio.r28, padding: espaco.x4, gap: espaco.x3 },
  valor: { ...numero, flexShrink: 0 },
});
