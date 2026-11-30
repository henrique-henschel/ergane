import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, medida, numero, raio, temas, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';
import { useMovimentoReduzido } from '../hooks/useMovimentoReduzido';
import { Botao, Icone } from '../screens/acesso/componentes';

export function voltarPara(destino = '/inicio') {
  if (router.canGoBack()) router.back();
  else router.replace(destino);
}

export function BotaoIcone({ nome, rotulo, onPress, tema, desabilitado = false }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo} onPress={onPress}
      accessibilityState={{ disabled: desabilitado }} disabled={desabilitado}
      style={[styles.botaoIcone, { backgroundColor: tema.superficie }, desabilitado && styles.desabilitado]}>
      <Icone nome={nome} cor={tema.tinta} />
    </Pressable>
  );
}

export function CabecalhoV4({ titulo, tema, direita, onVoltar = voltarPara }) {
  return (
    <View style={styles.cabecalho}>
      <BotaoIcone nome="back" rotulo="Voltar" onPress={() => onVoltar()} tema={tema} />
      {titulo && <Text accessibilityRole="header" numberOfLines={1}
        style={[tipo.secao, styles.tituloCabecalho, { color: tema.tinta }]}>{titulo}</Text>}
      {!titulo && <View style={styles.flexivel} />}
      {direita ?? <View style={styles.botaoIcone} />}
    </View>
  );
}

export function TelaV4({ titulo, direita, children, rodape, escura = false, onVoltar }) {
  const aparencia = useTema();
  const tema = escura ? temas.escuro : aparencia;
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.tela, { backgroundColor: tema.fundo }]}>
      {escura && <StatusBar style="light" />}
      <CabecalhoV4 titulo={titulo} tema={tema} direita={direita} onVoltar={onVoltar} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[
        styles.conteudo, { paddingBottom: rodape ? espaco.x4 : Math.max(bottom, espaco.x6) },
      ]}>{children}</ScrollView>
      {rodape && <View style={[styles.rodape, { paddingBottom: Math.max(bottom, espaco.x6) }]}>{rodape}</View>}
    </View>
  );
}

