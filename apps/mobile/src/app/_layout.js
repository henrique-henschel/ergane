import { useFonts, PlusJakartaSans_500Medium, PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProvedorSessao, useSessao } from '../auth/ProvedorSessao';
import { temaAtual } from '../../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Rotas({ fontePronta }) {
  const { estado } = useSessao();
  const esquema = useColorScheme();
  const [movimentoReduzido, definirMovimentoReduzido] = useState(false);
  const [raizMontada, definirRaizMontada] = useState(false);
  const pronta = fontePronta && estado !== 'inicial';

  useEffect(() => {
    let ativo = true;
    AccessibilityInfo.isReduceMotionEnabled().then((valor) => {
      if (ativo) definirMovimentoReduzido(valor);
    }).catch(() => {});
    const inscricao = AccessibilityInfo.addEventListener('reduceMotionChanged', definirMovimentoReduzido);
    return () => {
      ativo = false;
      inscricao.remove();
    };
  }, []);

  useEffect(() => {
    if (pronta && !raizMontada) {
      definirRaizMontada(true);
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [pronta, raizMontada]);

  if (!pronta && !raizMontada) return null;

  return (
    <>
      <StatusBar style={esquema === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{
        headerShown: false,
        animation: movimentoReduzido ? 'none' : 'default',
        contentStyle: { backgroundColor: temaAtual(esquema).fundo },
      }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={estado === 'visitante'}>
          <Stack.Screen name="entrar" />
          <Stack.Screen name="cadastro" />
        </Stack.Protected>
        <Stack.Protected guard={estado === 'autorizado'}>
          <Stack.Screen name="negocio" />
          <Stack.Screen name="trocar-negocio" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function Layout() {
  const [fontes, erro] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_700Bold });
  return (
    <SafeAreaProvider>
      <ProvedorSessao>
        <Rotas fontePronta={fontes || Boolean(erro)} />
      </ProvedorSessao>
    </SafeAreaProvider>
  );
}
