import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { criarApi } from './api.js';
import { criarArmazenamentoSessao } from './armazenamentoSessao.js';
import { criarSessao } from './sessao.js';
import { guardarSessaoOffline, lerSessaoOffline } from '../offline/banco.js';

const ContextoSessao = createContext(null);

async function verificarBiometria() {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return false;
  if (!await SecureStore.isAvailableAsync() || !SecureStore.canUseBiometricAuthentication()) return false;
  const nivel = await LocalAuthentication.getEnrolledLevelAsync();
  return nivel === LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG;
}

export function ProvedorSessao({ children }) {
  const [sessao] = useState(() => criarSessao({
    api: criarApi({ url: process.env.EXPO_PUBLIC_API_URL, permitirHttp: __DEV__ }),
    armazenamento: criarArmazenamentoSessao(),
    verificarBiometria,
    guardarSessaoOffline,
    lerSessaoOffline: () => lerSessaoOffline(),
  }));
  const estado = useSyncExternalStore(sessao.inscrever, sessao.obterEstado, sessao.obterEstado);

  useEffect(() => {
    sessao.iniciar();
    let foiAoFundo = AppState.currentState === 'background';
    const assinatura = AppState.addEventListener('change', (situacao) => {
      if (situacao === 'background') foiAoFundo = true;
      if (situacao === 'active' && foiAoFundo) {
        foiAoFundo = false;
        sessao.voltarAoApp();
      }
    });
    return () => assinatura.remove();
  }, [sessao]);

  return (
    <ContextoSessao.Provider value={{ ...sessao, ...estado }}>
      {children}
    </ContextoSessao.Provider>
  );
}

export function useSessao() {
  const sessao = useContext(ContextoSessao);
  if (!sessao) throw new Error('useSessao precisa estar dentro de ProvedorSessao.');
  return sessao;
}
