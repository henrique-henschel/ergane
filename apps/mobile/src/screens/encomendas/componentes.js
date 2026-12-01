import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SELOS, espaco, grade, medida, numero, raio, tipo } from '../../../theme';
import { etapasEncomenda } from '../../services/encomendas';
import { formatarCentavos, paraCentavos } from '../../utils/dinheiro';
import { Icone } from '../acesso/componentes';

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

export function CabecalhoPedido({ titulo, tema, retorno, acao, onVoltar, bloqueado }) {
  const voltar = onVoltar ?? (() => router.canGoBack() ? router.back() : router.replace(retorno));
  return (
    <View style={[styles.linha, styles.cabecalho]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={voltar} disabled={bloqueado}
        accessibilityState={{ disabled: Boolean(bloqueado) }}
        style={[styles.botaoIcone, { backgroundColor: tema.superficie }]}>
        <Icone nome="back" cor={tema.tinta} />
      </Pressable>
      <Text accessibilityRole="header" numberOfLines={1}
        style={[tipo.secao, styles.flexivel, styles.titulo, { color: tema.tinta }]}>{titulo}</Text>
      {acao ? (
        <Pressable accessibilityRole="button" accessibilityLabel={acao.rotulo} onPress={acao.onPress}
          style={[styles.botaoIcone, { backgroundColor: tema.superficie }]}>
          <Icone nome={acao.icone} cor={tema.tinta} />
        </Pressable>
      ) : <View style={styles.espacoIcone} />}
    </View>
  );
}

export function Chip({ children, selecionado, tema, onPress }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: selecionado }}
      onPress={onPress} style={[styles.chip, { backgroundColor: selecionado ? tema.selecao : tema.superficie }]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3}
        style={[tipo.apoioForte, { color: selecionado ? tema.selecaoTexto : tema.tintaSuave }]}>{children}</Text>
    </Pressable>
  );
}

export function SeloPedido({ situacao, tema }) {
  const rotulo = nomesSituacao[situacao] ?? 'Situação não informada';
  const cor = SELOS[rotulo]?.[tema.nome];
  return (
    <View style={[styles.selo, { backgroundColor: cor?.fundo ?? tema.neutro[0] }]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3}
        style={[tipo.selo, { color: cor?.tinta ?? tema.neutro[1] }]}>{rotulo}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { paddingHorizontal: grade.margem },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
  flexivel: { flex: 1, minWidth: 0 },
  cabecalho: { minHeight: medida.cabecalho },
  botaoIcone: { width: medida.botaoIcone, height: medida.botaoIcone, borderRadius: raio.r24, justifyContent: 'center', alignItems: 'center' },
  espacoIcone: { width: medida.botaoIcone },
  titulo: { textAlign: 'center' },
  chip: { minHeight: medida.chip, paddingHorizontal: espaco.x4, borderRadius: raio.pilula, justifyContent: 'center', alignItems: 'center' },
  selo: { alignSelf: 'flex-start', minHeight: medida.selo, borderRadius: raio.r12, paddingHorizontal: espaco.x3, justifyContent: 'center' },
  cartao: { borderRadius: raio.r28, padding: espaco.x4, gap: espaco.x3 },
  valor: { ...numero, flexShrink: 0 },
});
