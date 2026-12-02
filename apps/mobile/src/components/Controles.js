import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { SELOS, espaco, grade, medida, movimento, numero, opacidade, raio, sombra, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';
import { useMovimentoReduzido } from '../hooks/useMovimentoReduzido';
import { Icone } from '../screens/acesso/componentes';
import { Rebote } from './Movimento';
import { Tocavel } from './Tocavel';

/** Chip de filtro (44). Selecionado: fundo `selecao`. Normal: superfície e texto `tintaSuave`. */
export function Chip({ children, selecionado = false, onPress, desabilitado = false, icone, tema: temaProp, papel = 'button', flexivel = false }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const cor = selecionado ? tema.selecaoTexto : tema.tintaSuave;
  return (
    <Tocavel
      accessibilityRole={papel}
      accessibilityState={papel === 'radio' ? { checked: selecionado, disabled: desabilitado } : { selected: selecionado, disabled: desabilitado }}
      disabled={desabilitado}
      haptico
      onPress={onPress}
      style={[styles.chip, flexivel && styles.flexivel, { backgroundColor: selecionado ? tema.selecao : tema.superficie },
        desabilitado && styles.desabilitado]}
    >
      {icone && <Icone nome={icone} cor={cor} tamanho={medida.icone.pequeno} traco={medida.traco.botao} />}
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[tipo.apoioForte, { color: cor }]}>{children}</Text>
    </Tocavel>
  );
}

/**
 * Fileira de chips. Por padrão rola na horizontal e sangra até a borda (margem −24 / padding 24).
 * `quebrar` mantém em linhas (sheets estreitas); `segmentado` divide a largura em partes iguais.
 */
export function FileiraChips({ opcoes, valor, onChange, rotulo, quebrar = false, segmentado = false, tema, sangria = grade.margem }) {
  const itens = opcoes.map(({ id, rotulo: texto, desabilitado, icone }) => (
    <Chip key={String(id)} papel="radio" selecionado={id === valor} desabilitado={desabilitado} icone={icone}
      tema={tema} flexivel={segmentado} onPress={() => onChange(id)}>{texto}</Chip>
  ));
  if (segmentado || quebrar) {
    return (
      <View accessibilityRole="radiogroup" accessibilityLabel={rotulo}
        style={[styles.fileira, quebrar && !segmentado && styles.quebrar]}>{itens}</View>
    );
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      accessibilityRole="radiogroup" accessibilityLabel={rotulo}
      style={{ marginHorizontal: -sangria }} contentContainerStyle={[styles.fileira, { paddingHorizontal: sangria }]}>
      {itens}
    </ScrollView>
  );
}

/** Selo de situação (24): texto sempre visível; cor de `SELOS` (fallback neutro). */
export function Selo({ texto, cor, tema: temaProp, grande = false }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const doSelo = SELOS[texto]?.[tema.nome];
  const [fundo, tinta] = cor ?? (doSelo ? [doSelo.fundo, doSelo.tinta] : tema.neutro);
  return (
    <View style={[styles.selo, grande && styles.seloGrande, { backgroundColor: fundo }]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[grande ? tipo.apoioForte : tipo.selo, { color: tinta }]}>{texto}</Text>
    </View>
  );
}

/**
 * Stepper − n +. Variantes: `escuro` (sobre a mídia do card, fundo `selecao`), `suave` (linhas, fundo `preenchimento`),
 * `grande` (sheet de estoque: círculos de 56).
 */
export function Stepper({ valor, onMenos, onMais, rotulo, variante = 'suave', minimo = 0, maximo, tema: temaProp, texto }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const escuro = variante === 'escuro';
  const grande = variante === 'grande';
  const tinta = escuro ? tema.selecaoTexto : tema.tinta;
  const podeMenos = valor > minimo;
  const podeMais = maximo == null || valor < maximo;
  const lado = grande ? medida.stepper.grande : medida.stepper.botao;

  function botao(icone, onPress, habilitado, descricao, principal) {
    const corIcone = escuro && icone === 'plus' ? tema.destaque : grande && principal ? tema.ctaIcone : tinta;
    return (
      <Tocavel accessibilityRole="button" accessibilityLabel={`${descricao} ${rotulo}`}
        accessibilityState={{ disabled: !habilitado }} disabled={!habilitado} haptico onPress={onPress}
        style={[styles.passo, { width: lado, height: lado },
          grande && { borderRadius: lado / 2, backgroundColor: principal ? tema.cta : tema.preenchimento },
          !habilitado && styles.desabilitado]}>
        <Icone nome={icone} cor={corIcone} tamanho={grande ? medida.icone.padrao : medida.icone.pequeno} traco={medida.traco.stepper} />
      </Tocavel>
    );
  }

  return (
    <View accessibilityRole="adjustable" accessibilityLabel={rotulo}
      accessibilityValue={valor == null ? undefined : { now: valor }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === 'increment' && podeMais) onMais();
        if (nativeEvent.actionName === 'decrement' && podeMenos) onMenos();
      }}
      style={[styles.stepper, !grande && { backgroundColor: escuro ? tema.selecao : tema.preenchimento }, escuro && styles.stepperLargo, grande && styles.stepperGrande]}>
      {botao('minus', onMenos, podeMenos, 'Diminuir', false)}
      {texto ?? (
        <Rebote chave={valor} style={styles.valorStepper}>
          <Text maxFontSizeMultiplier={1.3} style={[tipo.corpoForte, numero, { color: tinta }]}>{valor}</Text>
        </Rebote>
      )}
      {botao('plus', onMais, podeMais, 'Aumentar', true)}
    </View>
  );
}

