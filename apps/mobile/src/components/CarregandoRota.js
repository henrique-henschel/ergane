import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { espaco, raio, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';

/** Espera de uma rota que ainda busca seus dados (ex.: produto aberto por deep link). */
export default function CarregandoRota({ erro, onTentar, onVoltar }) {
  const tema = useTema();

  if (!erro) {
    return (
      <View style={[styles.tela, { backgroundColor: tema.fundo }]}>
        <ActivityIndicator color={tema.tinta} accessibilityLabel="Carregando" />
      </View>
    );
  }

  return (
    <View style={[styles.tela, { backgroundColor: tema.fundo }]}>
      <Text accessibilityLiveRegion="polite" style={[tipo.corpo, { color: tema.tintaSuave }]}>{erro}</Text>
      <Pressable accessibilityRole="button" onPress={onTentar} style={[styles.botao, { backgroundColor: tema.cta }]}>
        <Text style={[tipo.corpoForte, { color: tema.ctaTexto }]}>Tentar de novo</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onVoltar} style={styles.botao}>
        <Text style={[tipo.corpoForte, { color: tema.tinta }]}>Voltar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, justifyContent: 'center', paddingHorizontal: espaco.x6, gap: espaco.x3 },
  botao: { minHeight: 56, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
});
