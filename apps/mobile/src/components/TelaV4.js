import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, imersiva, medida, movimento, numero, opacidade, raio, temas, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';
import { useMovimentoReduzido } from '../hooks/useMovimentoReduzido';
import { Botao, Icone } from '../screens/acesso/componentes';
import { EsqueletoLista, RodapeFixo } from './Blocos';
import { FileiraChips, Selo } from './Controles';
import { Avatar, LeadIcone, MidiaProduto } from './Midia';
import { Entrada } from './Movimento';
import { Tocavel } from './Tocavel';

const curvaSheet = Easing.bezier(...movimento.sheet);

export function voltarPara(destino = '/inicio') {
  if (router.canGoBack()) router.back();
  else router.replace(destino);
}

/** Botão de ícone (48). Variantes: superficie · contraste (seleção) · imersiva (branco 10%) · suave (dentro de cards) · plano (sem fundo). */
export function BotaoIcone({ nome, rotulo, onPress, tema: temaProp, desabilitado = false, variante = 'superficie', marcador }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const [fundo, tinta] = {
    superficie: [tema.superficie, tema.tinta],
    contraste: [tema.selecao, tema.selecaoTexto],
    imersiva: [imersiva.botaoFundo, temas.escuro.tinta],
    plano: ['transparent', tema.tinta],
    suave: [tema.preenchimento, tema.tinta],
  }[variante];
  return (
    <Tocavel accessibilityRole="button" accessibilityLabel={rotulo} onPress={onPress}
      accessibilityState={{ disabled: desabilitado }} disabled={desabilitado}
      style={[styles.botaoIcone, { backgroundColor: fundo }, desabilitado && styles.desabilitado]}>
      <Icone nome={nome} cor={tinta} traco={medida.traco.cabecalho} />
      {marcador ? <View style={[styles.marcador, { backgroundColor: marcador, borderColor: fundo }]} /> : null}
    </Tocavel>
  );
}

/**
 * Cabeçalho de 48: botão à esquerda, título `secao` (centro ou esquerda) e ação à direita.
 * `icone`: 'back' (padrão) ou 'close'. `semVoltar` deixa o espaço vazio.
 */
export function CabecalhoV4({
  titulo, tema: temaProp, direita, onVoltar = voltarPara, alinhamento = 'centro', icone = 'back', semVoltar = false,
  variante, desabilitado = false, tituloEstilo,
}) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  return (
    <View style={styles.cabecalho}>
      {semVoltar ? <View style={styles.espacoIcone} /> : (
        <BotaoIcone nome={icone} rotulo={icone === 'close' ? 'Fechar' : 'Voltar'} onPress={() => onVoltar()} tema={tema}
          variante={variante} desabilitado={desabilitado} />
      )}
      {titulo ? (
        <Text accessibilityRole="header" numberOfLines={1}
          style={[tituloEstilo ?? tipo.secao, styles.flexivel, alinhamento === 'centro' && styles.centro, { color: tema.tinta }]}>
          {titulo}
        </Text>
      ) : <View style={styles.flexivel} />}
      {direita ?? (alinhamento === 'centro' ? <View style={styles.espacoIcone} /> : null)}
    </View>
  );
}

/** Título grande das telas de primeiro nível (32, marginTop 16) com subtítulo opcional. */
export function TituloGrande({ titulo, subtitulo, antes, tema: temaProp }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  return (
    <View style={styles.tituloGrande}>
      {antes ? <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>{antes}</Text> : null}
      <Text accessibilityRole="header" style={[tipo.titulo, { color: tema.tinta }]}>{titulo}</Text>
      {subtitulo ? <Text style={[tipo.corpo, styles.subtituloGrande, { color: tema.tintaSuave }]}>{subtitulo}</Text> : null}
    </View>
  );
}

/**
 * Esqueleto de tela empilhada: cabeçalho de 48, conteúdo rolável com margem 24 e rodapé fixo opcional.
 * `escura` força o tema escuro (telas imersivas). O conteúdo controla o próprio ritmo vertical.
 */
