const mensagens = {
  400: 'Confira os dados informados e tente de novo.',
  401: 'Entre novamente com seu e-mail e senha.',
  403: 'Você não tem permissão para realizar esta ação.',
  404: 'O recurso não está mais disponível para esta conta.',
  409: 'Não foi possível concluir a operação com esses dados.',
  429: 'Muitas tentativas. Aguarde um pouco e tente de novo.',
};

export function criarApi({ url, requisitar = fetch, permitirHttp = false, WebSocketConstructor = globalThis.WebSocket }) {
  const base = url?.trim().replace(/\/+$/, '');

  async function chamar(caminho, { metodo = 'GET', corpo, accessToken, cabecalhos, sinal } = {}) {
    if (!/^https?:\/\/[^\s/@?#]+(?:\/[^\s?#]*)?$/.test(base ?? '')) {
      throw new Error('O endereço da API precisa ser configurado.');
    }
    if (!permitirHttp && !base.startsWith('https://')) {
      throw new Error('Configure um endereço HTTPS para acessar a Ergane.');
    }

    const headers = { ...cabecalhos, Accept: 'application/json, application/problem+json' };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    if (corpo) headers['Content-Type'] = 'application/json';

    const controlador = new AbortController();
    const prazo = setTimeout(() => controlador.abort(), 12000);
    // Cancelamento externo (tela saiu de foco) também interrompe a chamada.
    const cancelar = () => controlador.abort();
    if (sinal?.aborted) cancelar();
    sinal?.addEventListener?.('abort', cancelar);
    let resposta;
    let dados;
    try {
      resposta = await requisitar(`${base}${caminho}`, {
        method: metodo,
        headers,
        signal: controlador.signal,
        ...(corpo && { body: JSON.stringify(corpo) }),
      });
      const tipo = resposta.headers.get('content-type') ?? '';
      dados = tipo.includes('json') ? await resposta.json() : null;
    } catch {
      if (sinal?.aborted) {
        throw Object.assign(new Error('Requisição cancelada.'), { name: 'AbortError', cancelada: true });
      }
      if (resposta && !controlador.signal.aborted) {
        throw Object.assign(new Error('O servidor enviou uma resposta inválida. Tente de novo.'), {
          status: resposta.status,
        });
      }
      throw new Error('Não foi possível conectar. Verifique sua internet e tente de novo.');
    } finally {
      clearTimeout(prazo);
      sinal?.removeEventListener?.('abort', cancelar);
    }

    if (!resposta.ok) {
      const mensagem = resposta.status < 500
        && typeof dados?.detail === 'string'
        && dados.detail.trim();
      const erro = new Error(mensagem || mensagens[resposta.status] || 'O serviço está indisponível. Tente de novo.');
      erro.status = resposta.status;
      if (typeof dados?.codigo === 'string') erro.codigo = dados.codigo;
      if (dados?.campos && typeof dados.campos === 'object') erro.campos = dados.campos;
      const espera = Number(resposta.headers.get('retry-after'));
      if (resposta.status === 429 && espera > 0) erro.tentarApos = espera;
      throw erro;
    }
    if (resposta.status !== 204 && dados == null) {
      throw new Error('O servidor enviou uma resposta inválida. Tente de novo.');
    }
    return dados;
  }

  function abrirWebSocket(accessToken, caminho, protocoloPublico) {
    if (!/^https?:\/\/[^\s/@?#]+(?:\/[^\s?#]*)?$/.test(base ?? '')) {
      throw new Error('O endere\u00e7o da API precisa ser configurado.');
    }
    if (!permitirHttp && !base.startsWith('https://')) {
      throw new Error('Configure um endere\u00e7o HTTPS para acessar a Ergane.');
    }
    if (!WebSocketConstructor) throw new Error('Este aparelho n\u00e3o oferece conex\u00e3o WebSocket.');
    if (caminho !== '/ws/inteligencia' || protocoloPublico !== 'ergane.ai.v1'
      || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(accessToken ?? '')) {
      throw new Error('N\u00e3o foi poss\u00edvel preparar a conex\u00e3o segura do assistente.');
    }

    const origem = base.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:');
    return new WebSocketConstructor(`${origem}${caminho}`, [protocoloPublico, `bearer.${accessToken}`]);
  }

  function montarQueryVendas(filtros = {}) {
    return Object.entries(filtros)
      .filter(([, valor]) => valor !== undefined && valor !== null && valor !== '')
      .map(([chave, valor]) => `${encodeURIComponent(chave)}=${encodeURIComponent(valor)}`)
      .join('&');
  }

  return {
    abrirWebSocket,
    entrar: ({ email, senha }) => chamar('/api/sessoes', { metodo: 'POST', corpo: { email, senha } }),
    cadastrar: ({ nome, email, senha, nomeConta }) =>
      chamar('/api/cadastros', { metodo: 'POST', corpo: { nome, email, senha, nomeConta } }),
    renovar: (refreshToken) => chamar('/api/sessoes/renovacoes', { metodo: 'POST', corpo: { refreshToken } }),
    listarContas: (accessToken) => chamar('/api/contas', { accessToken }),
    contaAtual: (accessToken) => chamar('/api/sessoes/atual/conta', { accessToken }),
    selecionar: (accessToken, contaId) =>
      chamar('/api/sessoes/atual/conta', { metodo: 'PUT', corpo: { contaId }, accessToken }),
    revogar: (accessToken) => chamar('/api/sessoes/atual/revogar', { metodo: 'POST', accessToken }),
    listarVendas: (accessToken, filtros = {}, { sinal } = {}) => {
      const query = montarQueryVendas(filtros);
      return chamar(`/api/vendas${query ? `?${query}` : ''}`, { accessToken, sinal });
    },
    detalharVenda: (accessToken, vendaId, { sinal } = {}) =>
      chamar(`/api/vendas/${encodeURIComponent(vendaId)}`, { accessToken, sinal }),
    registrarRecebimento: (accessToken, dados) =>
      chamar(`/api/vendas/${encodeURIComponent(dados.vendaId)}/recebimentos`, {
        metodo: 'POST',
        accessToken,
        corpo: {
          valor: dados.valor,
          formaInformada: dados.formaInformada,
          dataOcorrencia: dados.dataOcorrencia,
        },
      }),
    // Demais recursos da conta selecionada (produtos, categorias...); use via sessao.requisitar.
    requisitar: (accessToken, caminho, { metodo, corpo, cabecalhos, sinal } = {}) =>
      chamar(caminho, { metodo, corpo, cabecalhos, accessToken, sinal }),
  };
}
