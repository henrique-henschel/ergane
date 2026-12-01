import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, medida, movimento, numero, opacidade, raio, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';
import { useMovimentoReduzido } from '../hooks/useMovimentoReduzido';
import { formatarCentavos } from '../utils/dinheiro';
import { Tocavel } from './Tocavel';

// Ponto do degradê do rodapé em que o fundo fica sólido (design: 32%).
const DEGRADE_SOLIDO = 0.32;

/**
 * Rodapé fixo com ação: absoluto na base, padding 24, base = max(insets.bottom, 24), gap 12, e degradê do fundo
 * transparente para sólido, para o conteúdo "sumir" atrás do botão. `onAltura` informa a altura ao conteúdo rolável.
 */
export function RodapeFixo({ children, onAltura, tema: temaProp, style }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  const { bottom, left, right } = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" onLayout={(evento) => onAltura?.(evento.nativeEvent.layout.height)}
      style={[styles.rodape, {
        paddingBottom: Math.max(bottom, espaco.x6), paddingLeft: grade.margem + left, paddingRight: grade.margem + right,
      }, style]}>
      <LinearGradient pointerEvents="none" colors={[`${tema.fundo}00`, tema.fundo]} locations={[0, DEGRADE_SOLIDO]}
        style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

/** Valor principal (40 px) com centavos em `tintaMuitoFraca`. Recebe centavos inteiros ou null ("—"). */
export function ValorDinheiro({ centavos, cor, corCentavos, tamanho = 'dinheiro', oculto = false, style }) {
  const tema = useTema();
  const texto = centavos == null ? '—' : formatarCentavos(centavos);
  const [inteiro, decimais] = texto.split(',');
  const estilo = tamanho === 'dinheiro' ? tipo.dinheiro : { ...tipo.secao, ...numero };
  return (
    <Text accessibilityLabel={oculto ? 'Valor oculto' : texto} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}
      maxFontSizeMultiplier={1.2} style={[estilo, { color: cor ?? tema.tinta }, style]}>
      {oculto ? 'R$ ••••' : inteiro}
      {!oculto && decimais != null && <Text style={{ color: corCentavos ?? tema.tintaMuitoFraca }}>,{decimais}</Text>}
    </Text>
  );
}

/** Bloco de carregamento com a forma final (raio 28 em `elevada`), pulsando de leve. */
export function Esqueleto({ altura = medida.linha, largura = '100%', arredondado = raio.r28, style }) {
  const tema = useTema();
  const reduzir = useMovimentoReduzido();
  const pulso = useSharedValue(1);
  useEffect(() => {
    if (reduzir) return;
    pulso.value = withRepeat(withTiming(opacidade.esqueleto, { duration: movimento.duracao.pulso, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [pulso, reduzir]);
  const animado = useAnimatedStyle(() => ({ opacity: pulso.value }));
  return (
    <Animated.View accessibilityLabel="Carregando" accessible
      style={[{ height: altura, width: largura, borderRadius: arredondado, backgroundColor: tema.elevada }, animado, style]} />
  );
}

/** Lista de esqueletos (grupo de linhas). */
export function EsqueletoLista({ linhas = 4 }) {
  return (
    <View style={styles.esqueletoLista}>
      <Esqueleto altura={medida.linha * linhas} />
    </View>
  );
}

/** Título de seção: 32 antes, 16 depois; link pequeno opcional à direita. */
export function TituloSecao({ titulo, subtitulo, acao, onAcao, tema: temaProp, primeiro = false, style }) {
  const temaAtivo = useTema();
  const tema = temaProp ?? temaAtivo;
  return (
    <View style={[styles.secao, primeiro && styles.secaoPrimeira, style]}>
      <View style={styles.secaoTexto}>
        <Text accessibilityRole="header" numberOfLines={1} style={[tipo.secao, { color: tema.tinta }]}>{titulo}</Text>
        {subtitulo ? <Text style={[tipo.apoio, { color: tema.tintaFraca }]}>{subtitulo}</Text> : null}
      </View>
      {acao ? (
        <Tocavel accessibilityRole="button" onPress={onAcao} style={styles.secaoAcao} hitSlop={espaco.x2}>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[tipo.apoioForte, { color: tema.tintaFraca }]}>{acao}</Text>
        </Tocavel>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  rodape: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: espaco.x6, gap: espaco.x3 },
  esqueletoLista: { gap: espaco.x4 },
  secao: {
    marginTop: grade.secaoTopo, marginBottom: grade.secaoConteudo,
    flexDirection: 'row', alignItems: 'center', gap: espaco.x2,
  },
  secaoPrimeira: { marginTop: 0 },
  secaoTexto: { flex: 1, minWidth: 0, gap: espaco.x1 },
  secaoAcao: { minHeight: medida.alvoMinimo, justifyContent: 'center', flexShrink: 0 },
});
