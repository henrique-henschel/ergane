import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, grade, medida, raio, sombra, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';
import { Icone } from '../screens/acesso/componentes';

const abas = [
  { id: 'inicio', rotulo: 'Início', icone: 'home', rota: '/inicio' },
  { id: 'vender', rotulo: 'Vender', icone: 'sell', rota: '/vender' },
  { id: 'produtos', rotulo: 'Produtos', icone: 'box', rota: '/produtos' },
  { id: 'analises', rotulo: 'Análises', icone: 'chart', rota: '/analises' },
  { id: 'ajustes', rotulo: 'Ajustes', icone: 'sliders', rota: '/ajustes' },
];

export default function BarraNavegacao({ abaAtiva, aoSelecionarAtiva, aplicarAreaSegura = true, onNavegar }) {
  const tema = useTema();
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.nav,
        {
          bottom: Math.max(insets.bottom, espaco.x4),
          left: grade.margem + (aplicarAreaSegura ? insets.left : 0),
          right: grade.margem + (aplicarAreaSegura ? insets.right : 0),
          backgroundColor: tema.navFundo,
          borderColor: tema.preenchimento,
          boxShadow: sombra[tema.nome].nav,
        },
      ]}
    >
      {abas.map(({ id, rotulo, icone, rota }) => {
        const ativa = id === abaAtiva;
        const tinta = ativa ? tema.destaqueTexto : tema.navInativo;

        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityLabel={rotulo}
            accessibilityState={{ selected: ativa }}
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
            style={[styles.aba, ativa && { backgroundColor: tema.destaque }]}
          >
            <Icone nome={icone} cor={tinta} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[ativa ? tipo.navAtivo : tipo.nav, { color: tinta }]}>
              {rotulo}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    position: 'absolute',
    height: medida.nav.altura,
    paddingHorizontal: espaco.x1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: raio.r32,
    borderWidth: StyleSheet.hairlineWidth,
  },
  aba: {
    flex: 1,
    minWidth: 0,
    height: medida.nav.item,
    borderRadius: raio.r26,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
