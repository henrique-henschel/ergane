import { useState } from 'react';
import { router, Stack } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, temaAtual, tipo } from '../../../theme';
import { useSessao } from '../../auth/ProvedorSessao';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { ProvedorNegocio } from '../../negocio/ProvedorNegocio';

// Deep link direto para uma tela interna (ex.: /vender) ainda deixa Produtos embaixo para o "voltar".
export const unstable_settings = { initialRouteName: '(abas)/produtos/index' };

export default function LayoutNegocio() {
  const sessao = useSessao();
  const contaId = sessao.conta?.contaId;
  const tema = temaAtual(useColorScheme());
  const movimentoReduzido = useMovimentoReduzido();
  const { top, left, right } = useSafeAreaInsets();
  const [acao, definirAcao] = useState(null);
  const [mensagem, definirMensagem] = useState('');

  async function executar(nome, operacao) {
    definirAcao(nome);
    definirMensagem('');
    try {
      await operacao();
    } catch (erro) {
      definirMensagem(erro.message);
    } finally {
      definirAcao(null);
    }
  }

  return (
    <View style={[styles.tela, { paddingTop: top, paddingLeft: left, paddingRight: right, backgroundColor: tema.fundo }]}>
      {sessao.revalidando && (
        <View style={styles.validando}>
          <ActivityIndicator color={tema.tinta} accessibilityLabel="Verificando acesso" />
        </View>
      )}
      <View style={[styles.tela, sessao.revalidando && styles.oculto]}>
        {/* Temporário: conta, biometria, sair e trocar negócio vão para Ajustes (7.1) quando ela existir. */}
        <View style={styles.cabecalho}>
          <Text accessibilityRole="header" numberOfLines={2} style={[tipo.corpoForte, styles.nome, { color: tema.tinta }]}>
            {sessao.conta?.nome}
          </Text>
          {sessao.podeAtivarBiometria && !sessao.biometriaAtiva && (
            <Pressable accessibilityRole="button" disabled={Boolean(acao)}
              accessibilityState={{ disabled: Boolean(acao), busy: acao === 'biometria' }}
              onPress={() => executar('biometria', sessao.ativarBiometria)} style={styles.acao}>
              <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Ativar biometria</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="button" disabled={Boolean(acao)}
            accessibilityState={{ disabled: Boolean(acao), busy: acao === 'sair' }}
            onPress={() => executar('sair', sessao.sair)} style={styles.acao}>
            <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Sair</Text>
          </Pressable>
        </View>
        {sessao.contas.length > 1 && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/trocar-negocio')} style={styles.acao}>
            <Text style={[tipo.apoioForte, { color: tema.tinta }]}>Trocar negócio</Text>
          </Pressable>
        )}
        {mensagem ? <Text accessibilityLiveRegion="polite" style={[tipo.apoio, styles.mensagem, { color: tema.textoErro }]}>{mensagem}</Text> : null}
        <View style={styles.tela}>
          <ProvedorNegocio key={contaId}>
            <Stack screenOptions={{
              headerShown: false,
              animation: movimentoReduzido ? 'none' : 'default',
              contentStyle: { backgroundColor: tema.fundo },
            }} />
          </ProvedorNegocio>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  validando: { flex: 1, justifyContent: 'center' },
  oculto: { display: 'none' },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.x2, paddingHorizontal: espaco.x6 },
  nome: { flex: 1, minWidth: 0 },
  acao: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' },
  mensagem: { paddingHorizontal: espaco.x6 },
});
