import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, medida, movimento, raio, sombra, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';
import { useMovimentoReduzido } from '../hooks/useMovimentoReduzido';
import { Icone } from '../screens/acesso/componentes';
import { Tocavel } from './Tocavel';

const abas = [
  { id: 'inicio', rotulo: 'Início', icone: 'home', rota: '/inicio' },
  { id: 'vender', rotulo: 'Vender', icone: 'sell', rota: '/vender' },
  { id: 'produtos', rotulo: 'Produtos', icone: 'box', rota: '/produtos' },
  { id: 'analises', rotulo: 'Análises', icone: 'chart', rota: '/analises' },
  { id: 'ajustes', rotulo: 'Ajustes', icone: 'sliders', rota: '/ajustes' },
];
// Intensidade do vidro (expo-blur) sob o fundo translúcido da barra.
const INTENSIDADE_VIDRO = 36;

/**
 * Barra flutuante (64, raio 32) com vidro. A pílula da aba ativa desliza entre os itens.
 * Vender e Análises abrem em tela cheia (push), sem a barra.
 */
export default function BarraNavegacao({ abaAtiva, aoSelecionarAtiva, aplicarAreaSegura = true, onNavegar }) {
  const tema = useTema();
  const insets = useSafeAreaInsets();
  const reduzir = useMovimentoReduzido();
  const [largura, definirLargura] = useState(0);
  const indiceAtivo = Math.max(0, abas.findIndex(({ id }) => id === abaAtiva));
  const larguraItem = largura ? (largura - medida.nav.padding * 2) / abas.length : 0;
  const posicao = useSharedValue(indiceAtivo);

  useEffect(() => {
    posicao.value = reduzir ? indiceAtivo : withSpring(indiceAtivo, { dampingRatio: 0.85, duration: movimento.duracao.entrada });
  }, [indiceAtivo, posicao, reduzir]);

  const pilula = useAnimatedStyle(() => ({ transform: [{ translateX: posicao.value * larguraItem }] }));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(evento) => definirLargura(evento.nativeEvent.layout.width)}
      style={[
        styles.nav,
        {
          bottom: Math.max(insets.bottom, espaco.x4),
          left: grade.margem + (aplicarAreaSegura ? insets.left : 0),
          right: grade.margem + (aplicarAreaSegura ? insets.right : 0),
          borderColor: tema.preenchimento,
          boxShadow: sombra[tema.nome].nav,
        },
      ]}
    >
      <BlurView intensity={INTENSIDADE_VIDRO} tint={tema.nome === 'escuro' ? 'dark' : 'light'} style={[StyleSheet.absoluteFill, styles.vidro]} />
      <View style={[StyleSheet.absoluteFill, styles.vidro, { backgroundColor: tema.navFundo }]} />
      {larguraItem > 0 && abaAtiva && (
        <Animated.View pointerEvents="none"
          style={[styles.pilula, { width: larguraItem, left: medida.nav.padding, top: medida.nav.padding, backgroundColor: tema.destaque }, pilula]} />
      )}
      {abas.map(({ id, rotulo, icone, rota }) => {
        const ativa = id === abaAtiva;
        const tinta = ativa ? tema.destaqueTexto : tema.navInativo;

        return (
          <Tocavel
            key={id}
            accessibilityRole="tab"
            accessibilityLabel={rotulo}
            accessibilityState={{ selected: ativa }}
            haptico
            onPress={() => {
              if (ativa) {
                aoSelecionarAtiva?.();
              } else if (onNavegar) {
                onNavegar(id);
              } else if (id === 'vender' || id === 'analises') {
                router.push(rota);
              } else {
                router.navigate(rota);
              }
            }}
            style={styles.aba}
          >
            <Icone nome={icone} cor={tinta} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[ativa ? tipo.navAtivo : tipo.nav, { color: tinta }]}>
              {rotulo}
            </Text>
          </Tocavel>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    position: 'absolute',
    height: medida.nav.altura,
    paddingHorizontal: medida.nav.padding,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: raio.r32,
    borderWidth: StyleSheet.hairlineWidth,
  },
  vidro: { borderRadius: raio.r32, overflow: 'hidden' },
  pilula: { position: 'absolute', height: medida.nav.item, borderRadius: medida.nav.item / 2 },
  aba: {
    flex: 1,
    minWidth: 0,
    height: medida.nav.item,
    borderRadius: medida.nav.item / 2,
    justifyContent: 'center',
    alignItems: 'center',
    gap: espaco.x0_5,
  },
});
