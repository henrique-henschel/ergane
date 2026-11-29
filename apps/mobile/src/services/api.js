// Cliente HTTP da API Ergane: base URL, JSON, token e tradução de ProblemDetail (RFC 9457).

const URL_BASE = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/$/, '');
const TEMPO_LIMITE_MS = 15000;

export class ErroApi extends Error {
  constructor({ status = null, mensagem, campos = {}, rede = false }) {
    super(mensagem);
    this.name = 'ErroApi';
    this.status = status;
    this.campos = campos;
    // rede = sem resposta do servidor (offline/timeout): repetir com a mesma chave é seguro
    this.rede = rede;
  }
}

export async function requisitar(caminho, { metodo = 'GET', corpo, token, cabecalhos = {} } = {}) {
  if (!URL_BASE) {
    throw new ErroApi({ mensagem: 'Erro! Configure EXPO_PUBLIC_API_URL no .env.local.' });
  }

  const controle = new AbortController();
  const temporizador = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);

  let resposta;
  try {
    resposta = await fetch(`${URL_BASE}${caminho}`, {
      method: metodo,
      headers: {
        Accept: 'application/json',
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...cabecalhos,
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      signal: controle.signal,
    });
  } catch {
    throw new ErroApi({
      mensagem: 'Erro! Não foi possível falar com o servidor. Verifique a conexão e tente novamente.',
      rede: true,
    });
  } finally {
    clearTimeout(temporizador);
  }

  const texto = await resposta.text();
  const dados = texto ? lerJson(texto) : null;

  if (!resposta.ok) {
    throw new ErroApi({
      status: resposta.status,
      mensagem: dados?.detail || 'Erro! Não foi possível concluir a operação.',
      campos: dados?.campos || {},
    });
  }

  return dados;
}

function lerJson(texto) {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}
