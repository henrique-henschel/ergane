import { useState } from 'react';
import { router, Stack, usePathname } from 'expo-router';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { useSessao } from '../../auth/ProvedorSessao';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { ProvedorNegocio } from '../../negocio/ProvedorNegocio';

// Deep link direto para uma tela interna (ex.: /vender) ainda deixa Produtos embaixo para o "voltar".
export const unstable_settings = { initialRouteName: '(abas)/produtos/index' };

export default function LayoutNegocio() {
  const sessao = useSessao();
  const caminho = usePathname();
  const contaId = sessao.conta?.contaId;
  const tema = useTema();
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
        <View style={styles.cabecalho}>
          <Text accessibilityRole="header" numberOfLines={2} style={[tipo.corpoForte, styles.nome, { color: tema.tinta }]}>
            {sessao.conta?.nome}
          </Text>
          {caminho !== '/assistente' && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir Thiago, assistente de IA"
              onPress={() => router.push('/assistente')}
              style={[styles.assistente, { backgroundColor: tema.info[0] }]}
            >
              <Image source={require('../../../assets/brilhar.png')} style={[styles.iconeAssistente, { tintColor: tema.info[1] }]} />
              <Text style={[tipo.apoioForte, { color: tema.info[1] }]}>IA</Text>
            </Pressable>
          )}
          {caminho === '/produtos' && (
            <Pressable accessibilityRole="button" accessibilityLabel="Notificações"
              onPress={() => router.push('/alertas')} style={styles.notificacoes}>
              <Image source={require('../../../assets/notificacao.png')} style={[styles.sino, { tintColor: tema.tinta }]} />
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
  notificacoes: { minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'center' },
  assistente: { minHeight: 48, minWidth: 48, flexDirection: 'row', gap: 4, paddingHorizontal: 10, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  iconeAssistente: { width: 16, height: 16, resizeMode: 'contain' },
  sino: { width: 20, height: 20, resizeMode: 'contain' },
  mensagem: { paddingHorizontal: espaco.x6 },
});