export function FolhaV4({ titulo, subtitulo, children, destino }) {
  const tema = useTema();
  const insets = useSafeAreaInsets();
  const reduzir = useMovimentoReduzido();
  const fechar = () => voltarPara(destino);
  const gesto = PanResponder.create({
    onMoveShouldSetPanResponder: (_, { dy, dx }) => dy > espaco.x2 && dy > Math.abs(dx),
    onPanResponderRelease: (_, { dy }) => { if (dy > medida.botaoMedio) fechar(); },
  });

  return (
    <Modal animationType={reduzir ? 'none' : 'slide'} transparent visible onRequestClose={fechar}>
      <View style={[styles.fundoFolha, { backgroundColor: tema.sobreposicao, paddingTop: insets.top }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar" style={StyleSheet.absoluteFill} onPress={fechar} />
        <View accessibilityViewIsModal style={[styles.folha, {
          backgroundColor: tema.fundo, paddingBottom: Math.max(espaco.x6, insets.bottom),
          paddingLeft: grade.margem + insets.left, paddingRight: grade.margem + insets.right,
        }]}>
          <View {...gesto.panHandlers} style={styles.areaAlca}>
            <View style={[styles.alca, { backgroundColor: tema.alcaSheet }]} />
          </View>
          <View style={styles.linha}>
            <Text accessibilityRole="header" style={[tipo.secao, styles.flexivel, { color: tema.tinta }]}>{titulo}</Text>
            <BotaoIcone tema={tema} nome="close" rotulo="Fechar" onPress={fechar} />
          </View>
          {subtitulo && <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>{subtitulo}</Text>}
          <ScrollView keyboardShouldPersistTaps="handled" style={styles.rolagemFolha}
            contentContainerStyle={styles.corpoFolha}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function CartaoV4({ children, tema, style }) {
  return <View style={[styles.cartao, { backgroundColor: tema.superficie }, style]}>{children}</View>;
}

export function LinhaV4({ tema, rotulo, detalhe, valor, icone, onPress, cor = tema.neutro, divisoria }) {
  const conteudo = (
    <>
      {icone && <View style={[styles.lead, { backgroundColor: cor[0] }]}><Icone nome={icone} cor={cor[1]} /></View>}
      <View style={styles.flexivel}>
        <Text numberOfLines={2} style={[tipo.corpoForte, { color: tema.tinta }]}>{rotulo}</Text>
        {detalhe && <Text numberOfLines={2} style={[tipo.apoio, { color: tema.tintaSuave }]}>{detalhe}</Text>}
      </View>
      {valor != null && <Text maxFontSizeMultiplier={1.3} style={[tipo.apoioForte, numero, styles.valor, { color: tema.tinta }]}>{valor}</Text>}
      {onPress && <Icone nome="chev" tamanho={16} cor={tema.tintaMuitoFraca} />}
    </>
  );
  const style = [styles.linha, styles.linhaItem, divisoria && {
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tema.linha,
  }];
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={style}>{conteudo}</Pressable>
    : <View style={style}>{conteudo}</View>;
}

export function OpcoesV4({ tema, opcoes, valor, onChange, grupo }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={grupo} style={styles.opcoes}>
      {opcoes.map(({ id, rotulo, desabilitado = false }) => {
        const ativo = id === valor;
        return (
          <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: ativo, disabled: desabilitado }}
            disabled={desabilitado} onPress={() => onChange(id)}
            style={[styles.chip, {
              backgroundColor: ativo ? tema.selecao : tema.superficie, opacity: desabilitado ? 0.48 : 1,
            }]}>
            <Text maxFontSizeMultiplier={1.3} style={[tipo.apoioForte, { color: ativo ? tema.selecaoTexto : tema.tinta }]}>{rotulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function NotaV4({ tema, children, cor = tema.info, icone = 'info' }) {
  return (
    <View style={[styles.nota, { backgroundColor: cor[0] }]}>
      <Icone nome={icone} cor={cor[1]} />
      <Text accessibilityLiveRegion="polite" style={[tipo.apoio, styles.flexivel, { color: cor[1] }]}>{children}</Text>
    </View>
  );
}

export function ConsultaV4({ consulta, tema, children }) {
  if (consulta.carregando) return <ActivityIndicator accessibilityLabel="Carregando" color={tema.tinta} />;
  if (consulta.erro) return (
    <>
      <NotaV4 tema={tema} cor={tema.erro} icone="alert">{consulta.erro.message}</NotaV4>
      <Botao variante="secundario" onPress={consulta.recarregar}>Tentar novamente</Botao>
    </>
  );
  return children(consulta.dados);
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2, paddingHorizontal: grade.margem, minHeight: medida.cabecalho },
  tituloCabecalho: { flex: 1, minWidth: 0, textAlign: 'center' },
  botaoIcone: { width: medida.botaoIcone, height: medida.botaoIcone, borderRadius: raio.r24, alignItems: 'center', justifyContent: 'center' },
  desabilitado: { opacity: 0.45 },
  conteudo: { padding: grade.margem, gap: espaco.x4 },
  rodape: { paddingHorizontal: grade.margem, gap: espaco.x2 },
  cartao: { borderRadius: raio.r28, overflow: 'hidden' },
  flexivel: { flex: 1, minWidth: 0 },
  valor: { flexShrink: 0 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
  linhaItem: { minHeight: medida.linha, paddingHorizontal: espaco.x4, paddingVertical: espaco.x3 },
  lead: { width: medida.lead, height: medida.lead, borderRadius: raio.r14, alignItems: 'center', justifyContent: 'center' },
  opcoes: { flexDirection: 'row', gap: espaco.x2, flexWrap: 'wrap' },
  chip: { minHeight: medida.chip, justifyContent: 'center', paddingHorizontal: espaco.x4, borderRadius: raio.pilula },
  nota: { borderRadius: raio.r20, padding: espaco.x4, flexDirection: 'row', gap: espaco.x2, alignItems: 'flex-start' },
  fundoFolha: { flex: 1, justifyContent: 'flex-end' },
  folha: { maxHeight: '95%', borderTopLeftRadius: raio.r32, borderTopRightRadius: raio.r32, gap: espaco.x2 },
  areaAlca: { height: espaco.x5, justifyContent: 'center' },
  alca: { alignSelf: 'center', width: medida.sheet.alca.largura, height: medida.sheet.alca.altura, borderRadius: raio.pilula },
  corpoFolha: { paddingTop: espaco.x3, gap: espaco.x3 },
  rolagemFolha: { flexGrow: 0, flexShrink: 1 },
});
