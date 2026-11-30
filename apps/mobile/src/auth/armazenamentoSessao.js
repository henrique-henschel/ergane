import * as SecureStore from 'expo-secure-store';

const chaveModo = 'ergane.sessao.modo';
const chaves = { senha: 'ergane.sessao.token', biometria: 'ergane.sessao.token.biometrico' };
const dispositivo = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const opcoes = {
  senha: dispositivo,
  biometria: {
    ...dispositivo,
    keychainService: 'ergane.sessao.biometria',
    requireAuthentication: true,
    authenticationPrompt: 'Confirme sua biometria para acessar a Ergane',
  },
};

export function criarArmazenamentoSessao() {
  let registroTemporario = null;

  async function modo() {
    if (!await SecureStore.isAvailableAsync()) return registroTemporario ? 'senha' : null;
    const valor = await SecureStore.getItemAsync(chaveModo, dispositivo);
    return Object.hasOwn(chaves, valor) ? valor : null;
  }

  return {
    modo,
    async ler(tipo) {
      if (!await SecureStore.isAvailableAsync()) return registroTemporario;
      const valor = await SecureStore.getItemAsync(chaves[tipo], opcoes[tipo]);
      return valor ? JSON.parse(valor) : null;
    },
    async gravar(tipo, registro) {
      if (!await SecureStore.isAvailableAsync()) {
        if (tipo === 'biometria') throw new Error('A biometria não está disponível neste aparelho.');
        registroTemporario = registro;
        return;
      }

      const modoAnterior = await modo();
      const dados = JSON.stringify(registro);
      await SecureStore.setItemAsync(chaves[tipo], dados, opcoes[tipo]);
      if (modoAnterior === tipo) return;

      // Só anunciamos o modo biométrico depois de remover a cópia sem biometria.
      let removeuAnterior = false;
      try {
        if (modoAnterior) {
          await SecureStore.deleteItemAsync(chaves[modoAnterior], opcoes[modoAnterior]);
          removeuAnterior = true;
        }
        await SecureStore.setItemAsync(chaveModo, tipo, dispositivo);
      } catch (erro) {
        // Em caso de falha, descarte a cópia nova, inclusive quando ela não exige biometria.
        await SecureStore.deleteItemAsync(chaves[tipo], opcoes[tipo]).catch(() => {});
        if (removeuAnterior) {
          await SecureStore.setItemAsync(chaves[modoAnterior], dados, opcoes[modoAnterior]).catch(() => {});
        }
        throw erro;
      }
    },
    async limpar() {
      registroTemporario = null;
      if (!await SecureStore.isAvailableAsync()) return;

      // Retire primeiro o ponteiro de restauração, inclusive se a exclusão nativa falhar.
      await SecureStore.deleteItemAsync(chaveModo, dispositivo);
      await Promise.all(Object.keys(chaves).map((tipo) => SecureStore.deleteItemAsync(chaves[tipo], opcoes[tipo])));
    },
  };
}
