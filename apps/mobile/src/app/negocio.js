import { useCallback, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import App from '../../App';
import { espaco, tipo } from '../../theme';
import { useTema } from '../ajustes/ProvedorAparencia';
import { useSessao } from '../auth/ProvedorSessao';

export default function Negocio() {
  const sessao = useSessao();
  const { destino, navegacao } = useLocalSearchParams();
  const { requisitar, conta } = sessao;
  const contaId = conta?.contaId;
  const requisitarNoNegocio = useCallback(
    (caminho, opcoes) => requisitar(caminho, { ...opcoes, contaEsperada: contaId }),
    [requisitar, contaId]
  );
  const tema = useTema();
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
        <Text style={[tipo.apoio, styles.mensagem, { color: tema.tintaSuave }]}>
          Análises exibem dados de demonstração.
        </Text>
        <View style={styles.tela}>
          <App key={contaId} contaId={contaId} requisitar={requisitarNoNegocio}
            destino={destino} navegacao={navegacao} />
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
