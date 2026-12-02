import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, marca, medida, movimento, raio, sombra } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';
import { useMovimentoReduzido } from '../hooks/useMovimentoReduzido';
import { Tocavel } from './Tocavel';

const abas = [
  { id: 'inicio', rotulo: 'Início', icone: 'home-outline', iconeAtivo: 'home', rota: '/inicio' },
  { id: 'vender', rotulo: 'Vender', icone: 'cart-outline', iconeAtivo: 'cart', rota: '/vender' },
  { id: 'produtos', rotulo: 'Produtos', icone: 'cube-outline', iconeAtivo: 'cube', rota: '/produtos' },
  { id: 'analises', rotulo: 'Análises', icone: 'analytics-outline', iconeAtivo: 'analytics', rota: '/analises' },
  { id: 'ajustes', rotulo: 'Ajustes', icone: 'settings-outline', iconeAtivo: 'settings', rota: '/ajustes' },
];
/**
 * Barra flutuante em cápsula com indicador circular deslizante.
 * Vender e Análises abrem em tela cheia (push), sem a barra.
 */
export default function BarraNavegacao({ abaAtiva, aoSelecionarAtiva, aoAdicionarProduto, aplicarAreaSegura = true, onNavegar }) {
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
          backgroundColor: tema.nome === 'escuro' ? tema.navFundo : '#101115',
          borderColor: tema.nome === 'escuro' ? tema.linha : 'transparent',
          boxShadow: sombra[tema.nome].nav,
        },
      ]}
    >
      {larguraItem > 0 && abaAtiva && (
        <Animated.View pointerEvents="none"
          style={[styles.pilula, { width: medida.nav.item, left: medida.nav.padding + (larguraItem - medida.nav.item) / 2, top: medida.nav.padding,
            backgroundColor: abaAtiva === 'produtos' ? marca.roxo : tema.nome === 'escuro' ? tema.cta : '#FFFFFF' }, pilula]} />
      )}
      {abas.map(({ id, rotulo, icone, iconeAtivo, rota }) => {
        const ativa = id === abaAtiva;
        const acaoNovoProduto = id === 'produtos' && ativa && aoAdicionarProduto;
        const iconeExibido = acaoNovoProduto ? 'add' : ativa ? iconeAtivo : icone;
        const tinta = acaoNovoProduto
          ? '#FFFFFF'
          : ativa
          ? tema.nome === 'escuro' ? tema.ctaTexto : '#101115'
          : tema.nome === 'escuro' ? tema.navInativo : '#FFFFFF';

        return (
          <Tocavel
            key={id}
            accessibilityRole="tab"
            accessibilityLabel={acaoNovoProduto ? 'Novo produto' : rotulo}
            accessibilityState={{ selected: ativa, disabled: Boolean(acaoNovoProduto && !aoAdicionarProduto) }}
            haptico
            escala={false}
            onPress={() => {
              if (acaoNovoProduto) {
                aoAdicionarProduto();
              } else if (ativa) {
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
            <Ionicons name={iconeExibido} size={medida.nav.icone} color={tinta} />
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
