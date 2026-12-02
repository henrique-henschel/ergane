const prazoSenha = 30 * 24 * 60 * 60 * 1000;
const margemAccessToken = 15000;
const prazoOfflineMs = 7 * 24 * 60 * 60 * 1000;
const senhaDeConfirmacaoInvalida = (erro) => erro.codigo === 'SENHA_CONFIRMACAO_INVALIDA';

export function criarSessao({ api, armazenamento, verificarBiometria, guardarSessaoOffline, lerSessaoOffline, agora = Date.now }) {
  let estado = {
    estado: 'inicial',
    contas: [],
    conta: null,
    nomeConta: null,
    podeAtivarBiometria: false,
    biometriaAtiva: false,
    revalidando: false,
    erro: null,
    offline: false,
  };
  let credenciais = null;
  let registro = null;
  let modo = null;
  let nomeUltimoNegocio = null;
  let gravacaoPendente = false;
  let gravandoBiometria = false;
  let revalidandoAoVoltar = false;
  let encerrando = false;
  let fila = Promise.resolve();
  let renovacaoEmAndamento = null;
  // Muda a cada limpeza da sessão: respostas atrasadas da sessão anterior são descartadas.
  let geracao = 0;
  const requisicoesEmAndamento = new Set();
  const ouvintes = new Set();
  const operacoes = new Map();

  function publicar(situacao, { contas = [], conta = null, erro = null, revalidando = false, offline = false } = {}) {
    if (encerrando && situacao !== 'visitante') return;
    if (revalidandoAoVoltar && !revalidando && ['autorizado', 'escolher'].includes(situacao)) return;
    if (conta || situacao === 'escolher') nomeUltimoNegocio = conta?.nome ?? null;
    estado = {
      ...estado,
      estado: situacao,
      contas,
      conta,
      nomeConta: situacao === 'bloqueado' ? nomeUltimoNegocio : conta?.nome ?? null,
      biometriaAtiva: modo === 'biometria' && situacao !== 'visitante',
      revalidando,
      erro,
      offline,
    };
    for (const ouvinte of ouvintes) ouvinte();
  }

  function executar(nome, acao) {
    if (operacoes.has(nome)) return operacoes.get(nome);

    // Operações de ciclo de vida (entrar, trocar de negócio, sair...) rodam uma por vez
    // e esperam as requisições que já estavam em andamento quando foram pedidas.
    const emAndamento = [...requisicoesEmAndamento];
    const pendente = fila
      .then(() => Promise.allSettled(emAndamento))
      .then(acao)
      .finally(() => operacoes.delete(nome));
    operacoes.set(nome, pendente);
    fila = pendente.catch(() => {});
    return pendente;
  }

  function registroValido(valor) {
    return Boolean(valor?.refreshToken)
      && agora() < Date.parse(valor.refreshTokenExpiraEm)
      && agora() < Date.parse(valor.limiteAbsolutoEm)
      && agora() < valor.senhaConfirmadaEm + prazoSenha;
  }

  function sessaoExpirada() {
    return Object.assign(new Error('Sua sessão expirou. Entre novamente com e-mail e senha.'), { status: 401 });
  }

  function semNegocioAutorizado() {
    return Object.assign(new Error('Entre e escolha um negócio para continuar.'), { status: 401 });
  }

  async function limparSessao(erro = null) {
    geracao += 1;
    credenciais = null;
    registro = null;
    modo = null;
    nomeUltimoNegocio = null;
    gravacaoPendente = false;
    publicar('visitante', { erro });
    try {
      await armazenamento.limpar();
      return null;
    } catch {
      const falha = new Error('Não foi possível remover a sessão deste dispositivo. Tente de novo.');
      publicar('visitante', { erro: falha });
      return falha;
    }
  }

  async function gravar(tipo) {
    gravandoBiometria = tipo === 'biometria' && modo !== 'biometria';
    try {
      await armazenamento.gravar(tipo, registro);
    } finally {
      gravandoBiometria = false;
    }
  }

  async function gravarRegistro() {
    try {
      await gravar(modo);
      gravacaoPendente = false;
    } catch {
      throw new Error('Não foi possível proteger a sessão neste dispositivo. Tente de novo.');
    }
  }

  async function receberCredenciais(novas, senhaConfirmadaEm) {
    const novoRegistro = {
      refreshToken: novas?.refreshToken,
      refreshTokenExpiraEm: novas?.refreshTokenExpiraEm,
      limiteAbsolutoEm: novas?.limiteAbsolutoEm,
      senhaConfirmadaEm,
    };
    if (!novas?.accessToken || !registroValido(novoRegistro)) {
      throw new Error('O servidor enviou uma sessão inválida. Tente de novo.');
    }
    credenciais = novas;
    registro = novoRegistro;
    gravacaoPendente = true;
    await gravarRegistro();
  }

  // O refresh token é rotacionado a cada uso: requisições paralelas compartilham uma única renovação.
  function renovar() {
    if (!renovacaoEmAndamento) {
      renovacaoEmAndamento = (async () => {
        if (!registroValido(registro)) throw sessaoExpirada();
        const geracaoInicial = geracao;
        const novas = await api.renovar(registro.refreshToken);
        if (geracao !== geracaoInicial) throw sessaoExpirada();
        await receberCredenciais(novas, registro.senhaConfirmadaEm);
      })().finally(() => { renovacaoEmAndamento = null; });
    }
    return renovacaoEmAndamento;
  }

  async function comToken(requisicao) {
    if (!registroValido(registro)) throw sessaoExpirada();
    if (renovacaoEmAndamento) await renovacaoEmAndamento.catch(() => {});
    if (gravacaoPendente) await gravarRegistro();
    const token = credenciais?.accessToken;
    if (token && Date.parse(credenciais.accessTokenExpiraEm) > agora() + margemAccessToken) {
      try {
        return await requisicao(token);
      } catch (erro) {
        if (erro.status !== 401 || senhaDeConfirmacaoInvalida(erro)) throw erro;
      }
    }
    // Outra requisição pode ter renovado enquanto esta aguardava a resposta.
    if (!credenciais?.accessToken || credenciais.accessToken === token) await renovar();
    return requisicao(credenciais.accessToken);
  }

  async function sincronizar({ contaProposta, selecionarUnica = false } = {}) {
    try {
      const [contas, atual] = await comToken((token) =>
        Promise.all([api.listarContas(token), api.contaAtual(token)]),
      );
      let conta = contas.find(({ contaId }) => contaId === atual.contaId);

      if (contaProposta) {
        conta = contas.find(({ contaId }) => contaId === contaProposta);
      } else if (!conta && selecionarUnica && contas.length === 1) {
        conta = contas[0];
      }

      if (conta && conta.contaId !== atual.contaId) {
        try {
          await comToken((token) => api.selecionar(token, conta.contaId));
        } catch (erro) {
          if (erro.status !== 404) throw erro;
          // O vínculo pode ter sido revogado entre listar e selecionar.
          return sincronizar();
        }
      }

      publicar(conta ? 'autorizado' : 'escolher', { contas, conta });
      if (conta) await guardarSessaoOffline?.(conta).catch(() => {});
    } catch (erro) {
      if (erro.status === 401) {
        await limparSessao(erro);
      } else {
        let cache = null;
        try { cache = await lerSessaoOffline?.(); } catch { /* sem cache local seguro: exigir conexão */ }
        const cacheValido = cache?.conta?.contaId && Number.isFinite(cache.validadaEm)
          && agora() >= cache.validadaEm && agora() - cache.validadaEm <= prazoOfflineMs;
        if (cacheValido && registroValido(registro)) {
          publicar('autorizado', { conta: cache.conta, contas: [cache.conta], offline: true });
        } else publicar('indisponivel', { erro });
      }
    }
  }

  async function restaurar() {
    try {
      modo = await armazenamento.modo();
      if (!modo) {
        publicar('visitante');
        return;
      }

      if (modo === 'biometria') {
        publicar('bloqueado');
        return;
      }

      registro = await armazenamento.ler(modo);
      if (!registroValido(registro)) {
        await limparSessao(registro ? sessaoExpirada() : null);
        return;
      }
      await sincronizar();
    } catch (erro) {
      publicar('indisponivel', { erro });
    }
  }

  async function autenticar(dados, contaProposta) {
    const novas = await api.entrar(dados);
    modo = 'senha';
    try {
      await receberCredenciais(novas, agora());
    } catch (erro) {
      if (!registro) throw erro;
      publicar('indisponivel', { erro });
      return;
    }
    await sincronizar({ contaProposta, selecionarUnica: true });
  }

  async function revogarSessaoRemota(accessToken, refreshToken) {
    try {
      const token = accessToken ?? (await api.renovar(refreshToken)).accessToken;
      await api.revogar(token);
    } catch (erro) {
      if (erro.status !== 401) throw erro;
      if (accessToken && refreshToken) {
        const novas = await api.renovar(refreshToken);
        await api.revogar(novas.accessToken);
      }
    }
  }

  function encerrar(revogar) {
    if (encerrando) return operacoes.get('encerrar');
    encerrando = true;
    publicar('visitante');
    return executar('encerrar', async () => {
      const accessToken = credenciais?.accessToken;
      const refreshToken = registroValido(registro) ? registro.refreshToken : null;
      try {
        const falhaLocal = await limparSessao();
        if (revogar && (accessToken || refreshToken)) {
          try {
            await revogarSessaoRemota(accessToken, refreshToken);
          } catch (falha) {
            if (falha.status !== 401) {
              throw falhaLocal || new Error('Você saiu deste aparelho, mas não conseguimos encerrar a sessão no servidor.');
            }
          }
        }
        if (falhaLocal) throw falhaLocal;
      } catch (erro) {
        publicar('visitante', { erro });
        throw erro;
      } finally {
        encerrando = false;
      }
    });
  }

  function requisicaoCancelada() {
    return Object.assign(new Error('Requisição cancelada.'), { name: 'AbortError', cancelada: true });
  }

  // Requisições comuns rodam em paralelo entre si; só aguardam as operações de ciclo de vida
  // já enfileiradas (login, troca de negócio, saída), que por sua vez esperam por elas.
  function requisitarAutenticado(requisicao, { contaEsperada, sinal } = {}) {
    if (estado.estado !== 'autorizado') return Promise.reject(semNegocioAutorizado());
    if (sinal?.aborted) return Promise.reject(requisicaoCancelada());
    const pendente = fila.then(async () => {
      if (sinal?.aborted) throw requisicaoCancelada();
      if (estado.estado !== 'autorizado') throw semNegocioAutorizado();
      if (contaEsperada && contaEsperada !== estado.conta?.contaId) {
        throw new Error('A conta ativa foi alterada. Abra o negócio para continuar.');
      }
      const geracaoInicial = geracao;
      try {
        return await comToken(requisicao);
      } catch (erro) {
        if (erro.status === 401 && !senhaDeConfirmacaoInvalida(erro) && geracao === geracaoInicial) {
          await limparSessao(erro);
        }
        throw erro;
      }
    });
    requisicoesEmAndamento.add(pendente);
    pendente.finally(() => requisicoesEmAndamento.delete(pendente)).catch(() => {});
    return pendente;
  }

  function conectarWebSocket(caminho, protocolo, contaEsperada) {
    if (estado.estado !== 'autorizado' || !contaEsperada || estado.conta?.contaId !== contaEsperada) {
      return Promise.reject(semNegocioAutorizado());
    }
    return executar(`websocket:${contaEsperada}`, async () => {
      if (estado.estado !== 'autorizado' || estado.conta?.contaId !== contaEsperada) {
        throw semNegocioAutorizado();
      }
      return comToken((token) => api.abrirWebSocket(token, caminho, protocolo));
    });
  }

  return {
    obterEstado: () => estado,
    inscrever(ouvinte) {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
    iniciar() {
      return executar('iniciar', async () => {
        if (estado.estado !== 'inicial') return;
        try {
          estado = { ...estado, podeAtivarBiometria: await verificarBiometria() };
        } catch {
          // Falhas na detecção não impedem o login por senha.
        }
        await restaurar();
      });
    },
    entrar: (dados) => executar('entrar', () => autenticar(dados)),
    // Chamada autenticada à API no negócio selecionado. Passa pela mesma fila das demais operações,
    // então a renovação do token nunca corre em paralelo; sessão expirada volta para o login.
    // `opcoes.sinal` (AbortSignal) cancela a chamada quando a tela sai de foco.
    requisitar(caminho, opcoes) {
      return requisitarAutenticado((token) => api.requisitar(token, caminho, opcoes), opcoes);
    },
    conectarWebSocket,
    consultarVendas(filtros, { sinal } = {}) {
      return requisitarAutenticado((token) => api.listarVendas(token, filtros, { sinal }), { sinal });
    },
    detalharVenda(vendaId, { sinal } = {}) {
      return requisitarAutenticado((token) => api.detalharVenda(token, vendaId, { sinal }), { sinal });
    },
    registrarRecebimento(dados) {
      return requisitarAutenticado((token) => api.registrarRecebimento(token, dados));
    },
    cadastrar(dados) {
      return executar('cadastrar', async () => {
        const cadastro = await api.cadastrar(dados);
        try {
          await autenticar(dados, cadastro.conta?.contaId);
        } catch (erro) {
          throw Object.assign(new Error('Conta criada. Entre com seu e-mail e senha para continuar.'), {
            cadastroConcluido: true,
            cause: erro,
          });
        }
      });
    },
    selecionar(contaId) {
      return executar('selecionar', async () => {
        try {
          await comToken((token) => api.selecionar(token, contaId));
        } catch (erro) {
          if (erro.status === 401 || erro.status === 404) await sincronizar();
          throw erro;
        }
        await sincronizar();
      });
    },
    atualizar() {
      return executar('atualizar', () => registro ? sincronizar() : restaurar());
    },
    voltarAoApp() {
      // O próprio prompt nativo pode causar uma transição de AppState.
      if (operacoes.has('voltarAoApp')) return operacoes.get('voltarAoApp');
      const podeBloquear = ['autorizado', 'escolher'].includes(estado.estado)
        || (modo === 'biometria' && estado.estado === 'indisponivel');
      if (gravandoBiometria || !podeBloquear) return Promise.resolve();
      revalidandoAoVoltar = true;
      if (modo === 'biometria') {
        publicar('inicial');
      } else {
        publicar(estado.estado, { ...estado, revalidando: true });
      }
      return executar('voltarAoApp', async () => {
        revalidandoAoVoltar = false;
        if (encerrando) return;
        if (modo === 'biometria') {
          armazenamento.bloquear?.();
          credenciais = null;
          if (!gravacaoPendente) registro = null;
          publicar('bloqueado');
          return;
        }
        if (gravacaoPendente) {
          publicar('indisponivel', {
            erro: new Error('Não foi possível proteger a sessão neste dispositivo. Tente de novo.'),
          });
          return;
        }
        if (registro) {
          await sincronizar();
        } else {
          await restaurar();
        }
      });
    },
    desbloquear() {
      return executar('desbloquear', async () => {
        if (estado.estado !== 'bloqueado' || modo !== 'biometria') return;
        if (!await verificarBiometria()) {
          throw new Error('A biometria não está disponível. Entre com e-mail e senha.');
        }
        let registroProtegido;
        try {
          registroProtegido = await armazenamento.ler('biometria');
        } catch {
          throw new Error('Biometria não confirmada. Tente de novo ou entre com e-mail e senha.');
        }
        if (!registroProtegido || !registroValido(gravacaoPendente ? registro : registroProtegido)) {
          await limparSessao(sessaoExpirada());
          throw sessaoExpirada();
        }
        // Uma gravação pendente já tem o token mais recente. Revalide a biometria
        // antes de recuperar essa gravação, pois o token anterior pode ter sido rotacionado.
        if (!gravacaoPendente) registro = registroProtegido;
        await sincronizar();
      });
    },
    sair: () => encerrar(true),
    usarSenha: () => encerrar(false),
    ativarBiometria() {
      return executar('ativarBiometria', async () => {
        if (estado.estado !== 'autorizado' || modo === 'biometria' || !registroValido(registro)) return;
        if (!await verificarBiometria()) throw new Error('A biometria não está disponível neste aparelho.');
        try {
          await gravar('biometria');
        } catch {
          throw new Error('Não foi possível ativar a biometria. Tente de novo.');
        }
        modo = 'biometria';
        publicar(estado.estado, estado);
      });
    },
    desativarBiometria() {
      return executar('desativarBiometria', async () => {
        if (estado.estado !== 'autorizado' || modo !== 'biometria' || !registroValido(registro)) return;
        gravandoBiometria = true;
        try {
          // A leitura exige autenticação nativa antes de mover a credencial ao modo senha.
          const confirmacao = await armazenamento.ler('biometria');
          if (confirmacao?.refreshToken !== registro.refreshToken) {
            throw new Error('A sessão biométrica não pôde ser confirmada.');
          }
          await armazenamento.gravar('senha', registro);
        } catch {
          throw new Error('Não foi possível confirmar e desativar a biometria. Tente de novo.');
        } finally {
          gravandoBiometria = false;
        }
        modo = 'senha';
        publicar(estado.estado, estado);
      });
    },
  };
}