/**
 * Interruptor 52 × 32 com botão de 28 que desliza 20 px (mola leve, 300 ms).
 * `decorativo`: só o desenho, quando a linha inteira já é o switch acessível.
 */
export function Interruptor({ ligado, onChange, rotulo, desabilitado = false, decorativo = false, tema: temaProp }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const reduzir = useMovimentoReduzido();
  const posicao = useSharedValue(ligado ? 1 : 0);
  useEffect(() => {
    posicao.value = reduzir ? (ligado ? 1 : 0)
      : withSpring(ligado ? 1 : 0, { duration: movimento.duracao.interruptor, dampingRatio: 0.8 });
  }, [ligado, posicao, reduzir]);
  const botao = useAnimatedStyle(() => ({ transform: [{ translateX: posicao.value * medida.interruptor.curso }] }));
  const trilho = useAnimatedStyle(() => ({
    backgroundColor: posicao.value > 0.5 ? tema.interruptorOn : tema.interruptorOff,
  }));

  const desenho = (
    <Animated.View style={[styles.trilho, trilho]}>
      <Animated.View style={[styles.botaoInterruptor, { backgroundColor: tema.interruptorBotao, boxShadow: sombra[tema.nome].interruptor }, botao]} />
    </Animated.View>
  );
  if (decorativo) return <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>{desenho}</View>;

  return (
    <Tocavel accessibilityRole="switch" accessibilityLabel={rotulo} accessibilityState={{ checked: ligado, disabled: desabilitado }}
      disabled={desabilitado || !onChange} haptico escala={false} onPress={() => onChange?.(!ligado)}
      hitSlop={(medida.alvoMinimo - medida.interruptor.altura) / 2}
      style={desabilitado && styles.desabilitado}>
      {desenho}
    </Tocavel>
  );
}

/** Indicador de rádio (24): anel `tintaMuitoFraca`; marcado = disco `tinta` com miolo. */
export function Radio({ marcado, tema: temaProp }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const escala = useSharedValue(marcado ? 1 : 0);
  useEffect(() => { escala.value = withTiming(marcado ? 1 : 0, { duration: movimento.duracao.toque }); }, [escala, marcado]);
  const miolo = useAnimatedStyle(() => ({ transform: [{ scale: escala.value }], opacity: escala.value }));
  return (
    <View importantForAccessibility="no" style={[styles.radio, { borderColor: marcado ? tema.tinta : tema.tintaMuitoFraca }]}>
      <Animated.View style={[styles.radioMiolo, { backgroundColor: tema.tinta }, miolo]} />
    </View>
  );
}

/** Cartão de opção com rádio (Quando acabar, Conflito, Exportar). */
export function OpcaoRadio({ titulo, descricao, marcado, onPress, desabilitado, tema: temaProp }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  return (
    <Tocavel accessibilityRole="radio" accessibilityState={{ checked: marcado, disabled: desabilitado }} haptico
      disabled={desabilitado} onPress={onPress}
      style={[styles.opcao, { backgroundColor: marcado ? tema.elevada : tema.superficie, borderColor: marcado ? tema.tinta : tema.linha },
        desabilitado && styles.desabilitado]}>
      <Radio marcado={marcado} tema={tema} />
      <View style={styles.flexivel}>
        <Text style={[tipo.corpoForte, { color: tema.tinta }]}>{titulo}</Text>
        {descricao ? <Text style={[tipo.apoio, { color: tema.tintaSuave }]}>{descricao}</Text> : null}
      </View>
    </Tocavel>
  );
}

const styles = StyleSheet.create({
  flexivel: { flex: 1, minWidth: 0 },
  desabilitado: { opacity: opacidade.desabilitado },
  chip: {
    minHeight: medida.chip, paddingHorizontal: medida.chipPadding, borderRadius: medida.chip / 2,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espaco.x2,
  },
  fileira: { flexDirection: 'row', gap: espaco.x2 },
  quebrar: { flexWrap: 'wrap' },
  selo: {
    minHeight: medida.selo, paddingHorizontal: medida.seloPadding, borderRadius: medida.selo / 2,
    justifyContent: 'center', alignSelf: 'flex-start', flexShrink: 0,
  },
  seloGrande: { minHeight: medida.cardProduto.seloAltura, borderRadius: medida.cardProduto.seloRaio },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: medida.stepper.altura / 2, height: medida.stepper.altura },
  stepperLargo: { justifyContent: 'space-between' },
  stepperGrande: { height: medida.stepper.grande, justifyContent: 'space-between', flex: 1 },
  passo: { alignItems: 'center', justifyContent: 'center' },
  valorStepper: { minWidth: espaco.x6, alignItems: 'center', flexShrink: 0 },
  trilho: {
    width: medida.interruptor.largura, height: medida.interruptor.altura, borderRadius: medida.interruptor.altura / 2,
    padding: medida.interruptor.padding, justifyContent: 'center',
  },
  botaoInterruptor: {
    width: medida.interruptor.botao, height: medida.interruptor.botao, borderRadius: medida.interruptor.botao / 2,
  },
  radio: {
    width: espaco.x6, height: espaco.x6, borderRadius: espaco.x3, borderWidth: medida.bordaFoco,
    alignItems: 'center', justifyContent: 'center',
  },
  radioMiolo: { width: espaco.x3, height: espaco.x3, borderRadius: espaco.x2 },
  opcao: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.x4, padding: espaco.x4,
    borderRadius: raio.r20, borderWidth: medida.bordaSelecao, minHeight: medida.linha,
  },
});
