import { createContext, useContext, useEffect, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { temaAtual } from '../../theme';
import { criarPreferenciasAjustes } from '../services/preferenciasAjustes.js';

const ContextoAparencia = createContext(null);
const opcoesLocais = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const preferenciasAjustes = criarPreferenciasAjustes({
  async ler(chave) {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(chave);
    return SecureStore.getItemAsync(chave, opcoesLocais);
  },
  async gravar(chave, valor) {
    if (Platform.OS === 'web') {
      if (!globalThis.localStorage) throw new Error('O navegador não permite salvar esta preferência.');
      globalThis.localStorage.setItem(chave, valor);
      return;
    }
    await SecureStore.setItemAsync(chave, valor, opcoesLocais);
  },
});

const alteracoesVendas = new Set();

export async function salvarPreferenciasVendas(contaId, valores) {
  await preferenciasAjustes.salvarVendas(contaId, valores);
  for (const notificar of alteracoesVendas) notificar(contaId, valores);
}

export function ProvedorAparencia({ children }) {
  const [aparencia, definirAparencia] = useState('sistema');
  const [pronta, definirPronta] = useState(false);
  const [erroAparencia, definirErro] = useState(null);
  const [tentativa, definirTentativa] = useState(0);
  const sistema = useColorScheme();

  useEffect(() => {
    let ativo = true;
    preferenciasAjustes.lerAparencia().then((salva) => {
      if (!ativo) return;
      definirAparencia(salva);
      definirErro(null);
    }).catch(() => {
      if (ativo) definirErro('Não foi possível ler a aparência salva neste dispositivo.');
    }).finally(() => {
      if (ativo) definirPronta(true);
    });
    return () => { ativo = false; };
  }, [tentativa]);

  async function salvarAparencia(valor) {
    await preferenciasAjustes.salvarAparencia(valor);
    definirAparencia(valor);
    definirErro(null);
  }

  const tema = temaAtual(aparencia === 'sistema' ? sistema : aparencia);
  return (
    <ContextoAparencia.Provider value={{
      aparencia, pronta, erroAparencia, tema, salvarAparencia,
      recarregarAparencia: () => definirTentativa((numero) => numero + 1),
    }}>
      {children}
    </ContextoAparencia.Provider>
  );
}

export function useAparencia() {
  return useContext(ContextoAparencia);
}

export function useTema() {
  return useAparencia().tema;
}

export function usePreferenciasVendas(contaId, tentativa = 0) {
  const [carga, definirCarga] = useState(null);

  useEffect(() => {
    let ativo = true;
    let atualizado = false;
    if (!contaId) return;
    const atualizar = (id, valores) => {
      if (id !== contaId) return;
      atualizado = true;
      definirCarga({ contaId, valores });
    };
    alteracoesVendas.add(atualizar);
    preferenciasAjustes.lerVendas(contaId).then((valores) => {
      if (ativo && !atualizado) definirCarga({ contaId, valores });
    }).catch(() => {
      if (ativo && !atualizado) definirCarga({ contaId, erro: 'Não foi possível ler as preferências de vendas.' });
    });
    return () => {
      ativo = false;
      alteracoesVendas.delete(atualizar);
    };
  }, [contaId, tentativa]);

  return carga?.contaId === contaId ? carga : null;
}