export function TelaV4({
  titulo, direita, children, rodape, escura = false, onVoltar, tituloGrande, subtitulo, antesDoTitulo, icone,
  alinhamento, semCabecalho = false, semVoltar = false, refreshControl, fundo, cabecalhoDesabilitado, gap = espaco.x4,
}) {
  const aparencia = useTema();
  const tema = escura ? temas.escuro : aparencia;
  const { bottom } = useSafeAreaInsets();
  const [alturaRodape, definirAlturaRodape] = useState(0);
  return (
    <View style={[styles.tela, { backgroundColor: fundo ?? tema.fundo }]}>
      {escura && <StatusBar style="light" />}
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" refreshControl={refreshControl}
        contentContainerStyle={[styles.conteudo, {
          paddingBottom: rodape ? alturaRodape + espaco.x4 : Math.max(bottom, espaco.x6),
        }]}>
        {!semCabecalho && (
          <CabecalhoV4 titulo={tituloGrande ? undefined : titulo} tema={tema} direita={direita} onVoltar={onVoltar}
            icone={icone} alinhamento={alinhamento} semVoltar={semVoltar} desabilitado={cabecalhoDesabilitado}
            variante={escura ? 'imersiva' : undefined} />
        )}
        {tituloGrande ? <TituloGrande titulo={tituloGrande} subtitulo={subtitulo} antes={antesDoTitulo} tema={tema} /> : null}
        <View style={[styles.corpo, { gap }]}>{children}</View>
      </ScrollView>
      {rodape ? <RodapeFixo tema={tema} onAltura={definirAlturaRodape}>{rodape}</RodapeFixo> : null}
    </View>
  );
}

/**
 * Sheet (folha inferior) do V4: fundo `fundo`, raio 32 em cima, alça 40 × 4, título + subtítulo e X.
 * Sobe em 450 ms; fecha arrastando para baixo (alça/cabeçalho), pelo X ou tocando no fundo escurecido.
 * Uso por rota: `destino` (volta para ela). Uso como componente: `visivel` + `onFechar`.
 */
