import * as SecureStore from 'expo-secure-store';
import {
  AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync, CryptoDigestAlgorithm, digestStringAsync,
} from 'expo-crypto';

const chaveModo = 'ergane.sessao.modo';
const chaveRegistroCifrado = 'ergane.sessao.registro.cifrado';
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
  let chaveEmMemoria = null;

  async function modo() {
    if (!await SecureStore.isAvailableAsync()) return registroTemporario ? 'senha' : null;
    const valor = await SecureStore.getItemAsync(chaveModo, dispositivo);
    return Object.hasOwn(chaves, valor) ? valor : null;
  }

  async function lerBiometria() {
    const valorProtegido = await SecureStore.getItemAsync(chaves.biometria, opcoes.biometria);
    if (!valorProtegido) return null;

    const segredo = JSON.parse(valorProtegido);
    if (!segredo?.chaveAes && !segredo?.refreshToken) return null;
    // Instalações anteriores já têm um token aleatório protegido. Use-o como chave de
    // migração, sem regravar a entrada biométrica e abrir outro prompt.
    const chave = segredo.chaveAes ?? await digestStringAsync(
      CryptoDigestAlgorithm.SHA256,
      `ergane:registro-biometrico:v1:${segredo.refreshToken}`,
    );
    const chaveLida = await AESEncryptionKey.import(chave, 'hex');
    const cifrado = await SecureStore.getItemAsync(chaveRegistroCifrado, dispositivo);
    if (!cifrado && segredo.chaveAes) return null;
    let registro = segredo;
    if (cifrado) {
      const dados = await aesDecryptAsync(AESSealedData.fromCombined(cifrado), chaveLida);
      registro = JSON.parse(String.fromCharCode(...dados));
    }
    chaveEmMemoria = chaveLida;
    return registro;
  }

  async function gravarRegistroBiometrico(registro, chave) {
    // O registro contém apenas tokens ASCII, datas ISO e timestamps.
    const dados = Uint8Array.from(JSON.stringify(registro), (caractere) => caractere.charCodeAt(0));
    const cifrado = await aesEncryptAsync(dados, chave);
    await SecureStore.setItemAsync(chaveRegistroCifrado, await cifrado.combined('base64'), dispositivo);
  }

  async function ativarBiometria(registro) {
    const chave = await AESEncryptionKey.generate();
    const chaveAes = await chave.encoded('hex');
    let removeuSenha = false;
    try {
      await SecureStore.setItemAsync(chaves.biometria, JSON.stringify({ chaveAes }), opcoes.biometria);
      await gravarRegistroBiometrico(registro, chave);
      await SecureStore.deleteItemAsync(chaves.senha, dispositivo);
      removeuSenha = true;
      await SecureStore.setItemAsync(chaveModo, 'biometria', dispositivo);
      chaveEmMemoria = chave;
    } catch (erro) {
      if (removeuSenha) {
        await SecureStore.setItemAsync(chaves.senha, JSON.stringify(registro), dispositivo).catch(() => {});
      }
      await Promise.allSettled([
        SecureStore.deleteItemAsync(chaves.biometria, opcoes.biometria),
        SecureStore.deleteItemAsync(chaveRegistroCifrado, dispositivo),
      ]);
      throw erro;
    }
  }

  async function gravarSenha(registro, modoAnterior) {
    await SecureStore.setItemAsync(chaves.senha, JSON.stringify(registro), dispositivo);
    if (modoAnterior === 'senha') return;
    try {
      await SecureStore.setItemAsync(chaveModo, 'senha', dispositivo);
      if (modoAnterior === 'biometria') {
        await SecureStore.deleteItemAsync(chaves.biometria, opcoes.biometria);
      }
    } catch (erro) {
      if (modoAnterior === 'biometria') {
        await SecureStore.setItemAsync(chaveModo, 'biometria', dispositivo).catch(() => {});
      }
      await SecureStore.deleteItemAsync(chaves.senha, dispositivo).catch(() => {});
      throw erro;
    }
    chaveEmMemoria = null;
    // Com o segredo removido, o registro cifrado remanescente já é ilegível.
    await SecureStore.deleteItemAsync(chaveRegistroCifrado, dispositivo).catch(() => {});
  }

  return {
    modo,
    bloquear() {
      chaveEmMemoria = null;
    },
    async ler(tipo) {
      if (!await SecureStore.isAvailableAsync()) return tipo === 'senha' ? registroTemporario : null;
      if (tipo === 'biometria') return lerBiometria();
      const valor = await SecureStore.getItemAsync(chaves.senha, dispositivo);
      return valor ? JSON.parse(valor) : null;
    },
    async gravar(tipo, registro) {
      if (!await SecureStore.isAvailableAsync()) {
        if (tipo === 'biometria') throw new Error('A biometria não está disponível neste aparelho.');
        registroTemporario = registro;
        return;
      }

      const modoAnterior = await modo();
      if (tipo === 'senha') return gravarSenha(registro, modoAnterior);
      if (modoAnterior !== 'biometria') return ativarBiometria(registro);
      if (!chaveEmMemoria) throw new Error('Desbloqueie a sessão para atualizá-la.');
      return gravarRegistroBiometrico(registro, chaveEmMemoria);
    },
    async limpar() {
      registroTemporario = null;
      chaveEmMemoria = null;
      if (!await SecureStore.isAvailableAsync()) return;

      // Retire primeiro o ponteiro de restauração, inclusive se a exclusão nativa falhar.
      await SecureStore.deleteItemAsync(chaveModo, dispositivo);
      await Promise.all([
        SecureStore.deleteItemAsync(chaves.senha, dispositivo),
        SecureStore.deleteItemAsync(chaves.biometria, opcoes.biometria),
        SecureStore.deleteItemAsync(chaveRegistroCifrado, dispositivo),
      ]);
    },
  };
}
