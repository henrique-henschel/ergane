// TEMPORÁRIO: sessão de desenvolvimento até o UC01 existir no mobile.
// Faz login com as credenciais do .env.local e seleciona a conta (preferida ou a primeira).
// O token fica só em memória; será substituído pelo fluxo real de login/seleção de conta.

import { ErroApi, requisitar } from './api';

const EMAIL = process.env.EXPO_PUBLIC_DEMO_EMAIL;
const SENHA = process.env.EXPO_PUBLIC_DEMO_SENHA;

let sessaoAtual = null;

async function abrirSessao() {
  if (!EMAIL || !SENHA) {
    throw new ErroApi({
      mensagem: 'Erro! Configure EXPO_PUBLIC_DEMO_EMAIL e EXPO_PUBLIC_DEMO_SENHA no .env.local.',
    });
  }

  const { accessToken } = await requisitar('/api/sessoes', {
    metodo: 'POST',
    corpo: { email: EMAIL, senha: SENHA },
  });

  const { contaId } = await requisitar('/api/sessoes/atual/conta', { token: accessToken });
  if (!contaId) {
    const contas = await requisitar('/api/contas', { token: accessToken });
    if (!contas?.length) {
      throw new ErroApi({ mensagem: 'Erro! O usuário de desenvolvimento não tem conta vinculada.' });
    }
    await requisitar('/api/sessoes/atual/conta', {
      metodo: 'PUT',
      corpo: { contaId: contas[0].contaId },
      token: accessToken,
    });
  }

  return accessToken;
}

function garantirSessao() {
  if (!sessaoAtual) {
    sessaoAtual = abrirSessao().catch((erro) => {
      sessaoAtual = null;
      throw erro;
    });
  }
  return sessaoAtual;
}

/** Requisição autenticada; em 401 (token expirado/revogado) refaz o login uma única vez. */
export async function requisitarAutenticado(caminho, opcoes = {}) {
  const token = await garantirSessao();
  try {
    return await requisitar(caminho, { ...opcoes, token });
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 401) {
      sessaoAtual = null;
      return requisitar(caminho, { ...opcoes, token: await garantirSessao() });
    }
    throw erro;
  }
}