export function FolhaV4({ titulo, subtitulo, children, destino, visivel = true, onFechar, rodape, bloqueada = false }) {
  const tema = useTema();
  const insets = useSafeAreaInsets();
  const reduzir = useMovimentoReduzido();
  const [montada, definirMontada] = useState(visivel);
  const [visivelAnterior, definirVisivelAnterior] = useState(visivel);
  // Ao abrir, monta já nesta renderização (padrão "ajustar estado quando a prop muda").
  if (visivel !== visivelAnterior) {
    definirVisivelAnterior(visivel);
    if (visivel && !montada) definirMontada(true);
  }
  const [altura, definirAltura] = useState(0);
  const { height: alturaTela } = useWindowDimensions();
  const deslocamento = useSharedValue(1);
  const arrasto = useSharedValue(0);

  const fecharDeFato = () => {
    definirMontada(false);
    if (onFechar) onFechar();
    else voltarPara(destino);
  };

  const animarSaida = () => {
    if (reduzir) { fecharDeFato(); return; }
    deslocamento.value = withTiming(1, { duration: movimento.duracao.sheet, easing: curvaSheet }, (fim) => {
      if (fim) runOnJS(fecharDeFato)();
    });
  };

  const pedirFechar = () => { if (!bloqueada) animarSaida(); };

  useEffect(() => {
    if (visivel) {
      arrasto.value = 0;
      deslocamento.value = reduzir ? 0 : withTiming(0, { duration: movimento.duracao.sheet, easing: curvaSheet });
    } else if (montada) {
      deslocamento.value = withTiming(1, { duration: movimento.duracao.sheet, easing: curvaSheet }, (fim) => {
        if (fim) runOnJS(definirMontada)(false);
      });
    }
  }, [visivel]); // eslint-disable-line react-hooks/exhaustive-deps

  const gesto = Gesture.Pan()
    .enabled(!bloqueada)
    .activeOffsetY(espaco.x2)
    .onUpdate((evento) => { arrasto.set(Math.max(0, evento.translationY)); })
    .onEnd((evento) => {
      if (evento.translationY > medida.sheet.arrastarFechar || evento.velocityY > medida.sheet.velocidadeFechar) {
        runOnJS(animarSaida)();
      } else {
        arrasto.set(withSpring(0, { dampingRatio: 0.9, duration: movimento.duracao.sheet }));
      }
    });

  const folhaAnimada = useAnimatedStyle(() => ({
    transform: [{ translateY: deslocamento.value * (altura || alturaTela) + arrasto.value }],
  }));
  const fundoAnimado = useAnimatedStyle(() => ({
    opacity: (1 - deslocamento.value) * (altura ? 1 - Math.min(arrasto.value / altura, 1) : 1),
  }));

  if (!montada) return null;

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={pedirFechar}>
      <GestureHandlerRootView style={styles.tela}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.fundoFolha, { paddingTop: insets.top }]}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: tema.sobreposicao }, fundoAnimado]}>
            <Tocavel accessibilityRole="button" accessibilityLabel="Fechar" style={StyleSheet.absoluteFill}
              escala={false} onPress={pedirFechar} />
          </Animated.View>
          <Animated.View accessibilityViewIsModal onLayout={(evento) => definirAltura(evento.nativeEvent.layout.height)}
            style={[styles.folha, {
              backgroundColor: tema.fundo, paddingBottom: Math.max(espaco.x6, insets.bottom),
              paddingLeft: medida.sheet.padding + insets.left, paddingRight: medida.sheet.padding + insets.right,
            }, folhaAnimada]}>
            <GestureDetector gesture={gesto}>
              <View>
                <View style={styles.areaAlca}>
                  <View style={[styles.alca, { backgroundColor: tema.alcaSheet }]} />
                </View>
                <View style={styles.cabecalhoFolha}>
                  <View style={styles.flexivel}>
                    <Text accessibilityRole="header" style={[tipo.secao, { color: tema.tinta }]}>{titulo}</Text>
                    {subtitulo ? <Text style={[tipo.corpo, styles.subtituloFolha, { color: tema.tintaSuave }]}>{subtitulo}</Text> : null}
                  </View>
                  <BotaoIcone tema={tema} nome="close" rotulo="Fechar" onPress={pedirFechar} desabilitado={bloqueada} />
                </View>
              </View>
            </GestureDetector>
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.rolagemFolha} contentContainerStyle={styles.corpoFolha}>
              {children}
            </ScrollView>
            {rodape ? <View style={styles.rodapeFolha}>{rodape}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** Grupo branco (raio 28) que agrupa linhas sem espaço entre elas. */
export function CartaoV4({ children, tema: temaProp, style, indice }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const cartao = <View style={[styles.cartao, { backgroundColor: tema.superficie }, style]}>{children}</View>;
  return indice == null ? cartao : <Entrada indice={indice}>{cartao}</Entrada>;
}

/**
 * Linha de lista (64): lead opcional de 40 (ícone em círculo, avatar ou mídia de produto), título `corpo` (1 linha),
 * subtítulo `apoio` com selo antes dele, valor `corpoForte` tabular à direita e chevron quando navega.
 * A divisória começa em 72 (com lead) ou 16 (sem lead) e não aparece na primeira linha.
 */
export function LinhaV4({
  tema: temaProp, rotulo, detalhe, valor, icone, cor, avatar, produto, onPress, divisoria, selo, risco = false,
  direita, linhasDetalhe = 1, valorEstilo, valorRiscado = false, iconeSolto = false, rotuloForte = false,
  lead: leadProprio, larguraLead = medida.lead, rotuloAcessivel,
}) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const temLead = Boolean(leadProprio || icone || avatar || produto);
  const lead = leadProprio ?? (icone ? (iconeSolto ? (
    <View style={styles.leadSolto}><Icone nome={icone} cor={tema.tinta} /></View>
  ) : <LeadIcone icone={icone} cor={risco ? tema.erro : cor} tema={tema} />)
    : avatar ? <Avatar nome={avatar.nome} destaque={avatar.destaque} tema={tema} />
      : produto ? <MidiaProduto nome={produto.nome} categoria={produto.categoria} corCard={produto.corCard} tamanho={medida.lead} tema={tema} /> : null);
  const conteudo = (
    <>
      {lead}
      <View style={styles.flexivel}>
        <Text numberOfLines={1} style={[rotuloForte || risco ? tipo.corpoForte : tipo.corpo, { color: risco ? tema.textoErro : tema.tinta }]}>
          {rotulo}
        </Text>
        {(detalhe || selo) ? (
          <View style={styles.linhaDetalhe}>
            {selo ? <Selo texto={selo.texto ?? selo} cor={selo.cor} tema={tema} /> : null}
            {detalhe ? <Text numberOfLines={linhasDetalhe} style={[tipo.apoio, styles.flexivel, { color: tema.tintaFraca }]}>{detalhe}</Text> : null}
          </View>
        ) : null}
      </View>
      {valor != null && (
        <Text numberOfLines={1} maxFontSizeMultiplier={1.3}
          style={[tipo.corpoForte, numero, styles.valor, { color: tema.tinta },
            valorRiscado && styles.riscado, valorEstilo]}>{valor}</Text>
      )}
      {direita}
      {onPress && <Icone nome="chev" tamanho={medida.icone.pequeno} traco={medida.traco.cabecalho} cor={tema.tintaMuitoFraca} />}
    </>
  );
  const divisor = divisoria ? (
    <View style={[styles.divisoria, { left: temLead ? espaco.x4 + larguraLead + espaco.x4 : espaco.x4, backgroundColor: tema.linha }]} />
  ) : null;
  return onPress ? (
    <Tocavel accessibilityRole="button" accessibilityLabel={rotuloAcessivel} escala={false} onPress={onPress} style={styles.linhaItem}>{divisor}{conteudo}</Tocavel>
  ) : <View style={styles.linhaItem}>{divisor}{conteudo}</View>;
}

