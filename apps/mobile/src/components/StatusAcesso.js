import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Botao } from '../screens/acesso/componentes';
import { SafeAreaView } from 'react-native-safe-area-context';
import { espaco, tipo } from '../../theme';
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
        <Botao icone="sync" carregando={aguardando} onPress={tentar}>Tentar de novo</Botao>
        <Botao variante="texto" onPress={() => onSair().catch(() => {})}>Sair</Botao>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, justifyContent: 'center', paddingHorizontal: espaco.x6, gap: espaco.x4 },
  acoes: { marginTop: espaco.x2, gap: espaco.x3 },
});
