import { useFonts, PlusJakartaSans_500Medium, PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useAparencia, ProvedorAparencia } from '../ajustes/ProvedorAparencia';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProvedorSessao, useSessao } from '../auth/ProvedorSessao';
import { useMovimentoReduzido } from '../hooks/useMovimentoReduzido';
import '../notificacoes';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Rotas({ fontePronta }) {
  const { estado } = useSessao();
  const { tema, pronta: aparenciaPronta } = useAparencia();
  const movimentoReduzido = useMovimentoReduzido();
  const [raizMontada, definirRaizMontada] = useState(false);
  const pronta = fontePronta && aparenciaPronta && estado !== 'inicial';

  useEffect(() => {
    if (pronta && !raizMontada) {
      definirRaizMontada(true);
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [pronta, raizMontada]);

  if (!pronta && !raizMontada) return null;

  return (
    <>
      <StatusBar style={tema.nome === 'escuro' ? 'light' : 'dark'} />
      <Stack screenOptions={{
        headerShown: false,
        animation: movimentoReduzido ? 'none' : 'default',
        contentStyle: { backgroundColor: tema.fundo },
      }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={estado === 'visitante'}>
          <Stack.Screen name="entrar" />
          <Stack.Screen name="cadastro" />
        </Stack.Protected>
        <Stack.Protected guard={estado === 'autorizado'}>
          <Stack.Screen name="(negocio)" />
          <Stack.Screen name="ajustes" />
          <Stack.Screen name="desenvolvedor" />
          <Stack.Screen name="trocar-negocio" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function Layout() {
  const [fontes, erro] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_700Bold });
  return (
    <GestureHandlerRootView style={styles.raiz}>
      <SafeAreaProvider>
        <ProvedorAparencia>
          <ProvedorSessao>
            <Rotas fontePronta={fontes || Boolean(erro)} />
          </ProvedorSessao>
        </ProvedorAparencia>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ raiz: { flex: 1 } });
