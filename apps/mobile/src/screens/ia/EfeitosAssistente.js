import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { espaco, marca, medida, raio, temas, tipo } from '../../../theme';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';

const CaminhoAnimado = Animated.createAnimatedComponent(Path);
const ETAPAS = ['Pensando…', 'Planejando…', 'Preparando a resposta…'];

function BorderBeam({ largura, altura }) {
  const reduzir = useMovimentoReduzido();
  const [progresso] = useState(() => new Animated.Value(0));
  const margem = 1.5;
  const raioBorda = raio.r26 - margem;
  const perimetro = 2 * (largura + altura - 4 * margem - 4 * raioBorda) + 2 * Math.PI * raioBorda;
  const l = margem;
  const r = largura - margem;
  const b = altura - margem;
  const a = raioBorda;
  const caminho = `M ${l + a} ${l} H ${r - a} Q ${r} ${l} ${r} ${l + a} V ${b - a} Q ${r} ${b} ${r - a} ${b} H ${l + a} Q ${l} ${b} ${l} ${b - a} V ${l + a} Q ${l} ${l} ${l + a} ${l} Z`;

  useEffect(() => {
    progresso.setValue(0);
    if (reduzir || Platform.OS === 'web' || perimetro <= 0) return undefined;
    const ciclo = Animated.loop(Animated.timing(progresso, {
      toValue: 1, duration: 5800, easing: Easing.linear, useNativeDriver: false, isInteraction: false,
    }));
    ciclo.start();
    return () => ciclo.stop();
  }, [reduzir, perimetro, progresso]);

  if (largura < 2 * raio.r26 || altura < 2 * raio.r26) return null;
  const comprimento = perimetro * 0.14;
  const deslocamento = progresso.interpolate({ inputRange: [0, 1], outputRange: [0, -perimetro] });
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.borda]}>
      <Svg width={largura} height={altura}
        accessible={Platform.OS === 'web' ? undefined : false} aria-hidden="true">
        <Path d={caminho} fill="none" stroke={marca.roxo} strokeOpacity={0.64} />
        {!reduzir && Platform.OS !== 'web' && (
          <>
            <CaminhoAnimado d={caminho} fill="none" stroke={marca.roxo} strokeWidth={4}
              strokeOpacity={0.5} strokeLinecap="round" strokeDasharray={[comprimento, perimetro - comprimento]}
              strokeDashoffset={deslocamento} />
            <CaminhoAnimado d={caminho} fill="none" stroke={marca.lavanda} strokeWidth={1.5}
              strokeLinecap="round" strokeDasharray={[comprimento, perimetro - comprimento]}
              strokeDashoffset={deslocamento} />
          </>
        )}
      </Svg>
    </View>
  );
}

export function VidroAssistente({ alvo, children }) {
  const [area, definirArea] = useState({ width: 0, height: 0 });
  const nativo = Platform.OS === 'ios' && isLiquidGlassAvailable();
  return (
    <View style={styles.vidro} onLayout={({ nativeEvent }) => definirArea(nativeEvent.layout)}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {nativo ? <GlassView glassEffectStyle="regular" colorScheme="dark" style={StyleSheet.absoluteFill} />
          : <BlurView blurTarget={alvo} blurMethod="dimezisBlurViewSdk31Plus"
              tint="dark" intensity={48} style={StyleSheet.absoluteFill} />}
      </View>
      <View style={styles.conteudo}>{children}</View>
      <BorderBeam largura={area.width} altura={area.height} />
    </View>
  );
}

export function ThinkingOrb({ preparando }) {
  const reduzir = useMovimentoReduzido();
  const [pulso] = useState(() => new Animated.Value(0));
  const [etapa, definirEtapa] = useState(0);

  useEffect(() => {
    if (reduzir) return undefined;
    const ciclo = Animated.loop(Animated.sequence([1, 0].map((toValue) => Animated.timing(pulso, {
      toValue, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false,
    }))));
    ciclo.start();
    return () => {
      ciclo.stop();
      pulso.setValue(0);
    };
  }, [pulso, reduzir]);

  useEffect(() => {
    if (!preparando) return undefined;
    const intervalo = setInterval(() => definirEtapa((indice) => (indice + 1) % ETAPAS.length), 3600);
    return () => clearInterval(intervalo);
  }, [preparando]);

  return (
    <View style={styles.pensamento}>
      <Animated.View accessible={false} style={{
        transform: [{ scale: pulso.interpolate({ inputRange: [0, 1], outputRange: [0.84, 1.12] }) }],
      }}>
        <Svg width={32} height={32} viewBox="0 0 32 32">
          <Defs>
            <RadialGradient id="orb" cx="37%" cy="30%" r="70%">
              <Stop offset="0" stopColor={temas.escuro.tinta} />
              <Stop offset="0.28" stopColor={marca.lavanda} />
              <Stop offset="0.64" stopColor={marca.roxo} />
              <Stop offset="1" stopColor={marca.lavandaTexto} />
            </RadialGradient>
          </Defs>
          <Circle cx={16} cy={16} r={15} fill={marca.roxo} opacity={0.22} />
          <Circle cx={16} cy={16} r={11} fill="url(#orb)" />
        </Svg>
      </Animated.View>
      <Text accessibilityLiveRegion="polite" style={[tipo.apoio, { color: temas.escuro.tintaSuave }]}>
        {preparando ? ETAPAS[etapa] : 'Respondendo…'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  vidro: { minHeight: medida.botao, borderRadius: raio.r26, overflow: 'hidden', backgroundColor: temas.escuro.preenchimento },
  conteudo: { flexDirection: 'row', alignItems: 'center', gap: espaco.x1, padding: espaco.x1, zIndex: 1 },
  borda: { zIndex: 2 },
  pensamento: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2 },
});
