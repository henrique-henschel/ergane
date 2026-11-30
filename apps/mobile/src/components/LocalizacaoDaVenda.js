import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { espaco, medida, raio, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';

export default function LocalizacaoDaVenda({
  mensagem, registrada, ocupada, desabilitada, rotuloAcao, onAcao,
}) {
  const tema = useTema();
  const [fundo, tinta] = registrada ? tema.sucesso : tema.neutro;
  return (
    <View style={[styles.cartao, { backgroundColor: tema.superficie }]}>
      <View style={[styles.icone, { backgroundColor: fundo }]} importantForAccessibility="no">
        {ocupada ? <ActivityIndicator color={tinta} /> : (
          <MaterialCommunityIcons name={registrada ? 'map-marker-check-outline' : 'map-marker-outline'}
            size={medida.nav.icone} color={tinta} />
        )}
      </View>
      <View style={styles.texto}>
        <Text accessibilityRole="header" style={[tipo.corpoForte, { color: tema.tinta }]}>Localização da venda</Text>
        <Text accessibilityLiveRegion="polite" style={[tipo.apoio, { color: tema.tintaSuave }]}>{mensagem}</Text>
        {onAcao && (
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: Boolean(desabilitada) }}
            disabled={desabilitada} onPress={onAcao} style={styles.acao}>
            <Text style={[tipo.apoioForte, { color: desabilitada ? tema.tintaFraca : tema.link }]}>{rotuloAcao}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: { borderRadius: raio.r28, padding: espaco.x4, minHeight: medida.linha, flexDirection: 'row', gap: espaco.x3 },
  icone: { width: medida.lead, height: medida.lead, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
  texto: { flex: 1, minWidth: 0, gap: espaco.x1 },
  acao: { minHeight: medida.alvoMinimo, alignSelf: 'flex-start', justifyContent: 'center' },
});