/** Fileira de opções de seleção única (chips). `segmentado` divide a largura igualmente. */
export function OpcoesV4({ tema, opcoes, valor, onChange, grupo, segmentado = false, quebrar = false }) {
  return <FileiraChips tema={tema} opcoes={opcoes} valor={valor} onChange={onChange} rotulo={grupo} segmentado={segmentado} quebrar={quebrar} />;
}

/** Nota em linha (raio 20, padding 16, gap 12) nos pares semânticos do tema. */
export function NotaV4({ tema: temaProp, children, cor, icone = 'info', acao }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const [fundo, tinta] = cor ?? tema.info;
  return (
    <View style={[styles.nota, { backgroundColor: fundo }]}>
      <Icone nome={icone} cor={tinta} />
      <View style={styles.flexivel}>
        <Text accessibilityLiveRegion="polite" style={[tipo.apoio, { color: tinta }]}>{children}</Text>
        {acao}
      </View>
    </View>
  );
}

/** Estados de uma consulta: esqueleto com a forma final, erro com "Tentar de novo", ou o conteúdo. */
export function ConsultaV4({ consulta, tema, children, esqueleto }) {
  if (consulta.carregando) return esqueleto ?? <EsqueletoLista />;
  if (consulta.erro) return (
    <View style={styles.erro}>
      <NotaV4 tema={tema} cor={tema?.erro} icone="alert">{consulta.erro.message || 'Não foi possível carregar.'}</NotaV4>
      <Botao variante="secundario" tamanho="medio" icone="sync" onPress={consulta.recarregar}>Tentar de novo</Botao>
    </View>
  );
  return children(consulta.dados);
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  flexivel: { flex: 1, minWidth: 0 },
  centro: { textAlign: 'center' },
  desabilitado: { opacity: opacidade.desabilitado },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2, minHeight: medida.cabecalho },
  botaoIcone: { width: medida.botaoIcone, height: medida.botaoIcone, borderRadius: medida.botaoIcone / 2, alignItems: 'center', justifyContent: 'center' },
  espacoIcone: { width: medida.botaoIcone, height: medida.botaoIcone },
  marcador: {
    position: 'absolute', top: espaco.x3, right: espaco.x3, width: espaco.x2 + espaco.x0_5, height: espaco.x2 + espaco.x0_5,
    borderRadius: espaco.x2, borderWidth: medida.bordaFoco,
  },
  tituloGrande: { marginTop: espaco.x4 },
  subtituloGrande: { marginTop: espaco.x2 },
  conteudo: { paddingHorizontal: grade.margem },
  corpo: { marginTop: espaco.x6 },
  cartao: { borderRadius: raio.r28, overflow: 'hidden' },
  valor: { flexShrink: 0 },
  riscado: { textDecorationLine: 'line-through' },
  linhaItem: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.x4,
    minHeight: medida.linha, paddingHorizontal: espaco.x4, paddingVertical: espaco.x3,
  },
  linhaDetalhe: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2, marginTop: espaco.x0_5 },
  leadSolto: { width: medida.icone.padrao, alignItems: 'center' },
  divisoria: { position: 'absolute', top: 0, right: 0, height: StyleSheet.hairlineWidth },
  nota: { borderRadius: raio.r20, padding: espaco.x4, flexDirection: 'row', gap: espaco.x3, alignItems: 'flex-start' },
  erro: { gap: espaco.x3 },
  fundoFolha: { flex: 1, justifyContent: 'flex-end' },
  folha: { maxHeight: '95%', borderTopLeftRadius: medida.sheet.raio, borderTopRightRadius: medida.sheet.raio, paddingTop: espaco.x3 },
  areaAlca: { minHeight: espaco.x4, alignItems: 'center' },
  alca: { width: medida.sheet.alca.largura, height: medida.sheet.alca.altura, borderRadius: medida.sheet.alca.altura / 2 },
  cabecalhoFolha: { flexDirection: 'row', alignItems: 'flex-start', gap: espaco.x4, marginTop: espaco.x4 },
  subtituloFolha: { marginTop: espaco.x1 },
  rolagemFolha: { flexGrow: 0, flexShrink: 1 },
  corpoFolha: { paddingTop: espaco.x6, gap: espaco.x6 },
  rodapeFolha: { paddingTop: espaco.x6, gap: espaco.x3 },
});
