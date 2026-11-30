import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { espaco, raio, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';

export default function StatusAcesso({ erro, onTentar, onSair }) {
  const tema = useTema();
  const [aguardando, definirAguardando] = useState(false);
  const [mensagem, definirMensagem] = useState('');

  async function tentar() {
    definirAguardando(true);
    definirMensagem('');
    try {
      await onTentar();
    } catch (falha) {
      definirMensagem(falha.message);
    } finally {
      definirAguardando(false);
    }
  }

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: tema.fundo }]}>
      <Text accessibilityRole="header" style={[tipo.titulo, { color: tema.tinta }]}>
        Não foi possível abrir o negócio
      </Text>
      <Text accessibilityLiveRegion="polite" style={[tipo.corpo, { color: tema.tintaSuave }]}>
        {mensagem || erro?.message || 'Verifique sua conexão e tente de novo.'}
      </Text>
      <View style={styles.acoes}>
        <Pressable accessibilityRole="button" accessibilityState={{ busy: aguardando, disabled: aguardando }}
          onPress={tentar} disabled={aguardando} style={[styles.botao, { backgroundColor: tema.cta }]}>
          {aguardando ? <ActivityIndicator color={tema.ctaTexto} /> : (
            <Text style={[tipo.corpoForte, { color: tema.ctaTexto }]}>Tentar de novo</Text>
          )}
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => onSair().catch(() => {})} style={styles.botao}>
          <Text style={[tipo.corpoForte, { color: tema.tinta }]}>Sair</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, justifyContent: 'center', paddingHorizontal: espaco.x6, gap: espaco.x4 },
  acoes: { marginTop: espaco.x2, gap: espaco.x3 },
  botao: { minHeight: 56, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
});
