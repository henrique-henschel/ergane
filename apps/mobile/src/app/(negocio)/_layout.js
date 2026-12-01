import { Stack, usePathname } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useNetworkState } from 'expo-network';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { espaco, marca, movimento, raio, temas, tipo } from '../../../theme';
import { useTema } from '../../ajustes/ProvedorAparencia';
import { useSessao } from '../../auth/ProvedorSessao';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { ProvedorNegocio } from '../../negocio/ProvedorNegocio';

export const unstable_settings = { initialRouteName: '(abas)/inicio' };

export default function LayoutNegocio() {
  const sessao = useSessao();
  const rede = useNetworkState();
  const contaId = sessao.conta?.contaId;
  const tema = useTema();
  const caminho = usePathname();
  const imersiva = caminho === '/analises' || caminho === '/assistente';
  const movimentoReduzido = useMovimentoReduzido();
  const { top, left, right } = useSafeAreaInsets();

  return (
    <View style={[styles.tela, { paddingTop: top, paddingLeft: left, paddingRight: right,
      backgroundColor: caminho === '/avanca' ? marca.forest : imersiva ? temas.escuro.fundo : tema.fundo }]}>
      {sessao.revalidando && (
        <View style={styles.validando}>
          <ActivityIndicator color={tema.tinta} accessibilityLabel="Verificando acesso" />
        </View>
      )}
      {rede.isConnected === false && !sessao.revalidando ? (
        <View style={[styles.avisoOffline, { backgroundColor: tema.superficie }]}>
          <Text style={[tipo.apoio, { color: tema.tinta }]}>Sem conexão · vendas e estoque ficam neste aparelho até sincronizar</Text>
        </View>
      ) : null}
      <View style={[styles.tela, sessao.revalidando && styles.oculto]}>
        <ProvedorNegocio key={contaId}>
          <Stack screenOptions={{
            headerShown: false,
            animation: movimentoReduzido ? 'none' : 'default',
            contentStyle: { backgroundColor: tema.fundo },
          }}>
            <Stack.Screen name="produtos/novo" options={{
              animation: movimentoReduzido ? 'none' : 'slide_from_bottom',
              animationDuration: movimento.duracao.sheet,
            }} />
            <Stack.Screen name="exportar" options={{ presentation: 'transparentModal', animation: 'none',
              contentStyle: { backgroundColor: 'transparent' } }} />
            <Stack.Screen name="conferir/complementar" options={{ presentation: 'transparentModal', animation: 'none',
              contentStyle: { backgroundColor: 'transparent' } }} />
          </Stack>
        </ProvedorNegocio>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  validando: { flex: 1, justifyContent: 'center' },
  oculto: { display: 'none' },
  avisoOffline: { marginHorizontal: espaco.x4, paddingHorizontal: espaco.x4, paddingVertical: espaco.x2, borderRadius: raio.r20 },
});
